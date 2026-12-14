const express = require("express");
const Contact = require("../models/Contact");
const Automation = require("../models/Automation");

const multer = require("multer");
const csv = require("csv-parser");
const { Parser } = require("json2csv");
const fs = require("fs");
const os = require("os");

const { protect } = require("../middleware/authMiddleware");

const {
  executeAutomationForContact,
} = require("../services/automationService");

const router = express.Router();

router.use(protect);

// ==========================================
// CONFIGURATION
// ==========================================

const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const allowedStatuses = ["Subscribed", "Unsubscribed"];

// Validate optional birthday in YYYY-MM-DD format.
const parseBirthday = (value) => {
  if (value === undefined || value === null || value === "") {
    return {
      valid: true,
      birthday: null,
    };
  }

  if (typeof value !== "string") {
    return {
      valid: false,
      birthday: null,
    };
  }

  const trimmedValue = value.trim();

  if (!/^\d{4}-\d{2}-\d{2}$/.test(trimmedValue)) {
    return {
      valid: false,
      birthday: null,
    };
  }

  const date = new Date(`${trimmedValue}T00:00:00.000Z`);

  if (
    Number.isNaN(date.getTime()) ||
    date.toISOString().slice(0, 10) !== trimmedValue
  ) {
    return {
      valid: false,
      birthday: null,
    };
  }

  return {
    valid: true,
    birthday: date,
  };
};

const normalizeArray = (value) => {
  if (!Array.isArray(value)) return [];

  return [
    ...new Set(
      value
        .filter((item) => typeof item === "string")
        .map((item) => item.trim())
        .filter(Boolean)
    ),
  ];
};

const upload = multer({
  dest: os.tmpdir(),
  limits: {
    fileSize: 5 * 1024 * 1024,
    files: 1,
  },
  fileFilter: (req, file, cb) => {
    const isCsv =
      file.mimetype === "text/csv" ||
      file.originalname.toLowerCase().endsWith(".csv");

    if (isCsv) {
      return cb(null, true);
    }

    cb(new Error("Only CSV files are allowed."));
  },
});

// ==========================================
// WELCOME EMAIL AUTOMATION
// ==========================================

const triggerWelcomeAutomations = async (contact) => {
  try {
    if (
      !contact ||
      contact.status !== "Subscribed" ||
      process.env.ENABLE_EMAIL_DELIVERY !== "true"
    ) {
      return;
    }

    const automations = await Automation.find({
      isActive: true,
      type: "Welcome Email",
      trigger: {
        $in: ["Contact Created", "After Signup"],
      },
    });

    for (const automation of automations) {
      try {
        const result = await executeAutomationForContact({
          automationId: automation._id,
          contactId: contact._id,
          trigger: automation.trigger,
        });

        if (!result.success && !result.skipped) {
          console.error(
            `Welcome automation failed (${automation._id}):`,
            result.message
          );
        }
      } catch (error) {
        console.error(
          `Welcome automation error (${automation._id}):`,
          error.message
        );
      }
    }
  } catch (error) {
    console.error(
      "Welcome automation trigger error:",
      error.message
    );
  }
};

// ==========================================
// 1. ADD A NEW CONTACT
// POST /api/contacts
// ADMIN ONLY
// ==========================================

