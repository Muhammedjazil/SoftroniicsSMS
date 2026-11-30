const mongoose = require("mongoose");
const MentorCard = require("../Models/mentorCardModel");
const Intern = require("../Models/internModel");
const Batch = require("../Models/batchModel");
const { Staff } = require("../Models/staffModel");
const { User } = require("../Models/userModel");

require("../Models/branchModel");
require("../Models/courseModel");

// Ensure legacy unique index on (internId, week, mentorId) does not block daily cards
MentorCard.collection
  .dropIndex("internId_1_week_1_mentorId_1")
  .catch(() => {});

const getInitials = (name = "") => {
  const parts = String(name).trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "IN";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
};

const formatCardResponse = (card) => {
  const mentorDisplay =
    card.mentorId?.fullName ||
    card.mentorId?.name ||
    card.mentorName ||
    "Mentor";

  return {
    _id: card._id,
    internId: card.internId,
    date: card.startDate || card.createdAt,
    startDate: card.startDate,
    endDate: card.endDate,
    subject: card.subject || "",
    topic: card.topic || "",
    isTest: Boolean(card.isTest),
    test_name: card.test_name || "",
    test_marks:
      typeof card.test_marks === "number" ? card.test_marks : null,
    test_total:
      typeof card.test_total === "number" ? card.test_total : null,
    note: card.note || "",
    mentorId: card.mentorId?._id || card.mentorId || null,
    mentorName: mentorDisplay,
    createdAt: card.createdAt,
  };
};

const populateInternQuery = (q) =>
  q
    .populate("branch", "branchName name")
    .populate("course", "courseName name")
    .populate("batch", "batchName name")
    .populate("careerAdvisor", "fullName");

const findInternByEmail = (email) => {
  const escapedEmail = String(email)
    .trim()
    .replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

  return populateInternQuery(
    Intern.findOne({
      $or: [
        { email: { $regex: `^${escapedEmail}$`, $options: "i" } },
        { officialEmail: { $regex: `^${escapedEmail}$`, $options: "i" } },
      ],
      isDeleted: { $ne: true },
    })
  );
};

const buildMentorCardPayload = async (intern) => {
  let batchName = intern.batch?.batchName || intern.batch?.name || "";
  if (!batchName) {
    const batchDoc = await Batch.findOne({
      interns: intern._id,
      isDeleted: { $ne: true },
    }).select("batchName");
    batchName = batchDoc?.batchName || "General";
  }

  const rawCards = await MentorCard.find({
    internId: intern._id,
    isDeleted: { $ne: true },
  })
    .populate("mentorId", "fullName name email officialEmail")
    .sort({ startDate: -1, createdAt: -1 });

  const cards = rawCards.map(formatCardResponse);

  let testsConducted = 0;
  let scorePctSum = 0;

  cards.forEach((c) => {
    if (c.isTest && typeof c.test_marks === "number") {
      testsConducted += 1;
      const total = c.test_total && c.test_total > 0 ? c.test_total : 100;
      const pct = Math.min(100, Math.max(0, (c.test_marks / total) * 100));
      scorePctSum += pct;
    }
  });

  const avgTestScore =
    testsConducted > 0 ? Math.round(scorePctSum / testsConducted) : 0;

  return {
    success: true,
    intern: {
      _id: intern._id,
      fullName: (intern.fullName || "Intern").toUpperCase(),
      initial: getInitials(intern.fullName),
      mode: (intern.courseStatus || "FULL TIME").toUpperCase(),
      batch: batchName,
      studentId:
        intern.admissionNumber ||
        `STU-${intern._id.toString().slice(-4).toUpperCase()}`,
      course: intern.course?.courseName || intern.course?.name || "Course",
      branch: intern.branch?.branchName || intern.branch?.name || "",
      email: intern.email || intern.officialEmail || "",
    },
    stats: {
      totalCards: cards.length,
      testsConducted,
      avgTestScore,
    },
    cards,
  };
};

// @desc    Get logged-in intern's mentor cards
// @route   GET /mentorcard/my-card
const getMyMentorCard = async (req, res) => {
  try {
    const { internId, email } = req.query;
    let intern = null;

    if (req.userType === "intern") {
      if (req.userId && mongoose.Types.ObjectId.isValid(req.userId)) {
        intern = await populateInternQuery(
          Intern.findOne({ _id: req.userId, isDeleted: { $ne: true } })
        );
      }
      if (!intern && req.user?.email) {
        intern = await findInternByEmail(req.user.email);
      }
    } else {
      if (internId && mongoose.Types.ObjectId.isValid(internId)) {
        intern = await populateInternQuery(
          Intern.findOne({ _id: internId, isDeleted: { $ne: true } })
        );
      } else if (email && String(email).trim()) {
        intern = await findInternByEmail(email);
      } else {
        intern = await populateInternQuery(
          Intern.findOne({ isDeleted: { $ne: true }, isActive: true }).sort({
            fullName: 1,
          })
        );
      }
    }

    if (!intern) {
      return res.status(404).json({
        success: false,
        message: "Intern not found",
      });
    }

    const payload = await buildMentorCardPayload(intern);
    return res.status(200).json(payload);
  } catch (error) {
    console.error("Get My Mentor Cards Error:", error);
    return res.status(500).json({
      success: false,
      message: "Failed to fetch mentor cards",
      error: error.message,
    });
  }
};

