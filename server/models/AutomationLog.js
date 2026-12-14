const mongoose = require("mongoose");

const automationLogSchema = new mongoose.Schema(
  {
    automation: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Automation",
      required: true,
      index: true,
    },

    contact: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Contact",
      default: null,
    },

    email: {
      type: String,
      required: true,
      lowercase: true,
      trim: true,
    },

    subject: {
      type: String,
      required: true,
      trim: true,
    },

    status: {
      type: String,
      enum: ["Processing", "Sent", "Failed", "Skipped"],
      default: "Processing",
    },

    trigger: {
      type: String,
      required: true,
    },

    // Identifies a particular execution period.
    // Birthday automations use the current year.
    // Other automations use "default".
    executionKey: {
      type: String,
      default: "default",
      required: true,
    },

    messageId: {
      type: String,
      default: "",
    },

    errorMessage: {
      type: String,
      default: "",
    },

    attempts: {
      type: Number,
      default: 1,
      min: 1,
      max: 3,
    },

    nextRetryAt: {
      type: Date,
      default: null,
    },

    executedAt: {
      type: Date,
      default: Date.now,
    },

    completedAt: {
      type: Date,
      default: null,
    },
  },
  {
    timestamps: true,
  }
);

// Prevent duplicate executions for the same automation,
// contact, trigger, and execution period.
automationLogSchema.index(
  {
    automation: 1,
    contact: 1,
    trigger: 1,
    executionKey: 1,
  },
  {
    unique: true,
    partialFilterExpression: {
      contact: { $type: "objectId" },
    },
  }
);

// Efficient retry lookup.
automationLogSchema.index({
  status: 1,
  nextRetryAt: 1,
});

module.exports = mongoose.model(
  "AutomationLog",
  automationLogSchema
);