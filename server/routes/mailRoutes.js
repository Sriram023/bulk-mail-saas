const express = require("express");
const mongoose = require("mongoose");

const Mail = require("../models/Mail");
const Contact = require("../models/Contact");

const { protect } = require("../middleware/authMiddleware");

const {
  verifyEmailConnection,
  sendBulkEmails,
} = require("../services/emailService");

const router = express.Router();

const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

// ==========================================
// 1. VERIFY SMTP CONNECTION
// POST /verify-email
// ADMIN ONLY
// ==========================================

router.post("/verify-email", protect, async (req, res) => {
  if (process.env.NODE_ENV === "production") {
    return res.status(403).json({
      success: false,
      message: "SMTP verification endpoint is disabled in production.",
    });
  }

  try {
    const result = await verifyEmailConnection();

    return res.status(200).json({
      success: true,
      message: result.message,
    });
  } catch (error) {
    console.error("SMTP verification error:", error.message);

    return res.status(500).json({
      success: false,
      message: "SMTP connection verification failed.",
    });
  }
});

// ==========================================
// 2. CREATE CAMPAIGN
// POST /
// ADMIN ONLY
// ==========================================

router.post("/", protect, async (req, res) => {
  try {
    const { subject, text, emails } = req.body;

    if (typeof subject !== "string" || !subject.trim()) {
      return res.status(400).json({
        success: false,
        message: "Campaign subject is required.",
      });
    }

    if (typeof text !== "string" || !text.trim()) {
      return res.status(400).json({
        success: false,
        message: "Email message is required.",
      });
    }

    if (!Array.isArray(emails) || emails.length === 0) {
      return res.status(400).json({
        success: false,
        message: "Please provide at least one recipient.",
      });
    }

    if (emails.length > 5000) {
      return res.status(400).json({
        success: false,
        message: "Maximum 5000 recipients are allowed per campaign.",
      });
    }

    const normalizedEmails = [
      ...new Set(
        emails
          .filter((email) => typeof email === "string")
          .map((email) => email.trim().toLowerCase())
          .filter((email) => emailRegex.test(email))
      ),
    ];

    if (normalizedEmails.length === 0) {
      return res.status(400).json({
        success: false,
        message: "No valid email addresses were provided.",
      });
    }

    const campaign = await Mail.create({
      subject: subject.trim(),
      text: text.trim(),
      emails: normalizedEmails,
      status: "Pending",
      totalRecipients: normalizedEmails.length,
      sentCount: 0,
      failedCount: 0,
      skippedCount: 0,
    });

    return res.status(201).json({
      success: true,
      message: "Campaign saved successfully.",
      campaign: {
        id: campaign._id,
        subject: campaign.subject,
        status: campaign.status,
        totalRecipients: campaign.totalRecipients,
        sentCount: campaign.sentCount,
        failedCount: campaign.failedCount,
        skippedCount: campaign.skippedCount,
        createdAt: campaign.createdAt,
      },
    });
  } catch (error) {
    console.error("Campaign creation error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to save campaign.",
    });
  }
});

// ==========================================
// 3. SCHEDULE CAMPAIGN
// POST /campaigns/:id/schedule
// ADMIN ONLY
// ==========================================

router.post("/campaigns/:id/schedule", protect, async (req, res) => {
  try {
    const { id } = req.params;
    const { scheduledAt } = req.body;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid campaign ID.",
      });
    }

    if (!scheduledAt) {
      return res.status(400).json({
        success: false,
        message: "Please provide a scheduled date and time.",
      });
    }

    const scheduleDate = new Date(scheduledAt);

    if (Number.isNaN(scheduleDate.getTime())) {
      return res.status(400).json({
        success: false,
        message: "Invalid scheduled date and time.",
      });
    }

    if (scheduleDate <= new Date()) {
      return res.status(400).json({
        success: false,
        message: "Scheduled date and time must be in the future.",
      });
    }

    const campaign = await Mail.findOneAndUpdate(
      {
        _id: id,
        status: "Pending",
      },
      {
        $set: {
          status: "Scheduled",
          scheduledAt: scheduleDate,
          errorMessage: "",
        },
      },
      {
        new: true,
        runValidators: true,
      }
    );

    if (!campaign) {
      const existingCampaign = await Mail.findById(id);

      if (!existingCampaign) {
        return res.status(404).json({
          success: false,
          message: "Campaign not found.",
        });
      }

      return res.status(409).json({
        success: false,
        message: `Campaign cannot be scheduled because its current status is ${existingCampaign.status}.`,
      });
    }

    return res.status(200).json({
      success: true,
      message: "Campaign scheduled successfully.",
      campaign: {
        id: campaign._id,
        subject: campaign.subject,
        status: campaign.status,
        scheduledAt: campaign.scheduledAt,
        totalRecipients: campaign.totalRecipients,
      },
    });
  } catch (error) {
    console.error("Campaign scheduling error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to schedule campaign.",
    });
  }
});