// @desc    Get intern details and all mentor cards for an intern
// @route   GET /mentorcard/intern/:internId
const getMentorCardsByIntern = async (req, res) => {
  try {
    const { internId } = req.params;

    if (!mongoose.Types.ObjectId.isValid(internId)) {
      return res.status(400).json({
        success: false,
        message: "Invalid intern ID",
      });
    }

    if (req.userType === "intern" && String(internId) !== String(req.userId)) {
      return res.status(403).json({
        success: false,
        message: "Access denied",
      });
    }

    const intern = await populateInternQuery(
      Intern.findOne({
        _id: internId,
        isDeleted: { $ne: true },
      })
    );

    if (!intern) {
      return res.status(404).json({
        success: false,
        message: "Intern not found",
      });
    }

    const payload = await buildMentorCardPayload(intern);
    return res.status(200).json(payload);
  } catch (error) {
    console.error("Get Mentor Cards Error:", error);
    return res.status(500).json({
      success: false,
      message: "Failed to fetch mentor cards",
      error: error.message,
    });
  }
};

// Resolve logged-in staff/admin name & optional Staff ID
const resolveCreatorInfo = async (req, intern) => {
  let mentorId = null;
  let mentorName = "";

  if (req.userType === "staff" && req.userId) {
    const staff = await Staff.findById(req.userId).select("fullName name");
    if (staff) {
      mentorId = staff._id;
      mentorName = staff.fullName || staff.name || "Mentor";
    }
  } else if (req.userType === "admin" && req.userId) {
    const admin = await User.findById(req.userId).select("name");
    mentorName = admin?.name || "Admin";
    if (intern?.careerAdvisor) {
      mentorId = intern.careerAdvisor;
    }
  }

  return { mentorId, mentorName };
};

// Build normalized card payload from request item
const buildCardDocument = (item, internId, creator) => {
  const dateVal = item.date || item.startDate;
  if (!dateVal) {
    throw new Error("Date is required for every mentor card");
  }

  const subject = String(item.subject || "").trim();
  if (!subject) {
    throw new Error("Subject is required for every mentor card");
  }

  const parsedDate = new Date(dateVal);
  if (Number.isNaN(parsedDate.getTime())) {
    throw new Error(`Invalid date: ${dateVal}`);
  }

  const isTest = Boolean(item.isTest);
  const testName = String(item.test_name || item.testName || "").trim();

  if (isTest && !testName) {
    throw new Error("Test name is required when Include Test is checked");
  }

  const marksObtained =
    isTest && item.test_marks !== "" && item.test_marks !== undefined && item.test_marks !== null
      ? Number(item.test_marks)
      : isTest
      ? 0
      : undefined;

  const totalMarks =
    isTest && item.test_total !== "" && item.test_total !== undefined && item.test_total !== null
      ? Number(item.test_total)
      : isTest
      ? 100
      : undefined;

  if (isTest && (Number.isNaN(marksObtained) || Number.isNaN(totalMarks) || totalMarks <= 0)) {
    throw new Error("Valid test marks and total marks (> 0) are required");
  }

  return {
    internId,
    startDate: parsedDate,
    endDate: parsedDate,
    subject,
    topic: String(item.topic || "").trim(),
    isTest,
    ...(isTest
      ? {
          test_name: testName,
          test_marks: marksObtained,
          test_total: totalMarks,
        }
      : {
          test_name: "",
          test_marks: undefined,
          test_total: undefined,
        }),
    note: String(item.note || "").trim(),
    ...(creator.mentorId ? { mentorId: creator.mentorId } : {}),
    mentorName: creator.mentorName,
    isDeleted: false,
    deletedAt: null,
  };
};

