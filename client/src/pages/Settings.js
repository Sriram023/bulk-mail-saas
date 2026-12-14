import React, { useEffect, useState } from "react";

const defaultNotifications = {
  general: true,
  campaigns: true,
  weekly: false,
};

function Settings({ selectedPlan }) {
  const [notifications, setNotifications] = useState(() => {
    try {
      const saved = localStorage.getItem("bulkmail_notifications");
      return saved
        ? { ...defaultNotifications, ...JSON.parse(saved) }
        : defaultNotifications;
    } catch {
      return defaultNotifications;
    }
  });

  useEffect(() => {
    localStorage.setItem(
      "bulkmail_notifications",
      JSON.stringify(notifications)
    );
  }, [notifications]);

  const updateNotification = (key) => {
    setNotifications((previous) => ({
      ...previous,
      [key]: !previous[key],
    }));
  };

  const notificationItems = [
    {
      key: "general",
      title: "General Notifications",
      description: "Receive important updates about your BulkMail account.",
      icon: "◈",
    },
    {
      key: "campaigns",
      title: "Campaign Alerts",
      description: "Get notified about campaign activity and delivery.",
      icon: "✉",
    },
    {
      key: "weekly",
      title: "Weekly Reports",
      description: "Receive weekly summaries of your email performance.",
      icon: "▥",
    },
  ];

  const cardStyle = {
    background: "var(--surface)",
    border: "1px solid var(--border)",
    borderRadius: "14px",
    padding: "24px",
    marginBottom: "22px",
  };

  const sectionTitle = {
    color: "var(--heading)",
    fontSize: "17px",
    fontWeight: 700,
    margin: 0,
  };

  const sectionDescription = {
    color: "var(--muted)",
    fontSize: "13px",
    marginTop: "7px",
    lineHeight: 1.6,
  };

  const infoBox = {
    background: "var(--surface-muted)",
    border: "1px solid var(--border)",
    borderRadius: "10px",
    padding: "16px",
    minWidth: 0,
  };

  return (
    <div style={{ paddingBottom: "30px", color: "var(--text)" }}>
      <style>
        {`
          .settings-grid {
            display: grid;
            grid-template-columns: repeat(3, minmax(0, 1fr));
            gap: 16px;
          }

          .settings-info-label {
            display: block;
            font-size: 12px;
            color: var(--muted);
            margin-bottom: 9px;
          }

          .settings-info-value {
            display: block;
            font-size: 14px;
            font-weight: 650;
            color: var(--heading);
            overflow-wrap: anywhere;
          }

          .settings-notification-row {
            display: flex;
            justify-content: space-between;
            align-items: center;
            gap: 20px;
            padding: 19px 0;
            border-bottom: 1px solid var(--border);
          }

          .settings-notification-row:last-child {
            border-bottom: none;
          }

          .settings-toggle {
            position: relative;
            width: 44px;
            height: 24px;
            flex-shrink: 0;
          }

          .settings-toggle input {
            opacity: 0;
            width: 0;
            height: 0;
          }

          .settings-toggle-track {
            position: absolute;
            inset: 0;
            border-radius: 30px;
            background: var(--border);
            cursor: pointer;
            transition: 0.2s;
          }

          .settings-toggle-track::before {
            content: "";
            position: absolute;
            width: 18px;
            height: 18px;
            left: 3px;
            top: 3px;
            background: white;
            border-radius: 50%;
            transition: 0.2s;
          }

          .settings-toggle input:checked + .settings-toggle-track {
            background: var(--accent);
          }

          .settings-toggle input:checked + .settings-toggle-track::before {
            transform: translateX(20px);
          }

          .settings-toggle input:focus-visible + .settings-toggle-track {
            outline: 2px solid var(--accent);
            outline-offset: 3px;
          }

          .settings-feature-row {
            display: flex;
            justify-content: space-between;
            align-items: center;
            gap: 15px;
            padding: 16px 0;
            border-bottom: 1px solid var(--border);
          }

          .settings-feature-row:last-child {
            border-bottom: none;
            padding-bottom: 0;
          }

          .settings-status {
            display: inline-flex;
            align-items: center;
            gap: 6px;
            padding: 6px 10px;
            border-radius: 20px;
            font-size: 11px;
            font-weight: 700;
            white-space: nowrap;
          }

          .settings-status.active {
            background: rgba(22, 163, 74, 0.12);
            color: #16a34a;
          }

          .settings-status.coming {
            background: rgba(148, 163, 184, 0.15);
            color: var(--muted);
          }

          @media (max-width: 850px) {
            .settings-grid {
              grid-template-columns: repeat(2, minmax(0, 1fr));
            }
          }

          @media (max-width: 560px) {
            .settings-grid {
              grid-template-columns: 1fr;
            }

            .settings-card {
              padding: 18px !important;
            }

            .settings-notification-row {
              gap: 12px;
            }
          }
        `}
      </style>

      {/* PAGE HEADER */}
      <div style={{ marginBottom: "28px" }}>
        <p className="eyebrow">PREFERENCES / SETTINGS</p>

        <h1
          style={{
            color: "var(--heading)",
            fontSize: "27px",
            fontWeight: 750,
            margin: "0 0 8px",
          }}
        >
          Settings
        </h1>

        <p style={sectionDescription}>
          Manage your account, notifications and application preferences.
        </p>
      </div>

      {/* ACCOUNT OVERVIEW */}
      <section className="settings-card" style={cardStyle}>
        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: "13px",
            marginBottom: "23px",
          }}
        >
          <div
            style={{
              width: "42px",
              height: "42px",
              borderRadius: "11px",
              display: "grid",
              placeItems: "center",
              background: "rgba(82, 105, 232, 0.13)",
              color: "var(--accent)",
              fontSize: "20px",
            }}
          >
            ◉
          </div>

          <div>
            <h2 style={sectionTitle}>Account Overview</h2>
            <p style={sectionDescription}>
              Your account information and workspace details.
            </p>
          </div>
        </div>

        <div className="settings-grid">
          <div style={infoBox}>
            <span className="settings-info-label">ACCOUNT NAME</span>
            <span className="settings-info-value">Sriram</span>
          </div>

          <div style={infoBox}>
            <span className="settings-info-label">ACCOUNT ROLE</span>
            <span className="settings-info-value">Administrator</span>
          </div>

          <div style={infoBox}>
            <span className="settings-info-label">WORKSPACE</span>
            <span className="settings-info-value">My Workspace</span>
          </div>
        </div>
      </section>

      {/* SUBSCRIPTION OVERVIEW */}
      <section className="settings-card" style={cardStyle}>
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
            <h2 style={sectionTitle}>Your Subscription</h2>
            <p style={sectionDescription}>
              Manage your current BulkMail plan.
            </p>
          </div>

          <span className="settings-status active">
            ● {selectedPlan || "Free"} Plan
          </span>
        </div>

        <div
          style={{
            marginTop: "22px",
            padding: "20px",
            borderRadius: "11px",
            border: "1px solid var(--border)",
            background: "var(--surface-muted)",
          }}
        >
          <div
            style={{
              fontSize: "12px",
              color: "var(--muted)",
              marginBottom: "8px",
            }}
          >
            CURRENT PLAN
          </div>

          <h3
  style={{
    fontSize: "23px",
    color: "var(--heading)",
    margin: "0 0 7px",
  }}
