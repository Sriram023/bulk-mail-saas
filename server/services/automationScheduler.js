const cron = require("node-cron");

const Automation = require("../models/Automation");
const AutomationLog = require("../models/AutomationLog");
const Contact = require("../models/Contact");

const {
  executeAutomationForContact,
} = require("./automationService");

let isSchedulerRunning = false;
let isProcessing = false;

const BATCH_SIZE = 500;
const MAX_ATTEMPTS = 3;
const TIMEZONE = "Asia/Kolkata";

// ==========================================
// GET CURRENT DATE IN INDIA
// ==========================================

const getIndiaDateParts = () => {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: TIMEZONE,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(new Date());

  const dateParts = {};

  for (const part of parts) {
    if (part.type !== "literal") {
      dateParts[part.type] = Number(part.value);
    }
  }

  return dateParts;
};

// ==========================================
// FIND CONTACTS READY FOR EXECUTION
// ==========================================

const getUnprocessedContacts = async (
  automation,
  trigger,
  executionKey = "default"
) => {
  const now = new Date();

  const excludedLogs = await AutomationLog.find({
    automation: automation._id,
    trigger,
    executionKey,
    contact: { $ne: null },

    $or: [
      {
        status: {
          $in: ["Sent", "Processing", "Skipped"],
        },
      },
      {
        status: "Failed",
        $or: [
          { attempts: { $gte: MAX_ATTEMPTS } },
          { attempts: { $exists: false } },
          { nextRetryAt: null },
          { nextRetryAt: { $gt: now } },
        ],
      },
    ],
  }).select("contact");

  const excludedContactIds = excludedLogs.map(
    (log) => log.contact
  );

  const contactFilter = {
    status: "Subscribed",
    _id: { $nin: excludedContactIds },
  };

  // Follow-up automation eligibility.
  if (trigger === "After Delay") {
    const cutoffDate = new Date(
      now.getTime() -
        automation.delayDays * 24 * 60 * 60 * 1000
    );

    contactFilter.createdAt = {
      $gte: automation.createdAt,
      $lte: cutoffDate,
    };
  }

  return Contact.find(contactFilter)
    .select("_id")
    .sort({ createdAt: 1 })
    .limit(BATCH_SIZE);
};

// ==========================================
// FOLLOW-UP EMAIL AUTOMATIONS
// ==========================================

const processFollowUpAutomations = async () => {
  const automations = await Automation.find({
    isActive: true,
    type: "Follow-up Email",
    trigger: "After Delay",
  });

  for (const automation of automations) {
    try {
      const contacts = await getUnprocessedContacts(
        automation,
        "After Delay"
      );

      for (const contact of contacts) {
        await executeAutomationForContact({
          automationId: automation._id,
          contactId: contact._id,
          trigger: "After Delay",
        });
      }
    } catch (error) {
      console.error(
        `Follow-up automation error (${automation._id}):`,
        error.message
      );
    }
  }
};

// ==========================================
// SCHEDULED WORKFLOW AUTOMATIONS
// ==========================================

const processScheduledAutomations = async () => {
  const automations = await Automation.find({
    isActive: true,
    type: "Scheduled Workflow",
    trigger: "Scheduled",
    scheduledAt: {
      $lte: new Date(),
      $ne: null,
    },
  });

  for (const automation of automations) {
    try {
      const contacts = await getUnprocessedContacts(
        automation,
        "Scheduled"
      );

      for (const contact of contacts) {
        await executeAutomationForContact({
          automationId: automation._id,
          contactId: contact._id,
          trigger: "Scheduled",
        });
      }
    } catch (error) {
      console.error(
        `Scheduled automation error (${automation._id}):`,
        error.message
      );
    }
  }
};

// ==========================================
// BIRTHDAY EMAIL AUTOMATIONS
// ==========================================

const processBirthdayAutomations = async () => {
  const { year, month, day } = getIndiaDateParts();

  const executionKey = String(year);

  const automations = await Automation.find({
    isActive: true,
    type: "Birthday Email",
    trigger: "Birthday",
  });

  for (const automation of automations) {
    try {
      // Find subscribed contacts whose birthday matches
      // today's month and day in the India timezone.
      const excludedLogs = await AutomationLog.find({
        automation: automation._id,
        trigger: "Birthday",
        executionKey,
        contact: { $ne: null },

        $or: [
          {
            status: {
              $in: ["Sent", "Processing", "Skipped"],
            },
          },
          {
            status: "Failed",
            $or: [
              { attempts: { $gte: MAX_ATTEMPTS } },
              { attempts: { $exists: false } },
              { nextRetryAt: null },
              { nextRetryAt: { $gt: new Date() } },
            ],
          },
        ],
      }).select("contact");

      const excludedContactIds = excludedLogs.map(
        (log) => log.contact
      );

      const contacts = await Contact.find({
        status: "Subscribed",
        birthday: { $type: "date" },
        _id: { $nin: excludedContactIds },

        $expr: {
          $let: {
            vars: {
              birthdayParts: {
                $dateToParts: {
                  date: "$birthday",
                  timezone: TIMEZONE,
                },
              },
            },
            in: {
              $and: [
                {
                  $eq: ["$$birthdayParts.month", month],
                },
                {
                  $eq: ["$$birthdayParts.day", day],
                },
              ],
            },
          },
        },
      })
        .select("_id")
        .sort({ createdAt: 1 })
        .limit(BATCH_SIZE);

      for (const contact of contacts) {
        await executeAutomationForContact({
          automationId: automation._id,
          contactId: contact._id,
          trigger: "Birthday",
          executionKey,
        });
      }
    } catch (error) {
      console.error(
        `Birthday automation error (${automation._id}):`,
        error.message
      );
    }
  }
};

// ==========================================
// MAIN AUTOMATION PROCESSOR
// ==========================================

const processAutomations = async () => {
  if (isProcessing) return;

  isProcessing = true;

  try {
    if (process.env.ENABLE_EMAIL_DELIVERY !== "true") {
      return;
    }

    await processFollowUpAutomations();

    await processScheduledAutomations();

    await processBirthdayAutomations();
  } catch (error) {
    console.error(
      "Automation scheduler error:",
      error.message
    );
  } finally {
    isProcessing = false;
  }
};

// ==========================================
// START AUTOMATION SCHEDULER
// ==========================================

const startAutomationScheduler = () => {
  if (isSchedulerRunning) return;

  cron.schedule(
    "* * * * *",
    processAutomations,
    {
      timezone: TIMEZONE,
    }
  );

  isSchedulerRunning = true;

  console.log("Automation scheduler started.");

  processAutomations();
};

module.exports = {
  startAutomationScheduler,
  processAutomations,
};