router.post("/", async (req, res) => {
  try {
    const {
      name,
      email,
      phone,
      company,
      birthday,
      groups,
      tags,
    } = req.body;

    if (
      !email ||
      typeof email !== "string" ||
      !emailRegex.test(email.trim())
    ) {
      return res.status(400).json({
        success: false,
        message: "Please provide a valid email address.",
      });
    }

    const parsedBirthday = parseBirthday(birthday);

    if (!parsedBirthday.valid) {
      return res.status(400).json({
        success: false,
        message: "Birthday must be a valid date in YYYY-MM-DD format.",
      });
    }

    const normalizedEmail = email.trim().toLowerCase();

    const existingContact = await Contact.findOne({
      email: normalizedEmail,
    });

    if (existingContact) {
      return res.status(409).json({
        success: false,
        message: "A contact with this email already exists.",
      });
    }

    const contact = await Contact.create({
      name,
      email: normalizedEmail,
      phone,
      company,
      birthday: parsedBirthday.birthday,
      groups: normalizeArray(groups),
      tags: normalizeArray(tags),
      source: "Manual",
    });

    // Trigger Welcome Email automation.
    await triggerWelcomeAutomations(contact);

    return res.status(201).json({
      success: true,
      message: "Contact added successfully.",
      contact,
    });
  } catch (error) {
    if (error.code === 11000) {
      return res.status(409).json({
        success: false,
        message: "A contact with this email already exists.",
      });
    }

    if (error.name === "ValidationError") {
      return res.status(400).json({
        success: false,
        message: error.message,
      });
    }

    console.error("Add contact error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to add contact.",
    });
  }
});

// ==========================================
// 2. GET CONTACTS
// SEARCH + FILTER + PAGINATION
// GET /api/contacts
// ADMIN ONLY
// ==========================================

router.get("/", async (req, res) => {
  try {
    const {
      search = "",
      status,
      group,
      page = 1,
      limit = 20,
    } = req.query;

    const currentPage = Math.max(1, parseInt(page, 10) || 1);

    const pageLimit = Math.min(
      100,
      Math.max(1, parseInt(limit, 10) || 20)
    );

    const filter = {};

    if (search.trim()) {
      const escapedSearch = search.trim().replace(
        /[.*+?^${}()|[\]\\]/g,
        "\\$&"
      );

      filter.$or = [
        { name: { $regex: escapedSearch, $options: "i" } },
        { email: { $regex: escapedSearch, $options: "i" } },
        { company: { $regex: escapedSearch, $options: "i" } },
      ];
    }

    if (status) {
      if (!allowedStatuses.includes(status)) {
        return res.status(400).json({
          success: false,
          message: "Invalid contact status.",
        });
      }

      filter.status = status;
    }

    if (group) {
      filter.groups = group.trim();
    }

    const totalContacts = await Contact.countDocuments(filter);

    const contacts = await Contact.find(filter)
      .sort({ createdAt: -1 })
      .skip((currentPage - 1) * pageLimit)
      .limit(pageLimit);

    return res.status(200).json({
      success: true,
      totalContacts,
      currentPage,
      totalPages: Math.ceil(totalContacts / pageLimit),
      contacts,
    });
  } catch (error) {
    console.error("Fetch contacts error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to fetch contacts.",
    });
  }
});

// ==========================================
// 3. CSV IMPORT
// POST /api/contacts/import
// ADMIN ONLY
//
// CSV columns:
// name,email,phone,company,birthday,groups,tags
//
// Birthday format: YYYY-MM-DD
// ==========================================

