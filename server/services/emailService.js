const { Resend } = require("resend");

const getResendClient = () => {
  const { RESEND_API_KEY } = process.env;

  if (!RESEND_API_KEY) {
    throw new Error("RESEND_API_KEY is missing from environment variables.");
  }

  return new Resend(RESEND_API_KEY);
};

const getSenderEmail = () => {
  const sender = process.env.RESEND_FROM_EMAIL;

  if (!sender) {
    throw new Error("RESEND_FROM_EMAIL is missing from environment variables.");
  }

  return sender;
};

const verifyEmailConnection = async () => {
  getResendClient();
  getSenderEmail();

  return {
    success: true,
    message: "Resend configuration loaded successfully.",
  };
};

const sendEmail = async ({ to, subject, text }) => {
  if (!to || !subject || !text) {
    throw new Error("Recipient, subject, and message are required.");
  }

  const resend = getResendClient();
  const from = getSenderEmail();

  const { data, error } = await resend.emails.send({
    from,
    to,
    subject,
    text,
  });

  if (error) {
    throw new Error(error.message || "Resend email delivery failed.");
  }

  return {
    success: true,
    messageId: data.id,
    accepted: [to],
    rejected: [],
    response: "Email accepted by Resend.",
  };
};

const sendBulkEmails = async ({ recipients, subject, text, onResult }) => {
  if (!Array.isArray(recipients) || recipients.length === 0) {
    throw new Error("At least one recipient is required.");
  }

  const resend = getResendClient();
  const from = getSenderEmail();

  const results = [];

  for (const recipient of recipients) {
    let result;

    try {
      const { data, error } = await resend.emails.send({
        from,
        to: recipient,
        subject,
        text,
      });

      if (error) {
        throw new Error(error.message || "Resend delivery failed.");
      }

      result = {
        email: recipient,
        success: true,
        messageId: data.id,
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
};

module.exports = {
  verifyEmailConnection,
  sendEmail,
  sendBulkEmails,
};