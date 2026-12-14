import React, { useState, useEffect, useCallback } from "react";
import API from "../api/axios";
import "./EmailTemplates.css";

function EmailTemplates() {
  const [templates, setTemplates] = useState([]);
  const [loading, setLoading] = useState(true);

  const [showForm, setShowForm] = useState(false);
  const [showPreview, setShowPreview] = useState(false);

  const [editingId, setEditingId] = useState(null);
  const [selectedTemplate, setSelectedTemplate] = useState(null);

  const [search, setSearch] = useState("");

  const [form, setForm] = useState({
    name: "",
    subject: "",
    text: "",
  });

  const [message, setMessage] = useState({
    type: "",
    text: "",
  });

  // =====================================
  // FETCH TEMPLATES
  // =====================================

  const fetchTemplates = useCallback(async () => {
    try {
      setLoading(true);

      const response = await API.get("/api/templates");

      if (response.data.success) {
        setTemplates(response.data.templates || []);
      }
    } catch (error) {
      setMessage({
        type: "error",
        text:
          error.response?.data?.message ||
          "Unable to load templates.",
      });
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchTemplates();
  }, [fetchTemplates]);

  // =====================================
  // FORM HANDLING
  // =====================================

  const handleChange = (e) => {
    setForm({
      ...form,
      [e.target.name]: e.target.value,
    });
  };

  const openCreateForm = () => {
    setEditingId(null);

    setForm({
      name: "",
      subject: "",
      text: "",
    });

    setShowForm(true);
  };

  const openEditForm = (template) => {
    setEditingId(template._id);

    setForm({
      name: template.name,
      subject: template.subject,
      text: template.text,
    });

    setShowForm(true);
  };

  // =====================================
  // SAVE TEMPLATE
  // =====================================

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (
      !form.name.trim() ||
      !form.subject.trim() ||
      !form.text.trim()
    ) {
      setMessage({
        type: "error",
        text: "Please fill in all fields.",
      });

      return;
    }

    try {
      let response;

      if (editingId) {
        response = await API.put(
          `/api/templates/${editingId}`,
          form
        );
      } else {
        response = await API.post(
          "/api/templates",
          form
        );
      }

      if (response.data.success) {
        setMessage({
          type: "success",
          text: response.data.message,
        });

        setShowForm(false);

        setForm({
          name: "",
          subject: "",
          text: "",
        });

        setEditingId(null);

        await fetchTemplates();
      }
    } catch (error) {
      setMessage({
        type: "error",
        text:
          error.response?.data?.message ||
          "Unable to save template.",
      });
    }
  };

  // =====================================
  // DELETE TEMPLATE
  // =====================================

  const handleDelete = async (id) => {
    const confirmed = window.confirm(
      "Are you sure you want to delete this template?"
    );

    if (!confirmed) return;

    try {
      const response = await API.delete(
        `/api/templates/${id}`
      );

      if (response.data.success) {
        setMessage({
          type: "success",
          text: response.data.message,
        });

        await fetchTemplates();
      }
    } catch (error) {
      setMessage({
        type: "error",
        text:
          error.response?.data?.message ||
          "Unable to delete template.",
      });
    }
  };

  // =====================================
  // PREVIEW TEMPLATE
  // =====================================

  const handlePreview = (template) => {
    setSelectedTemplate(template);
    setShowPreview(true);
  };

  // =====================================
  // SEARCH
  // =====================================

  const filteredTemplates = templates.filter((template) => {
    const query = search.toLowerCase();

    return (
      template.name.toLowerCase().includes(query) ||
      template.subject.toLowerCase().includes(query)
    );
  });

  // =====================================
  // RENDER
  // =====================================

  return (
    <div className="templates-page">

      {/* HEADER */}

      <div className="templates-header">
        <div>
          <h1>Email Templates</h1>
          <p>
            Create, manage and reuse your email templates.
          </p>
        </div>

        <button
          className="template-primary-btn"
          onClick={openCreateForm}
        >
          + Create Template
        </button>
      </div>

      {/* NOTIFICATION */}

      {message.text && (
        <div className={`template-message ${message.type}`}>
          <span>{message.text}</span>

          <button
            onClick={() =>
              setMessage({ type: "", text: "" })
            }
          >
            ×
          </button>
        </div>
      )}

      {/* STATISTICS */}

      <div className="template-stats">
        <div className="template-stat-card">
          <div className="template-stat-icon">✉</div>

          <div>
            <span>Total Templates</span>
            <h2>{templates.length}</h2>
          </div>
        </div>

        <div className="template-stat-card">
          <div className="template-stat-icon">▤</div>

          <div>
            <span>Recently Created</span>
            <h2>
              {
                templates.filter((template) => {
                  const created = new Date(template.createdAt);
                  const today = new Date();

                  return (
                    created.toDateString() ===
                    today.toDateString()
                  );
                }).length
              }
            </h2>
          </div>
        </div>
      </div>

      {/* TEMPLATE LIST */}

      <div className="templates-content">

        <div className="templates-toolbar">
          <div>
            <h2>Your Templates</h2>
            <p>Manage your saved email designs.</p>
          </div>

          <input
            type="text"
            placeholder="Search templates..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>

        {loading ? (
          <div className="templates-empty">
            Loading templates...
          </div>
        ) : filteredTemplates.length === 0 ? (
          <div className="templates-empty">
            <div className="templates-empty-icon">✉</div>

            <h3>
              {search
                ? "No matching templates"
                : "No templates yet"}
            </h3>

            <p>
              {search
                ? "Try searching with another name or subject."
                : "Create your first email template to get started."}
            </p>

            {!search && (
              <button
                className="template-primary-btn"
                onClick={openCreateForm}
              >
                + Create Your First Template
              </button>
            )}
          </div>
        ) : (
          <div className="templates-grid">
            {filteredTemplates.map((template) => (
              <div
                className="template-card"
                key={template._id}
              >
                <div className="template-card-top">
                  <div className="template-card-icon">
                    ✉
                  </div>

                  <span className="template-badge">
                    Saved
                  </span>
                </div>

                <h3>{template.name}</h3>

                <div className="template-subject">
                  <span>Subject</span>
                  <p>{template.subject}</p>
                </div>

                <p className="template-description">
                  {template.text.length > 110
                    ? `${template.text.substring(0, 110)}...`
                    : template.text}
                </p>

                <div className="template-card-footer">
                  <span>
                    {new Date(
                      template.createdAt
                    ).toLocaleDateString()}
                  </span>

                  <div className="template-actions">
                    <button
                      title="Preview"
                      onClick={() => handlePreview(template)}
                    >
                      View
                    </button>

                    <button
                      title="Edit"
                      onClick={() => openEditForm(template)}
                    >
                      Edit
                    </button>

                    <button
                      className="template-delete-btn"
                      title="Delete"
                      onClick={() =>
                        handleDelete(template._id)
                      }
                    >
                      Delete
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}

      </div>

      {/* CREATE / EDIT MODAL */}

      {showForm && (
        <div
          className="template-modal-overlay"
          onClick={() => setShowForm(false)}
        >
          <div
            className="template-modal"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="template-modal-header">
              <div>
                <h2>
                  {editingId
                    ? "Edit Template"
                    : "Create Template"}
                </h2>

                <p>
                  Add your email template information.
                </p>
              </div>

              <button
                className="template-close-btn"
                onClick={() => setShowForm(false)}
              >
                ×
              </button>
            </div>

            <form onSubmit={handleSubmit}>
              <label>Template Name</label>

              <input
                type="text"
                name="name"
                placeholder="Example: Welcome Email"
                value={form.name}
                onChange={handleChange}
                maxLength={100}
                required
              />

              <label>Email Subject</label>

              <input
                type="text"
                name="subject"
                placeholder="Enter email subject"
                value={form.subject}
                onChange={handleChange}
                maxLength={200}
                required
              />

              <label>Email Content</label>

              <textarea
                name="text"
                placeholder="Write your email content here..."
                value={form.text}
                onChange={handleChange}
                rows={9}
                required
              />

              <div className="template-modal-actions">
                <button
                  type="button"
                  className="template-secondary-btn"
                  onClick={() => setShowForm(false)}
                >
                  Cancel
                </button>

                <button
                  type="submit"
                  className="template-primary-btn"
                >
                  {editingId
                    ? "Update Template"
                    : "Save Template"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* PREVIEW MODAL */}

      {showPreview && selectedTemplate && (
        <div
          className="template-modal-overlay"
          onClick={() => setShowPreview(false)}
        >
          <div
            className="template-modal template-preview-modal"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="template-modal-header">
              <div>
                <h2>{selectedTemplate.name}</h2>
                <p>Email template preview</p>
              </div>

              <button
                className="template-close-btn"
                onClick={() => setShowPreview(false)}
              >
                ×
              </button>
            </div>

            <div className="preview-email">
              <span>Subject</span>

              <h3>{selectedTemplate.subject}</h3>

              <div className="preview-divider"></div>

              <span>Email Content</span>

              <div className="preview-email-content">
                {selectedTemplate.text}
              </div>
            </div>

            <div className="template-modal-actions">
              <button
                className="template-secondary-btn"
                onClick={() => setShowPreview(false)}
              >
                Close
              </button>

              <button
                className="template-primary-btn"
                onClick={() => {
                  setShowPreview(false);
                  openEditForm(selectedTemplate);
                }}
              >
                Edit Template
              </button>
            </div>
          </div>
        </div>
      )}

    </div>
  );
}

export default EmailTemplates;