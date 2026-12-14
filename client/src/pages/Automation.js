import React, { useState, useEffect, useCallback } from "react";
import API from "../api/axios";

function Automation({ navigate }) {
  const [automations, setAutomations] = useState([]);
  const [logs, setLogs] = useState([]);

  const [loading, setLoading] = useState(true);
  const [logsLoading, setLogsLoading] = useState(false);
  const [saving, setSaving] = useState(false);

  const [activeTab, setActiveTab] = useState("automations");
  const [showForm, setShowForm] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const initialForm = {
    name: "",
    type: "Welcome Email",
    subject: "",
    message: "",
    delayDays: 3,
    scheduledAt: "",
  };

  const [form, setForm] = useState(initialForm);

  const automationTypes = [
    {
      name: "Welcome Email",
      icon: "✉",
      description: "Welcome new subscribers automatically.",
      trigger: "Contact Created",
    },
    {
      name: "Follow-up Email",
      icon: "◷",
      description: "Send emails after a specified delay.",
      trigger: "After Delay",
    },
    {
      name: "Birthday Email",
      icon: "🎂",
      description: "Send birthday greetings automatically.",
      trigger: "Birthday",
    },
    {
      name: "Scheduled Workflow",
      icon: "▦",
      description: "Send emails at a scheduled date and time.",
      trigger: "Scheduled",
    },
  ];

  const selectedType = automationTypes.find(
    (item) => item.name === form.type
  );

  // ==========================================
  // LOAD AUTOMATIONS
  // ==========================================

  const fetchAutomations = useCallback(async () => {
    try {
      setError("");

      const response = await API.get("/api/automations");

      const data = response.data;

      setAutomations(
        Array.isArray(data)
          ? data
          : data.automations || data.data || []
      );
    } catch (err) {
      console.error("Automation loading error:", err);

      setError(
        err.response?.data?.message ||
          "Unable to load automations. Please refresh."
      );
    } finally {
      setLoading(false);
    }
  }, []);

  // ==========================================
  // LOAD EXECUTION LOGS
  // ==========================================

  const fetchLogs = useCallback(async () => {
    try {
      setLogsLoading(true);

      const response = await API.get(
        "/api/automations/logs?page=1&limit=50"
      );

      const data = response.data;

      setLogs(
        Array.isArray(data)
          ? data
          : data.logs || data.data || []
      );
    } catch (err) {
      console.error("Automation logs error:", err);

      setError(
        err.response?.data?.message ||
          "Unable to load execution history."
      );
    } finally {
      setLogsLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchAutomations();
    fetchLogs();
  }, [fetchAutomations, fetchLogs]);

  // ==========================================
  // FORM HANDLING
  // ==========================================

  const handleInputChange = (e) => {
    const { name, value } = e.target;

    setForm((previous) => ({
      ...previous,
      [name]: value,
    }));
  };

  const closeForm = () => {
    setShowForm(false);
    setForm(initialForm);
    setError("");
  };

  // ==========================================
  // CREATE AUTOMATION
  // ==========================================

  const createAutomation = async (e) => {
    e.preventDefault();

    setError("");
    setSuccess("");

    if (!form.name.trim()) {
      setError("Please enter an automation name.");
      return;
    }

    if (!form.subject.trim()) {
      setError("Please enter an email subject.");
      return;
    }

    if (!form.message.trim()) {
      setError("Please enter your email message.");
      return;
    }

    const payload = {
      name: form.name.trim(),
      type: form.type,
      subject: form.subject.trim(),
      message: form.message.trim(),
      trigger: selectedType.trigger,
    };

    if (form.type === "Follow-up Email") {
      const delay = Number(form.delayDays);

      if (!Number.isInteger(delay) || delay < 0 || delay > 365) {
        setError("Delay must be between 0 and 365 days.");
        return;
      }

      payload.delayDays = delay;
    }

    if (form.type === "Scheduled Workflow") {
      if (!form.scheduledAt) {
        setError("Please select a scheduled date and time.");
        return;
      }

      const scheduledDate = new Date(form.scheduledAt);

      if (
        Number.isNaN(scheduledDate.getTime()) ||
        scheduledDate <= new Date()
      ) {
        setError("Scheduled date must be in the future.");
        return;
      }

      payload.scheduledAt = scheduledDate.toISOString();
    }

    try {
      setSaving(true);

      await API.post("/api/automations", payload);

      setSuccess("Automation created successfully.");

      closeForm();

      await fetchAutomations();
    } catch (err) {
      console.error("Create automation error:", err);

      setError(
        err.response?.data?.message ||
          "Unable to create automation."
      );
    } finally {
      setSaving(false);
    }
  };

  // ==========================================
  // TOGGLE AUTOMATION
  // ==========================================

  const toggleAutomation = async (automation) => {
    setError("");
    setSuccess("");

    try {
      await API.patch(
        `/api/automations/${automation._id}/toggle`,
        {
          isActive: !automation.isActive,
        }
      );

      setSuccess("Automation status updated.");

      await fetchAutomations();
    } catch (err) {
      console.error("Toggle automation error:", err);

      setError(
        err.response?.data?.message ||
          "Unable to update automation status."
      );
    }
  };

  // ==========================================
  // DELETE AUTOMATION
  // ==========================================

  const deleteAutomation = async (id) => {
    const confirmed = window.confirm(
      "Are you sure you want to delete this automation? Its execution history will be preserved."
    );

    if (!confirmed) return;

    setError("");
    setSuccess("");

    try {
      await API.delete(`/api/automations/${id}`);

      setSuccess("Automation deleted successfully.");

      await fetchAutomations();
    } catch (err) {
      console.error("Delete automation error:", err);

      setError(
        err.response?.data?.message ||
          "Unable to delete automation."
      );
    }
  };

  // ==========================================
  // HELPERS
  // ==========================================

  const formatDate = (date) => {
    if (!date) return "—";

    const parsed = new Date(date);

    if (Number.isNaN(parsed.getTime())) return "—";

    return parsed.toLocaleString("en-IN", {
      dateStyle: "medium",
      timeStyle: "short",
    });
  };

  const getStatusColor = (status) => {
    const colors = {
      Sent: "#22c55e",
      Failed: "#ef4444",
      Processing: "#3b82f6",
      Skipped: "#94a3b8",
    };

    return colors[status] || "#94a3b8";
  };

  const activeCount = automations.filter(
    (item) => item.isActive
  ).length;

  const pausedCount = automations.length - activeCount;

  const totalExecutions = automations.reduce(
    (total, item) => total + (item.totalExecutions || 0),
    0
  );

  const successfulExecutions = automations.reduce(
    (total, item) =>
      total + (item.successfulExecutions || 0),
    0
  );

  // ==========================================
  // THEME-AWARE STYLES
  // ==========================================

  const styles = {
    page: {
      padding: "4px 0 30px",
      color: "var(--text)",
      width: "100%",
      boxSizing: "border-box",
    },

    header: {
      display: "flex",
      justifyContent: "space-between",
      alignItems: "center",
      flexWrap: "wrap",
      gap: "15px",
      marginBottom: "25px",
    },

    eyebrow: {
      fontSize: "11px",
      fontWeight: "700",
      letterSpacing: "1.4px",
      color: "var(--muted)",
      marginBottom: "9px",
    },

    title: {
      fontSize: "27px",
      fontWeight: "750",
      margin: 0,
      color: "var(--heading)",
    },

    description: {
      color: "var(--muted)",
      fontSize: "14px",
      marginTop: "8px",
    },

    button: {
      background: "var(--accent)",
      color: "#ffffff",
      border: "none",
      borderRadius: "8px",
      padding: "12px 18px",
      fontSize: "13px",
      fontWeight: "600",
      cursor: "pointer",
    },

    secondaryButton: {
      background: "var(--surface-muted)",
      color: "var(--text)",
      border: "1px solid var(--border)",
      borderRadius: "8px",
      padding: "11px 16px",
      fontSize: "13px",
      fontWeight: "600",
      cursor: "pointer",
    },

    card: {
      background: "var(--surface)",
      color: "var(--text)",
      border: "1px solid var(--border)",
      borderRadius: "12px",
      padding: "20px",
      boxShadow: "var(--shadow)",
      minWidth: 0,
    },

    statsGrid: {
      display: "grid",
      gridTemplateColumns: "repeat(auto-fit, minmax(180px, 1fr))",
      gap: "16px",
      marginBottom: "25px",
    },

    statLabel: {
      color: "var(--muted)",
      fontSize: "13px",
      marginBottom: "12px",
    },

    statNumber: {
      fontSize: "27px",
      fontWeight: "750",
      margin: 0,
      color: "var(--heading)",
    },

    tabs: {
      display: "flex",
      gap: "25px",
      borderBottom: "1px solid var(--border)",
      marginBottom: "20px",
      overflowX: "auto",
    },

    tab: (active) => ({
      padding: "12px 3px",
      border: "none",
      borderBottom: active
        ? "2px solid var(--accent)"
        : "2px solid transparent",
      background: "transparent",
      color: active ? "var(--accent)" : "var(--muted)",
      fontSize: "13px",
      fontWeight: "650",
      cursor: "pointer",
      whiteSpace: "nowrap",
    }),

    input: {
      width: "100%",
      padding: "12px",
      border: "1px solid var(--border)",
      borderRadius: "7px",
      fontSize: "13px",
      outline: "none",
      boxSizing: "border-box",
      color: "var(--text)",
      background: "var(--surface-muted)",
    },

    label: {
      display: "block",
      fontSize: "13px",
      fontWeight: "650",
      marginBottom: "8px",
      color: "var(--heading)",
    },

    formGroup: {
      marginBottom: "18px",
    },

    badge: (active) => ({
      display: "inline-block",
      padding: "5px 9px",
      borderRadius: "20px",
      fontSize: "11px",
      fontWeight: "650",
      background: active
        ? "rgba(34,197,94,0.13)"
        : "var(--surface-muted)",
      color: active ? "#22c55e" : "var(--muted)",
      border: "1px solid var(--border)",
    }),

    alert: (isError) => ({
      padding: "12px 15px",
      borderRadius: "8px",
      marginBottom: "18px",
      fontSize: "13px",
      background: isError
        ? "rgba(239,68,68,0.10)"
        : "rgba(34,197,94,0.10)",
      color: isError ? "#ef4444" : "#22c55e",
      border: `1px solid ${
        isError
          ? "rgba(239,68,68,0.25)"
          : "rgba(34,197,94,0.25)"
      }`,
    }),

    tableWrapper: {
      overflowX: "auto",
      width: "100%",
    },

    table: {
      width: "100%",
      borderCollapse: "collapse",
      minWidth: "700px",
    },

    th: {
      textAlign: "left",
      padding: "14px 12px",
      color: "var(--muted)",
      background: "var(--surface-muted)",
      fontSize: "11px",
      letterSpacing: "0.5px",
      borderBottom: "1px solid var(--border)",
      whiteSpace: "nowrap",
    },

    td: {
      padding: "15px 12px",
      fontSize: "13px",
      borderBottom: "1px solid var(--border)",
      color: "var(--text)",
    },
  };

  // ==========================================
  // LOADING SCREEN
  // ==========================================

  if (loading) {
    return (
      <div
        style={{
          ...styles.page,
          padding: "50px 20px",
          textAlign: "center",
        }}
      >
        <h3 style={{ color: "var(--heading)" }}>
          Loading automations...
        </h3>

        <p style={{ color: "var(--muted)", fontSize: "13px" }}>
          Connecting to your BulkMail workspace.
        </p>
      </div>
    );
  }

  // ==========================================
  // MAIN DASHBOARD
  // ==========================================

  return (
    <div style={styles.page}>
      {/* HEADER */}

      <div style={styles.header}>
        <div>
          <p style={styles.eyebrow}>
            INSIGHTS / AUTOMATION
          </p>

          <h1 style={styles.title}>
            Email Automation
          </h1>

          <p style={styles.description}>
            Manage automated email workflows for your audience.
          </p>
        </div>

        <button
          style={styles.button}
          onClick={() => {
            setError("");
            setSuccess("");
            setShowForm(true);
          }}
        >
          + Create Automation
        </button>
      </div>

      {/* ALERTS */}

      {error && (
        <div style={styles.alert(true)}>
          {error}
        </div>
      )}

      {success && (
        <div style={styles.alert(false)}>
          {success}
        </div>
      )}

      {/* STATISTICS */}

      <div style={styles.statsGrid}>
        <div style={styles.card}>
          <p style={styles.statLabel}>
            Total Automations
          </p>

          <h2 style={styles.statNumber}>
            {automations.length}
          </h2>
        </div>

        <div style={styles.card}>
          <p style={styles.statLabel}>
            Active Automations
          </p>

          <h2
            style={{
              ...styles.statNumber,
              color: "#22c55e",
            }}
          >
            {activeCount}
          </h2>
        </div>

        <div style={styles.card}>
          <p style={styles.statLabel}>
            Paused Automations
          </p>

          <h2 style={styles.statNumber}>
            {pausedCount}
          </h2>
        </div>

        <div style={styles.card}>
          <p style={styles.statLabel}>
            Total Executions
          </p>

          <h2 style={styles.statNumber}>
            {totalExecutions}
          </h2>
        </div>

        <div style={styles.card}>
          <p style={styles.statLabel}>
            Successful Executions
          </p>

          <h2
            style={{
              ...styles.statNumber,
              color: "#22c55e",
            }}
          >
            {successfulExecutions}
          </h2>
        </div>
      </div>

      {/* TABS */}

      <div style={styles.tabs}>
        <button
          style={styles.tab(activeTab === "automations")}
          onClick={() => setActiveTab("automations")}
        >
          My Automations ({automations.length})
        </button>

        <button
          style={styles.tab(activeTab === "logs")}
          onClick={() => setActiveTab("logs")}
        >
          Execution History
        </button>
      </div>

      {/* AUTOMATIONS TAB */}

      {activeTab === "automations" && (
        <div style={styles.card}>
          <div
            style={{
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
              marginBottom: "20px",
              gap: "10px",
              flexWrap: "wrap",
            }}
          >
            <div>
              <h3
                style={{
                  margin: 0,
                  fontSize: "17px",
                  color: "var(--heading)",
                }}
              >
                Your Workflows
              </h3>

              <p
                style={{
                  ...styles.description,
                  marginBottom: 0,
                }}
              >
                Create and manage your automated email campaigns.
              </p>
            </div>

            <button
              style={styles.secondaryButton}
              onClick={fetchAutomations}
            >
              ↻ Refresh
            </button>
          </div>

          {automations.length === 0 ? (
            <div
              style={{
                textAlign: "center",
                padding: "55px 15px",
              }}
            >
              <div
                style={{
                  fontSize: "42px",
                  marginBottom: "15px",
                }}
              >
                ⚡
              </div>

              <h3
                style={{
                  fontSize: "18px",
                  color: "var(--heading)",
                }}
              >
                No automations yet
              </h3>

              <p
                style={{
                  color: "var(--muted)",
                  fontSize: "13px",
                }}
              >
                Create your first automated email workflow.
              </p>

              <button
                style={{
                  ...styles.button,
                  marginTop: "12px",
                }}
                onClick={() => setShowForm(true)}
              >
                Create Your First Automation
              </button>
            </div>
          ) : (
            <div style={styles.tableWrapper}>
              <table style={styles.table}>
                <thead>
                  <tr>
                    <th style={styles.th}>AUTOMATION</th>
                    <th style={styles.th}>TYPE</th>
                    <th style={styles.th}>STATUS</th>
                    <th style={styles.th}>EXECUTIONS</th>
                    <th style={styles.th}>CREATED</th>
                    <th style={styles.th}>ACTIONS</th>
                  </tr>
                </thead>

                <tbody>
                  {automations.map((automation) => (
                    <tr key={automation._id}>
                      <td style={styles.td}>
                        <strong
                          style={{
                            color: "var(--heading)",
                          }}
                        >
                          {automation.name}
                        </strong>

                        <div
                          style={{
                            fontSize: "11px",
                            color: "var(--muted)",
                            marginTop: "5px",
                          }}
                        >
                          {automation.subject}
                        </div>
                      </td>

                      <td style={styles.td}>
                        {automation.type}
                      </td>

                      <td style={styles.td}>
                        <span style={styles.badge(automation.isActive)}>
                          {automation.isActive ? "Active" : "Paused"}
                        </span>
                      </td>

                      <td style={styles.td}>
                        {automation.totalExecutions || 0}
                      </td>

                      <td style={styles.td}>
                        {formatDate(automation.createdAt)}
                      </td>

                      <td style={styles.td}>
                        <div
                          style={{
                            display: "flex",
                            gap: "7px",
                          }}
                        >
                          <button
                            style={{
                              ...styles.secondaryButton,
                              padding: "7px 10px",
                              color: automation.isActive
                                ? "#d97706"
                                : "#22c55e",
                            }}
                            onClick={() =>
                              toggleAutomation(automation)
                            }
                          >
                            {automation.isActive
                              ? "Pause"
                              : "Activate"}
                          </button>

                          <button
                            style={{
                              ...styles.secondaryButton,
                              padding: "7px 10px",
                              color: "#ef4444",
                            }}
                            onClick={() =>
                              deleteAutomation(automation._id)
                            }
                          >
                            Delete
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* EXECUTION HISTORY TAB */}

      {activeTab === "logs" && (
        <div style={styles.card}>
          <div
            style={{
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
              marginBottom: "20px",
            }}
          >
            <div>
              <h3
                style={{
                  margin: 0,
                  fontSize: "17px",
                  color: "var(--heading)",
                }}
              >
                Execution History
              </h3>

              <p
                style={{
                  ...styles.description,
                  marginBottom: 0,
                }}
              >
                Track your automation email delivery.
              </p>
            </div>

            <button
              style={styles.secondaryButton}
              onClick={fetchLogs}
            >
              ↻ Refresh
            </button>
          </div>

          {logsLoading ? (
            <p
              style={{
                padding: "25px",
                textAlign: "center",
                color: "var(--muted)",
              }}
            >
              Loading execution history...
            </p>
          ) : logs.length === 0 ? (
            <div
              style={{
                padding: "50px 15px",
                textAlign: "center",
              }}
            >
              <div style={{ fontSize: "38px" }}>
                ◷
              </div>

              <h3 style={{ color: "var(--heading)" }}>
                No execution history
              </h3>

              <p
                style={{
                  color: "var(--muted)",
                  fontSize: "13px",
                }}
              >
                Automation execution records will appear here.
              </p>
            </div>
          ) : (
            <div style={styles.tableWrapper}>
              <table style={styles.table}>
                <thead>
                  <tr>
                    <th style={styles.th}>EMAIL</th>
                    <th style={styles.th}>SUBJECT</th>
                    <th style={styles.th}>TRIGGER</th>
                    <th style={styles.th}>STATUS</th>
                    <th style={styles.th}>ATTEMPTS</th>
                    <th style={styles.th}>EXECUTED AT</th>
                  </tr>
                </thead>

                <tbody>
                  {logs.map((log) => (
                    <tr key={log._id}>
                      <td style={styles.td}>
                        {log.email}
                      </td>

                      <td style={styles.td}>
                        {log.subject}
                      </td>

                      <td style={styles.td}>
                        {log.trigger}
                      </td>

                      <td style={styles.td}>
                        <span
                          style={{
                            fontWeight: "700",
                            fontSize: "12px",
                            color: getStatusColor(log.status),
                          }}
                        >
                          {log.status}
                        </span>
                      </td>

                      <td style={styles.td}>
                        {log.attempts || 1} / 3
                      </td>

                      <td style={styles.td}>
                        {formatDate(log.executedAt)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* CREATE AUTOMATION MODAL */}

      {showForm && (
        <div
          onClick={(e) => {
            if (e.target === e.currentTarget) closeForm();
          }}
          style={{
            position: "fixed",
            inset: 0,
            background: "rgba(15,23,42,0.65)",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            padding: "20px",
            zIndex: 9999,
            overflowY: "auto",
          }}
        >
          <div
            style={{
              background: "var(--surface)",
              color: "var(--text)",
              width: "100%",
              maxWidth: "560px",
              border: "1px solid var(--border)",
              borderRadius: "14px",
              padding: "27px",
              maxHeight: "90vh",
              overflowY: "auto",
              boxShadow: "0 20px 60px rgba(0,0,0,0.25)",
            }}
          >
            <div
              style={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                marginBottom: "23px",
              }}
            >
              <div>
                <h2
                  style={{
                    fontSize: "21px",
                    margin: 0,
                    color: "var(--heading)",
                  }}
                >
                  Create Automation
                </h2>

                <p
                  style={{
                    color: "var(--muted)",
                    fontSize: "12px",
                  }}
                >
                  Configure your automated email workflow.
                </p>
              </div>

              <button
                onClick={closeForm}
                style={{
                  border: "1px solid var(--border)",
                  background: "var(--surface-muted)",
                  color: "var(--text)",
                  width: "32px",
                  height: "32px",
                  borderRadius: "50%",
                  cursor: "pointer",
                  fontSize: "18px",
                }}
              >
                ×
              </button>
            </div>

            {error && (
              <div style={styles.alert(true)}>
                {error}
              </div>
            )}

            <form onSubmit={createAutomation}>
              <div style={styles.formGroup}>
                <label style={styles.label}>
                  Automation Name
                </label>

                <input
                  style={styles.input}
                  name="name"
                  value={form.name}
                  onChange={handleInputChange}
                  placeholder="Example: New Customer Welcome"
                  maxLength={100}
                  required
                />
              </div>

              <div style={styles.formGroup}>
                <label style={styles.label}>
                  Automation Type
                </label>

                <select
                  style={styles.input}
                  name="type"
                  value={form.type}
                  onChange={handleInputChange}
                >
                  {automationTypes.map((type) => (
                    <option key={type.name} value={type.name}>
                      {type.name}
                    </option>
                  ))}
                </select>

                <p
                  style={{
                    color: "var(--muted)",
                    fontSize: "12px",
                    marginTop: "7px",
                  }}
                >
                  {selectedType?.description}
                </p>
              </div>

              {form.type === "Follow-up Email" && (
                <div style={styles.formGroup}>
                  <label style={styles.label}>
                    Delay (Days)
                  </label>

                  <input
                    style={styles.input}
                    type="number"
                    name="delayDays"
                    min="0"
                    max="365"
                    value={form.delayDays}
                    onChange={handleInputChange}
                  />
                </div>
              )}

              {form.type === "Scheduled Workflow" && (
                <div style={styles.formGroup}>
                  <label style={styles.label}>
                    Scheduled Date & Time
                  </label>

                  <input
                    style={styles.input}
                    type="datetime-local"
                    name="scheduledAt"
                    value={form.scheduledAt}
                    onChange={handleInputChange}
                  />

                  <p
                    style={{
                      color: "var(--muted)",
                      fontSize: "11px",
                      marginTop: "6px",
                    }}
                  >
                    Select a future date and time in your local timezone.
                  </p>
                </div>
              )}

              <div style={styles.formGroup}>
                <label style={styles.label}>
                  Email Subject
                </label>

                <input
                  style={styles.input}
                  name="subject"
                  value={form.subject}
                  onChange={handleInputChange}
                  placeholder="Enter your email subject"
                  maxLength={200}
                  required
                />
              </div>

              <div style={styles.formGroup}>
                <label style={styles.label}>
                  Email Message
                </label>

                <textarea
                  style={{
                    ...styles.input,
                    minHeight: "130px",
                    resize: "vertical",
                    fontFamily: "inherit",
                  }}
                  name="message"
                  value={form.message}
                  onChange={handleInputChange}
                  placeholder="Write your automated email message..."
                  maxLength={50000}
                  required
                />
              </div>

              <div
                style={{
                  background: "rgba(234,179,8,0.10)",
                  border: "1px solid rgba(234,179,8,0.30)",
                  padding: "12px",
                  borderRadius: "8px",
                  fontSize: "12px",
                  color: "var(--text)",
                  marginBottom: "20px",
                  lineHeight: 1.6,
                }}
              >
                New automations are created in the paused state.
                Activate them when you're ready. Email delivery also
                requires your backend email-delivery setting to be enabled.
              </div>

              <div
                style={{
                  display: "flex",
                  justifyContent: "flex-end",
                  gap: "10px",
                  flexWrap: "wrap",
                }}
              >
                <button
                  type="button"
                  style={styles.secondaryButton}
                  onClick={closeForm}
                  disabled={saving}
                >
                  Cancel
                </button>

                <button
                  type="submit"
                  style={{
                    ...styles.button,
                    opacity: saving ? 0.65 : 1,
                    cursor: saving ? "not-allowed" : "pointer",
                  }}
                  disabled={saving}
                >
                  {saving ? "Creating..." : "Create Automation"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

export default Automation;