// ==========================================
// 4. SEND CAMPAIGN
// POST /campaigns/:id/send
// ADMIN ONLY
// ==========================================

router.post("/campaigns/:id/send", protect, async (req, res) => {
  if (process.env.ENABLE_EMAIL_DELIVERY !== "true") {
    return res.status(403).json({
      success: false,
      message:
        "Email delivery is disabled. Enable it explicitly in the environment.",
    });
  }

  const { id } = req.params;

  if (!mongoose.Types.ObjectId.isValid(id)) {
    return res.status(400).json({
      success: false,
      message: "Invalid campaign ID.",
    });
  }

  try {
    const campaign = await Mail.findOneAndUpdate(
      {
        _id: id,
        status: "Pending",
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

    if (!campaign) {
      const existingCampaign = await Mail.findById(id);

      if (!existingCampaign) {
        return res.status(404).json({
          success: false,
          message: "Campaign not found.",
        });
      }

      return res.status(409).json({
        success: false,
        message: `Campaign cannot be sent because its current status is ${existingCampaign.status}.`,
      });
    }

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

    if (recipients.length === 0) {
      campaign.status = "Failed";
      campaign.errorMessage =
        "No subscribed contacts were found for this campaign.";
      campaign.sentCount = 0;
      campaign.failedCount = 0;
      campaign.deliveryCompletedAt = new Date();

      await campaign.save();

      return res.status(400).json({
        success: false,
        message: campaign.errorMessage,
        campaign: {
          id: campaign._id,
          status: campaign.status,
          totalRecipients: campaign.totalRecipients,
          sentCount: campaign.sentCount,
          failedCount: campaign.failedCount,
          skippedCount: campaign.skippedCount,
        },
      });
    }

    // Initialize recipient records.
    campaign.recipients = recipients.map((email) => ({
      email,
      status: "Pending",
      messageId: "",
      errorMessage: "",
      sentAt: null,
    }));

    await campaign.save();

    // Deliver emails and save each result.
    const deliveryResult = await sendBulkEmails({
      recipients,
      subject: campaign.subject,
      text: campaign.text,

      onResult: async (result) => {
        const recipientRecord = campaign.recipients.find(
          (item) => item.email === result.email
        );

        if (!recipientRecord) {
          throw new Error(
            `Recipient record not found: ${result.email}`
          );
        }

        recipientRecord.status = result.success ? "Sent" : "Failed";
        recipientRecord.messageId = result.messageId || "";
        recipientRecord.errorMessage = result.errorMessage || "";
        recipientRecord.sentAt = result.success ? new Date() : null;

        if (result.success) {
          campaign.sentCount += 1;
        } else {
          campaign.failedCount += 1;
        }

        await campaign.save();
      },
    });

    // Determine final campaign status.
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

    return res.status(200).json({
      success: true,
      message: "Campaign delivery completed.",
      campaign: {
        id: campaign._id,
        status: campaign.status,
        totalRecipients: campaign.totalRecipients,
        attemptedRecipients: deliveryResult.total,
        sentCount: campaign.sentCount,
        failedCount: campaign.failedCount,
        skippedCount: campaign.skippedCount,
        deliveryStartedAt: campaign.deliveryStartedAt,
        deliveryCompletedAt: campaign.deliveryCompletedAt,
      },
    });
  } catch (error) {
    console.error("Campaign delivery error:", error);

    await Mail.findOneAndUpdate(
      {
        _id: id,
        status: "Processing",
      },
      {
        $set: {
          errorMessage:
            "Campaign delivery encountered an unexpected error. Manual investigation is required.",
        },
      }
    ).catch((updateError) => {
      console.error(
        "Campaign failure update error:",
        updateError.message
      );
    });

    return res.status(500).json({
      success: false,
      message: "Campaign delivery encountered an error.",
    });
  }
});

// ==========================================
// 5. CANCEL SCHEDULED CAMPAIGN
// POST /campaigns/:id/cancel
// ADMIN ONLY
// ==========================================

router.post("/campaigns/:id/cancel", protect, async (req, res) => {
  try {
    const { id } = req.params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid campaign ID.",
      });
    }

    const campaign = await Mail.findOneAndUpdate(
      {
        _id: id,
        status: "Scheduled",
      },
      {
        $set: {
          status: "Cancelled",
          scheduledAt: null,
          errorMessage: "Campaign cancelled by admin.",
        },
      },
      {
        new: true,
      }
    );

    if (!campaign) {
      const existingCampaign = await Mail.findById(id);

      if (!existingCampaign) {
        return res.status(404).json({
          success: false,
          message: "Campaign not found.",
        });
      }

      return res.status(409).json({
        success: false,
        message: `Campaign cannot be cancelled because its current status is ${existingCampaign.status}.`,
      });
    }

    return res.status(200).json({
      success: true,
      message: "Campaign cancelled successfully.",
      campaign: {
        id: campaign._id,
        subject: campaign.subject,
        status: campaign.status,
        scheduledAt: campaign.scheduledAt,
      },
    });
  } catch (error) {
    console.error("Campaign cancellation error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to cancel campaign.",
    });
  }
});

