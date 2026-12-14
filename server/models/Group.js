
const mongoose = require("mongoose");

const groupSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, "Group name is required"],
      trim: true,
      maxlength: 100,
    },

    nameKey: {
      type: String,
      unique: true,
      required: true,
    },

    description: {
      type: String,
      trim: true,
      maxlength: 300,
      default: "",
    },
  },
  {
    timestamps: true,
  }
);

// Normalize group names for case-insensitive uniqueness.
groupSchema.pre("validate", function () {
  if (this.name) {
    this.name = this.name.trim();
    this.nameKey = this.name.toLowerCase();
  }
});

module.exports = mongoose.model("Group", groupSchema);
