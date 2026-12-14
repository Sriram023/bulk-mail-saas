import React from "react";

function CampaignTable({ campaigns }) {
  return (
    <div className="table-wrapper">
      <table className="campaign-table">
        <thead>
          <tr>
            <th>CAMPAIGN NAME</th>
            <th>TYPE</th>
            <th>DATE</th>
            <th>RECIPIENTS</th>
            <th>OPEN RATE</th>
            <th>STATUS</th>
          </tr>
        </thead>

        <tbody>
          {campaigns.map((campaign, index) => (
            <tr key={campaign.id || `${campaign.name}-${index}`}>
              <td>
                <strong>{campaign.name}</strong>
              </td>
              <td>{campaign.type}</td>
              <td>{campaign.date}</td>
              <td>{campaign.sent}</td>
              <td>{campaign.rate}</td>
              <td>
                <span
                  className={`status-badge ${campaign.status
                    .toLowerCase()
                    .replace(/\s+/g, "-")}`}
                >
                  {campaign.status}
                </span>
              </td>
            </tr>
          ))}

          {campaigns.length === 0 && (
            <tr>
              <td colSpan="6" className="no-results">
                No campaigns found.
              </td>
            </tr>
          )}
        </tbody>
      </table>
    </div>
  );
}

export default CampaignTable;