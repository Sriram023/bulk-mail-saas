import React from "react";

function Analytics({
  analytics,
  analyticsLoading,
  analyticsError,
  fetchAnalytics,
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
}) {
  const totalCampaigns = campaigns.length;

  const totalRecipients = campaigns.reduce(
    (sum, campaign) => sum + Number(campaign.sent || 0),
    0
  );

  const totalSent = performance.reduce(
    (sum, item) => sum + Number(item.emailsSent || 0),
    0
  );

  const totalFailed = performance.reduce(
    (sum, item) => sum + Number(item.emailsFailed || 0),
    0
  );

  return (
    <div className="analytics-page">
      <div className="welcome-row">
        <div>
          <p className="eyebrow">INSIGHTS / ANALYTICS</p>
          <h1>Analytics</h1>
          <p className="page-description">
            Monitor campaign activity and email performance.
          </p>
        </div>

        <button
          className="secondary-button"
          onClick={() => {
            fetchAnalytics();
            fetchPerformance();
          }}
        >
          ↻ Refresh Data
        </button>
      </div>

      {analyticsError && (
        <div className="form-message">
          {analyticsError}
        </div>
      )}

      <div className="stats-grid">
        <StatCard
          title="Total Campaigns"
          value={totalCampaigns}
          loading={analyticsLoading}
          icon="✉"
          color="blue"
          description="Campaigns in your account"
        />

        <StatCard
          title="Total Recipients"
          value={totalRecipients.toLocaleString("en-IN")}
          loading={analyticsLoading}
          icon="♙"
          color="green"
          description="Recipients across campaigns"
        />

        <StatCard
          title="Emails Sent"
          value={totalSent.toLocaleString("en-IN")}
          loading={performanceLoading}
          icon="➤"
          color="purple"
          description="From performance records"
        />

        <StatCard
          title="Emails Failed"
          value={totalFailed.toLocaleString("en-IN")}
          loading={performanceLoading}
          icon="!"
          color="orange"
          description="From performance records"
        />
      </div>

      <div className="panel analytics-panel">
        <div className="panel-header analytics-panel-header">
          <div>
            <h2>Campaign Performance</h2>
            <p>Track your email activity over time.</p>
          </div>

          <select
            value={performancePeriod}
            onChange={(e) => setPerformancePeriod(e.target.value)}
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

      <div className="panel analytics-panel">
  <div className="panel-header analytics-panel-header">
    <div>
      <h2>Recent Campaigns</h2>
      <p>Review your campaign activity.</p>
    </div>
  </div>

  <div className="analytics-campaign-table">
    <CampaignTable
      campaigns={[...campaigns].slice(0, 5)}
    />
  </div>
</div>
    </div>
  );
}

export default Analytics;