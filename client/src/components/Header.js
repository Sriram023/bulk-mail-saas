import React from "react";

function Header({
  activePage,
  setSidebarOpen,
  theme,
  toggleTheme,
  onProfileClick,
}) {
  return (
    <header className="topbar">
      <button
        className="mobile-menu"
        onClick={() => setSidebarOpen(true)}
        aria-label="Open navigation"
        type="button"
      >
        ☰
      </button>

      <div className="breadcrumb">
        Workspace <span>/</span> <strong>{activePage}</strong>
      </div>

      <div className="topbar-right">
        <label className="global-search">
          <span>⌕</span>
          <input placeholder="Search anything..." />
          <kbd>Ctrl K</kbd>
        </label>

        <button
          className="theme-toggle"
          onClick={toggleTheme}
          aria-label={`Switch to ${theme === "light" ? "dark" : "light"} mode`}
          title={`Switch to ${theme === "light" ? "dark" : "light"} mode`}
          type="button"
        >
          <span aria-hidden="true">
            {theme === "light" ? "◐" : "☼"}
          </span>
          <span className="theme-toggle-label">
            {theme === "light" ? "Dark" : "Light"}
          </span>
        </button>

        <button
          className="notification-button"
          aria-label="Notifications"
          type="button"
        >
          ♧<i />
        </button>

        <button
          className="top-profile"
          onClick={onProfileClick}
          type="button"
          aria-label="Open user profile"
        >
          <div className="profile-avatar">SR</div>
          <span>Sriram</span>
          <b>⌄</b>
        </button>
      </div>
    </header>
  );
}

export default Header;