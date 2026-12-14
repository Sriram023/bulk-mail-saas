import React from "react";

function BulkSender({
  subject,
  setSubject,
  emailText,
  setEmailText,
  getRootProps,
  getInputProps,
  isDragActive,
  fileName,
  emails,
  invalidCount,
  duplicateCount,
  message,
  sendEmails,
  sending,
  navigate,
}) {
  return (
    <div className="bulk-sender-page">
      <div className="welcome-row">
        <div>
          <p className="eyebrow">MARKETING / BULK SENDER</p>
          <h1>Bulk Email Sender</h1>
          <p className="page-description">
            Send email campaigns to multiple recipients at once.
          </p>
        </div>

        <button
          className="secondary-button"
          onClick={() => navigate("Campaigns")}
        >
          View Campaigns
        </button>
      </div>

      <div className="panel editor-panel">
        <div className="panel-header">
          <div>
            <h2>Compose Email</h2>
            <p>Prepare your email before sending.</p>
          </div>
        </div>

        <div className="form-group">
          <label>Email Subject</label>

          <input
            type="text"
            placeholder="Enter your email subject"
            value={subject}
            onChange={(e) => setSubject(e.target.value)}
          />
        </div>

        <div className="form-group">
          <label>Email Content</label>

          <textarea
            rows="8"
            placeholder="Write your email content here..."
            value={emailText}
            onChange={(e) => setEmailText(e.target.value)}
          />
        </div>

        <div className="form-group">
          <label>Recipient CSV File</label>

          <div
            {...getRootProps()}
            className={`upload-box ${
              isDragActive ? "drag-active" : ""
            }`}
          >
            <input {...getInputProps()} />

            <div className="upload-icon">⇧</div>

            <h3>
              {isDragActive
                ? "Drop your CSV file here"
                : "Upload recipient list"}
            </h3>

            <p>
              Drag and drop your CSV file here, or click to browse.
            </p>

            <small>CSV files only</small>
          </div>

          {fileName && (
            <p className="page-description">
              Selected file: <strong>{fileName}</strong>
            </p>
          )}
        </div>

        <div className="stats-grid">
          <div className="stat-card">
            <span className="stat-title">Valid Recipients</span>
            <h2>{emails.length}</h2>
          </div>

          <div className="stat-card">
            <span className="stat-title">Invalid Emails</span>
            <h2>{invalidCount}</h2>
          </div>

          <div className="stat-card">
            <span className="stat-title">Duplicates</span>
            <h2>{duplicateCount}</h2>
          </div>
        </div>

        {message && (
          <div className="form-message">
            {message}
          </div>
        )}

        <div className="form-actions">
          <button
            className="secondary-button"
            onClick={() => navigate("Campaigns")}
          >
            Cancel
          </button>

          <button
            className="primary-button"
            onClick={sendEmails}
            disabled={sending}
          >
            {sending ? "Sending..." : "Send Bulk Campaign"}
          </button>
        </div>
      </div>
    </div>
  );
}

export default BulkSender;