// ==========================================
// 6. GET ALL CAMPAIGNS
// GET /campaigns
// ADMIN ONLY
// ==========================================

router.get("/campaigns", protect, async (req, res) => {
  try {
    const campaigns = await Mail.find()
      .select("-emails -text -recipients")
      .sort({ createdAt: -1 });

    return res.status(200).json({
      success: true,
      count: campaigns.length,
      campaigns,
    });
  } catch (error) {
    console.error("Fetch campaigns error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to fetch campaigns.",
    });
  }
});

// ==========================================
// 7. GET ONE CAMPAIGN
// GET /campaigns/:id
// ADMIN ONLY
// ==========================================

router.get("/campaigns/:id", protect, async (req, res) => {
  try {
    const { id } = req.params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid campaign ID.",
      });
    }

    const campaign = await Mail.findById(id);

    if (!campaign) {
      return res.status(404).json({
        success: false,
        message: "Campaign not found.",
      });
    }

    return res.status(200).json({
      success: true,
      campaign,
    });
  } catch (error) {
    console.error("Fetch campaign error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to fetch campaign.",
    });
  }
});
// ==========================================
// DASHBOARD ANALYTICS
// GET /dashboard/analytics
// ADMIN ONLY
// ==========================================

router.get("/dashboard/analytics", protect, async (req, res) => {
  try {
    const [
      totalContacts,
      subscribedContacts,
      totalCampaigns,
      campaignStats,
      emailStats,
    ] = await Promise.all([
      Contact.countDocuments(),
      Contact.countDocuments({ status: "Subscribed" }),
      Mail.countDocuments(),

      Mail.aggregate([
        {
          $group: {
            _id: "$status",
            count: { $sum: 1 },
          },
        },
      ]),

      Mail.aggregate([
        {
          $group: {
            _id: null,
            emailsSent: {
              $sum: { $ifNull: ["$sentCount", 0] },
            },
            emailsFailed: {
              $sum: { $ifNull: ["$failedCount", 0] },
            },
            totalRecipients: {
              $sum: { $ifNull: ["$totalRecipients", 0] },
            },
          },
        },
      ]),
    ]);

    const stats = {};

    campaignStats.forEach((item) => {
      stats[item._id] = item.count;
    });

    const emails = emailStats[0] || {
      emailsSent: 0,
      emailsFailed: 0,
      totalRecipients: 0,
    };

    const analytics = {
      totalContacts,
      subscribedContacts,
      totalCampaigns,
      emailsSent: emails.emailsSent,
      emailsFailed: emails.emailsFailed,
      totalRecipients: emails.totalRecipients,
      pendingCampaigns: stats.Pending || 0,
      scheduledCampaigns: stats.Scheduled || 0,
      processingCampaigns: stats.Processing || 0,
      sentCampaigns: stats.Sent || 0,
      failedCampaigns: stats.Failed || 0,
      cancelledCampaigns: stats.Cancelled || 0,
      partiallySentCampaigns: stats["Partially Sent"] || 0,
    };

    return res.status(200).json({
      success: true,
      analytics,
      ...analytics,
    });
  } catch (error) {
    console.error("Dashboard analytics error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to fetch dashboard analytics.",
    });
  }
});
// ==========================================
// CAMPAIGN PERFORMANCE ANALYTICS
// GET /dashboard/performance
// ADMIN ONLY
// ==========================================

