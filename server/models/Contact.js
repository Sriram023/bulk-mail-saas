const mongoose = require("mongoose");

const contactSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      trim: true,
      maxlength: 100,
      default: "",
    },

    email: {
      type: String,
      required: [true, "Email address is required"],
      unique: true,
      lowercase: true,
      trim: true,
      maxlength: 254,
    },

    phone: {
      type: String,
      trim: true,
      default: "",
    },

    company: {
      type: String,
      trim: true,
      default: "",
    },

    birthday: {
      type: Date,
      default: null,
    },

    groups: {
      type: [String],
      default: [],
    },

    tags: {
      type: [String],
      default: [],
    },

    status: {
      type: String,
      enum: ["Subscribed", "Unsubscribed"],
      default: "Subscribed",
    },

    source: {
      type: String,
      enum: ["Manual", "CSV", "API"],
      default: "Manual",
    },
  },
  {
    timestamps: true,
  }
);

// Normalize email addresses before validation.
contactSchema.pre("validate", function () {
  if (this.email) {
    this.email = this.email.trim().toLowerCase();
  }
});

// Birthday lookup index.
contactSchema.index({ birthday: 1, status: 1 });

module.exports = mongoose.model("Contact", contactSchema);