router.post("/import", upload.single("file"), async (req, res) => {
  const filePath = req.file?.path;

  try {
    if (!req.file) {
      return res.status(400).json({
        success: false,
        message: "Please upload a CSV file.",
      });
    }

    const contacts = [];

    await new Promise((resolve, reject) => {
      fs.createReadStream(filePath)
        .pipe(csv())
        .on("data", (row) => contacts.push(row))
        .on("end", resolve)
        .on("error", reject);
    });

    if (contacts.length === 0) {
      return res.status(400).json({
        success: false,
        message: "CSV file is empty or has no data rows.",
      });
    }

    if (contacts.length > 5000) {
      return res.status(400).json({
        success: false,
        message: "Maximum 5000 CSV rows are allowed.",
      });
    }

    const validContacts = [];
    const invalidRows = [];
    const seenEmails = new Set();

    contacts.forEach((row, index) => {
      const email = (row.email || "").trim().toLowerCase();

      if (!emailRegex.test(email)) {
        invalidRows.push({
          row: index + 2,
          email,
          reason: "Invalid or missing email address.",
        });
        return;
      }

      if (seenEmails.has(email)) {
        invalidRows.push({
          row: index + 2,
          email,
          reason: "Duplicate email inside CSV.",
        });
        return;
      }

      const parsedBirthday = parseBirthday(row.birthday);

      if (!parsedBirthday.valid) {
        invalidRows.push({
          row: index + 2,
          email,
          reason: "Invalid birthday. Use YYYY-MM-DD format.",
        });
        return;
      }

      seenEmails.add(email);

      validContacts.push({
        name: (row.name || "").trim(),
        email,
        phone: (row.phone || "").trim(),
        company: (row.company || "").trim(),
        birthday: parsedBirthday.birthday,

        groups: row.groups
          ? row.groups.split(";").map((item) => item.trim()).filter(Boolean)
          : [],

        tags: row.tags
          ? row.tags.split(";").map((item) => item.trim()).filter(Boolean)
          : [],

        source: "CSV",
      });
    });

    const existingContacts = await Contact.find({
      email: {
        $in: validContacts.map((contact) => contact.email),
      },
    }).select("email");

    const existingEmails = new Set(
      existingContacts.map((contact) => contact.email)
    );

    const newContacts = validContacts.filter(
      (contact) => !existingEmails.has(contact.email)
    );

    const skippedDuplicates =
      validContacts.length - newContacts.length;

    let importedContacts = [];

    if (newContacts.length > 0) {
      importedContacts = await Contact.insertMany(newContacts, {
        ordered: false,
      });
    }

    // Trigger Welcome Email automations for imported contacts.
    // Process in the background so large CSV imports do not
    // keep the HTTP request waiting for email delivery.
    if (importedContacts.length > 0) {
      setImmediate(async () => {
        for (const contact of importedContacts) {
          await triggerWelcomeAutomations(contact);
        }
      });
    }

    return res.status(200).json({
      success: true,
      message: "CSV import completed.",
      totalRows: contacts.length,
      imported: importedContacts.length,
      skippedDuplicates,
      invalid: invalidRows.length,
      invalidRows,
      welcomeAutomationTriggered:
        importedContacts.length > 0,
    });
  } catch (error) {
    console.error("CSV import error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to import CSV file.",
    });
  } finally {
    if (filePath) {
      fs.promises.unlink(filePath).catch(() => {});
    }
  }
});

// ==========================================
// 4. CSV EXPORT
// GET /api/contacts/export
// ADMIN ONLY
// ==========================================

router.get("/export", async (req, res) => {
  try {
    const contacts = await Contact.find()
      .select("-__v")
      .sort({ createdAt: -1 })
      .lean();

    const fields = [
      "name",
      "email",
      "phone",
      "company",
      "birthday",
      "groups",
      "tags",
      "status",
      "source",
      "createdAt",
    ];

    const parser = new Parser({
      fields,
      transforms: [
        (contact) => ({
          ...contact,
          birthday: contact.birthday
            ? new Date(contact.birthday).toISOString().slice(0, 10)
            : "",
          groups: (contact.groups || []).join(";"),
          tags: (contact.tags || []).join(";"),
        }),
      ],
    });

    const csvData = parser.parse(contacts);

    res.setHeader("Content-Type", "text/csv; charset=utf-8");

    res.setHeader(
      "Content-Disposition",
      'attachment; filename="bulkmail-contacts.csv"'
    );

    return res.status(200).send("\uFEFF" + csvData);
  } catch (error) {
    console.error("CSV export error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to export contacts.",
    });
  }
});

// ==========================================
// 5. GET A SINGLE CONTACT
// GET /api/contacts/:id
// ADMIN ONLY
// ==========================================

