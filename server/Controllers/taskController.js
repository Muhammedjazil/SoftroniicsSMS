const mongoose = require("mongoose");
const { deleteFromCloudinary } = require("../Config/cloudinary");
const { getMentorScope } = require("../Config/mentorScope");

const Task = require("../Models/taskModel");
const Branch = require("../Models/branchModel");
const { Staff } = require("../Models/staffModel");
const Batch = require("../Models/batchModel");
const Course = require("../Models/courseModel");
const Category = require("../Models/categoryModel");
const Intern = require("../Models/internModel");
const Module = require("../Models/moduleModel");
const TaskSubmission = require("../Models/taskSubmissionModel");
// Convert FormData array strings into arrays
const parseArray = (value) => {
  if (!value) return [];

  if (Array.isArray(value)) return value;

  try {
    const parsed = JSON.parse(value);
    return Array.isArray(parsed) ? parsed : [parsed];
  } catch {
    return [value];
  }
};

// Validate MongoDB ObjectIds
const validateIds = (ids) => {
  return ids.every((id) => mongoose.Types.ObjectId.isValid(id));
};

// Remove uploaded attachment from Cloudinary
const removeAttachment = (attachment) => {
  if (!attachment) return;
  deleteFromCloudinary(attachment);
};

// Populate task details
const populateTask = (query) => {
  return query
    .populate("assignedMentor", "fullName name email")
    .populate("branch", "branchName")
    .populate("batches", "batchName")
    .populate("categories", "categoryName")
    .populate("courses", "courseName")
    .populate("interns", "fullName")
    .populate("individualInterns", "fullName");
};

// CREATE TASK
exports.createTask = async (req, res) => {
  try {
    const {
      title,
      taskType,
      assignedMentor,
      startDate,
      dueDate,
      description,
      totalMarks,
      status,
      audience,
      module
    } = req.body;

    if (
      !title ||
      !taskType ||
      !assignedMentor ||
      !startDate ||
      !dueDate ||
      !description ||
      !audience ||
      !module
    ) {
      return res.status(400).json({
        message: "Please fill all required fields"
      });
    }

    const branch = parseArray(req.body.branch);
    const batches = parseArray(req.body.batches);
    const categories = parseArray(req.body.categories);
    const courses = parseArray(req.body.courses);
    const interns = parseArray(req.body.interns);
    const individualInterns = parseArray(req.body.individualInterns);

    const allIds = [
      ...branch,
      ...batches,
      ...categories,
      ...courses,
      ...interns,
      ...individualInterns,
      assignedMentor
    ];

    if (!validateIds(allIds)) {
      return res.status(400).json({
        message: "Invalid ID provided"
      });
    }

    const task = await Task.create({
      title,
      taskType,
      assignedMentor,
      startDate,
      dueDate,
      description,
      attachments: req.file ? req.file.path : null,
      totalMarks: totalMarks || 0,
      status: status || "Pending",
      audience,
      branch,
      batches,
      categories,
      courses,
      interns,
      individualInterns,
      module
    });

    const savedTask = await populateTask(
      Task.findById(task._id)
    );

    return res.status(201).json({
      message: "Task created successfully",
      task: savedTask
    });
  } catch (error) {
    if (req.file) {
      removeAttachment(req.file.path);
    }

    console.error("Create Task Error:", error);

    return res.status(500).json({
      message: "Failed to create task",
      error: error.message
    });
  }
};

// GET ALL TASKS
exports.getTasks = async (req, res) => {
  try {
    const { isRestrictedMentor, mentorId } = await getMentorScope(req);

    const filter = isRestrictedMentor
      ? { assignedMentor: mentorId }
      : {};

    const tasks = await populateTask(
      Task.find(filter).sort({ createdAt: -1 })
    );

    return res.status(200).json({
      message: "Tasks fetched successfully",
      tasks
    });
  } catch (error) {
    console.error("Get Tasks Error:", error);

    return res.status(500).json({
      message: "Failed to fetch tasks",
      error: error.message
    });
  }
};

// GET TASK BY ID
exports.getTaskById = async (req, res) => {
  try {
    const { id } = req.params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        message: "Invalid task ID"
      });
    }

    const task = await populateTask(Task.findById(id));

    if (!task) {
      return res.status(404).json({
        message: "Task not found"
      });
    }

    return res.status(200).json({
      message: "Task fetched successfully",
      task
    });
  } catch (error) {
    console.error("Get Task Error:", error);

    return res.status(500).json({
      message: "Failed to fetch task",
      error: error.message
    });
  }
};

