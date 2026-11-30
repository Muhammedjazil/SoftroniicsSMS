const express = require("express");
const router = express.Router();
const { checkAuth, checkPermission } = require("../Middleware/checkAuth");
const {
  createTiming,
  getAllTimings,
  updateTiming,
  deleteTiming,
} = require("../Controllers/timingController");

router.post("/", checkAuth, checkPermission("scheduleTiming", "addTiming"), createTiming);
router.get("/", checkAuth, getAllTimings);
router.put("/:id", checkAuth, checkPermission("scheduleTiming", "editTiming"), updateTiming);
router.delete("/:id", checkAuth, checkPermission("scheduleTiming", "deleteTiming"), deleteTiming);

module.exports = router;