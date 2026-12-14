import React from "react";

const CreateCampaign = ({
  navigate,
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
}) => {
  return (
    <>
      <div className="welcome-row">
        <div>
          <p className="eyebrow">MARKETING / CAMPAIGNS</p>
          <h1>Create Campaign</h1>
          <p className="page-description">
            Prepare an email campaign for your audience.
          </p>
        </div>
      </div>

      <div className="panel editor-panel">
        <div className="panel-heading">
          <div>
            <h3>Campaign Details</h3>
            <p>Configure your email before saving.</p>
          </div>
        </div>

        <div className="form-field">
          <label>Campaign Subject</label>
          <input
            value={subject}
            onChange={(e) => setSubject(e.target.value)}
            placeholder="e.g. Our December Newsletter"
          />
        </div>

        <div className="form-field">
          <label>Email Content</label>
          <textarea
            value={emailText}
            onChange={(e) => setEmailText(e.target.value)}
            placeholder="Write your email message here..."
            rows={8}
          />
        </div>

        <div className="form-field">
          <label>Recipient CSV</label>

          <div
            {...getRootProps()}
            className={`dropzone compact-dropzone ${
              isDragActive ? "drag-active" : ""
            }`}
          >
            <input {...getInputProps()} />

            <div className="upload-icon">↑</div>

            <h3>
              {fileName ||
                (isDragActive
                  ? "Drop your file"
                  : "Upload recipient CSV")}
            </h3>

            <p>Click or drag a CSV file here</p>
          </div>
        </div>

        <div className="recipient-summary">
          <div>
            <strong>{emails.length}</strong>
            <span>Valid recipients</span>
          </div>

          <div>
            <strong>{invalidCount}</strong>
            <span>Invalid rows</span>
          </div>

          <div>
            <strong>{duplicateCount}</strong>
            <span>Duplicates</span>
          </div>
        </div>

        {message && <p className="status-message">{message}</p>}

        <div className="editor-actions">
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
            {sending ? "Creating..." : "➤ Create Campaign"}
          </button>
        </div>

        <p className="demo-note">
          Only send to recipients who have explicitly opted in.
        </p>
      </div>
    </>
  );
};

export default CreateCampaign;