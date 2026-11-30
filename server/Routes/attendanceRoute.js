const express = require("express");
const router = express.Router();
const { checkAuth, checkPermission } = require("../Middleware/checkAuth");

const {
  getAttendanceStudents,
  createDailyAttendance,
  saveAttendance,
  getAttendanceReports,
  getMyAttendance
} = require("../Controllers/attendanceController");

router.get("/students", checkAuth, checkPermission("attendanceManagement", "viewAttendance"), getAttendanceStudents);
router.get("/create", checkAuth, checkPermission("attendanceManagement", "addAttendance"), createDailyAttendance);
router.post("/save", checkAuth, checkPermission("attendanceManagement", "addAttendance"), saveAttendance);
router.get("/reports", checkAuth, checkPermission("attendanceManagement", "viewAttendance"), getAttendanceReports);

router.get("/my-attendance",checkAuth,getMyAttendance);

module.exports = router;