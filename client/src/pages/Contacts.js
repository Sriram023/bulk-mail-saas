import React from "react";

const Contacts = ({
  exportContacts,
  openAddContact,
  totalContacts,
  contactsLoading,
  contacts,
  StatCard,
  getContactRootProps,
  getContactInputProps,
  isContactDragActive,
  importLoading,
  importFileName,
  importMessage,
  fetchContacts,
  contactSearch,
  setContactSearch,
  contactPage,
  setContactPage,
  contactStatus,
  setContactStatus,
  contactsError,
  totalContactPages,
  openEditContact,
  deleteContact,
  contactModalOpen,
  setContactModalOpen,
  editingContactId,
  saveContact,
  contactForm,
  handleContactFormChange,
  contactMessage,
  contactSaving,
}) => {
  return (
    <>
      <div className="welcome-row">
        <div>
          <p className="eyebrow">AUDIENCE</p>
          <h1>Contacts</h1>
          <p className="page-description">
            Manage your subscribers and audience.
          </p>
        </div>

        <div style={{ display: "flex", gap: "10px", flexWrap: "wrap" }}>
          <button className="secondary-button" onClick={exportContacts}>
            ↓ Export CSV
          </button>

          <button className="primary-button" onClick={openAddContact}>
            ＋ Add Contact
          </button>
        </div>
      </div>

      <div className="stats-grid">
        <StatCard
          title="Total Contacts"
          value={totalContacts}
          loading={contactsLoading}
          icon="♙"
          color="purple"
          description="Matching contacts"
        />

        <StatCard
          title="Subscribed"
          value={contacts.filter((c) => c.status === "Subscribed").length}
          loading={contactsLoading}
          icon="✓"
          color="green"
          description="On this page"
        />

        <StatCard
          title="Unsubscribed"
          value={contacts.filter((c) => c.status === "Unsubscribed").length}
          loading={contactsLoading}
          icon="×"
          color="orange"
          description="On this page"
        />
      </div>

      <div className="panel import-panel">
        <div className="panel-heading">
          <div>
            <h3>Import Contacts</h3>
            <p>Upload a CSV file to add contacts to your database.</p>
          </div>
        </div>

        <div
          {...getContactRootProps()}
          className={`dropzone ${isContactDragActive ? "drag-active" : ""}`}
          style={{ cursor: "pointer" }}
        >
          <input {...getContactInputProps()} />

          <div className="upload-icon">↑</div>

          <h3>
            {importLoading
              ? "Importing contacts..."
              : isContactDragActive
              ? "Drop your CSV here"
              : "Drag and drop your CSV file"}
          </h3>

          <p>or click to browse your files</p>

          <small>
            Required column: email. Optional: name, phone, company, groups,
            tags.
          </small>
        </div>

        {importFileName && (
          <p style={{ marginTop: "12px", color: "#64748b" }}>
            File: {importFileName}
          </p>
        )}

        {importMessage && (
          <p className="status-message">{importMessage}</p>
        )}
      </div>

      <div className="panel campaigns-panel">
        <div className="panel-heading">
          <div>
            <h3>All Contacts</h3>
            <p>{totalContacts.toLocaleString("en-IN")} contacts in total</p>
          </div>

          <button className="text-button" onClick={fetchContacts}>
            ↻ Refresh
          </button>
        </div>

        <div
          style={{
            display: "flex",
            gap: "12px",
            flexWrap: "wrap",
            marginBottom: "20px",
          }}
        >
          <input
            className="table-search"
            placeholder="Search name, email, phone or company..."
            value={contactSearch}
            onChange={(e) => {
              setContactSearch(e.target.value);
              setContactPage(1);
            }}
            style={{ flex: "1 1 240px" }}
          />

          <select
            value={contactStatus}
            onChange={(e) => {
              setContactStatus(e.target.value);
              setContactPage(1);
            }}
            style={{
              padding: "10px 14px",
              border: "1px solid #e5e7eb",
              borderRadius: "8px",
              background: "#fff",
            }}
          >
            <option value="">All statuses</option>
            <option value="Subscribed">Subscribed</option>
            <option value="Unsubscribed">Unsubscribed</option>
          </select>
        </div>

        {contactsError && (
          <div className="status-message">
            {contactsError}
            <button
              className="text-button"
              onClick={fetchContacts}
              style={{ marginLeft: "10px" }}
            >
              Retry
            </button>
          </div>
        )}

        {contactsLoading ? (
          <div className="empty-state">
            <h2>Loading contacts...</h2>
            <p>Fetching your audience from MongoDB.</p>
          </div>
        ) : (
          <div className="table-wrapper">
            <table className="campaign-table">
              <thead>
                <tr>
                  <th>CONTACT</th>
                  <th>PHONE</th>
                  <th>COMPANY</th>
                  <th>GROUPS</th>
                  <th>STATUS</th>
                  <th>ACTIONS</th>
                </tr>
              </thead>

              <tbody>
                {contacts.map((contact) => (
                  <tr key={contact._id}>
                    <td>
                      <strong>{contact.name || "Unnamed Contact"}</strong>
                      <br />
                      <small>{contact.email}</small>
                    </td>

                    <td>{contact.phone || "—"}</td>
                    <td>{contact.company || "—"}</td>

                    <td>
                      {Array.isArray(contact.groups) && contact.groups.length
                        ? contact.groups.join(", ")
                        : "—"}
                    </td>

                    <td>
                      <span
                        className={`status-badge ${
                          contact.status === "Subscribed"
                            ? "sent"
                            : "cancelled"
                        }`}
                      >
                        {contact.status}
                      </span>
                    </td>

                    <td>
                      <div style={{ display: "flex", gap: "8px" }}>
                        <button
                          className="text-button"
                          onClick={() => openEditContact(contact)}
                        >
                          Edit
                        </button>

                        <button
                          className="text-button"
                          style={{ color: "#dc5555" }}
                          onClick={() => deleteContact(contact)}
                        >
                          Delete
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}

                {contacts.length === 0 && (
                  <tr>
                    <td colSpan="6" className="no-results">
                      No contacts found. Add a contact or import a CSV.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        )}

        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            gap: "12px",
            marginTop: "20px",
            flexWrap: "wrap",
          }}
        >
          <span style={{ fontSize: "13px", color: "#64748b" }}>
            Page {contactPage} of {totalContactPages}
          </span>

          <div style={{ display: "flex", gap: "8px" }}>
            <button
              className="secondary-button"
              disabled={contactPage <= 1 || contactsLoading}
              onClick={() => setContactPage((p) => p - 1)}
            >
              ← Previous
            </button>

            <button
              className="secondary-button"
              disabled={contactPage >= totalContactPages || contactsLoading}
              onClick={() => setContactPage((p) => p + 1)}
            >
              Next →
            </button>
          </div>
        </div>
      </div>

      {contactModalOpen && (
        <div
          onClick={() => setContactModalOpen(false)}
          style={{
            position: "fixed",
            inset: 0,
            zIndex: 1000,
            background: "rgba(15,23,42,0.55)",
            display: "grid",
            placeItems: "center",
            padding: "16px",
            overflowY: "auto",
          }}
        >
          <div
            className="panel"
            onClick={(e) => e.stopPropagation()}
            style={{
              width: "100%",
              maxWidth: "550px",
              maxHeight: "90vh",
              overflowY: "auto",
              padding: "26px",
            }}
          >
            <div className="panel-heading">
              <div>
                <h3>{editingContactId ? "Edit Contact" : "Add Contact"}</h3>
                <p>Enter the contact information below.</p>
              </div>

              <button
                className="text-button"
                onClick={() => setContactModalOpen(false)}
              >
                ✕
              </button>
            </div>

            <form onSubmit={saveContact}>
              {[
                { name: "name", label: "Full Name", placeholder: "John Doe" },
                {
                  name: "email",
                  label: "Email Address",
                  placeholder: "john@example.com",
                  required: true,
                },
                {
                  name: "phone",
                  label: "Phone Number",
                  placeholder: "+91...",
                },
                {
                  name: "company",
                  label: "Company",
                  placeholder: "Company name",
                },
                {
                  name: "groups",
                  label: "Groups",
                  placeholder: "Customers, Leads",
                },
                {
                  name: "tags",
                  label: "Tags",
                  placeholder: "Premium, Newsletter",
                },
              ].map((field) => (
                <div className="form-field" key={field.name}>
                  <label>{field.label}</label>
                  <input
                    name={field.name}
                    type={field.name === "email" ? "email" : "text"}
                    value={contactForm[field.name]}
                    onChange={handleContactFormChange}
                    placeholder={field.placeholder}
                    required={field.required}
                  />
                </div>
              ))}

              <div className="form-field">
                <label>Subscription Status</label>
                <select
                  name="status"
                  value={contactForm.status}
                  onChange={handleContactFormChange}
                >
                  <option value="Subscribed">Subscribed</option>
                  <option value="Unsubscribed">Unsubscribed</option>
                </select>
              </div>

              <small style={{ color: "#64748b" }}>
                Separate multiple groups and tags with commas.
              </small>

              {contactMessage && (
                <p className="status-message">{contactMessage}</p>
              )}

              <div className="editor-actions" style={{ marginTop: "22px" }}>
                <button
                  type="button"
                  className="secondary-button"
                  onClick={() => setContactModalOpen(false)}
                >
                  Cancel
                </button>

                <button
                  type="submit"
                  className="primary-button"
                  disabled={contactSaving}
                >
                  {contactSaving
                    ? "Saving..."
                    : editingContactId
                    ? "Save Changes"
                    : "Add Contact"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </>
  );
};

export default Contacts;