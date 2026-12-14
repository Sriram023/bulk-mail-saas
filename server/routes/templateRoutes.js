const express = require("express");
const mongoose = require("mongoose");

const Template = require("../models/Template");
const { protect } = require("../middleware/authMiddleware");

const router = express.Router();

// ==========================================
// 1. CREATE TEMPLATE
// POST /api/templates
// ==========================================

router.post("/", protect, async (req, res) => {
  try {
    const { name, subject, text } = req.body;

    if (!name || !name.trim()) {
      return res.status(400).json({
        success: false,
        message: "Template name is required.",
      });
    }

    if (!subject || !subject.trim()) {
      return res.status(400).json({
        success: false,
        message: "Email subject is required.",
      });
    }

    if (!text || !text.trim()) {
      return res.status(400).json({
        success: false,
        message: "Email content is required.",
      });
    }

    const template = await Template.create({
      name: name.trim(),
      subject: subject.trim(),
      text: text.trim(),
    });

    return res.status(201).json({
      success: true,
      message: "Template created successfully.",
      template,
    });
  } catch (error) {
    console.error("Create template error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to create template.",
    });
  }
});

// ==========================================
// 2. GET ALL TEMPLATES
// GET /api/templates
// ==========================================

router.get("/", protect, async (req, res) => {
  try {
    const templates = await Template.find().sort({
      createdAt: -1,
    });

    return res.status(200).json({
      success: true,
      count: templates.length,
      templates,
    });
  } catch (error) {
    console.error("Fetch templates error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to fetch templates.",
    });
  }
});

// ==========================================
// 3. GET ONE TEMPLATE
// GET /api/templates/:id
// ==========================================

router.get("/:id", protect, async (req, res) => {
  try {
    const { id } = req.params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid template ID.",
      });
    }

    const template = await Template.findById(id);

    if (!template) {
      return res.status(404).json({
        success: false,
        message: "Template not found.",
      });
    }

    return res.status(200).json({
      success: true,
      template,
    });
  } catch (error) {
    console.error("Fetch template error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to fetch template.",
    });
  }
});

// ==========================================
// 4. UPDATE TEMPLATE
// PUT /api/templates/:id
// ==========================================

router.put("/:id", protect, async (req, res) => {
  try {
    const { id } = req.params;
    const { name, subject, text } = req.body;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid template ID.",
      });
    }

    if (
      typeof name !== "string" ||
      !name.trim() ||
      typeof subject !== "string" ||
      !subject.trim() ||
      typeof text !== "string" ||
      !text.trim()
    ) {
      return res.status(400).json({
        success: false,
        message: "Name, subject and content are required.",
      });
    }

    const template = await Template.findByIdAndUpdate(
      id,
      {
        name: name.trim(),
        subject: subject.trim(),
        text: text.trim(),
      },
      {
        new: true,
        runValidators: true,
      }
    );

    if (!template) {
      return res.status(404).json({
        success: false,
        message: "Template not found.",
      });
    }

    return res.status(200).json({
      success: true,
      message: "Template updated successfully.",
      template,
    });
  } catch (error) {
    console.error("Update template error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to update template.",
    });
  }
});

// ==========================================
// 5. DELETE TEMPLATE
// DELETE /api/templates/:id
// ==========================================

router.delete("/:id", protect, async (req, res) => {
  try {
    const { id } = req.params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid template ID.",
      });
    }

    const template = await Template.findByIdAndDelete(id);

    if (!template) {
      return res.status(404).json({
        success: false,
        message: "Template not found.",
      });
    }

    return res.status(200).json({
      success: true,
      message: "Template deleted successfully.",
    });
  } catch (error) {
    console.error("Delete template error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to delete template.",
    });
  }
});

module.exports = router;