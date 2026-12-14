const express = require("express");
const mongoose = require("mongoose");

const Automation = require("../models/Automation");
const AutomationLog = require("../models/AutomationLog");

const { protect } = require("../middleware/authMiddleware");

const router = express.Router();

router.use(protect);

// ==========================================
// CONFIGURATION
// ==========================================

const allowedTypes = [
  "Welcome Email",
  "Follow-up Email",
  "Birthday Email",
  "Scheduled Workflow",
];

const allowedTriggers = {
  "Welcome Email": ["Contact Created", "After Signup"],
  "Follow-up Email": ["After Delay"],
  "Birthday Email": ["Birthday"],
  "Scheduled Workflow": ["Scheduled"],
};

const isValidId = (id) =>
  mongoose.Types.ObjectId.isValid(id);

const validateText = (value, maxLength) =>
  typeof value === "string" &&
  value.trim().length > 0 &&
  value.trim().length <= maxLength;

const validateSchedule = (value) => {
  if (!value) return null;

  const date = new Date(value);

  if (
    Number.isNaN(date.getTime()) ||
    date <= new Date()
  ) {
    return null;
  }

  return date;
};

// ==========================================
// 1. CREATE AUTOMATION
// POST /api/automations
// ==========================================

router.post("/", async (req, res) => {
  try {
    const {
      name,
      type,
      subject,
      message,
      trigger,
      delayDays,
      scheduledAt,
    } = req.body;

    if (!validateText(name, 100)) {
      return res.status(400).json({
        success: false,
        message: "Name is required and must not exceed 100 characters.",
      });
    }

    if (!validateText(subject, 200)) {
      return res.status(400).json({
        success: false,
        message: "Subject is required and must not exceed 200 characters.",
      });
    }

    if (!validateText(message, 50000)) {
      return res.status(400).json({
        success: false,
        message: "Message is required and must not exceed 50000 characters.",
      });
    }

    if (!allowedTypes.includes(type)) {
      return res.status(400).json({
        success: false,
        message: "Invalid automation type.",
      });
    }

    if (!allowedTriggers[type].includes(trigger)) {
      return res.status(400).json({
        success: false,
        message: `Invalid trigger for ${type}.`,
      });
    }

    const parsedDelay = Number(delayDays ?? 0);

    if (
      !Number.isInteger(parsedDelay) ||
      parsedDelay < 0 ||
      parsedDelay > 365
    ) {
      return res.status(400).json({
        success: false,
        message: "Delay must be between 0 and 365 days.",
      });
    }

    if (type !== "Follow-up Email" && parsedDelay !== 0) {
      return res.status(400).json({
        success: false,
        message: "Delay is only available for Follow-up Email.",
      });
    }

    let parsedSchedule = null;

    if (type === "Scheduled Workflow") {
      parsedSchedule = validateSchedule(scheduledAt);

      if (!parsedSchedule) {
        return res.status(400).json({
          success: false,
          message: "Please provide a valid future scheduled date.",
        });
      }
    }

    const automation = await Automation.create({
      name: name.trim(),
      type,
      subject: subject.trim(),
      message: message.trim(),
      trigger,
      delayDays: parsedDelay,
      scheduledAt: parsedSchedule,
      isActive: false,
      createdBy: req.admin.id,
    });

    return res.status(201).json({
      success: true,
      message: "Automation created successfully.",
      automation,
    });
  } catch (error) {
    console.error("Create automation error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to create automation.",
    });
  }
});

// ==========================================
// 2. GET ALL AUTOMATIONS
// GET /api/automations
// ==========================================

router.get("/", async (req, res) => {
  try {
    const automations = await Automation.find()
      .sort({ createdAt: -1 })
      .lean();

    return res.status(200).json({
      success: true,
      count: automations.length,
      automations,
    });
  } catch (error) {
    console.error("Fetch automations error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to fetch automations.",
    });
  }
});

// ==========================================
// 3. GET AUTOMATION EXECUTION HISTORY
// GET /api/automations/logs
// ==========================================

router.get("/logs", async (req, res) => {
  try {
    const page = Math.max(
      1,
      Number.parseInt(req.query.page, 10) || 1
    );

    const limit = Math.min(
      100,
      Math.max(
        1,
        Number.parseInt(req.query.limit, 10) || 20
      )
    );

    const [logs, total] = await Promise.all([
      AutomationLog.find()
        .populate("automation", "name type")
        .populate("contact", "name email")
        .sort({ executedAt: -1 })
        .skip((page - 1) * limit)
        .limit(limit)
        .lean(),

      AutomationLog.countDocuments(),
    ]);

    return res.status(200).json({
      success: true,
      logs,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
      },
    });
  } catch (error) {
    console.error("Fetch automation logs error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to fetch automation history.",
    });
  }
});

// ==========================================
// 4. GET ONE AUTOMATION
// GET /api/automations/:id
// ==========================================

