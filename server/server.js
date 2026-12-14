const express = require("express");
const mongoose = require("mongoose");
const cors = require("cors");
require("dotenv").config();

// Routes
const authRoutes = require("./routes/authRoutes");
const mailRoutes = require("./routes/mailRoutes");
const contactRoutes = require("./routes/contactRoutes");
const groupRoutes = require("./routes/groupRoutes");
const templateRoutes = require("./routes/templateRoutes");
const automationRoutes = require("./routes/automationRoutes");

// Schedulers
const {
  startCampaignScheduler,
} = require("./services/campaignScheduler");

const {
  startAutomationScheduler,
} = require("./services/automationScheduler");

const app = express();

// Middleware
app.use(cors());
app.use(express.json({ limit: "2mb" }));

// API Routes
app.use("/", mailRoutes);
app.use("/api/contacts", contactRoutes);
app.use("/api/groups", groupRoutes);
app.use("/api/auth", authRoutes);
app.use("/api/templates", templateRoutes);
app.use("/api/automations", automationRoutes);

// Root endpoint
app.get("/", (req, res) => {
  res.status(200).json({
    success: true,
    message: "Welcome to BulkMail API",
  });
});

// Server startup
const PORT = process.env.PORT || 5000;

const startServer = async () => {
  try {
    if (!process.env.MONGO_URI) {
      throw new Error("MONGO_URI is missing from the environment.");
    }

    await mongoose.connect(process.env.MONGO_URI);

    console.log("MongoDB connected successfully.");

    // Start schedulers after database connection.
    startCampaignScheduler();
    startAutomationScheduler();

    app.listen(PORT, () => {
      console.log(`BulkMail server running on port ${PORT}`);
    });
  } catch (error) {
    console.error("Server startup failed:", error.message);
    process.exit(1);
  }
};

startServer();