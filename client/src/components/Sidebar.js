import React from "react";

function Sidebar({
  sidebarOpen,
  setSidebarOpen,
  menuItems,
  activePage,
  navigate,
  campaigns,
  selectedPlan,
}) {
  return (
    <>
      {sidebarOpen && (
        <div
          className="sidebar-overlay"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      <aside
        className={`sidebar ${sidebarOpen ? "sidebar-open" : ""}`}
      >
        <div className="brand">
          <div className="brand-logo">B</div>

          <div>
            <strong>BulkMail</strong>
            <small>EMAIL MARKETING</small>
          </div>

          <button
            className="mobile-close"
            onClick={() => setSidebarOpen(false)}
          >
            ×
          </button>
        </div>

        <div className="workspace-switch">
          <div className="workspace-avatar">S</div>

          <div>
            <strong>My Workspace</strong>
            <small>{selectedPlan || "Free"} Plan</small>
          </div>

          <span>⌄</span>
        </div>

        <nav className="sidebar-navigation">
          {["MAIN", "MARKETING", "INSIGHTS", "PREFERENCES"].map(
            (section) => (
              <div className="nav-section" key={section}>
                <p className="nav-section-title">{section}</p>

                {menuItems
                  .filter((item) => item.section === section)
                  .map((item) => (
                    <button
                      key={item.name}
                      className={`nav-item ${
                        activePage === item.name ? "active" : ""
                      }`}
                      onClick={() => navigate(item.name)}
                    >
                      <span className="nav-icon">{item.icon}</span>

                      {item.name}

                      {item.name === "Campaigns" && (
                        <span className="nav-count">
                          {campaigns.length}
                        </span>
                      )}
                    </button>
                  ))}
              </div>
            )
          )}
        </nav>

        <div className="sidebar-bottom">
          <div className="upgrade-card">
            <div className="upgrade-icon">✦</div>

            <strong>Grow your business</strong>

            <p>
              Unlock more features with a better plan.
            </p>

            <button onClick={() => navigate("Plans")}>
  Explore plans →
</button>
          </div>

          <button
  className="profile-row"
  type="button"
  onClick={() => navigate("Profile")}
  style={{
    width: "100%",
    border: "none",
    textAlign: "left",
    cursor: "pointer",
    font: "inherit",
  }}
>
  <div className="profile-avatar">SR</div>

  <div>
    <strong>Sriram</strong>
    <small>Administrator</small>
  </div>

  <span>•••</span>
</button>
        </div>
      </aside>
    </>
  );
}

export default Sidebar;