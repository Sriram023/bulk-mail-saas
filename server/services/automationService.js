const Automation = require("../models/Automation");
const AutomationLog = require("../models/AutomationLog");
const Contact = require("../models/Contact");

const { sendEmail } = require("./emailService");

const MAX_ATTEMPTS = 3;

// ==========================================
// RETRY CONFIGURATION
// ==========================================

const getNextRetryDate = (attempts) => {
  if (attempts === 1) {
    return new Date(Date.now() + 5 * 60 * 1000);
  }

  if (attempts === 2) {
    return new Date(Date.now() + 30 * 60 * 1000);
  }

  return null;
};

// ==========================================
// EXECUTE AUTOMATION FOR A CONTACT
// ==========================================

const executeAutomationForContact = async ({
  automationId,
  contactId,
  trigger,
  executionKey = "default",
}) => {
  let log = null;

  try {
    if (process.env.ENABLE_EMAIL_DELIVERY !== "true") {
      return {
        success: false,
        skipped: true,
        message: "Email delivery is disabled.",
      };
    }

    const automation = await Automation.findOne({
      _id: automationId,
      isActive: true,
    });

    if (!automation) {
      return {
        success: false,
        skipped: true,
        message: "Automation not found or inactive.",
      };
    }

    const contact = await Contact.findOne({
      _id: contactId,
      status: "Subscribed",
    });

    if (!contact) {
      return {
        success: false,
        skipped: true,
        message: "Contact not found or unsubscribed.",
      };
    }

    // ======================================
    // CLAIM NEW EXECUTION OR EXISTING RETRY
    // ======================================

    try {
      log = await AutomationLog.create({
        automation: automation._id,
        contact: contact._id,
        email: contact.email,
        subject: automation.subject,
        trigger,
        executionKey,
        status: "Processing",
        attempts: 1,
      });

      // Count each new execution only once.
      await Automation.updateOne(
        { _id: automation._id },
        {
          $inc: {
            totalExecutions: 1,
          },
        }
      ).catch((error) => {
        console.error(
          "Automation total statistics update failed:",
          error.message
        );
      });
    } catch (error) {
      if (error.code !== 11000) {
        throw error;
      }

      const existingLog = await AutomationLog.findOne({
        automation: automation._id,
        contact: contact._id,
        trigger,
        executionKey,
      });

      if (!existingLog) {
        throw error;
      }

      if (existingLog.status === "Sent") {
        return {
          success: false,
          skipped: true,
          message: "Email was already sent.",
        };
      }

      if (existingLog.status === "Processing") {
        return {
          success: false,
          skipped: true,
          message: "Execution is already processing.",
        };
      }

      if (existingLog.status === "Skipped") {
        return {
          success: false,
          skipped: true,
          message: "Execution was previously skipped.",
        };
      }

      const attempts = existingLog.attempts || 1;

      if (
        existingLog.status !== "Failed" ||
        attempts >= MAX_ATTEMPTS ||
        !existingLog.nextRetryAt ||
        existingLog.nextRetryAt > new Date()
      ) {
        return {
          success: false,
          skipped: true,
          message: "Retry is not currently available.",
        };
      }

      // Atomically claim the retry.
      log = await AutomationLog.findOneAndUpdate(
        {
          _id: existingLog._id,
          status: "Failed",
          attempts,
          nextRetryAt: { $lte: new Date() },
        },
        {
          $set: {
            status: "Processing",
            errorMessage: "",
            executedAt: new Date(),
            completedAt: null,
            messageId: "",
          },
          $inc: {
            attempts: 1,
          },
        },
        {
          new: true,
        }
      );

      if (!log) {
        return {
          success: false,
          skipped: true,
          message: "Another worker claimed this retry.",
        };
      }
    }

    // ======================================
    // CHECK SUBSCRIPTION BEFORE DELIVERY
    // ======================================

    const currentContact = await Contact.findOne({
      _id: contact._id,
      status: "Subscribed",
    });

    if (!currentContact) {
      await AutomationLog.updateOne(
        {
          _id: log._id,
          status: "Processing",
        },
        {
          $set: {
            status: "Skipped",
            errorMessage: "Contact unsubscribed before delivery.",
            completedAt: new Date(),
            nextRetryAt: null,
          },
        }
      );

      return {
        success: false,
        skipped: true,
        message: "Contact is no longer subscribed.",
      };
    }

    // ======================================
    // SEND EMAIL
    // ======================================

    let emailResult;

    try {
      emailResult = await sendEmail({
        to: currentContact.email,
        subject: automation.subject,
        text: automation.message,
      });
    } catch (emailError) {
      const attempts = log.attempts || 1;
      const nextRetryAt = getNextRetryDate(attempts);

      const updateResult = await AutomationLog.updateOne(
        {
          _id: log._id,
          status: "Processing",
        },
        {
          $set: {
            status: "Failed",
            errorMessage:
              emailError.message || "Email delivery failed.",
            completedAt: new Date(),
            nextRetryAt,
          },
        }
      );

      // Count only a final failure, not every retry attempt.
      if (attempts >= MAX_ATTEMPTS && updateResult.modifiedCount === 1) {
        await Automation.updateOne(
          { _id: automation._id },
          {
            $inc: {
              failedExecutions: 1,
            },
          }
        );
      }

      console.error(
        "Automation email delivery failed:",
        emailError.message
      );

      return {
        success: false,
        message: "Automation email delivery failed.",
        attempts,
        nextRetryAt,
        error: emailError.message,
      };
    }

    // ======================================
    // SAVE SUCCESSFUL DELIVERY
    // ======================================

    try {
      const updateResult = await AutomationLog.updateOne(
        {
          _id: log._id,
          status: "Processing",
        },
        {
          $set: {
            status: "Sent",
            messageId: emailResult.messageId || "",
            errorMessage: "",
            completedAt: new Date(),
            nextRetryAt: null,
          },
        }
      );

      if (updateResult.modifiedCount === 1) {
        await Automation.updateOne(
          { _id: automation._id },
          {
            $inc: {
              successfulExecutions: 1,
            },
          }
        );
      } else {
        console.error(
          "Email was delivered, but its log was not updated:",
          log._id
        );
      }
    } catch (databaseError) {
      // Do not mark a successfully delivered email as Failed.
      // That could cause the scheduler to send it again.
      console.error(
        "Email delivered, but saving the success log failed:",
        databaseError.message
      );

      return {
        success: true,
        message:
          "Email delivered, but execution log update requires attention.",
        email: currentContact.email,
        messageId: emailResult.messageId,
        logWarning: true,
      };
    }

    return {
      success: true,
      message: "Automation email sent successfully.",
      email: currentContact.email,
      messageId: emailResult.messageId,
    };
  } catch (error) {
    console.error("Automation execution error:", error);

    // Do not automatically retry unexpected errors here.
    // In particular, never mark an uncertain delivery as Failed.
    return {
      success: false,
      message: "Unable to execute automation.",
      error: error.message,
    };
  }
};

module.exports = {
  executeAutomationForContact,
};