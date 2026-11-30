
const express = require("express");
const router = express.Router();

const notificationController = require("../Controllers/notificationController");
const { checkAuth, checkPermission } = require("../Middleware/checkAuth");

// Dropdown data
router.get(
  "/dropdowns",
  checkAuth,
  checkPermission("notificationManagement", "viewNotification"),
  notificationController.getNotificationDropdowns
);

// Get all notifications
router.get(
  "/",
  checkAuth,
  checkPermission("notificationManagement", "viewNotification"),
  notificationController.getNotifications
);

// Create notification
router.post(
  "/",
  checkAuth,
  checkPermission("notificationManagement", "addNotification"),
  notificationController.createNotification
);

router.get("/my-notifications",checkAuth,notificationController.getMyNotifications)

// Get notification by ID
router.get(
  "/:id",
  checkAuth,
  checkPermission("notificationManagement", "viewNotification"),
  notificationController.getNotificationById
);

// Update notification
router.put(
  "/:id",
  checkAuth,
  checkPermission("notificationManagement", "editNotification"),
  notificationController.updateNotification
);

// Permanently delete notification
router.delete(
  "/:id",
  checkAuth,
  checkPermission("notificationManagement", "deleteNotification"),
  notificationController.deleteNotification
);



module.exports = router;