// UPDATE TASK
exports.updateTask = async (req, res) => {
  try {
    const { id } = req.params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        message: "Invalid task ID"
      });
    }

    const task = await Task.findById(id);

    if (!task) {
      return res.status(404).json({
        message: "Task not found"
      });
    }

    const {
      title,
      taskType,
      assignedMentor,
      startDate,
      dueDate,
      description,
      totalMarks,
      status,
      audience,
      module
    } = req.body;

    const branch = parseArray(req.body.branch);
    const batches = parseArray(req.body.batches);
    const categories = parseArray(req.body.categories);
    const courses = parseArray(req.body.courses);
    const interns = parseArray(req.body.interns);
    const individualInterns = parseArray(req.body.individualInterns);

    const allIds = [
      ...branch,
      ...batches,
      ...categories,
      ...courses,
      ...interns,
      ...individualInterns
    ];

    if (assignedMentor) {
      allIds.push(assignedMentor);
    }

    if (!validateIds(allIds)) {
      return res.status(400).json({
        message: "Invalid ID provided"
      });
    }

    if (title !== undefined) task.title = title;
    if (taskType !== undefined) task.taskType = taskType;
    if (assignedMentor !== undefined) {
      task.assignedMentor = assignedMentor;
    }
    if (startDate !== undefined) task.startDate = startDate;
    if (dueDate !== undefined) task.dueDate = dueDate;
    if (description !== undefined) task.description = description;
    if (totalMarks !== undefined) task.totalMarks = totalMarks;
    if (status !== undefined) task.status = status;
    if (audience !== undefined) task.audience = audience;
    if (module !== undefined) task.module = module;

    if (req.body.branch !== undefined) task.branch = branch;
    if (req.body.batches !== undefined) task.batches = batches;
    if (req.body.categories !== undefined) task.categories = categories;
    if (req.body.courses !== undefined) task.courses = courses;
    if (req.body.interns !== undefined) task.interns = interns;

    if (req.body.individualInterns !== undefined) {
      task.individualInterns = individualInterns;
    }

    const oldAttachment = task.attachments;

    if (req.file) {
      task.attachments = req.file.path;
    }

    await task.save();

    // Delete old attachment only after the database update succeeds
    if (req.file && oldAttachment) {
      removeAttachment(oldAttachment);
    }

    const updatedTask = await populateTask(
      Task.findById(task._id)
    );

    return res.status(200).json({
      message: "Task updated successfully",
      task: updatedTask
    });
  } catch (error) {
    if (req.file) {
      removeAttachment(req.file.path);
    }

    console.error("Update Task Error:", error);

    return res.status(500).json({
      message: "Failed to update task",
      error: error.message
    });
  }
};

// PERMANENTLY DELETE TASK
exports.deleteTask = async (req, res) => {
  try {
    const { id } = req.params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        message: "Invalid task ID"
      });
    }

    const task = await Task.findById(id);

    if (!task) {
      return res.status(404).json({
        message: "Task not found"
      });
    }

    const attachment = task.attachments;

    await Task.findByIdAndDelete(id);

    if (attachment) {
      removeAttachment(attachment);
    }

    return res.status(200).json({
      message: "Task permanently deleted successfully"
    });
  } catch (error) {
    console.error("Delete Task Error:", error);

    return res.status(500).json({
      message: "Failed to delete task",
      error: error.message
    });
  }
};

