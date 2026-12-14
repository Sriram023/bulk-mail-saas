import React, { useCallback, useEffect, useState } from "react";
import API from "../api/axios";

const emptyForm = {
  name: "",
  description: "",
};

function Groups() {
  const [groups, setGroups] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState(emptyForm);
  const [saving, setSaving] = useState(false);

  const [selectedGroup, setSelectedGroup] = useState(null);
  const [groupContacts, setGroupContacts] = useState([]);
  const [groupLoading, setGroupLoading] = useState(false);

  const [availableContacts, setAvailableContacts] = useState([]);
  const [selectedContactId, setSelectedContactId] = useState("");
  const [addingContact, setAddingContact] = useState(false);

  // Fetch all groups
  const fetchGroups = useCallback(async () => {
    setLoading(true);
    setError("");

    try {
      const response = await API.get("/api/groups");

      if (!response.data.success) {
        throw new Error("Unable to load groups.");
      }

      setGroups(response.data.groups || []);
    } catch (err) {
      setError(
        err.response?.data?.message || err.message || "Unable to load groups."
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchGroups();
  }, [fetchGroups]);

  // Fetch available contacts
  const fetchAvailableContacts = async () => {
    try {
      const response = await API.get("/api/contacts", {
        params: {
          page: 1,
          limit: 100,
          status: "Subscribed",
        },
      });

      setAvailableContacts(response.data.contacts || []);
    } catch (err) {
      console.error("Unable to fetch available contacts:", err);
    }
  };

  // Create group
  const openCreateModal = () => {
    setEditingId(null);
    setForm(emptyForm);
    setMessage("");
    setModalOpen(true);
  };

  // Edit group
  const openEditModal = (group) => {
    setEditingId(group._id);
    setForm({
      name: group.name || "",
      description: group.description || "",
    });
    setMessage("");
    setModalOpen(true);
  };

  // Save group
  const saveGroup = async (e) => {
    e.preventDefault();

    if (!form.name.trim()) {
      setMessage("Group name is required.");
      return;
    }

    setSaving(true);
    setMessage("");

    try {
      const payload = {
        name: form.name.trim(),
        description: form.description.trim(),
      };

      if (editingId) {
        await API.put(`/api/groups/${editingId}`, payload);
      } else {
        await API.post("/api/groups", payload);
      }

      setModalOpen(false);
      setForm(emptyForm);
      await fetchGroups();
    } catch (err) {
      setMessage(
        err.response?.data?.message || "Unable to save group."
      );
    } finally {
      setSaving(false);
    }
  };

  // Delete group
  const deleteGroup = async (group) => {
    const confirmed = window.confirm(
      `Delete the group "${group.name}"? Its contacts will not be deleted.`
    );

    if (!confirmed) return;

    try {
      await API.delete(`/api/groups/${group._id}`);

      if (selectedGroup?._id === group._id) {
        setSelectedGroup(null);
        setGroupContacts([]);
      }

      await fetchGroups();
    } catch (err) {
      alert(
        err.response?.data?.message || "Unable to delete group."
      );
    }
  };

  // Open group details
  const viewGroup = async (group) => {
    setSelectedGroup(group);
    setGroupLoading(true);
    setGroupContacts([]);
    setSelectedContactId("");

    await fetchAvailableContacts();

    try {
      const response = await API.get(`/api/groups/${group._id}`);

      if (response.data.success) {
        setGroupContacts(response.data.contacts || []);
      }
    } catch (err) {
      alert(
        err.response?.data?.message || "Unable to load group contacts."
      );
    } finally {
      setGroupLoading(false);
    }
  };

  // Add contact to group
  const addContact = async () => {
    if (!selectedContactId || !selectedGroup) return;

    setAddingContact(true);

    try {
      await API.post(
        `/api/groups/${selectedGroup._id}/contacts/${selectedContactId}`
      );

      setSelectedContactId("");

      await Promise.all([
        viewGroup(selectedGroup),
        fetchGroups(),
      ]);
    } catch (err) {
      alert(
        err.response?.data?.message || "Unable to add contact."
      );
    } finally {
      setAddingContact(false);
    }
  };

  // Remove contact from group
  const removeContact = async (contact) => {
    const confirmed = window.confirm(
      `Remove ${contact.email} from ${selectedGroup.name}?`
    );

    if (!confirmed) return;

    try {
      await API.delete(
        `/api/groups/${selectedGroup._id}/contacts/${contact._id}`
      );

      await Promise.all([
        viewGroup(selectedGroup),
        fetchGroups(),
      ]);
    } catch (err) {
      alert(
        err.response?.data?.message || "Unable to remove contact."
      );
    }
  };

  const availableForGroup = availableContacts.filter(
    (contact) =>
      !groupContacts.some((member) => member._id === contact._id)
  );

  return (
    <>
      <div className="welcome-row">
        <div>
          <p className="eyebrow">AUDIENCE MANAGEMENT</p>
          <h1>Groups & Segments</h1>
          <p className="page-description">
            Organize your contacts into targeted groups.
          </p>
        </div>

        <button className="primary-button" onClick={openCreateModal}>
          ＋ Create Group
        </button>
      </div>

      {error && (
        <div className="status-message">
          {error}
          <button
            className="text-button"
            onClick={fetchGroups}
            style={{ marginLeft: "10px" }}
          >
            Retry
          </button>
        </div>
      )}

      {loading ? (
        <div className="panel empty-state">
          <h2>Loading groups...</h2>
          <p>Fetching your audience groups.</p>
        </div>
      ) : groups.length === 0 ? (
        <div className="panel empty-state">
          <div className="empty-icon">♧</div>
          <h2>No groups created yet</h2>
          <p>Create your first group to organize your contacts.</p>

          <button className="primary-button" onClick={openCreateModal}>
            ＋ Create Your First Group
          </button>
        </div>
      ) : (
        <div
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(auto-fill, minmax(260px, 1fr))",
            gap: "20px",
          }}
        >
          {groups.map((group) => (
            <div
              className="panel"
              key={group._id}
              style={{ padding: "24px" }}
            >
              <div
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "center",
                }}
              >
                <div
                  style={{
                    width: "46px",
                    height: "46px",
                    borderRadius: "12px",
                    background: "#eef0ff",
                    color: "#536fe8",
                    display: "grid",
                    placeItems: "center",
                    fontSize: "22px",
                  }}
                >
                  ♧
                </div>

                <div style={{ display: "flex", gap: "10px" }}>
                  <button
                    className="text-button"
                    onClick={() => openEditModal(group)}
                  >
                    Edit
                  </button>

                  <button
                    className="text-button"
                    style={{ color: "#dc5555" }}
                    onClick={() => deleteGroup(group)}
                  >
                    Delete
                  </button>
                </div>
              </div>

              <h3 style={{ margin: "20px 0 8px" }}>
                {group.name}
              </h3>

              <p
                style={{
                  color: "#64748b",
                  fontSize: "13px",
                  minHeight: "40px",
                }}
              >
                {group.description || "No description provided."}
              </p>

              <div
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "center",
                  borderTop: "1px solid #edf0f5",
                  paddingTop: "16px",
                  marginTop: "12px",
                }}
              >
                <div>
                  <strong style={{ fontSize: "21px" }}>
                    {group.contactCount || 0}
                  </strong>
                  <small
                    style={{
                      display: "block",
                      color: "#94a3b8",
                    }}
                  >
                    Contacts
                  </small>
                </div>

                <button
                  className="secondary-button"
                  onClick={() => viewGroup(group)}
                >
                  View Members →
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {selectedGroup && (
        <div className="panel" style={{ marginTop: "25px", padding: "24px" }}>
          <div className="panel-heading">
            <div>
              <p className="eyebrow">GROUP DETAILS</p>
              <h3>{selectedGroup.name}</h3>
              <p>
                {groupContacts.length} contacts in this group.
              </p>
            </div>

            <button
              className="secondary-button"
              onClick={() => {
                setSelectedGroup(null);
                setGroupContacts([]);
              }}
            >
              Close
            </button>
          </div>

          <div
            style={{
              display: "flex",
              gap: "10px",
              flexWrap: "wrap",
              margin: "20px 0",
            }}
          >
            <select
              value={selectedContactId}
              onChange={(e) => setSelectedContactId(e.target.value)}
              style={{
                flex: "1 1 220px",
                padding: "11px",
                border: "1px solid #e5e7eb",
                borderRadius: "8px",
              }}
            >
              <option value="">Select a contact to add</option>

              {availableForGroup.map((contact) => (
                <option key={contact._id} value={contact._id}>
                  {contact.name || contact.email} — {contact.email}
                </option>
              ))}
            </select>

            <button
              className="primary-button"
              onClick={addContact}
              disabled={!selectedContactId || addingContact}
            >
              {addingContact ? "Adding..." : "＋ Add Contact"}
            </button>
          </div>

          {groupLoading ? (
            <div className="empty-state">
              <h2>Loading members...</h2>
            </div>
          ) : (
            <div className="table-wrapper">
              <table className="campaign-table">
                <thead>
                  <tr>
                    <th>CONTACT</th>
                    <th>PHONE</th>
                    <th>COMPANY</th>
                    <th>STATUS</th>
                    <th>ACTION</th>
                  </tr>
                </thead>

                <tbody>
                  {groupContacts.map((contact) => (
                    <tr key={contact._id}>
                      <td>
                        <strong>
                          {contact.name || "Unnamed Contact"}
                        </strong>
                        <br />
                        <small>{contact.email}</small>
                      </td>

                      <td>{contact.phone || "—"}</td>
                      <td>{contact.company || "—"}</td>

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
                        <button
                          className="text-button"
                          style={{ color: "#dc5555" }}
                          onClick={() => removeContact(contact)}
                        >
                          Remove
                        </button>
                      </td>
                    </tr>
                  ))}

                  {groupContacts.length === 0 && (
                    <tr>
                      <td colSpan="5" className="no-results">
                        No contacts in this group yet.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {modalOpen && (
        <div
          onClick={() => setModalOpen(false)}
          style={{
            position: "fixed",
            inset: 0,
            zIndex: 1000,
            background: "rgba(15,23,42,0.55)",
            display: "grid",
            placeItems: "center",
            padding: "16px",
          }}
        >
          <div
            className="panel"
            onClick={(e) => e.stopPropagation()}
            style={{
              width: "100%",
              maxWidth: "480px",
              padding: "26px",
            }}
          >
            <div className="panel-heading">
              <div>
                <h3>{editingId ? "Edit Group" : "Create Group"}</h3>
                <p>Enter your group information.</p>
              </div>

              <button
                className="text-button"
                onClick={() => setModalOpen(false)}
              >
                ✕
              </button>
            </div>

            <form onSubmit={saveGroup}>
              <div className="form-field">
                <label>Group Name</label>
                <input
                  value={form.name}
                  onChange={(e) =>
                    setForm({ ...form, name: e.target.value })
                  }
                  placeholder="e.g. Customers"
                  maxLength={100}
                  required
                />
              </div>

              <div className="form-field">
                <label>Description</label>
                <textarea
                  value={form.description}
                  onChange={(e) =>
                    setForm({ ...form, description: e.target.value })
                  }
                  placeholder="Describe this group..."
                  rows={4}
                  maxLength={300}
                />
              </div>

              {message && (
                <p className="status-message">{message}</p>
              )}

              <div
                className="editor-actions"
                style={{ marginTop: "20px" }}
              >
                <button
                  type="button"
                  className="secondary-button"
                  onClick={() => setModalOpen(false)}
                >
                  Cancel
                </button>

                <button
                  type="submit"
                  className="primary-button"
                  disabled={saving}
                >
                  {saving
                    ? "Saving..."
                    : editingId
                    ? "Save Changes"
                    : "Create Group"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </>
  );
}

export default Groups;