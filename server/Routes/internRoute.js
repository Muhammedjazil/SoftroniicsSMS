const express = require("express");
const router = express.Router();

const upload = require("../Middleware/upload");
const { checkAuth, checkPermission } = require("../Middleware/checkAuth");

const {
  createIntern,
  getAllInterns,
  updateIntern,
  removeintern
} = require("../Controllers/internController");

router.post(
  "/",
  checkAuth,
  checkPermission("studentManagement", "addStudent"),
  upload.fields([
    { name: "photo", maxCount: 1 },
    { name: "resume", maxCount: 1 }
  ]),
  createIntern
);

router.get("/", checkAuth, checkPermission("studentManagement", "viewStudent"), getAllInterns);

router.delete("/:id", checkAuth, checkPermission("studentManagement", "deleteStudent"), removeintern);

router.put(
  "/:id",
  checkAuth,
  checkPermission("studentManagement", "editStudent"),
  upload.fields([
    { name: "photo", maxCount: 1 },
    { name: "resume", maxCount: 1 }
  ]),
  updateIntern
);

module.exports = router;