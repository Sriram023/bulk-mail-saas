const express = require("express");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const { google } = require("googleapis");
const Admin = require("../models/Admin");

const router = express.Router();

const getGoogleOAuthClient = () => {
  return new google.auth.OAuth2(
    process.env.GOOGLE_CLIENT_ID,
    process.env.GOOGLE_CLIENT_SECRET,
    process.env.GOOGLE_REDIRECT_URI
  );
};

// ADMIN LOGIN
router.post("/login", async (req, res) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({
        success: false,
        message: "Email and password are required.",
      });
    }

    if (!process.env.JWT_SECRET) {
      throw new Error("JWT_SECRET is missing.");
    }

    const admin = await Admin.findOne({
      email: email.trim().toLowerCase(),
    }).select("+password");

    if (!admin || !admin.isActive) {
      return res.status(401).json({
        success: false,
        message: "Invalid email or password.",
      });
    }

    const isPasswordValid = await bcrypt.compare(
      password,
      admin.password
    );

    if (!isPasswordValid) {
      return res.status(401).json({
        success: false,
        message: "Invalid email or password.",
      });
    }

    const token = jwt.sign(
      {
        id: admin._id,
        role: admin.role,
      },
      process.env.JWT_SECRET,
      { expiresIn: "8h" }
    );

    return res.status(200).json({
      success: true,
      message: "Admin login successful.",
      token,
      admin: {
        id: admin._id,
        name: admin.name,
        email: admin.email,
        role: admin.role,
      },
    });
  } catch (error) {
    console.error("Admin login error:", error.message);

    return res.status(500).json({
      success: false,
      message: "Login failed due to a server error.",
    });
  }
});

// GOOGLE AUTHORIZATION
router.get("/google", (req, res) => {
  try {
    const oauth2Client = getGoogleOAuthClient();

    const authUrl = oauth2Client.generateAuthUrl({
      access_type: "offline",
      prompt: "consent",
      scope: ["https://www.googleapis.com/auth/gmail.send"],
    });

    res.redirect(authUrl);
  } catch (error) {
    console.error("Google OAuth error:", error.message);
    res.status(500).send("Google authorization could not be started.");
  }
});

// GOOGLE CALLBACK
router.get("/google/callback", async (req, res) => {
  try {
    res.setHeader("Cache-Control", "no-store");

    const { code, error } = req.query;

    if (error) {
      return res.status(400).send("Google authorization was denied.");
    }

    if (!code) {
      return res.status(400).send("Authorization code is missing.");
    }

    const oauth2Client = getGoogleOAuthClient();
    const { tokens } = await oauth2Client.getToken(code);

    if (!tokens.refresh_token) {
      return res.status(400).send(
        "No refresh token received. Please authorize again."
      );
    }

    res.setHeader("Referrer-Policy", "no-referrer");

    return res.status(200).json({
      success: true,
      message: "Google authorization successful. Copy the refresh token into Render.",
      refreshToken: tokens.refresh_token,
    });
  } catch (error) {
    console.error("Google callback error:", error.message);
    res.status(500).send("Google authorization failed.");
  }
});

module.exports = router;