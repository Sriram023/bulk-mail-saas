
const { google } = require("googleapis");

// ==========================================
// 1. CREATE GOOGLE OAUTH CLIENT
// ==========================================

const getOAuth2Client = () => {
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
    throw new Error(
      "Gmail API environment variables are missing."
    );
  }

  const oauth2Client = new google.auth.OAuth2(
    GOOGLE_CLIENT_ID,
    GOOGLE_CLIENT_SECRET,
    GOOGLE_REDIRECT_URI
  );

  oauth2Client.setCredentials({
    refresh_token: GOOGLE_REFRESH_TOKEN,
  });

  return oauth2Client;
};

// ==========================================
// 2. CREATE GMAIL CLIENT
// ==========================================

const getGmailClient = () => {
  const oauth2Client = getOAuth2Client();

  return google.gmail({
    version: "v1",
    auth: oauth2Client,
  });
};

// ==========================================
// 3. CREATE RAW EMAIL
// ==========================================

const createRawEmail = (to, subject, text) => {
  const encodedSubject = Buffer.from(
    subject,
    "utf8"
  ).toString("base64");

  const encodedMessage = Buffer.from(
    text,
    "utf8"
  ).toString("base64");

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

// ==========================================
// 4. VERIFY GMAIL CONNECTION
// ==========================================

const verifyEmailConnection = async () => {
  const oauth2Client = getOAuth2Client();

  const tokenResponse = await oauth2Client.getAccessToken();

  if (!tokenResponse.token) {
    throw new Error(
      "Google OAuth did not return an access token."
    );
  }

  return {
    success: true,
    message: "Gmail API connected successfully.",
  };
};

// ==========================================
// 5. SEND SINGLE EMAIL
// ==========================================

const sendEmail = async ({ to, subject, text }) => {
  if (!to || !subject || !text) {
    throw new Error(
      "Recipient, subject and message are required."
    );
  }

  const gmail = getGmailClient();

  const raw = createRawEmail(
    to,
    subject,
    text
  );

  const response = await gmail.users.messages.send({
    userId: "me",
    requestBody: {
      raw,
    },
  });

  if (!response.data.id) {
    throw new Error(
      "Gmail API did not return a message ID."
    );
  }

  return {
    success: true,
    messageId: response.data.id,
    accepted: [to],
    rejected: [],
    response: "Email sent successfully through Gmail API.",
  };
};

// ==========================================
// 6. SEND BULK EMAILS
// ==========================================

const sendBulkEmails = async ({
  recipients,
  subject,
  text,
  onResult,
}) => {
  if (!Array.isArray(recipients) || recipients.length === 0) {
    throw new Error(
      "At least one recipient is required."
    );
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

      console.log("GMAIL DELIVERY SUCCESS:", {
        messageId: response.messageId,
      });

    } catch (error) {

      // Log useful Gmail API diagnostic information.
      // Never log OAuth credentials or refresh tokens.

      console.error("GMAIL API DELIVERY ERROR:", {
        message: error.message,
        code: error.code,
        status: error.response?.status,
        googleError: error.response?.data?.error,
        googleDescription:
          error.response?.data?.error_description,
        googleMessage:
          error.response?.data?.error?.message,
      });

      result = {
        email: recipient,
        success: false,
        messageId: "",
        errorMessage:
          error.response?.data?.error?.message ||
          error.response?.data?.error_description ||
          error.message ||
          "Email delivery failed.",
      };
    }

    results.push(result);

    if (typeof onResult === "function") {
      await onResult(result);
    }
  }

  return {
    total: results.length,
    sent: results.filter(
      (item) => item.success
    ).length,
    failed: results.filter(
      (item) => !item.success
    ).length,
    results,
  };
};

// ==========================================
// 7. EXPORT FUNCTIONS
// ==========================================

module.exports = {
  verifyEmailConnection,
  sendEmail,
  sendBulkEmails,
};
