const express = require("express");
const mongoose = require("mongoose");

const Group = require("../models/Group");
const Contact = require("../models/Contact");
const { protect } = require("../middleware/authMiddleware");

const router = express.Router();

router.use(protect);

const isValidId = (id) => mongoose.Types.ObjectId.isValid(id);

// ==========================================
// 1. CREATE A NEW GROUP
// ==========================================

router.post("/", async (req, res) => {
  try {
    const { name, description } = req.body;

    if (!name || typeof name !== "string" || !name.trim()) {
      return res.status(400).json({
        success: false,
        message: "Group name is required.",
      });
    }

    const normalizedName = name.trim();

    const existingGroup = await Group.findOne({
      nameKey: normalizedName.toLowerCase(),
    });

    if (existingGroup) {
      return res.status(409).json({
        success: false,
        message: "A group with this name already exists.",
      });
    }

    const group = await Group.create({
      name: normalizedName,
      description: description || "",
    });

    return res.status(201).json({
      success: true,
      message: "Group created successfully.",
      group,
    });
  } catch (error) {
    if (error.code === 11000) {
      return res.status(409).json({
        success: false,
        message: "A group with this name already exists.",
      });
    }

    if (error.name === "ValidationError") {
      return res.status(400).json({
        success: false,
        message: error.message,
      });
    }

    console.error("Create group error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to create group.",
    });
  }
});

// ==========================================
// 2. GET ALL GROUPS WITH CONTACT COUNTS
// ==========================================

router.get("/", async (req, res) => {
  try {
    const groups = await Group.find().sort({ createdAt: -1 }).lean();

    const groupsWithCounts = await Promise.all(
      groups.map(async (group) => {
        const contactCount = await Contact.countDocuments({
          groups: group.name,
        });

        return {
          ...group,
          contactCount,
        };
      })
    );

    return res.status(200).json({
      success: true,
      totalGroups: groupsWithCounts.length,
      groups: groupsWithCounts,
    });
  } catch (error) {
    console.error("Fetch groups error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to fetch groups.",
    });
  }
});

// ==========================================
// 3. GET A SINGLE GROUP WITH ITS CONTACTS
// ==========================================

router.get("/:id", async (req, res) => {
  try {
    if (!isValidId(req.params.id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid group ID.",
      });
    }

    const group = await Group.findById(req.params.id);

    if (!group) {
      return res.status(404).json({
        success: false,
        message: "Group not found.",
      });
    }

    const contacts = await Contact.find({
      groups: group.name,
    }).sort({ createdAt: -1 });

    return res.status(200).json({
      success: true,
      group,
      totalContacts: contacts.length,
      contacts,
    });
  } catch (error) {
    console.error("Get group error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to fetch group.",
    });
  }
});

// ==========================================
// 4. UPDATE / RENAME A GROUP
// ==========================================

router.put("/:id", async (req, res) => {
  try {
    if (!isValidId(req.params.id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid group ID.",
      });
    }

    const group = await Group.findById(req.params.id);

    if (!group) {
      return res.status(404).json({
        success: false,
        message: "Group not found.",
      });
    }

    const { name, description } = req.body;

    if (name !== undefined) {
      if (typeof name !== "string" || !name.trim()) {
        return res.status(400).json({
          success: false,
          message: "Group name cannot be empty.",
        });
      }

      const newName = name.trim();

      const duplicate = await Group.findOne({
        nameKey: newName.toLowerCase(),
        _id: { $ne: group._id },
      });

      if (duplicate) {
        return res.status(409).json({
          success: false,
          message: "Another group already uses this name.",
        });
      }

      const oldName = group.name;

      if (oldName !== newName) {
        group.name = newName;
        await group.save();

        // Update the group name in every associated contact.
        await Contact.updateMany(
          { groups: oldName },
          {
            $set: {
              "groups.$[groupName]": newName,
            },
          },
          {
            arrayFilters: [{ groupName: oldName }],
          }
        );
      }
    }

    if (description !== undefined) {
      if (typeof description !== "string") {
        return res.status(400).json({
          success: false,
          message: "Description must be a string.",
        });
      }

      group.description = description.trim();
    }

    await group.save();

    return res.status(200).json({
      success: true,
      message: "Group updated successfully.",
      group,
    });
  } catch (error) {
    if (error.code === 11000) {
      return res.status(409).json({
        success: false,
        message: "A group with this name already exists.",
      });
    }

    console.error("Update group error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to update group.",
    });
  }
});

// ==========================================
// 5. ADD A CONTACT TO A GROUP
// ==========================================

router.post("/:id/contacts/:contactId", async (req, res) => {
  try {
    const { id, contactId } = req.params;

    if (!isValidId(id) || !isValidId(contactId)) {
      return res.status(400).json({
        success: false,
        message: "Invalid group or contact ID.",
      });
    }

    const group = await Group.findById(id);

    if (!group) {
      return res.status(404).json({
        success: false,
        message: "Group not found.",
      });
    }

    const contact = await Contact.findById(contactId);

    if (!contact) {
      return res.status(404).json({
        success: false,
        message: "Contact not found.",
      });
    }

    const alreadyMember = contact.groups.includes(group.name);

    if (alreadyMember) {
      return res.status(200).json({
        success: true,
        message: "Contact is already a member of this group.",
        contact,
      });
    }

    contact.groups.push(group.name);

    await contact.save();

    return res.status(200).json({
      success: true,
      message: "Contact added to group successfully.",
      contact,
    });
  } catch (error) {
    console.error("Add group member error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to add contact to group.",
    });
  }
});

// ==========================================
// 6. REMOVE A CONTACT FROM A GROUP
// ==========================================

router.delete("/:id/contacts/:contactId", async (req, res) => {
  try {
    const { id, contactId } = req.params;

    if (!isValidId(id) || !isValidId(contactId)) {
      return res.status(400).json({
        success: false,
        message: "Invalid group or contact ID.",
      });
    }

    const group = await Group.findById(id);

    if (!group) {
      return res.status(404).json({
        success: false,
        message: "Group not found.",
      });
    }

    const contact = await Contact.findById(contactId);

    if (!contact) {
      return res.status(404).json({
        success: false,
        message: "Contact not found.",
      });
    }

    contact.groups = contact.groups.filter(
      (groupName) => groupName !== group.name
    );

    await contact.save();

    return res.status(200).json({
      success: true,
      message: "Contact removed from group successfully.",
      contact,
    });
  } catch (error) {
    console.error("Remove group member error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to remove contact from group.",
    });
  }
});

// ==========================================
// 7. DELETE A GROUP
// ==========================================

router.delete("/:id", async (req, res) => {
  try {
    if (!isValidId(req.params.id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid group ID.",
      });
    }

    const group = await Group.findById(req.params.id);

    if (!group) {
      return res.status(404).json({
        success: false,
        message: "Group not found.",
      });
    }

    // Remove this group from all associated contacts.
    await Contact.updateMany(
      { groups: group.name },
      { $pull: { groups: group.name } }
    );

    await Group.findByIdAndDelete(req.params.id);

    return res.status(200).json({
      success: true,
      message: "Group deleted successfully.",
    });
  } catch (error) {
    console.error("Delete group error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to delete group.",
    });
  }
});

module.exports = router;
