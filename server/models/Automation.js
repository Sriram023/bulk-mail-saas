const mongoose = require("mongoose");

const automationSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: true,
      trim: true,
      maxlength: 100,
    },

    type: {
      type: String,
      required: true,
      enum: [
        "Welcome Email",
        "Follow-up Email",
        "Birthday Email",
        "Scheduled Workflow",
      ],
    },

    subject: {
      type: String,
      required: true,
      trim: true,
      maxlength: 200,
    },

    message: {
      type: String,
      required: true,
      trim: true,
    },

    trigger: {
      type: String,
      enum: [
        "Contact Created",
        "After Signup",
        "After Delay",
        "Birthday",
        "Scheduled",
      ],
      required: true,
    },

    delayDays: {
      type: Number,
      default: 0,
      min: 0,
      max: 365,
    },

    scheduledAt: {
      type: Date,
      default: null,
    },

    isActive: {
      type: Boolean,
      default: false,
    },

    totalExecutions: {
      type: Number,
      default: 0,
    },

    successfulExecutions: {
      type: Number,
      default: 0,
    },

    failedExecutions: {
      type: Number,
      default: 0,
    },

    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Admin",
      required: true,
    },
  },
  {
    timestamps: true,
  }
);

automationSchema.index({ isActive: 1, type: 1 });
automationSchema.index({ isActive: 1, scheduledAt: 1 });

module.exports = mongoose.model(
  "Automation",
  automationSchema
);