router.get("/:id", async (req, res) => {
  try {
    const { id } = req.params;

    if (!isValidId(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid automation ID.",
      });
    }

    const automation = await Automation.findById(id);

    if (!automation) {
      return res.status(404).json({
        success: false,
        message: "Automation not found.",
      });
    }

    return res.status(200).json({
      success: true,
      automation,
    });
  } catch (error) {
    console.error("Fetch automation error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to fetch automation.",
    });
  }
});

// ==========================================
// 5. UPDATE AUTOMATION
// PUT /api/automations/:id
// ==========================================

router.put("/:id", async (req, res) => {
  try {
    const { id } = req.params;

    if (!isValidId(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid automation ID.",
      });
    }

    const automation = await Automation.findById(id);

    if (!automation) {
      return res.status(404).json({
        success: false,
        message: "Automation not found.",
      });
    }

    const allowedFields = [
      "name",
      "subject",
      "message",
      "delayDays",
      "scheduledAt",
    ];

    const updates = {};

    for (const field of allowedFields) {
      if (req.body[field] !== undefined) {
        updates[field] = req.body[field];
      }
    }

    if (Object.keys(updates).length === 0) {
      return res.status(400).json({
        success: false,
        message: "No valid fields provided for update.",
      });
    }

    if (
      updates.name !== undefined &&
      !validateText(updates.name, 100)
    ) {
      return res.status(400).json({
        success: false,
        message: "Name cannot be empty or exceed 100 characters.",
      });
    }

    if (
      updates.subject !== undefined &&
      !validateText(updates.subject, 200)
    ) {
      return res.status(400).json({
        success: false,
        message: "Subject cannot be empty or exceed 200 characters.",
      });
    }

    if (
      updates.message !== undefined &&
      !validateText(updates.message, 50000)
    ) {
      return res.status(400).json({
        success: false,
        message: "Message cannot be empty or exceed 50000 characters.",
      });
    }

    if (updates.delayDays !== undefined) {
      const delay = Number(updates.delayDays);

      if (
        !Number.isInteger(delay) ||
        delay < 0 ||
        delay > 365
      ) {
        return res.status(400).json({
          success: false,
          message: "Delay must be between 0 and 365 days.",
        });
      }

      if (automation.type !== "Follow-up Email") {
        return res.status(400).json({
          success: false,
          message: "Delay is only available for Follow-up Email.",
        });
      }

      updates.delayDays = delay;
    }

    if (updates.scheduledAt !== undefined) {
      if (automation.type !== "Scheduled Workflow") {
        return res.status(400).json({
          success: false,
          message: "Schedule is only available for Scheduled Workflow.",
        });
      }

      const date = validateSchedule(updates.scheduledAt);

      if (!date) {
        return res.status(400).json({
          success: false,
          message: "Please provide a valid future scheduled date.",
        });
      }

      updates.scheduledAt = date;
    }

    if (updates.name) updates.name = updates.name.trim();
    if (updates.subject) updates.subject = updates.subject.trim();
    if (updates.message) updates.message = updates.message.trim();

    Object.assign(automation, updates);

    await automation.save();

    return res.status(200).json({
      success: true,
      message: "Automation updated successfully.",
      automation,
    });
  } catch (error) {
    console.error("Update automation error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to update automation.",
    });
  }
});

// ==========================================
// 6. ACTIVATE / PAUSE AUTOMATION
// PATCH /api/automations/:id/toggle
// ==========================================

router.patch("/:id/toggle", async (req, res) => {
  try {
    const { id } = req.params;

    if (!isValidId(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid automation ID.",
      });
    }

    if (typeof req.body.isActive !== "boolean") {
      return res.status(400).json({
        success: false,
        message: "Please provide isActive as true or false.",
      });
    }

    const automation = await Automation.findById(id);

    if (!automation) {
      return res.status(404).json({
        success: false,
        message: "Automation not found.",
      });
    }

    if (
      req.body.isActive &&
      automation.type === "Scheduled Workflow" &&
      (!automation.scheduledAt ||
        automation.scheduledAt <= new Date())
    ) {
      return res.status(400).json({
        success: false,
        message: "Set a future scheduled date before activating this workflow.",
      });
    }

    automation.isActive = req.body.isActive;

    await automation.save();

    return res.status(200).json({
      success: true,
      message: automation.isActive
        ? "Automation activated successfully."
        : "Automation paused successfully.",
      automation,
    });
  } catch (error) {
    console.error("Toggle automation error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to change automation status.",
    });
  }
});

// ==========================================
// 7. DELETE AUTOMATION
// DELETE /api/automations/:id
// ==========================================

router.delete("/:id", async (req, res) => {
  try {
    const { id } = req.params;

    if (!isValidId(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid automation ID.",
      });
    }

    const automation = await Automation.findById(id);

    if (!automation) {
      return res.status(404).json({
        success: false,
        message: "Automation not found.",
      });
    }

    // Preserve execution history.
    // Only delete the automation configuration.
    await Automation.deleteOne({
      _id: automation._id,
    });

    return res.status(200).json({
      success: true,
      message: "Automation deleted successfully. Execution history has been preserved.",
    });
  } catch (error) {
    console.error("Delete automation error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to delete automation.",
    });
  }
});

module.exports = router;