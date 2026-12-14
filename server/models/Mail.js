const mongoose = require("mongoose");

// ==========================================
// RECIPIENT DELIVERY SCHEMA
// ==========================================

const recipientSchema = new mongoose.Schema(
  {
    email: {
      type: String,
      required: true,
      lowercase: true,
      trim: true,
    },

    status: {
      type: String,
      enum: ["Pending", "Sent", "Failed"],
      default: "Pending",
    },

    messageId: {
      type: String,
      default: "",
    },

    errorMessage: {
      type: String,
      default: "",
    },

    sentAt: {
      type: Date,
      default: null,
    },
  },
  {
    _id: false,
  }
);

// ==========================================
// CAMPAIGN SCHEMA
// ==========================================

const mailSchema = new mongoose.Schema(
  {
    // Campaign subject
    subject: {
      type: String,
      required: [true, "Email subject is required"],
      trim: true,
      maxlength: 200,
    },

    // Email content
    text: {
      type: String,
      required: [true, "Email message is required"],
      trim: true,
    },

    // Original recipient email list
    emails: {
      type: [String],
      required: true,
      validate: {
        validator: (emails) =>
          Array.isArray(emails) && emails.length > 0,
        message: "At least one recipient is required",
      },
    },

    // Individual recipient delivery records
    recipients: {
      type: [recipientSchema],
      default: [],
    },

    // Campaign status
    status: {
    type: String,
    enum: [
    "Pending",
    "Scheduled",
    "Processing",
    "Sent",
    "Partially Sent",
    "Failed",
    "Cancelled",
    ],
    default: "Pending",
},

    // ======================================
    // CAMPAIGN SCHEDULING
    // ======================================

    scheduledAt: {
      type: Date,
      default: null,
    },

    // ======================================
    // DELIVERY STATISTICS
    // ======================================

    totalRecipients: {
      type: Number,
      default: 0,
      min: 0,
    },

    sentCount: {
      type: Number,
      default: 0,
      min: 0,
    },

    failedCount: {
      type: Number,
      default: 0,
      min: 0,
    },

    skippedCount: {
      type: Number,
      default: 0,
      min: 0,
    },

    // General campaign error
    errorMessage: {
      type: String,
      default: "",
    },

    // ======================================
    // DELIVERY TIMESTAMPS
    // ======================================

    deliveryStartedAt: {
      type: Date,
      default: null,
    },

    deliveryCompletedAt: {
      type: Date,
      default: null,
    },
  },
  {
    timestamps: true,
  }
);

// ==========================================
// AUTOMATIC RECIPIENT COUNT
// ==========================================

mailSchema.pre("save", function () {
  this.totalRecipients = this.emails.length;
});

// ==========================================
// DATABASE INDEXES
// ==========================================

mailSchema.index({
  status: 1,
  scheduledAt: 1,
});

mailSchema.index({
  createdAt: -1,
});

// ==========================================
// EXPORT MODEL
// ==========================================

module.exports = mongoose.model("Mail", mailSchema);