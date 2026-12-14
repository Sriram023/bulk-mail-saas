const cron = require("node-cron");

const Mail = require("../models/Mail");
const Contact = require("../models/Contact");

const { sendBulkEmails } = require("./emailService");

// Prevent overlapping scheduler executions.
let isSchedulerRunning = false;

// ==========================================
// PROCESS ONE SCHEDULED CAMPAIGN
// ==========================================

const processScheduledCampaign = async (campaignId) => {
  try {
    // Atomically claim the campaign so it cannot be
    // processed twice by competing scheduler executions.
    const campaign = await Mail.findOneAndUpdate(
      {
        _id: campaignId,
        status: "Scheduled",
        scheduledAt: { $lte: new Date() },
      },
      {
        $set: {
          status: "Processing",
          deliveryStartedAt: new Date(),
          deliveryCompletedAt: null,
          errorMessage: "",
          sentCount: 0,
          failedCount: 0,
          skippedCount: 0,
          recipients: [],
        },
      },
      {
        new: true,
      }
    );

    // Another process may already have claimed it.
    if (!campaign) {
      return;
    }

    console.log(
      `Starting scheduled campaign: ${campaign.subject}`
    );

    // Find only subscribed contacts.
    const subscribedContacts = await Contact.find({
      email: { $in: campaign.emails },
      status: "Subscribed",
    }).select("email");

    const recipients = subscribedContacts.map(
      (contact) => contact.email
    );

    campaign.skippedCount =
      campaign.emails.length - recipients.length;

    // No subscribed recipients found.
    if (recipients.length === 0) {
      campaign.status = "Failed";

      campaign.errorMessage =
        "No subscribed contacts were found for this campaign.";

      campaign.deliveryCompletedAt = new Date();

      await campaign.save();

      console.log(
        `Scheduled campaign failed: ${campaign._id}`
      );

      return;
    }

    // Initialize recipient delivery records.
    campaign.recipients = recipients.map((email) => ({
      email,
      status: "Pending",
      messageId: "",
      errorMessage: "",
      sentAt: null,
    }));

    await campaign.save();

    // Send emails using the existing email service.
    const deliveryResult = await sendBulkEmails({
      recipients,
      subject: campaign.subject,
      text: campaign.text,

      // Save each recipient's delivery result.
      onResult: async (result) => {
        const recipientRecord = campaign.recipients.find(
          (item) => item.email === result.email
        );

        if (!recipientRecord) {
          throw new Error(
            `Recipient record not found: ${result.email}`
          );
        }

        recipientRecord.status = result.success
          ? "Sent"
          : "Failed";

        recipientRecord.messageId = result.messageId || "";

        recipientRecord.errorMessage =
          result.errorMessage || "";

        recipientRecord.sentAt = result.success
          ? new Date()
          : null;

        if (result.success) {
          campaign.sentCount += 1;
        } else {
          campaign.failedCount += 1;
        }

        await campaign.save();
      },
    });

    // ======================================
    // UPDATE FINAL CAMPAIGN STATUS
    // ======================================

    if (deliveryResult.failed === 0) {
      campaign.status = "Sent";
      campaign.errorMessage = "";
    } else if (deliveryResult.sent > 0) {
      campaign.status = "Partially Sent";

      campaign.errorMessage =
        "Some recipient deliveries failed.";
    } else {
      campaign.status = "Failed";

      campaign.errorMessage =
        "All recipient deliveries failed.";
    }

    campaign.sentCount = deliveryResult.sent;
    campaign.failedCount = deliveryResult.failed;

    campaign.deliveryCompletedAt = new Date();

    await campaign.save();

    console.log(
      `Scheduled campaign completed: ${campaign._id}`
    );

    console.log(
      `Sent: ${campaign.sentCount}, Failed: ${campaign.failedCount}, Skipped: ${campaign.skippedCount}`
    );

  } catch (error) {
    console.error(
      "Scheduled campaign processing error:",
      error.message
    );

    // Mark unexpected failures.
    await Mail.findOneAndUpdate(
      {
        _id: campaignId,
        status: "Processing",
      },
      {
        $set: {
          status: "Failed",
          errorMessage:
            "Scheduled campaign encountered an unexpected error.",
          deliveryCompletedAt: new Date(),
        },
      }
    ).catch((updateError) => {
      console.error(
        "Campaign status update error:",
        updateError.message
      );
    });
  }
};

// ==========================================
// CHECK FOR DUE CAMPAIGNS
// ==========================================

const checkScheduledCampaigns = async () => {
  if (isSchedulerRunning) {
    return;
  }

  isSchedulerRunning = true;

  try {
    // Only send emails when explicitly enabled.
    if (process.env.ENABLE_EMAIL_DELIVERY !== "true") {
      return;
    }

    const dueCampaigns = await Mail.find({
      status: "Scheduled",
      scheduledAt: {
        $lte: new Date(),
      },
    })
      .select("_id")
      .sort({ scheduledAt: 1 });

    for (const campaign of dueCampaigns) {
      await processScheduledCampaign(campaign._id);
    }

  } catch (error) {
    console.error(
      "Campaign scheduler error:",
      error.message
    );
  } finally {
    isSchedulerRunning = false;
  }
};

// ==========================================
// START CAMPAIGN SCHEDULER
// ==========================================

const startCampaignScheduler = () => {
  console.log("Campaign scheduler initialized.");

  // Run every minute.
  cron.schedule("* * * * *", async () => {
    await checkScheduledCampaigns();
  });

  // Check immediately when the server starts.
  checkScheduledCampaigns();
};

// ==========================================
// EXPORT
// ==========================================

module.exports = {
  startCampaignScheduler,
};