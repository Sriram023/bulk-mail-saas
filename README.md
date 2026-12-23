# BulkMail SaaS – Email Campaign Management Platform

BulkMail is a full-stack email campaign management application designed to simplify email marketing operations. It allows administrators to manage contacts, organize groups, create email campaigns, schedule deliveries, automate email workflows, and monitor campaign performance through a dashboard.

## Live Demo

- **Frontend:** https://client-kappa-cyan-80.vercel.app/#Dashboard
- **Backend API:** https://bulkmail-backend-60ew.onrender.com
- **GitHub Repository:** https://github.com/Sriram023/bulk-mail-saas

## Features

### 1. Dashboard
- Overview of email campaign activities.
- Campaign statistics and performance insights.
- Visual analytics for monitoring email operations.

### 2. Contact Management
- Add and manage contacts.
- Import contacts using CSV files.
- Organize contacts using groups and tags.
- Manage subscription status.

### 3. Email Campaign Management
- Create and manage email campaigns.
- Add campaign subjects and email content.
- Manage campaign recipients.
- Track campaign delivery status.

### 4. Email Templates
- Create and manage reusable email templates.
- Use templates when preparing campaigns.

### 5. Scheduled Campaigns
- Schedule campaigns for future delivery.
- Process scheduled campaigns through a background scheduler.

### 6. Email Automation
- Rule-based email automation workflows.
- Supports welcome, follow-up, and birthday email workflows.
- Automated execution using scheduled background tasks.
- Maintains automation execution logs.

### 7. Analytics
- Monitor campaign performance.
- View email delivery statistics.
- Track sent and failed email results.

### 8. Authentication and Security
- Administrator login.
- Password hashing using bcrypt.
- JWT-based authentication.
- Protected backend API routes.

### 9. Gmail Integration
- Google OAuth 2.0 authentication.
- Gmail API integration for sending emails.
- Refresh-token-based authorization.

## Technology Stack

| Layer | Technologies |
|---|---|
| Frontend | React, JavaScript |
| Backend | Node.js, Express.js |
| Database | MongoDB |
| ODM | Mongoose |
| Authentication | JWT, bcrypt |
| Email Service | Gmail API, Google OAuth 2.0 |
| Scheduling | node-cron |
| Deployment | Vercel, Render |
| Version Control | Git, GitHub |

## Project Structure

```text
bulk-mail-saas/
│
├── client/
│   └── React frontend application
│
├── server/
│   ├── middleware/
│   │   └── Authentication middleware
│   │
│   ├── models/
│   │   └── MongoDB/Mongoose models
│   │
│   ├── routes/
│   │   └── Backend API routes
│   │
│   ├── scripts/
│   │   └── Administrative scripts
│   │
│   ├── services/
│   │   └── Email and automation services
│   │
│   └── server.js
│
└── README.md
```

## Installation and Setup

### Prerequisites

- Node.js
- npm
- MongoDB database
- Google Cloud project with Gmail API enabled

### 1. Clone the Repository

```bash
git clone https://github.com/Sriram023/bulk-mail-saas.git
cd bulk-mail-saas
```

### 2. Install Backend Dependencies

```bash
cd server
npm install
```

### 3. Configure Environment Variables

Create a `.env` file inside the server directory and configure the required environment variables.

The configuration includes:

- MongoDB connection string
- JWT secret
- Google OAuth Client ID
- Google OAuth Client Secret
- Google OAuth Redirect URI
- Google OAuth Refresh Token
- Email delivery configuration

Example:

```env
GOOGLE_CLIENT_ID=your_google_client_id
GOOGLE_CLIENT_SECRET=your_google_client_secret
GOOGLE_REDIRECT_URI=your_google_redirect_uri
GOOGLE_REFRESH_TOKEN=your_google_refresh_token
ENABLE_EMAIL_DELIVERY=true
```

Configure the remaining database and authentication variables according to the backend configuration.

**Important:** Never commit real credentials, API keys, OAuth tokens, or database passwords to GitHub.

### 4. Start the Backend

```bash
npm start
```

Use the development script configured in `package.json` if you want to run the backend in development mode.

### 5. Install and Start the Frontend

Open another terminal:

```bash
cd client
npm install
npm run dev
```

The frontend and backend should be configured to communicate using the appropriate API base URL.

## Application Architecture

BulkMail follows a client-server architecture.

1. The React frontend provides the user interface.
2. The frontend communicates with the Express backend through REST APIs.
3. The backend processes requests and validates authentication.
4. Mongoose interacts with MongoDB to store and retrieve application data.
5. The Gmail API handles email delivery after Google OAuth authorization.
6. Background schedulers process scheduled campaigns and automation workflows.

## Email Delivery Workflow

1. The administrator creates an email campaign.
2. Campaign information and recipient details are stored in MongoDB.
3. The backend processes the campaign.
4. The Gmail API sends emails to the selected recipients.
5. Individual delivery results are recorded.
6. Campaign status and analytics are updated.

## Deployment

The application is deployed using:

- **Frontend:** Vercel
- **Backend:** Render
- **Database:** MongoDB Atlas

## Future Enhancements

- Multi-administrator access with role-based permissions.
- Integration with additional email delivery providers.
- Advanced campaign analytics.
- Improved email personalization.
- Enhanced automation workflows.

## Author

**Sriram Ravichandran**

GitHub: https://github.com/Sriram023

---

*BulkMail – Simplifying email campaign management through automation and efficient email delivery.*
