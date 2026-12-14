const nodemailer = require("nodemailer");

const createTransporter = () => {
  const { EMAIL, PASSWORD } = process.env;

  if (!EMAIL || !PASSWORD) {
    throw new Error("Email credentials are missing from .env");
  }

  return nodemailer.createTransport({
    service: "gmail",
    auth: {
      user: EMAIL,
      pass: PASSWORD,
    },
  });
};

const verifyEmailConnection = async () => {
  const transporter = createTransporter();

  try {
    await transporter.verify();

    return {
      success: true,
      message: "Email connection verified successfully.",
    };
  } finally {
    transporter.close();
  }
};

const sendEmail = async ({ to, subject, text }) => {
  if (!to || !subject || !text) {
    throw new Error("Recipient, subject, and message are required.");
  }

  const transporter = createTransporter();

  try {
    const result = await transporter.sendMail({
      from: process.env.EMAIL,
      to,
      subject,
      text,
    });

    const accepted = result.accepted || [];
    const rejected = result.rejected || [];

    const recipientAccepted = accepted.some(
      (email) => String(email).toLowerCase() === String(to).toLowerCase()
    );

    if (!recipientAccepted) {
      throw new Error(
        `Gmail did not accept recipient ${to}. Rejected: ${rejected.join(", ") || "Unknown"}`
      );
    }

    return {
      success: true,
      messageId: result.messageId,
      accepted,
      rejected,
      response: result.response,
    };
  } finally {
    transporter.close();
  }
};

const sendBulkEmails = async ({ recipients, subject, text, onResult }) => {
  if (!Array.isArray(recipients) || recipients.length === 0) {
    throw new Error("At least one recipient is required.");
  }

  const transporter = createTransporter();
  const results = [];

  try {
    for (const recipient of recipients) {
      let result;

      try {
        const response = await transporter.sendMail({
          from: process.env.EMAIL,
          to: recipient,
          subject,
          text,
        });

        const accepted = response.accepted || [];

        const recipientAccepted = accepted.some(
          (email) =>
            String(email).toLowerCase() === String(recipient).toLowerCase()
        );

        if (!recipientAccepted) {
          throw new Error("Gmail did not accept this recipient.");
        }

        result = {
          email: recipient,
          success: true,
          messageId: response.messageId,
          errorMessage: "",
        };
      } catch (error) {
        result = {
          email: recipient,
          success: false,
          messageId: "",
          errorMessage: error.message || "Email delivery failed.",
        };
      }

      results.push(result);

      if (typeof onResult === "function") {
        await onResult(result);
      }
    }

    return {
      total: results.length,
      sent: results.filter((item) => item.success).length,
      failed: results.filter((item) => !item.success).length,
      results,
    };
  } finally {
    transporter.close();
  }
};

module.exports = {
  verifyEmailConnection,
  sendEmail,
  sendBulkEmails,
};