>
  {selectedPlan || "Free"}
</h3>

<p style={sectionDescription}>
  You're currently using the BulkMail {selectedPlan || "Free"} Plan.
</p>
        </div>
      </section>

      {/* NOTIFICATIONS */}
      <section className="settings-card" style={cardStyle}>
        <div style={{ marginBottom: "10px" }}>
          <h2 style={sectionTitle}>Notification Preferences</h2>
          <p style={sectionDescription}>
            Choose which notifications you want to receive.
          </p>
        </div>

        {notificationItems.map((item) => (
          <div className="settings-notification-row" key={item.key}>
            <div
              style={{
                display: "flex",
                alignItems: "flex-start",
                gap: "13px",
                minWidth: 0,
              }}
            >
              <div
                style={{
                  width: "37px",
                  height: "37px",
                  flexShrink: 0,
                  display: "grid",
                  placeItems: "center",
                  borderRadius: "9px",
                  background: "var(--surface-muted)",
                  color: "var(--accent)",
                  fontSize: "17px",
                }}
              >
                {item.icon}
              </div>

              <div>
                <h3
                  style={{
                    color: "var(--heading)",
                    fontSize: "14px",
                    fontWeight: 650,
                    margin: "0 0 5px",
                  }}
                >
                  {item.title}
                </h3>

                <p
                  style={{
                    color: "var(--muted)",
                    fontSize: "12px",
                    lineHeight: 1.6,
                    margin: 0,
                  }}
                >
                  {item.description}
                </p>
              </div>
            </div>

            <label
              className="settings-toggle"
              aria-label={item.title}
            >
              <input
                type="checkbox"
                checked={notifications[item.key]}
                onChange={() => updateNotification(item.key)}
              />

              <span className="settings-toggle-track" />
            </label>
          </div>
        ))}

        <p
          style={{
            color: "var(--muted)",
            fontSize: "11px",
            margin: "14px 0 0",
            lineHeight: 1.6,
          }}
        >
          Your notification preferences are saved in this browser.
          Actual email and push notifications depend on backend support.
        </p>
      </section>

      {/* APPLICATION INFORMATION */}
      <section className="settings-card" style={cardStyle}>
        <div style={{ marginBottom: "12px" }}>
          <h2 style={sectionTitle}>Application Information</h2>
          <p style={sectionDescription}>
            Details about your BulkMail platform and available features.
          </p>
        </div>

        <div className="settings-feature-row">
          <div>
            <h3
              style={{
                color: "var(--heading)",
                fontSize: "14px",
                margin: "0 0 5px",
              }}
            >
              BulkMail Platform
            </h3>

            <p style={{ ...sectionDescription, margin: 0 }}>
              Email marketing and campaign management.
            </p>
          </div>

          <span className="settings-status active">
            ● Active
          </span>
        </div>

        <div className="settings-feature-row">
          <div>
            <h3
              style={{
                color: "var(--heading)",
                fontSize: "14px",
                margin: "0 0 5px",
              }}
            >
              Email Campaigns
            </h3>

            <p style={{ ...sectionDescription, margin: 0 }}>
              Create and manage email campaigns.
            </p>
          </div>

          <span className="settings-status active">
            ● Available
          </span>
        </div>

        <div className="settings-feature-row">
          <div>
            <h3
              style={{
                color: "var(--heading)",
                fontSize: "14px",
                margin: "0 0 5px",
              }}
            >
              Automation
            </h3>

            <p style={{ ...sectionDescription, margin: 0 }}>
              Automated email workflows.
            </p>
          </div>

          <span className="settings-status active">
            ● Available
          </span>
        </div>
      </section>

      {/* FOOTER */}
      <div
        style={{
          textAlign: "center",
          padding: "10px 0",
          color: "var(--muted)",
          fontSize: "11px",
        }}
      >
        BulkMail · Email Marketing Platform · © 2026
      </div>
    </div>
  );
}

export default Settings;