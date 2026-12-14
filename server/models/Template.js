const mongoose = require("mongoose");

const templateSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, "Template name is required."],
      trim: true,
      maxlength: 100,
    },

    subject: {
      type: String,
      required: [true, "Email subject is required."],
      trim: true,
      maxlength: 200,
    },

    text: {
      type: String,
      required: [true, "Email content is required."],
      trim: true,
    },
  },
  {
    timestamps: true,
  }
);

module.exports = mongoose.model("Template", templateSchema);