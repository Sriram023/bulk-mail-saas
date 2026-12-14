import React from "react";
const Dashboard = ({
  navigate,
  analyticsError,
  fetchAnalytics,
  analytics,
  analyticsLoading,
  performancePeriod,
  setPerformancePeriod,
  performance,
  performanceLoading,
  performanceError,
  fetchPerformance,
  campaigns,
  StatCard,
  PerformanceChart,
  CampaignTable,
}) => {
  return (
    <>
      <div className="welcome-row">
        <div>
          <p className="eyebrow">OVERVIEW</p>
          <h1>Dashboard</h1>
          <p className="page-description">
            Here's what's happening with your email marketing today.
          </p>
        </div>

        <button
          className="primary-button"
          onClick={() => navigate("Create Campaign")}
        >
          <span>＋</span> Create Campaign
        </button>
      </div>

      {analyticsError && (
        <div className="status-message">
          {analyticsError}
          <button
            className="text-button"
            onClick={fetchAnalytics}
            style={{ marginLeft: "12px" }}
          >
            Retry
          </button>
        </div>
      )}

      <div className="stats-grid">
        <StatCard title="Total Contacts" value={analytics?.totalContacts} loading={analyticsLoading} icon="♙" color="purple" description="All contact records" />

        <StatCard title="Emails Sent" value={analytics?.emailsSent} loading={analyticsLoading} icon="✉" color="blue" description="Successfully delivered" />

        <StatCard title="Emails Failed" value={analytics?.emailsFailed} loading={analyticsLoading} icon="◉" color="green" description="Failed deliveries" />

        <StatCard title="Total Campaigns" value={analytics?.totalCampaigns} loading={analyticsLoading} icon="↗" color="orange" description="All created campaigns" />
      </div>

      <div className="dashboard-grid">
        <div className="panel performance-panel">
          <div className="panel-heading">
            <div>
              <h3>Campaign Performance</h3>
              <p>Track your campaign activity over time.</p>
            </div>

            <select
              value={performancePeriod}
              onChange={(e) => setPerformancePeriod(e.target.value)}
              style={{
                padding: "9px 12px",
                border: "1px solid #e5e7eb",
                borderRadius: "8px",
                background: "#fff",
                color: "#475569",
              }}
            >
              <option value="daily">Daily</option>
              <option value="weekly">Weekly</option>
              <option value="monthly">Monthly</option>
            </select>
          </div>

          <PerformanceChart
            data={performance}
            loading={performanceLoading}
            error={performanceError}
            onRetry={fetchPerformance}
          />
        </div>

        <div className="panel activity-panel">
          <div className="panel-heading">
            <div>
              <h3>Quick Actions</h3>
              <p>Manage your email marketing</p>
            </div>
          </div>

          <button className="quick-action" onClick={() => navigate("Contacts")}>
            <span className="quick-icon purple">♙</span>
            <span>
              <strong>Manage Contacts</strong>
              <small>Import and organize contacts</small>
            </span>
            <b>→</b>
          </button>

          <button className="quick-action" onClick={() => navigate("Create Campaign")}>
            <span className="quick-icon blue">✉</span>
            <span>
              <strong>Create Campaign</strong>
              <small>Design your next email</small>
            </span>
            <b>→</b>
          </button>

          <button className="quick-action" onClick={() => navigate("Analytics")}>
            <span className="quick-icon green">▥</span>
            <span>
              <strong>View Analytics</strong>
              <small>Track campaign performance</small>
            </span>
            <b>→</b>
          </button>

          <button className="quick-action" onClick={() => navigate("Scheduled")}>
            <span className="quick-icon orange">◷</span>
            <span>
              <strong>Scheduled Emails</strong>
              <small>Manage upcoming campaigns</small>
            </span>
            <b>→</b>
          </button>
        </div>
      </div>

      <div className="panel campaigns-panel">
        <div className="panel-heading">
          <div>
            <h3>Recent Campaigns</h3>
            <p>Track your latest email campaigns</p>
          </div>

          <button className="text-button" onClick={() => navigate("Campaigns")}>
            View all →
          </button>
        </div>

        <CampaignTable campaigns={campaigns.slice(0, 4)} />
      </div>
    </>
  );
};

export default Dashboard;