router.get("/dashboard/performance", protect, async (req, res) => {
  try {
    const { period = "daily" } = req.query;

    const periodSettings = {
      daily: {
        unit: "day",
        count: 7,
      },
      weekly: {
        unit: "week",
        count: 8,
      },
      monthly: {
        unit: "month",
        count: 12,
      },
    };

    if (!periodSettings[period]) {
      return res.status(400).json({
        success: false,
        message: "Period must be daily, weekly, or monthly.",
      });
    }

    const { unit, count } = periodSettings[period];

    const startDate = new Date();

    if (unit === "day") {
      startDate.setDate(startDate.getDate() - (count - 1));
    } else if (unit === "week") {
      startDate.setDate(startDate.getDate() - count * 7);
    } else {
      startDate.setMonth(startDate.getMonth() - (count - 1));
    }

    const performance = await Mail.aggregate([
      {
        $match: {
          createdAt: { $gte: startDate },
        },
      },
      {
        $group: {
          _id: {
            $dateTrunc: {
              date: "$createdAt",
              unit: unit,
            },
          },
          campaigns: { $sum: 1 },
          emailsSent: {
            $sum: { $ifNull: ["$sentCount", 0] },
          },
          emailsFailed: {
            $sum: { $ifNull: ["$failedCount", 0] },
          },
        },
      },
      {
        $sort: { _id: 1 },
      },
    ]);

    return res.status(200).json({
      success: true,
      period,
      count,
      performance,
    });
  } catch (error) {
    console.error("Campaign performance error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to fetch campaign performance.",
    });
  }
});
// ==========================================
// CONTACT GROWTH ANALYTICS
// GET /dashboard/contact-growth
// ADMIN ONLY
// ==========================================

router.get("/dashboard/contact-growth", protect, async (req, res) => {
  try {
    const { period = "daily" } = req.query;

    const periodSettings = {
      daily: {
        unit: "day",
        count: 7,
      },
      weekly: {
        unit: "week",
        count: 8,
      },
      monthly: {
        unit: "month",
        count: 12,
      },
    };

    if (!periodSettings[period]) {
      return res.status(400).json({
        success: false,
        message: "Period must be daily, weekly, or monthly.",
      });
    }

    const { unit, count } = periodSettings[period];

    const startDate = new Date();

    if (unit === "day") {
      startDate.setDate(startDate.getDate() - (count - 1));
    } else if (unit === "week") {
      startDate.setDate(startDate.getDate() - count * 7);
    } else {
      startDate.setMonth(startDate.getMonth() - (count - 1));
    }

    const growth = await Contact.aggregate([
      {
        $match: {
          createdAt: { $gte: startDate },
        },
      },
      {
        $group: {
          _id: {
            $dateTrunc: {
              date: "$createdAt",
              unit: unit,
            },
          },
          newContacts: {
            $sum: 1,
          },
          subscribed: {
            $sum: {
              $cond: [
                { $eq: ["$status", "Subscribed"] },
                1,
                0,
              ],
            },
          },
          unsubscribed: {
            $sum: {
              $cond: [
                { $eq: ["$status", "Unsubscribed"] },
                1,
                0,
              ],
            },
          },
        },
      },
      {
        $sort: { _id: 1 },
      },
    ]);

    return res.status(200).json({
      success: true,
      period,
      count,
      growth,
    });
  } catch (error) {
    console.error("Contact growth analytics error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to fetch contact growth analytics.",
    });
  }
});

// ==========================================
// 8. HEALTH CHECK
// GET /health
// PUBLIC
// ==========================================

router.get("/health", (req, res) => {
  return res.status(200).json({
    success: true,
    message: "BulkMail API is running.",
  });
});

module.exports = router;