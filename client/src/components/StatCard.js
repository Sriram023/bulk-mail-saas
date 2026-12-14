import React from "react";

function StatCard({
  title,
  value,
  loading,
  icon,
  color,
  description,
}) {
  return (
    <div className="stat-card">
      <div className="stat-top">
        <span className="stat-title">{title}</span>
        <div className={`stat-icon ${color}`}>{icon}</div>
      </div>

      <h2>{loading ? "Loading..." : value ?? "—"}</h2>

      <div className="stat-bottom">
        {loading ? "Connecting analytics..." : description}
      </div>
    </div>
  );
}

export default StatCard;