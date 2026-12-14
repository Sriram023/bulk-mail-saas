import React, { useState, useEffect, useCallback } from "react";
import API from "./api/axios";
import Login from "./pages/Login";
import { useDropzone } from "react-dropzone";
import Papa from "papaparse";
import "./App.css";
import Groups from "./pages/Groups";
import Dashboard from "./pages/Dashboard";
import Contacts from "./pages/Contacts";
import Campaigns from "./pages/Campaigns";
import CreateCampaign from "./pages/CreateCampaign";
import Placeholder from "./pages/Placeholder";
import Sidebar from "./components/Sidebar";
import Header from "./components/Header";
import BulkSender from "./pages/BulkSender";
import Scheduled from "./pages/Scheduled";
import Analytics from "./pages/Analytics";
import Automation from "./pages/Automation";
import Settings from "./pages/Settings";
import EmailTemplates from "./pages/EmailTemplates";
import StatCard from "./components/StatCard";
import PerformanceChart from "./components/PerformanceChart";
import CampaignTable from "./components/CampaignTable";
import Plans from "./pages/Plans";
import Profile from "./pages/Profile";
const menuItems = [
  { name: "Dashboard", icon: "▦", section: "MAIN" },
  { name: "Contacts", icon: "♙", section: "MAIN" },
  { name: "Groups & Segments", icon: "♧", section: "MAIN" },
  { name: "Campaigns", icon: "✉", section: "MARKETING" },
  { name: "Email Templates", icon: "▤", section: "MARKETING" },
  { name: "Bulk Sender", icon: "➤", section: "MARKETING" },
  { name: "Scheduled", icon: "◷", section: "MARKETING" },
  { name: "Analytics", icon: "▥", section: "INSIGHTS" },
  { name: "Automation", icon: "⌘", section: "INSIGHTS" },
  { name: "Settings", icon: "⚙", section: "PREFERENCES" },
];

const emptyContact = {
  name: "",
  email: "",
  phone: "",
  company: "",
  groups: "",
  tags: "",
  status: "Subscribed",
};

