require("dotenv").config();
const express = require("express");
const cors = require("cors");
const connectDb = require("./Config/db");

const authRoute = require("./Routes/authRoute");
const roleRoute = require("./Routes/roleRoute");
const staffRoute = require("./Routes/staffRoute");
const batchRoute = require("./Routes/batchRoute");
const branchRoute = require("./Routes/branchRoute");
const mentorBatchRoute = require("./Routes/mentorBatchRoute");
const timingRoute = require("./Routes/timingRoute");
const weeklyScheduleRoute = require("./Routes/weeklyScheduleRoute");
const categoryRoute = require("./Routes/categoryRoute");
const courseRoute = require("./Routes/courseRoute");
const moduleRoute = require("./Routes/moduleRoute");
const topicRoute = require("./Routes/topicRoute");
const internScheduleRoute = require("./Routes/internScheduleRoute");
const internRoute = require("./Routes/internRoute");
const taskRoute = require("./Routes/taskRoute");
const materialRoute = require("./Routes/materialRoute");
const notificationRoute = require("./Routes/notificationRoute");
const attendanceRoute = require("./Routes/attendanceRoute");
const leaveRequestRoute = require("./Routes/leaveRequestRoute");
const monthlyCardRoute = require("./Routes/monthlyCardRoute");
const mentorCardRoute = require("./Routes/mentorCardRoute");

const app = express();
const PORT = process.env.PORT || 7000;

connectDb();

app.use(
  cors({
    origin: process.env.CLIENT_URL
      ? process.env.CLIENT_URL.split(",").map((s) => s.trim())
      : true,
    credentials: true,
  })
);
app.use(express.json());

app.get("/", (req, res) => {
  res.status(200).json({ status: "ok", message: "SoftroniicsSMS API is running" });
});

app.use("/auth", authRoute);
app.use("/Rolemanagement", roleRoute);
app.use("/staffmanagement", staffRoute);
app.use("/batchmanagement", batchRoute);
app.use("/branchmanagement", branchRoute);
app.use("/mentorbatches", mentorBatchRoute);
app.use("/timemanagement", timingRoute);
app.use("/weeklyschedule", weeklyScheduleRoute);
app.use("/categorymanagement", categoryRoute);
app.use("/coursemanagement", courseRoute);
app.use("/modulemanagement", moduleRoute);
app.use("/topicmanagement", topicRoute);
app.use("/internschedule", internScheduleRoute);
app.use("/internmanagement", internRoute);
app.use("/taskmanagement", taskRoute);
app.use("/materialmanagement", materialRoute);
app.use("/notificationmanagement", notificationRoute);
app.use("/attendancemanagement", attendanceRoute);
app.use("/leaverequestmanagement", leaveRequestRoute);
app.use("/internmonthlycard", monthlyCardRoute);
app.use("/mentorcard", mentorCardRoute);

app.listen(PORT, () => {
  console.log(`server running on http://localhost:${PORT}`);
});

// Export for Vercel Serverless Function
module.exports = app;