// @desc    Create single or multiple mentor cards for an intern
// @route   POST /mentorcard
const createMentorCard = async (req, res) => {
  try {
    if (req.userType === "intern") {
      return res.status(403).json({
        success: false,
        message: "Access denied. Staff or Admin privileges required.",
      });
    }

    const { internId, cards } = req.body;

    if (!internId || !mongoose.Types.ObjectId.isValid(internId)) {
      return res.status(400).json({
        success: false,
        message: "Valid intern ID is required",
      });
    }

    const intern = await Intern.findOne({
      _id: internId,
      isDeleted: false,
    });

    if (!intern) {
      return res.status(404).json({
        success: false,
        message: "Intern not found",
      });
    }

    const creator = await resolveCreatorInfo(req, intern);
    const items = Array.isArray(cards) && cards.length > 0 ? cards : [req.body];

    const docsToInsert = items.map((item) =>
      buildCardDocument(item, intern._id, creator)
    );

    const created = await MentorCard.insertMany(docsToInsert);
    const populated = await MentorCard.find({
      _id: { $in: created.map((c) => c._id) },
    }).populate("mentorId", "fullName name email officialEmail");

    return res.status(201).json({
      success: true,
      message:
        populated.length === 1
          ? "Mentor card added successfully"
          : `${populated.length} mentor cards added successfully`,
      cards: populated.map(formatCardResponse),
    });
  } catch (error) {
    console.error("Create Mentor Card Error:", error);
    const isValidation =
      error.message?.includes("required") ||
      error.message?.includes("Invalid") ||
      error.message?.includes("Valid test");

    return res.status(isValidation ? 400 : 500).json({
      success: false,
      message: error.message || "Failed to save mentor card",
    });
  }
};

// @desc    Update a mentor card
// @route   PUT /mentorcard/:id
const updateMentorCard = async (req, res) => {
  try {
    if (req.userType === "intern") {
      return res.status(403).json({
        success: false,
        message: "Access denied. Staff or Admin privileges required.",
      });
    }

    const { id } = req.params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid mentor card ID",
      });
    }

    const existing = await MentorCard.findOne({
      _id: id,
      isDeleted: { $ne: true },
    });

    if (!existing) {
      return res.status(404).json({
        success: false,
        message: "Mentor card not found",
      });
    }

    const creator = await resolveCreatorInfo(req, null);
    const normalized = buildCardDocument(
      {
        date: req.body.date || req.body.startDate || existing.startDate,
        subject: req.body.subject,
        topic: req.body.topic,
        isTest: req.body.isTest,
        test_name: req.body.test_name ?? req.body.testName,
        test_marks: req.body.test_marks,
        test_total: req.body.test_total,
        note: req.body.note,
      },
      existing.internId,
      {
        mentorId: existing.mentorId || creator.mentorId,
        mentorName: existing.mentorName || creator.mentorName,
      }
    );

    const updateSet = {
      startDate: normalized.startDate,
      endDate: normalized.endDate,
      subject: normalized.subject,
      topic: normalized.topic,
      isTest: normalized.isTest,
      test_name: normalized.isTest ? normalized.test_name : "",
      test_marks: normalized.isTest ? normalized.test_marks : null,
      test_total: normalized.isTest ? normalized.test_total : null,
      note: normalized.note,
    };

    const updated = await MentorCard.findByIdAndUpdate(
      id,
      { $set: updateSet },
      { new: true }
    ).populate("mentorId", "fullName name email officialEmail");

    return res.status(200).json({
      success: true,
      message: "Mentor card updated successfully",
      card: formatCardResponse(updated),
    });
  } catch (error) {
    console.error("Update Mentor Card Error:", error);
    const isValidation =
      error.message?.includes("required") ||
      error.message?.includes("Invalid") ||
      error.message?.includes("Valid test");

    return res.status(isValidation ? 400 : 500).json({
      success: false,
      message: error.message || "Failed to update mentor card",
    });
  }
};

// @desc    Soft delete a mentor card
// @route   DELETE /mentorcard/:id
const deleteMentorCard = async (req, res) => {
  try {
    if (req.userType === "intern") {
      return res.status(403).json({
        success: false,
        message: "Access denied. Staff or Admin privileges required.",
      });
    }

    const { id } = req.params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid mentor card ID",
      });
    }

    const deleted = await MentorCard.findByIdAndUpdate(
      id,
      {
        $set: {
          isDeleted: true,
          deletedAt: new Date(),
        },
      },
      { new: true }
    );

    if (!deleted) {
      return res.status(404).json({
        success: false,
        message: "Mentor card not found",
      });
    }

    return res.status(200).json({
      success: true,
      message: "Mentor card deleted successfully",
    });
  } catch (error) {
    console.error("Delete Mentor Card Error:", error);
    return res.status(500).json({
      success: false,
      message: "Failed to delete mentor card",
      error: error.message,
    });
  }
};

module.exports = {
  getMyMentorCard,
  getMentorCardsByIntern,
  createMentorCard,
  updateMentorCard,
  deleteMentorCard,
};
