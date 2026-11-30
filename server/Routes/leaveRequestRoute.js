
const express = require("express");
const router = express.Router();

const leaveRequestController = require("../Controllers/leaveRequestController");
const { checkAuth: CheckAuth, checkPermission } = require("../Middleware/checkAuth");

// INTERN ROUTES
router.post(
  "/intern/apply",
  CheckAuth,
  leaveRequestController.createInternLeaveRequest
);

router.get(
  "/intern/my-requests",
  CheckAuth,
  leaveRequestController.getMyInternLeaveRequests
);

// ADMIN ROUTES
router.get(
  "/",
  CheckAuth,
  checkPermission("leaveManagement", "viewLeave"),
  leaveRequestController.getLeaveRequests
);

router.get(
  "/:id",
  CheckAuth,
  checkPermission("leaveManagement", "viewLeave"),
  leaveRequestController.getLeaveRequestById
);

router.post(
  "/",
  CheckAuth,
  checkPermission("leaveManagement", "addLeave"),
  leaveRequestController.createLeaveRequest
);

router.patch(
  "/:id/status",
  CheckAuth,
  checkPermission("leaveManagement", "editLeave"),
  leaveRequestController.updateLeaveRequestStatus
);

router.delete(
  "/:id",
  CheckAuth,
  checkPermission("leaveManagement", "deleteLeave"),
  leaveRequestController.deleteLeaveRequest
);

module.exports = router;