function App() {
  const [activePage, setActivePage] = useState("Dashboard");
  const [sidebarOpen, setSidebarOpen] = useState(false);
    // GLOBAL THEME MANAGEMENT
  const [theme, setTheme] = useState(() => {
    return localStorage.getItem("bulkmail_theme") || "light";
  });

  useEffect(() => {
    document.documentElement.setAttribute("data-theme", theme);
    localStorage.setItem("bulkmail_theme", theme);
  }, [theme]);

  const toggleTheme = () => {
    setTheme((current) =>
      current === "light" ? "dark" : "light"
    );
  };
  // SUBSCRIPTION PLAN
const [selectedPlan, setSelectedPlan] = useState(() => {
  return localStorage.getItem("bulkmail_plan") || "Free";
});

const handlePlanChange = (plan) => {
  localStorage.setItem("bulkmail_plan", plan);
  setSelectedPlan(plan);
};

  // Authentication
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [authChecking, setAuthChecking] = useState(true);

  // Dashboard analytics
  const [analytics, setAnalytics] = useState(null);
  const [analyticsLoading, setAnalyticsLoading] = useState(true);
  const [analyticsError, setAnalyticsError] = useState("");

  // Performance analytics
  const [performance, setPerformance] = useState([]);
  const [performancePeriod, setPerformancePeriod] = useState("daily");
  const [performanceLoading, setPerformanceLoading] = useState(false);
  const [performanceError, setPerformanceError] = useState("");

  // Campaign states
  const [subject, setSubject] = useState("");
  const [emailText, setEmailText] = useState("");
  const [emails, setEmails] = useState([]);
  const [invalidCount, setInvalidCount] = useState(0);
  const [duplicateCount, setDuplicateCount] = useState(0);
  const [fileName, setFileName] = useState("");
  const [message, setMessage] = useState("");
  const [sending, setSending] = useState(false);
  const [campaigns, setCampaigns] = useState([]);
  const [search, setSearch] = useState("");

  // Contact states
  const [contacts, setContacts] = useState([]);
  const [contactsLoading, setContactsLoading] = useState(false);
  const [contactsError, setContactsError] = useState("");
  const [contactSearch, setContactSearch] = useState("");
  const [contactStatus, setContactStatus] = useState("");
  const [contactPage, setContactPage] = useState(1);
  const [totalContacts, setTotalContacts] = useState(0);
  const [totalContactPages, setTotalContactPages] = useState(1);

  const [contactModalOpen, setContactModalOpen] = useState(false);
  const [editingContactId, setEditingContactId] = useState(null);
  const [contactForm, setContactForm] = useState(emptyContact);
  const [contactSaving, setContactSaving] = useState(false);
  const [contactMessage, setContactMessage] = useState("");

  const [importLoading, setImportLoading] = useState(false);
  const [importMessage, setImportMessage] = useState("");
  const [importFileName, setImportFileName] = useState("");
  

  // ==========================================
  // FETCH DASHBOARD ANALYTICS
  // ==========================================

  const fetchAnalytics = useCallback(async () => {
    setAnalyticsLoading(true);
    setAnalyticsError("");

    try {
      const response = await API.get("/dashboard/analytics");

      if (!response.data.success) {
        throw new Error("Unable to fetch analytics.");
      }

      setAnalytics(response.data.analytics);
    } catch (error) {
      console.error("Analytics error:", error);

      if (error.response?.status === 401) {
        localStorage.removeItem("bulkmail_token");
        setIsAuthenticated(false);
      } else {
        setAnalyticsError(
          error.response?.data?.message ||
            error.message ||
            "Unable to load analytics."
        );
      }
    } finally {
      setAnalyticsLoading(false);
    }
  }, []);

  // ==========================================
  // FETCH PERFORMANCE
  // ==========================================

  const fetchPerformance = useCallback(async () => {
    setPerformanceLoading(true);
    setPerformanceError("");

    try {
      const response = await API.get(
        `/dashboard/performance?period=${performancePeriod}`
      );

      if (!response.data.success) {
        throw new Error("Unable to fetch performance.");
      }

      setPerformance(response.data.performance || []);
    } catch (error) {
      console.error("Performance error:", error);

      if (error.response?.status === 401) {
        localStorage.removeItem("bulkmail_token");
        setIsAuthenticated(false);
      } else {
        setPerformanceError(
          error.response?.data?.message ||
            "Unable to load performance analytics."
        );
      }
    } finally {
      setPerformanceLoading(false);
    }
  }, [performancePeriod]);

  // ==========================================
  // FETCH CAMPAIGNS
  // ==========================================

  const fetchCampaigns = useCallback(async () => {
    try {
      const response = await API.get("/campaigns");

      if (response.data.success) {
        setCampaigns(
          response.data.campaigns.map((campaign) => ({
            id: campaign._id,
            name: campaign.subject,
            type: "Bulk Email",
            date: new Date(campaign.createdAt).toLocaleDateString(),
            sent: String(campaign.totalRecipients || 0),
            rate: "—",
            status: campaign.status,
          }))
        );
      }
    } catch (error) {
      console.error("Campaign fetch error:", error);
    }
  }, []);
  

  // ==========================================
  // FETCH CONTACTS
  // ==========================================

  const fetchContacts = useCallback(async () => {
    setContactsLoading(true);
    setContactsError("");

    try {
      const response = await API.get("/api/contacts", {
        params: {
          search: contactSearch,
          status: contactStatus,
          page: contactPage,
          limit: 20,
        },
      });

      if (!response.data.success) {
        throw new Error("Unable to fetch contacts.");
      }

      setContacts(response.data.contacts || []);
      setTotalContacts(response.data.totalContacts || 0);
      setTotalContactPages(response.data.totalPages || 1);
    } catch (error) {
      console.error("Contact fetch error:", error);

      if (error.response?.status === 401) {
        localStorage.removeItem("bulkmail_token");
        setIsAuthenticated(false);
      } else {
        setContactsError(
          error.response?.data?.message ||
            error.message ||
            "Unable to load contacts."
        );
      }
    } finally {
      setContactsLoading(false);
    }
  }, [contactSearch, contactStatus, contactPage]);


  useEffect(() => {
  // Save the current page in browser history
  window.history.replaceState(
    { bulkMailPage: activePage },
    "",
    `#${encodeURIComponent(activePage)}`
  );

  const handleBrowserNavigation = (event) => {
    const previousPage =
      event.state?.bulkMailPage || "Dashboard";

    setActivePage(previousPage);
    setSidebarOpen(false);
    setMessage("");
  };

  window.addEventListener(
    "popstate",
    handleBrowserNavigation
  );

  return () => {
    window.removeEventListener(
      "popstate",
      handleBrowserNavigation
    );
  };
}, [activePage]);

  // ==========================================
  // AUTHENTICATION CHECK
  // ==========================================

  useEffect(() => {
    const checkAuthentication = async () => {
      const token = localStorage.getItem("bulkmail_token");

      if (!token) {
        setAuthChecking(false);
        setAnalyticsLoading(false);
        return;
      }

      try {
        const response = await API.get("/dashboard/analytics");

        if (!response.data.success) {
          throw new Error("Unable to verify dashboard access.");
        }

        setAnalytics(response.data.analytics);
        setIsAuthenticated(true);
        setAnalyticsError("");
      } catch (error) {
        console.error("Authentication check error:", error);

        if (error.response?.status === 401) {
          localStorage.removeItem("bulkmail_token");
          setIsAuthenticated(false);
        } else {
          setIsAuthenticated(true);
          setAnalyticsError(
            error.response?.data?.message ||
              "Unable to load dashboard analytics."
          );
        }
      } finally {
        setAuthChecking(false);
        setAnalyticsLoading(false);
      }
    };

    checkAuthentication();
  }, []);

  // ==========================================
  // LOAD DATA AFTER LOGIN
  // ==========================================

  useEffect(() => {
    if (isAuthenticated) {
      fetchCampaigns();
      fetchPerformance();
    }
  }, [isAuthenticated, fetchCampaigns, fetchPerformance]);

  useEffect(() => {
    if (isAuthenticated && activePage === "Contacts") {
      fetchContacts();
    }
  }, [isAuthenticated, activePage, fetchContacts]);

  // ==========================================
  // CSV VALIDATION FOR CAMPAIGNS
  // ==========================================

  const onDrop = (acceptedFiles) => {
    const file = acceptedFiles[0];
    if (!file) return;

    setMessage("");

    Papa.parse(file, {
      skipEmptyLines: true,

      complete: (results) => {
        const rows = results.data.flat().map((item) =>
          String(item).trim()
        );

        const validEmail = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
        const unique = new Set();

        let invalid = 0;
        let duplicate = 0;

        rows.forEach((value) => {
          if (!value) return;

          if (
            value.toLowerCase() === "email" ||
            value.toLowerCase() === "email address"
          ) {
            return;
          }

          if (!validEmail.test(value)) {
            invalid++;
            return;
          }

          const normalized = value.toLowerCase();

          if (unique.has(normalized)) {
            duplicate++;
          } else {
            unique.add(normalized);
          }
        });

        setEmails(Array.from(unique));
        setInvalidCount(invalid);
        setDuplicateCount(duplicate);
        setFileName(file.name);
      },

      error: () => {
        setMessage("Unable to read this CSV file.");
      },
    });
  };

  const {
    getRootProps,
    getInputProps,
    isDragActive,
  } = useDropzone({
    onDrop,
    accept: { "text/csv": [".csv"] },
    multiple: false,
  });

  // ==========================================
  // CREATE CAMPAIGN
  // ==========================================

  const sendEmails = async () => {
  if (!subject.trim() || !emailText.trim() || emails.length === 0) {
    setMessage(
      "Please enter a subject, email content and valid recipients."
    );
    return;
  }

  setSending(true);
  setMessage("");

  try {
    // First: Create campaign
    const response = await API.post("/", {
      subject: subject.trim(),
      text: emailText.trim(),
      emails,
    });

    const campaignId = response.data.campaign.id;

    // Second: Immediately send campaign
    setMessage("Campaign created. Sending emails...");

    const deliveryResponse = await API.post(
      `/campaigns/${campaignId}/send`
    );

    setMessage(
      deliveryResponse.data.message ||
      "Campaign delivery completed."
    );

    setSubject("");
    setEmailText("");
    setEmails([]);
    setFileName("");
    setInvalidCount(0);
    setDuplicateCount(0);

    await Promise.all([
      fetchCampaigns(),
      fetchAnalytics(),
      fetchPerformance(),
    ]);

  } catch (error) {
    console.error("Campaign error:", error);

    if (error.response?.status === 401) {
      localStorage.removeItem("bulkmail_token");
      setIsAuthenticated(false);
      setMessage("Your session expired. Please login again.");
    } else {
      setMessage(
        error.response?.data?.message ||
        "Campaign delivery failed. Check the campaign status."
      );

      await Promise.all([
        fetchCampaigns(),
        fetchAnalytics(),
        fetchPerformance(),
      ]);
    }
  } finally {
    setSending(false);
  }
};

  // ==========================================
  // CONTACT FORM
  // ==========================================

  const openAddContact = () => {
    setEditingContactId(null);
    setContactForm(emptyContact);
    setContactMessage("");
    setContactModalOpen(true);
  };

  const openEditContact = (contact) => {
    setEditingContactId(contact._id);

    setContactForm({
      name: contact.name || "",
      email: contact.email || "",
      phone: contact.phone || "",
      company: contact.company || "",
      groups: Array.isArray(contact.groups)
        ? contact.groups.join(", ")
        : "",
      tags: Array.isArray(contact.tags)
        ? contact.tags.join(", ")
        : "",
      status: contact.status || "Subscribed",
    });

    setContactMessage("");
    setContactModalOpen(true);
  };

  const handleContactFormChange = (e) => {
    const { name, value } = e.target;

    setContactForm((previous) => ({
      ...previous,
      [name]: value,
    }));
  };

  const saveContact = async (e) => {
    e.preventDefault();

    if (!contactForm.email.trim()) {
      setContactMessage("Email address is required.");
      return;
    }

    setContactSaving(true);
    setContactMessage("");

    const payload = {
      name: contactForm.name.trim(),
      email: contactForm.email.trim().toLowerCase(),
      phone: contactForm.phone.trim(),
      company: contactForm.company.trim(),
      groups: contactForm.groups
        .split(",")
        .map((item) => item.trim())
        .filter(Boolean),
      tags: contactForm.tags
        .split(",")
        .map((item) => item.trim())
        .filter(Boolean),
      status: contactForm.status,
    };

    try {
      if (editingContactId) {
        await API.put(
          `/api/contacts/${editingContactId}`,
          payload
        );
      } else {
        await API.post("/api/contacts", payload);
      }

      setContactModalOpen(false);
      setContactForm(emptyContact);
      await Promise.all([fetchContacts(), fetchAnalytics()]);
    } catch (error) {
      setContactMessage(
        error.response?.data?.message ||
          "Unable to save contact."
      );
    } finally {
      setContactSaving(false);
    }
  };

  // ==========================================
  // DELETE CONTACT
  // ==========================================

  const deleteContact = async (contact) => {
    const confirmed = window.confirm(
      `Are you sure you want to delete ${contact.email}?`
    );

    if (!confirmed) return;

    try {
      await API.delete(`/api/contacts/${contact._id}`);
      await Promise.all([fetchContacts(), fetchAnalytics()]);
    } catch (error) {
      alert(
        error.response?.data?.message ||
          "Unable to delete contact."
      );
    }
  };

  // ==========================================
  // IMPORT CONTACT CSV
  // ==========================================

  const importContacts = async (file) => {
    if (!file) return;

    if (file.size > 5 * 1024 * 1024) {
      setImportMessage("File size must be less than 5 MB.");
      return;
    }

    setImportLoading(true);
    setImportMessage("");
    setImportFileName(file.name);

    try {
      const formData = new FormData();
      formData.append("file", file);

      const response = await API.post(
        "/api/contacts/import",
        formData,
        {
          headers: {
            "Content-Type": "multipart/form-data",
          },
        }
      );

      const result = response.data;

      setImportMessage(
        result.message ||
          `Import completed. Imported: ${result.imported || 0}, skipped duplicates: ${result.skippedDuplicates || 0}, invalid: ${result.invalid || 0}.`
      );

      setContactPage(1);

      await Promise.all([
        fetchContacts(),
        fetchAnalytics(),
      ]);
    } catch (error) {
      setImportMessage(
        error.response?.data?.message ||
          "Unable to import contacts."
      );
    } finally {
      setImportLoading(false);
    }
  };

  // ==========================================
  // CONTACT FILE DROPZONE
  // ==========================================

  const onContactDrop = (acceptedFiles) => {
    if (acceptedFiles[0]) {
      importContacts(acceptedFiles[0]);
    }
  };

  const {
    getRootProps: getContactRootProps,
    getInputProps: getContactInputProps,
    isDragActive: isContactDragActive,
  } = useDropzone({
    onDrop: onContactDrop,
    accept: { "text/csv": [".csv"] },
    multiple: false,
  });

  // ==========================================
  // EXPORT CONTACTS
  // ==========================================

  const exportContacts = async () => {
    try {
      const response = await API.get("/api/contacts/export", {
        responseType: "blob",
      });

      const blob = new Blob([response.data], {
        type: "text/csv;charset=utf-8;",
      });

      const url = window.URL.createObjectURL(blob);
      const link = document.createElement("a");

      link.href = url;
      link.download = "bulkmail-contacts.csv";

      document.body.appendChild(link);
      link.click();
      link.remove();

      window.URL.revokeObjectURL(url);
    } catch (error) {
      alert(
        error.response?.data?.message ||
          "Unable to export contacts."
      );
    }
  };

  // ==========================================
  // CAMPAIGN SEARCH
  // ==========================================

  const filteredCampaigns = campaigns.filter((campaign) =>
    campaign.name.toLowerCase().includes(search.toLowerCase())
  );

  // ==========================================
  // NAVIGATION
  // ==========================================

 const navigate = (page) => {
  if (page === activePage) return;

  window.history.pushState(
    { bulkMailPage: page },
    "",
    `#${encodeURIComponent(page)}`
  );

  setActivePage(page);
  setSidebarOpen(false);
  setMessage("");
};


  // ==========================================
  // AUTHENTICATION LOADING
  // ==========================================

  if (authChecking) {
    return (
      <div
        style={{
          minHeight: "100vh",
          display: "grid",
          placeItems: "center",
          fontFamily: "Arial",
          color: "#536fe8",
        }}
      >
        Loading BulkMail...
      </div>
    );
  }

  // ==========================================
  // LOGIN SCREEN
  // ==========================================

  if (!isAuthenticated) {
    return (
      <Login
        onLogin={() => {
          setIsAuthenticated(true);
          fetchAnalytics();
        }}
      />
    );
  }

  // ==========================================
  // MAIN APPLICATION
  // ==========================================

  return (
    <div className="app-shell">
      <Sidebar
  sidebarOpen={sidebarOpen}
  setSidebarOpen={setSidebarOpen}
  menuItems={menuItems}
  activePage={activePage}
  navigate={navigate}
  campaigns={campaigns}
  selectedPlan={selectedPlan}
/>

      <main className="main-area">
        <Header
  activePage={activePage}
  setSidebarOpen={setSidebarOpen}
  theme={theme}
  toggleTheme={toggleTheme}
  onProfileClick={() => navigate("Profile")}
/>
        <div className="page-content">
          {activePage === "Dashboard" && (
  <Dashboard
    navigate={navigate}
    analyticsError={analyticsError}
    fetchAnalytics={fetchAnalytics}
    analytics={analytics}
    analyticsLoading={analyticsLoading}
    performancePeriod={performancePeriod}
    setPerformancePeriod={setPerformancePeriod}
    performance={performance}
    performanceLoading={performanceLoading}
    performanceError={performanceError}
    fetchPerformance={fetchPerformance}
    campaigns={campaigns}
    StatCard={StatCard}
    PerformanceChart={PerformanceChart}
    CampaignTable={CampaignTable}
  />
)}
 {activePage === "Contacts" && (
  <Contacts
    exportContacts={exportContacts}
    openAddContact={openAddContact}
    totalContacts={totalContacts}
    contactsLoading={contactsLoading}
    contacts={contacts}
    StatCard={StatCard}
    getContactRootProps={getContactRootProps}
    getContactInputProps={getContactInputProps}
    isContactDragActive={isContactDragActive}
    importLoading={importLoading}
    importFileName={importFileName}
    importMessage={importMessage}
    fetchContacts={fetchContacts}
    contactSearch={contactSearch}
    setContactSearch={setContactSearch}
    contactPage={contactPage}
    setContactPage={setContactPage}
    contactStatus={contactStatus}
    setContactStatus={setContactStatus}
    contactsError={contactsError}
    totalContactPages={totalContactPages}
    openEditContact={openEditContact}
    deleteContact={deleteContact}
    contactModalOpen={contactModalOpen}
    setContactModalOpen={setContactModalOpen}
    editingContactId={editingContactId}
    saveContact={saveContact}
    contactForm={contactForm}
    handleContactFormChange={handleContactFormChange}
    contactMessage={contactMessage}
    contactSaving={contactSaving}
  />
)}
{activePage === "Groups & Segments" && <Groups />}
{activePage === "Email Templates" && (
  <EmailTemplates />
)}
{activePage === "Campaigns" && (
  <Campaigns
    navigate={navigate}
    search={search}
    setSearch={setSearch}
    filteredCampaigns={filteredCampaigns}
    CampaignTable={CampaignTable}
  />
)}
{activePage === "Create Campaign" && (
  <CreateCampaign
    navigate={navigate}
    subject={subject}
    setSubject={setSubject}
    emailText={emailText}
    setEmailText={setEmailText}
    getRootProps={getRootProps}
    getInputProps={getInputProps}
    isDragActive={isDragActive}
    fileName={fileName}
    emails={emails}
    invalidCount={invalidCount}
    duplicateCount={duplicateCount}
    message={message}
    sendEmails={sendEmails}
    sending={sending}
  />
)}
{activePage === "Bulk Sender" && (
  <BulkSender
    subject={subject}
    setSubject={setSubject}
    emailText={emailText}
    setEmailText={setEmailText}
    getRootProps={getRootProps}
    getInputProps={getInputProps}
    isDragActive={isDragActive}
    fileName={fileName}
    emails={emails}
    invalidCount={invalidCount}
    duplicateCount={duplicateCount}
    message={message}
    sendEmails={sendEmails}
    sending={sending}
    navigate={navigate}
  />
)}
{activePage === "Scheduled" && (
  <Scheduled
    campaigns={campaigns}
    navigate={navigate}
    onRefresh={fetchCampaigns}
  />
)}
{activePage === "Analytics" && (
  <Analytics
    analytics={analytics}
    analyticsLoading={analyticsLoading}
    analyticsError={analyticsError}
    fetchAnalytics={fetchAnalytics}
    performancePeriod={performancePeriod}
    setPerformancePeriod={setPerformancePeriod}
    performance={performance}
    performanceLoading={performanceLoading}
    performanceError={performanceError}
    fetchPerformance={fetchPerformance}
    campaigns={campaigns}
    StatCard={StatCard}
    PerformanceChart={PerformanceChart}
    CampaignTable={CampaignTable}
  />
)}
{activePage === "Automation" && (
  <Automation navigate={navigate} />
)}
{activePage === "Settings" && (
  <Settings selectedPlan={selectedPlan} />
)}
{activePage === "Plans" && (
  <Plans
    selectedPlan={selectedPlan}
    onSelectPlan={handlePlanChange}
  />
)}
{activePage === "Profile" && (
  <Profile
    selectedPlan={selectedPlan}
    navigate={navigate}
  />
)}
          {![
  "Dashboard",
  "Contacts",
  "Groups & Segments",
  "Email Templates",
  "Campaigns",
  "Create Campaign",
  "Bulk Sender",
  "Scheduled",
  "Analytics",
  "Automation",
  "Settings",
  "Plans",
  "Profile",
].includes(activePage) && (
  <Placeholder
    activePage={activePage}
    navigate={navigate}
  />
)}
        </div>

        <footer className="footer">
          <span>© 2026 BulkMail. All rights reserved.</span>
          <span>
            Made for better conversations <b>✦</b>
          </span>
        </footer>
      </main>
    </div>
  );
}
export default App;