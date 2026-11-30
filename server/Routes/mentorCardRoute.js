const express = require("express");
const router = express.Router();

const { checkAuth } = require("../Middleware/checkAuth");
const {
  getMentorCardsByIntern,
  createMentorCard,
  updateMentorCard,
  deleteMentorCard,
} = require("../Controllers/mentorCardController");

router.get("/intern/:internId", checkAuth, getMentorCardsByIntern);
router.post("/", checkAuth, createMentorCard);
router.put("/:id", checkAuth, updateMentorCard);
router.delete("/:id", checkAuth, deleteMentorCard);

module.exports = router;
