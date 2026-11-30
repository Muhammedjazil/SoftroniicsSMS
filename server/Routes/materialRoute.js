
const express = require("express");
const router = express.Router();

const materialController = require("../Controllers/materialController");
const materialUpload = require("../Middleware/materialUpload");
const { checkAuth: CheckAuth, checkPermission } = require("../Middleware/checkAuth");
// Admin routes
router.get("/dropdowns", CheckAuth, checkPermission("materialManagement", "viewMaterial"), materialController.getMaterialDropdowns);
router.get("/", CheckAuth, checkPermission("materialManagement", "viewMaterial"), materialController.getMaterials);

router.post(
  "/",
  CheckAuth,
  checkPermission("materialManagement", "addMaterial"),
  materialUpload.single("attachments"),
  materialController.createMaterial
);

router.put(
  "/:id",
  CheckAuth,
  checkPermission("materialManagement", "editMaterial"),
  materialUpload.single("attachments"),
  materialController.updateMaterial
);

router.delete("/:id", CheckAuth, checkPermission("materialManagement", "deleteMaterial"), materialController.deleteMaterial);

// Intern route - keep before /:id
router.get("/intern", CheckAuth, materialController.getInternMaterials);

router.get("/:id", CheckAuth, materialController.getMaterialById);

module.exports = router;