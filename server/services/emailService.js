const { google } = require("googleapis");

const getGmailClient = () => {
  const {
    GOOGLE_CLIENT_ID,
    GOOGLE_CLIENT_SECRET,
    GOOGLE_REDIRECT_URI,
    GOOGLE_REFRESH_TOKEN,
  } = process.env;

  if (
    !GOOGLE_CLIENT_ID ||
    !GOOGLE_CLIENT_SECRET ||
    !GOOGLE_REDIRECT_URI ||
    !GOOGLE_REFRESH_TOKEN
  ) {
    throw new Error("Gmail API environment variables are missing.");
  }

  const oauth2Client = new google.auth.OAuth2(
    GOOGLE_CLIENT_ID,
    GOOGLE_CLIENT_SECRET,
    GOOGLE_REDIRECT_URI
  );

  oauth2Client.setCredentials({
    refresh_token: GOOGLE_REFRESH_TOKEN,
  });

  return google.gmail({
    version: "v1",
    auth: oauth2Client,
  });
};

const createRawEmail = (to, subject, text) => {
  const encodedSubject = Buffer.from(subject, "utf8").toString("base64");

  const encodedMessage = Buffer.from(text, "utf8").toString("base64");

  const message = [
    `To: ${to}`,
    `Subject: =?UTF-8?B?${encodedSubject}?=`,
    "MIME-Version: 1.0",
    "Content-Type: text/plain; charset=UTF-8",
    "Content-Transfer-Encoding: base64",
    "",
    encodedMessage,
  ].join("\r\n");

  return Buffer.from(message)
    .toString("base64")
    .replace(/\+/g, "-")
    .replace(/\//g, "_")
    .replace(/=+$/, "");
};

const verifyEmailConnection = async () => {
  const oauth2Client = new google.auth.OAuth2(
    process.env.GOOGLE_CLIENT_ID,
    process.env.GOOGLE_CLIENT_SECRET,
    process.env.GOOGLE_REDIRECT_URI
  );

  oauth2Client.setCredentials({
    refresh_token: process.env.GOOGLE_REFRESH_TOKEN,
  });

  await oauth2Client.getAccessToken();

  return {
    success: true,
    message: "Gmail API connected successfully.",
  };
};

const sendEmail = async ({ to, subject, text }) => {
  if (!to || !subject || !text) {
    throw new Error("Recipient, subject and message are required.");
  }

  const gmail = getGmailClient();

  const raw = createRawEmail(to, subject, text);

  const response = await gmail.users.messages.send({
    userId: "me",
    requestBody: {
      raw,
    },
  });

  return {
    success: true,
    messageId: response.data.id,
    accepted: [to],
    rejected: [],
    response: "Email sent successfully through Gmail API.",
  };
};

const sendBulkEmails = async ({
  recipients,
  subject,
  text,
  onResult,
}) => {
  if (!Array.isArray(recipients) || recipients.length === 0) {
    throw new Error("At least one recipient is required.");
  }

  const results = [];

  for (const recipient of recipients) {
    let result;

    try {
      const response = await sendEmail({
        to: recipient,
        subject,
        text,
      });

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
};

module.exports = {
  verifyEmailConnection,
  sendEmail,
  sendBulkEmails,
};