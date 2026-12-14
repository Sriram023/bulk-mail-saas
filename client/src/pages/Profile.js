import React, { useState } from "react";

function Profile({ selectedPlan, navigate }) {
  const [name, setName] = useState(
    () => localStorage.getItem("bulkmail_profile_name") || "Sriram"
  );

  const [editing, setEditing] = useState(false);
  const [savedName, setSavedName] = useState(name);

  const saveProfile = () => {
    const cleanedName = name.trim();

    if (!cleanedName) return;

    localStorage.setItem("bulkmail_profile_name", cleanedName);
    setName(cleanedName);
    setSavedName(cleanedName);
    setEditing(false);
  };

  const initials = savedName
    .split(" ")
    .filter(Boolean)
    .map((part) => part[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();

  const cardStyle = {
    background: "var(--surface)",
    border: "1px solid var(--border)",
    borderRadius: "15px",
    padding: "24px",
    marginBottom: "22px",
  };

  const labelStyle = {
    color: "var(--muted)",
    fontSize: "11px",
    fontWeight: 700,
    marginBottom: "8px",
    display: "block",
  };

  const valueStyle = {
    color: "var(--heading)",
    fontSize: "14px",
    fontWeight: 650,
  };

  const actionButton = {
    padding: "11px 17px",
    borderRadius: "9px",
    border: "1px solid var(--border)",
    background: "var(--surface-muted)",
    color: "var(--text)",
    fontWeight: 650,
    fontSize: "12px",
    cursor: "pointer",
  };

  return (
    <div style={{ paddingBottom: "35px" }}>
      <div style={{ marginBottom: "28px" }}>
        <p className="eyebrow">ACCOUNT / PROFILE</p>

        <h1
          style={{
            color: "var(--heading)",
            fontSize: "27px",
            fontWeight: 750,
            margin: "0 0 8px",
          }}
        >
          My Profile
        </h1>

        <p style={{ color: "var(--muted)", fontSize: "13px" }}>
          View and manage your BulkMail account information.
        </p>
      </div>

      {/* PROFILE HEADER */}
      <section style={cardStyle}>
        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: "20px",
            flexWrap: "wrap",
          }}
        >
          <div
            style={{
              width: "82px",
              height: "82px",
              borderRadius: "22px",
              display: "grid",
              placeItems: "center",
              background: "var(--accent)",
              color: "#fff",
              fontSize: "27px",
              fontWeight: 800,
            }}
          >
            {initials || "SR"}
          </div>

          <div style={{ flex: 1 }}>
            <h2
              style={{
                color: "var(--heading)",
                fontSize: "21px",
                margin: "0 0 6px",
              }}
            >
              {savedName}
            </h2>

            <p
              style={{
                color: "var(--muted)",
                fontSize: "13px",
                margin: "0 0 9px",
              }}
            >
              Administrator · My Workspace
            </p>

            <span
              style={{
                display: "inline-block",
                background: "rgba(22,163,74,0.12)",
                color: "#16a34a",
                padding: "5px 11px",
                borderRadius: "20px",
                fontSize: "10px",
                fontWeight: 750,
              }}
            >
              ● Active Account
            </span>
          </div>

          <button
            style={{
              ...actionButton,
              background: "var(--accent)",
              color: "#fff",
              border: "none",
            }}
            onClick={() => setEditing(!editing)}
          >
            {editing ? "Cancel Editing" : "Edit Profile"}
          </button>
        </div>

        {editing && (
          <div
            style={{
              marginTop: "25px",
              paddingTop: "22px",
              borderTop: "1px solid var(--border)",
            }}
          >
            <label style={labelStyle}>DISPLAY NAME</label>

            <input
              type="text"
              value={name}
              onChange={(event) => setName(event.target.value)}
              maxLength={50}
              style={{
                width: "100%",
                maxWidth: "400px",
                padding: "12px",
                border: "1px solid var(--border)",
                borderRadius: "9px",
                background: "var(--surface-muted)",
                color: "var(--text)",
                outlineColor: "var(--accent)",
              }}
            />

            <div style={{ marginTop: "15px" }}>
              <button
                onClick={saveProfile}
                style={{
                  ...actionButton,
                  background: "var(--accent)",
                  color: "#fff",
                  border: "none",
                }}
              >
                Save Changes
              </button>
            </div>
          </div>
        )}
      </section>

      {/* PERSONAL INFORMATION */}
      <section style={cardStyle}>
        <h2
          style={{
            color: "var(--heading)",
            fontSize: "17px",
            margin: "0 0 22px",
          }}
        >
          Personal Information
        </h2>

        <div
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(auto-fit, minmax(180px, 1fr))",
            gap: "22px",
          }}
        >
          <div>
            <span style={labelStyle}>FULL NAME</span>
            <span style={valueStyle}>{savedName}</span>
          </div>

          <div>
            <span style={labelStyle}>ACCOUNT ROLE</span>
            <span style={valueStyle}>Administrator</span>
          </div>

          <div>
            <span style={labelStyle}>WORKSPACE</span>
            <span style={valueStyle}>My Workspace</span>
          </div>

          <div>
            <span style={labelStyle}>ACCOUNT STATUS</span>
            <span style={{ ...valueStyle, color: "#16a34a" }}>
              Active
            </span>
          </div>
        </div>
      </section>

      {/* SUBSCRIPTION */}
      <section style={cardStyle}>
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            gap: "15px",
            flexWrap: "wrap",
          }}
        >
          <div>
            <h2
              style={{
                color: "var(--heading)",
                fontSize: "17px",
                margin: "0 0 8px",
              }}
            >
              Subscription
            </h2>

            <p style={{ color: "var(--muted)", fontSize: "12px" }}>
              Your currently selected BulkMail plan.
            </p>
          </div>

          <span
            style={{
              padding: "8px 14px",
              borderRadius: "20px",
              background: "rgba(82,105,232,0.12)",
              color: "var(--accent)",
              fontSize: "12px",
              fontWeight: 750,
            }}
          >
            {selectedPlan || "Free"} Plan
          </span>
        </div>

        <button
          style={{ ...actionButton, marginTop: "12px" }}
          onClick={() => navigate("Plans")}
        >
          View Plans →
        </button>
      </section>

      {/* ACCOUNT ACTIONS */}
      <section style={cardStyle}>
        <h2
          style={{
            color: "var(--heading)",
            fontSize: "17px",
            margin: "0 0 18px",
          }}
        >
          Account Actions
        </h2>

        <div
          style={{
            display: "flex",
            gap: "12px",
            flexWrap: "wrap",
          }}
        >
          <button
            style={actionButton}
            onClick={() => navigate("Settings")}
          >
            ⚙ Account Settings
          </button>

          <button
            style={actionButton}
            onClick={() => navigate("Plans")}
          >
            ✦ Manage Subscription
          </button>
        </div>
      </section>

      <p
        style={{
          textAlign: "center",
          color: "var(--muted)",
          fontSize: "11px",
        }}
      >
        BulkMail · Account Profile · 2026
      </p>
    </div>
  );
}

export default Profile;