router.get("/:id", async (req, res) => {
  try {
    if (!/^[a-f\d]{24}$/i.test(req.params.id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid contact ID.",
      });
    }

    const contact = await Contact.findById(req.params.id);

    if (!contact) {
      return res.status(404).json({
        success: false,
        message: "Contact not found.",
      });
    }

    return res.status(200).json({
      success: true,
      contact,
    });
  } catch (error) {
    console.error("Get contact error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to fetch contact.",
    });
  }
});

// ==========================================
// 6. UPDATE A CONTACT
// PUT /api/contacts/:id
// ADMIN ONLY
// ==========================================

router.put("/:id", async (req, res) => {
  try {
    if (!/^[a-f\d]{24}$/i.test(req.params.id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid contact ID.",
      });
    }

    const contact = await Contact.findById(req.params.id);

    if (!contact) {
      return res.status(404).json({
        success: false,
        message: "Contact not found.",
      });
    }

    const {
      name,
      email,
      phone,
      company,
      birthday,
      groups,
      tags,
      status,
    } = req.body;

    if (email !== undefined) {
      if (
        typeof email !== "string" ||
        !emailRegex.test(email.trim())
      ) {
        return res.status(400).json({
          success: false,
          message: "Please provide a valid email address.",
        });
      }

      contact.email = email.trim().toLowerCase();
    }

    if (birthday !== undefined) {
      const parsedBirthday = parseBirthday(birthday);

      if (!parsedBirthday.valid) {
        return res.status(400).json({
          success: false,
          message: "Birthday must be a valid date in YYYY-MM-DD format.",
        });
      }

      contact.birthday = parsedBirthday.birthday;
    }

    if (name !== undefined) contact.name = name;
    if (phone !== undefined) contact.phone = phone;
    if (company !== undefined) contact.company = company;

    if (groups !== undefined) {
      contact.groups = normalizeArray(groups);
    }

    if (tags !== undefined) {
      contact.tags = normalizeArray(tags);
    }

    if (status !== undefined) {
      if (!allowedStatuses.includes(status)) {
        return res.status(400).json({
          success: false,
          message: "Invalid contact status.",
        });
      }

      contact.status = status;
    }

    await contact.save();

    return res.status(200).json({
      success: true,
      message: "Contact updated successfully.",
      contact,
    });
  } catch (error) {
    if (error.code === 11000) {
      return res.status(409).json({
        success: false,
        message: "Another contact already uses this email.",
      });
    }

    if (error.name === "ValidationError") {
      return res.status(400).json({
        success: false,
        message: error.message,
      });
    }

    console.error("Update contact error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to update contact.",
    });
  }
});

// ==========================================
// 7. DELETE A CONTACT
// DELETE /api/contacts/:id
// ADMIN ONLY
// ==========================================

router.delete("/:id", async (req, res) => {
  try {
    if (!/^[a-f\d]{24}$/i.test(req.params.id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid contact ID.",
      });
    }

    const contact = await Contact.findByIdAndDelete(req.params.id);

    if (!contact) {
      return res.status(404).json({
        success: false,
        message: "Contact not found.",
      });
    }

    return res.status(200).json({
      success: true,
      message: "Contact deleted successfully.",
    });
  } catch (error) {
    console.error("Delete contact error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to delete contact.",
    });
  }
});

// ==========================================
// MULTER ERROR HANDLER
// ==========================================

router.use((error, req, res, next) => {
  if (error instanceof multer.MulterError) {
    return res.status(400).json({
      success: false,
      message:
        error.code === "LIMIT_FILE_SIZE"
          ? "CSV file cannot exceed 5 MB."
          : "CSV upload failed.",
    });
  }

  if (error.message === "Only CSV files are allowed.") {
    return res.status(400).json({
      success: false,
      message: error.message,
    });
  }

  console.error("Contact route error:", error);

  return res.status(500).json({
    success: false,
    message: "An unexpected contact API error occurred.",
  });
});

module.exports = router;