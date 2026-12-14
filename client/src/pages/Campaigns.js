import React from "react";

const Campaigns = ({ navigate, search, setSearch, filteredCampaigns, CampaignTable }) => {
  return (
    <>
      <div className="welcome-row">
        <div>
          <p className="eyebrow">MARKETING</p>
          <h1>Campaigns</h1>
          <p className="page-description">
            Create, manage and track your email campaigns.
          </p>
        </div>

        <button
          className="primary-button"
          onClick={() => navigate("Create Campaign")}
        >
          ＋ Create Campaign
        </button>
      </div>

      <div className="panel campaigns-panel">
        <div className="panel-heading">
          <div>
            <h3>All Campaigns</h3>
            <p>Your campaign history and status</p>
          </div>

          <input
            className="table-search"
            placeholder="Search campaigns..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>

        <CampaignTable campaigns={filteredCampaigns} />
      </div>
    </>
  );
};

export default Campaigns;