// GET DROPDOWN DATA
exports.getTaskDropdowns = async (req, res) => {
  try {
    const { isRestrictedMentor, mentorId, assignedBatchIds, assignedBranchIds } =
      await getMentorScope(req);

    const branchFilter = isRestrictedMentor
      ? { isActive: true, isDeleted: false, _id: { $in: assignedBranchIds } }
      : { isActive: true, isDeleted: false };

    const staffFilter = isRestrictedMentor
      ? { isActive: true, isDeleted: false, _id: mentorId }
      : { isActive: true, isDeleted: false };

    const batchFilter = isRestrictedMentor
      ? { isActive: true, isDeleted: false, _id: { $in: assignedBatchIds } }
      : { isActive: true, isDeleted: false };

    const internFilter = isRestrictedMentor
      ? { isActive: true, isDeleted: false, batch: { $in: assignedBatchIds } }
      : { isActive: true, isDeleted: false };

    const [
      branches,
      mentors,
      batches,
      categories,
      courses,
      interns,
      modules
    ] = await Promise.all([
      Branch.find(branchFilter)
        .select("branchName"),

      Staff.find(staffFilter)
        .select("fullName name email branch multipleBranches"),

      Batch.find(batchFilter)
        .select("batchName branch"),

      Category.find({ isActive: true, isDeleted: false })
        .select("categoryName branch"),

      Course.find({ isActive: true, isDeleted: false })
        .select("courseName category"),

      Intern.find(internFilter)
        .select("fullName course branch batch"),

      Module.find({ isActive: true, isDeleted: false })
        .select("moduleName course")
    ]);

    return res.status(200).json({
      message: "Dropdown data fetched successfully",
      branches,
      mentors,
      batches,
      categories,
      courses,
      interns,
      modules
    });
  } catch (error) {
    console.error("Task Dropdown Error:", error);

    return res.status(500).json({
      message: "Failed to fetch dropdown data",
      error: error.message
    });
  }
};


//to display and submit task to intern 

// ======================================
// GET TASKS ASSIGNED TO LOGGED-IN INTERN
// ======================================
exports.getMyTasks = async (req, res) => {
  try {
    // Check intern authentication
    if (req.userType !== "intern") {
      return res.status(403).json({
        message: "Only interns can access assigned tasks"
      });
    }

    // Get logged-in intern using JWT ID
    const intern = await Intern.findOne({
      _id: req.userId,
      isActive: true,
      isDeleted: false
    })
      .populate("course", "courseName category")
      .populate("branch", "branchName")
      .populate("batch", "batchName");

    if (!intern) {
      return res.status(404).json({
        message: "Intern not found"
      });
    }

    const internId = intern._id;
    const branchId = intern.branch?._id;
    const batchId = intern.batch?._id;
    const courseId = intern.course?._id;
    const categoryId = intern.course?.category;

    if (!branchId) {
      return res.status(400).json({
        message: "Intern branch not found"
      });
    }

    // Audience matching conditions
    const audienceConditions = [
      // All interns in selected branch
      {
        audience: "All interns"
      },

      // Selected batches
      ...(batchId
        ? [{
            audience: "By batches",
            batches: batchId
          }]
        : []),

      // Selected courses
      ...(courseId
        ? [{
            audience: "By Courses",
            courses: courseId
          }]
        : []),

      // Selected categories
      ...(categoryId
        ? [{
            audience: "By Category",
            categories: categoryId
          }]
        : []),

      // Selected individual intern
      {
        audience: "Individual interns",
        individualInterns: internId
      }
    ];

    const tasks = await populateTask(
      Task.find({
        isActive: true,
        isDeleted: false,
        branch: branchId,
        $or: audienceConditions
      }).sort({ createdAt: -1 })
    );

    return res.status(200).json({
      message: "Assigned tasks fetched successfully",
      tasks
    });

  } catch (error) {
    console.error("Get Intern Tasks Error:", error);

    return res.status(500).json({
      message: "Failed to fetch assigned tasks",
      error: error.message
    });
  }
};


// ======================================
// GET SUBMISSIONS OF LOGGED-IN INTERN
// ======================================
exports.getMySubmissions = async (req, res) => {
  try {
    if (req.userType !== "intern") {
      return res.status(403).json({
        message: "Only interns can access their submissions"
      });
    }

    const intern = await Intern.findOne({
      _id: req.userId,
      isActive: true,
      isDeleted: false
    });

    if (!intern) {
      return res.status(404).json({
        message: "Intern not found"
      });
    }

    const submissions = await TaskSubmission.find({
      intern: intern._id,
      isDeleted: false
    })
      .populate({
        path: "task",
        select: "title taskType module description totalMarks dueDate"
      })
      .populate("gradedBy", "fullName name")
      .sort({ createdAt: -1 });

    return res.status(200).json({
      message: "My submissions fetched successfully",
      submissions
    });

  } catch (error) {
    console.error("Get Intern Submissions Error:", error);

    return res.status(500).json({
      message: "Failed to fetch submissions",
      error: error.message
    });
  }
};
