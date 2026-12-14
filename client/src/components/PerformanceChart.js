import React from "react";

function PerformanceChart({ data, loading, error, onRetry }) {
  const metrics = [
    { key: "campaigns", label: "Campaigns", color: "#8298ff" },
    { key: "emailsSent", label: "Emails Sent", color: "#20b486" },
    { key: "emailsFailed", label: "Emails Failed", color: "#f59e0b" },
  ];

  const getLabel = (value) => {
    const date = new Date(value);

    if (!Number.isNaN(date.getTime())) {
      return date.toLocaleDateString("en-IN", {
        day: "2-digit",
        month: "short",
      });
    }

    return String(value);
  };

  const maxValue = Math.max(
    1,
    ...data.flatMap((item) =>
      metrics.map((metric) => Number(item[metric.key] || 0))
    )
  );

  if (loading) {
    return (
      <div className="empty-state" style={{ minHeight: "300px" }}>
        <h2>Loading performance...</h2>
      </div>
    );
  }

  if (error) {
    return (
      <div className="empty-state" style={{ minHeight: "300px" }}>
        <h2>Unable to load chart</h2>
        <p>{error}</p>
        <button className="primary-button" onClick={onRetry}>
          Retry
        </button>
      </div>
    );
  }

  if (!data || data.length === 0) {
    return (
      <div className="empty-state" style={{ minHeight: "300px" }}>
        <h2>No performance data yet</h2>
        <p>Your campaign statistics will appear here.</p>
      </div>
    );
  }

  return (
    <div className="performance-chart">
      <div className="chart-legend">
        {metrics.map((metric) => (
          <div className="chart-legend-item" key={metric.key}>
            <span
              className="chart-legend-dot"
              style={{ background: metric.color }}
            />
            {metric.label}
          </div>
        ))}
      </div>

      <div className="chart-bars">
        {data.map((item, index) => (
          <div
            className="chart-column"
            key={`${item._id}-${index}`}
          >
            <div className="chart-bar-group">
              {metrics.map((metric) => {
                const value = Number(item[metric.key] || 0);
                const height =
                  value === 0
                    ? 0
                    : Math.max((value / maxValue) * 100, 3);

                return (
                  <div
                    key={metric.key}
                    className="chart-bar"
                    title={`${metric.label}: ${value}`}
                    style={{
                      width: "9px",
                      height: `${height}%`,
                      minHeight: value > 0 ? "4px" : "0",
                      background: metric.color,
                    }}
                  />
                );
              })}
            </div>

            <small className="chart-date">
              {getLabel(item._id)}
            </small>
          </div>
        ))}
      </div>

      <div className="chart-summary">
        {metrics.map((metric) => {
          const total = data.reduce(
            (sum, item) =>
              sum + Number(item[metric.key] || 0),
            0
          );

          return (
            <div className="chart-summary-card" key={metric.key}>
              <small>{metric.label}</small>
              <h3>{total.toLocaleString("en-IN")}</h3>
            </div>
          );
        })}
      </div>
    </div>
  );
}

export default PerformanceChart;