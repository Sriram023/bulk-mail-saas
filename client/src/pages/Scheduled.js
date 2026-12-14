import React, { useState } from "react";
import API from "../api/axios";

function Scheduled({ campaigns, navigate, onRefresh }) {
  const [scheduleTimes, setScheduleTimes] = useState({});
  const [loadingId, setLoadingId] = useState(null);
  const [message, setMessage] = useState("");

  const upcomingCampaigns = campaigns.filter((campaign) =>
    ["scheduled", "pending"].includes(
      String(campaign.status).toLowerCase()
    )
  );

  const getCampaignId = (campaign) =>
    campaign._id || campaign.id;

  const getDefaultDateTime = () => {
    const date = new Date(Date.now() + 5 * 60000);
    date.setMinutes(date.getMinutes() - date.getTimezoneOffset());
    return date.toISOString().slice(0, 16);
  };

  const handleSchedule = async (campaign) => {
    const id = getCampaignId(campaign);
    const scheduledAt = scheduleTimes[id];

    if (!scheduledAt) {
      setMessage("Please select a date and time.");
      return;
    }

    if (new Date(scheduledAt) <= new Date()) {
      setMessage("Please select a future date and time.");
      return;
    }

    try {
      setLoadingId(id);
      setMessage("");

      await API.post(`/campaigns/${id}/schedule`, {
        scheduledAt: new Date(scheduledAt).toISOString(),
      });

      setMessage("Campaign scheduled successfully!");
      if (onRefresh) await onRefresh();
    } catch (error) {
      setMessage(
        error.response?.data?.message ||
        "Unable to schedule campaign. Please try again."
      );
    } finally {
      setLoadingId(null);
    }
  };

  const handleCancel = async (campaign) => {
    const id = getCampaignId(campaign);

    if (!window.confirm("Are you sure you want to cancel this scheduled campaign?")) {
      return;
    }

    try {
      setLoadingId(id);
      setMessage("");

      await API.post(`/campaigns/${id}/cancel`);

      setMessage("Scheduled campaign cancelled.");
      if (onRefresh) await onRefresh();
    } catch (error) {
      setMessage(
        error.response?.data?.message ||
        "Unable to cancel campaign."
      );
    } finally {
      setLoadingId(null);
    }
  };

  const formatDate = (date) => {
    if (!date) return "—";

    return new Date(date).toLocaleString([], {
      dateStyle: "medium",
      timeStyle: "short",
    });
  };

  return (
    <div>
      <div className="welcome-row">
        <div>
          <p className="eyebrow">MARKETING / SCHEDULED</p>
          <h1>Scheduled Campaigns</h1>
          <p className="page-description">
            Schedule campaigns for automatic future delivery.
          </p>
        </div>

        <button
          className="primary-button"
          onClick={() => navigate("Create Campaign")}
        >
          + Create Campaign
        </button>
      </div>

      <div className="panel">
        <div className="panel-header scheduled-panel-header">
          <div>
            <h2>Upcoming Campaigns</h2>
            <p className="scheduled-count">
              {upcomingCampaigns.length} pending or scheduled campaign(s).
            </p>
          </div>
        </div>

        {message && (
          <div style={{ padding: "12px 20px", color: "#2563eb" }}>
            {message}
          </div>
        )}

        {upcomingCampaigns.length === 0 ? (
          <div className="empty-state">
            <h3>No upcoming campaigns</h3>
            <p>Your pending and scheduled campaigns will appear here.</p>
            <button
              className="secondary-button"
              onClick={() => navigate("Create Campaign")}
            >
              Create a Campaign
            </button>
          </div>
        ) : (
          <div className="table-wrapper">
            <table className="campaign-table">
              <thead>
                <tr>
                  <th>CAMPAIGN NAME</th>
                  <th>CREATED DATE</th>
                  <th>RECIPIENTS</th>
                  <th>STATUS</th>
                  <th>SCHEDULED FOR</th>
                  <th>ACTION</th>
                </tr>
              </thead>

              <tbody>
                {upcomingCampaigns.map((campaign, index) => {
                  const id = getCampaignId(campaign);
                  const status = String(campaign.status).toLowerCase();
                  const isScheduled = status === "scheduled";

                  return (
                    <tr key={id || index}>
                      <td>
                        <strong>
                          {campaign.subject || campaign.name || "Untitled Campaign"}
                        </strong>
                      </td>

                      <td>
                        {formatDate(campaign.createdAt || campaign.date)}
                      </td>

                      <td>
                        {campaign.totalRecipients ??
                          campaign.emails?.length ??
                          campaign.sent ??
                          0}
                      </td>

                      <td>
                        <span
                          className={`status-badge ${status.replace(/\s+/g, "-")}`}
                        >
                          {campaign.status}
                        </span>
                      </td>

                      <td>
                        {isScheduled ? (
                          formatDate(campaign.scheduledAt)
                        ) : (
                          <input
                            type="datetime-local"
                            min={getDefaultDateTime()}
                            value={
                              scheduleTimes[id] || getDefaultDateTime()
                            }
                            onChange={(event) =>
                              setScheduleTimes((previous) => ({
                                ...previous,
                                [id]: event.target.value,
                              }))
                            }
                          />
                        )}
                      </td>

                      <td>
                        {isScheduled ? (
                          <button
                            className="secondary-button"
                            disabled={loadingId === id}
                            onClick={() => handleCancel(campaign)}
                          >
                            {loadingId === id ? "Please wait..." : "Cancel"}
                          </button>
                        ) : (
                          <button
                            className="primary-button"
                            disabled={loadingId === id}
                            onClick={() => handleSchedule(campaign)}
                          >
                            {loadingId === id ? "Scheduling..." : "Schedule"}
                          </button>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}

export default Scheduled;