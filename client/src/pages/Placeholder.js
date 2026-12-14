import React from "react";

const Placeholder = ({ activePage, navigate }) => {
  return (
    <div className="panel empty-state">
      <div className="empty-icon">✦</div>

      <h2>{activePage}</h2>

      <p>
        This module is part of our BulkMail development roadmap.
      </p>

      <p>
        We'll implement its frontend and backend functionality
        in the next development phases.
      </p>

      <button
        className="primary-button"
        onClick={() => navigate("Dashboard")}
      >
        Back to Dashboard
      </button>
    </div>
  );
};

export default Placeholder;