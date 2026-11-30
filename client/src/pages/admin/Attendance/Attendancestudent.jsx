
import React, { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  MdPersonOutline,
  MdOutlineCalendarToday,
  MdVisibility
} from "react-icons/md";
import AdminService from "../../../services/admin-api-services/AdminService";
import usePermission from "../../../hooks/usePermission";
import Loader from "../../../components/common/Loader";
import { useToast } from "../../../components/common/Toast";
import "./Attendancestudent.css";

const WEEKDAYS = [
  "Monday",
  "Tuesday",
  "Wednesday",
  "Thursday",
  "Friday",
  "Saturday",
  "Sunday",
];

const formatLocalDate = (dateObj) => {
  const year = dateObj.getFullYear();
  const month = String(dateObj.getMonth() + 1).padStart(2, "0");
  const day = String(dateObj.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
};

const Attendancestudent = () => {
  const navigate = useNavigate();
  const { showToast, ToastContainer } = useToast();
  const { user, isAdmin, isMentor, can } = usePermission();
  const canAddAttendance = can("attendanceManagement", "addAttendance");
  const canEditAttendance = can("attendanceManagement", "editAttendance");
  const canMarkAttendance = canAddAttendance || canEditAttendance;
  const {
    takebranch,
    takebatches,
    taketiming,
    takementorschedule,
    getAttendanceStudents,
    createDailyAttendance,
    saveAttendance,
    getAttendanceReports
  } = AdminService();

  // ============================================
  // STATES
  // ============================================

  const [attendanceStudentActiveTab, setAttendanceStudentActiveTab] =
    useState("student");

  const [attendanceStudentStudents, setAttendanceStudentStudents] =
    useState([]);

  const [attendanceStudentBranches, setAttendanceStudentBranches] =
    useState([]);

  const [attendanceStudentBatches, setAttendanceStudentBatches] =
    useState([]);

  const [attendanceStudentBranch, setAttendanceStudentBranch] =
    useState("");

  const [attendanceStudentBatch, setAttendanceStudentBatch] =
    useState("All Batches");

  const [attendanceStudentDay, setAttendanceStudentDay] =
    useState(() =>
      new Date().toLocaleDateString("en-US", { weekday: "long" })
    );

  const [attendanceStudentTime, setAttendanceStudentTime] =
    useState("");

  const [attendanceStudentTimes, setAttendanceStudentTimes] =
    useState([]);

  const [attendanceStudentMentorTimeline, setAttendanceStudentMentorTimeline] =
    useState([]);

  const [attendanceStudentSelectedDate, setAttendanceStudentSelectedDate] =
    useState(() => formatLocalDate(new Date()));

  const [attendanceStudentCreated, setAttendanceStudentCreated] =
    useState(false);

  const [attendanceStudentLoading, setAttendanceStudentLoading] =
    useState(false);

  const [attendanceStudentSaving, setAttendanceStudentSaving] =
    useState(false);

  const [attendanceStudentReportData, setAttendanceStudentReportData] =
    useState([]);

  const [attendanceStudentReportLoading, setAttendanceStudentReportLoading] =
    useState(false);

  // Report filters
  const [attendanceStudentSearch, setAttendanceStudentSearch] =
    useState("");

  const [attendanceStudentReportBranch, setAttendanceStudentReportBranch] =
    useState("All Branches");

  const [attendanceStudentMentor, setAttendanceStudentMentor] =
    useState("All Mentors");

  const [attendanceStudentYear, setAttendanceStudentYear] =
    useState(String(new Date().getFullYear()));

  const [attendanceStudentMonth, setAttendanceStudentMonth] =
    useState(new Date().toLocaleString("en-US", { month: "long" }));

  // ============================================
  // HELPER FUNCTIONS
  // ============================================

  const getArray = (response, keys = []) => {
    if (Array.isArray(response)) return response;

    if (Array.isArray(response?.data)) return response.data;

    for (const key of keys) {
      if (Array.isArray(response?.[key])) {
        return response[key];
      }
    }

    return [];
  };

  const getId = (value) => {
    if (!value) return "";
    if (typeof value === "object") {
      return value._id || value.id || "";
    }
    return value;
  };

  const getName = (value, fallback = "") => {
    if (!value) return fallback;

    if (typeof value === "string") return value;

    return (
      value.fullName ||
      value.name ||
      value.branchName ||
      value.batchName ||
      value.courseName ||
      fallback
    );
  };

  const formatDate = (value) => {
    if (!value) return "";

    const date = new Date(value);

    if (Number.isNaN(date.getTime())) return "";

    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, "0");
    const day = String(date.getDate()).padStart(2, "0");

    return `${year}-${month}-${day}`;
  };

  // ============================================
  // FETCH BRANCHES
  // ============================================

  const attendanceStudentFetchBranches = async () => {
    try {
      const response = await takebranch();

      const branches = getArray(response, ["branches"]);

      setAttendanceStudentBranches(branches);

      if (branches.length > 0) {
        setAttendanceStudentBranch(
          getId(branches[0])
        );
      }
    } catch (error) {
      console.error(
        "Branch fetch error:",
        error.response?.data || error.message
      );
    }
  };

  // ============================================
  // FETCH BATCHES
  // ============================================

  const attendanceStudentFetchBatches = async () => {
    try {
      const roleName =
        typeof user?.role === "object" ? user.role?.role : user?.role;
      const isRestrictedMentor =
        !isAdmin &&
        Boolean(user?.isMentor || /^mentor$/i.test(roleName || ""));

      if (isRestrictedMentor && (user?._id || user?.id)) {
        const mentorRes = await takementorschedule(user._id || user.id);
        const assigned = Array.isArray(mentorRes?.assignedBatches)
          ? mentorRes.assignedBatches
          : [];
        const formattedMentorBatches = assigned.map((b) => ({
          _id: b.id,
          batchName: b.name,
          branch: b.branchId || b.branch,
        }));
        setAttendanceStudentBatches(formattedMentorBatches);

        const timeline = Array.isArray(mentorRes?.timeline)
          ? mentorRes.timeline
          : [];
        setAttendanceStudentMentorTimeline(timeline);

        const slotLabels = Array.from(
          new Set(
            timeline
              .map((t) => t?.slot)
              .filter((s) => s && s !== "Unassigned Slot")
          )
        );
        setAttendanceStudentTimes(slotLabels);
        if (slotLabels.length > 0) {
          setAttendanceStudentTime((prev) =>
            prev && slotLabels.includes(prev) ? prev : slotLabels[0]
          );
        }
        return;
      }

      const response = await takebatches();

      const batches = getArray(response, ["batches"]);

      setAttendanceStudentBatches(batches);
    } catch (error) {
      console.error(
        "Batch fetch error:",
        error.response?.data || error.message
      );
    }
  };

  const attendanceStudentScheduledBatchIds = useMemo(() => {
    if (!isMentor || attendanceStudentMentorTimeline.length === 0) return [];
    const upperDay = (attendanceStudentDay || "").toUpperCase();
    const matchedSlot = attendanceStudentMentorTimeline.find(
      (grp) => !attendanceStudentTime || grp.slot === attendanceStudentTime
    );
    if (!matchedSlot || !Array.isArray(matchedSlot.entries)) return [];
    return Array.from(
      new Set(
        matchedSlot.entries
          .filter(
            (e) =>
              e.active &&
              e.batchId &&
              (!upperDay || (e.day || "").toUpperCase() === upperDay)
          )
          .map((e) => String(e.batchId))
      )
    );
  }, [
    isMentor,
    attendanceStudentMentorTimeline,
    attendanceStudentDay,
    attendanceStudentTime,
  ]);

  // ============================================
  // FETCH STUDENTS
  // ============================================

  const attendanceStudentFetchStudents = async () => {
    if (!attendanceStudentBranch) return;

    try {
      setAttendanceStudentLoading(true);

      const resolvedBatch =
        attendanceStudentBatch !== "All Batches"
          ? attendanceStudentBatch
          : isMentor && attendanceStudentScheduledBatchIds.length === 1
            ? attendanceStudentScheduledBatchIds[0]
            : "";

      const params = {
        branch: attendanceStudentBranch,
        batch: resolvedBatch,
        date: attendanceStudentSelectedDate
      };

      const response = await getAttendanceStudents(params);

      let students = getArray(response, ["students", "interns"]);

      if (
        isMentor &&
        attendanceStudentBatch === "All Batches" &&
        attendanceStudentScheduledBatchIds.length > 1
      ) {
        students = students.filter((s) =>
          attendanceStudentScheduledBatchIds.includes(String(getId(s.batch)))
        );
      }

      const formattedStudents = students.map((student) => ({
        id: student._id || student.id,
        admissionNumber: student.admissionNumber || "",
        name: student.fullName || student.name || "Unknown",
        email: student.email || "",
        course: getName(student.course, ""),
        branch: getId(student.branch),
        batch: getId(student.batch),
        status: student.attendanceCreated ? "Created" : "Not Created",
        mentorCard: "View Card",
        attendance:
          student.attendance === "PRESENT" ||
          student.attendance === "present"
            ? "present"
            : student.attendance === "ABSENT" ||
                student.attendance === "absent"
              ? "absent"
              : "unmarked"
      }));

      setAttendanceStudentStudents(formattedStudents);

      setAttendanceStudentCreated(
        formattedStudents.some((student) => student.status === "Created" || student.attendance !== "unmarked")
      );
    } catch (error) {
      console.error(
        "Student fetch error:",
        error.response?.data || error.message
      );

      setAttendanceStudentStudents([]);
    } finally {
      setAttendanceStudentLoading(false);
    }
  };

  // ============================================
  // FETCH ATTENDANCE REPORTS
  // ============================================

  const attendanceStudentFetchReports = async () => {
    try {
      setAttendanceStudentReportLoading(true);

      const params = {
        year: attendanceStudentYear,
        month: attendanceStudentMonth,
        branch:
          attendanceStudentReportBranch === "All Branches"
            ? ""
            : attendanceStudentReportBranch
      };

      const response = await getAttendanceReports(params);

      const reports = getArray(response, ["reports", "attendanceReports"]);

      const formattedReports = reports.map((record) => ({
        id: record._id || record.id,
        name:
          record.intern?.fullName ||
          record.intern?.name ||
          record.name ||
          "Unknown",
        email: record.intern?.email || record.email || "",
        branch: getName(record.branch, ""),
        mentor:
          record.mentor?.fullName ||
          record.mentor?.name ||
          record.mentor ||
          "Not Assigned",
        present: record.present || 0,
        absent: record.absent || 0,
        percentage: record.percentage || 0,
        date: record.date
      }));

      setAttendanceStudentReportData(formattedReports);
    } catch (error) {
      console.error(
        "Attendance report error:",
        error.response?.data || error.message
      );

      setAttendanceStudentReportData([]);
    } finally {
      setAttendanceStudentReportLoading(false);
    }
  };

  // ============================================
  // USE EFFECTS
  // ============================================

  useEffect(() => {
    attendanceStudentFetchBranches();
    attendanceStudentFetchBatches();
  }, []);

  useEffect(() => {
    if (!attendanceStudentBranch) return;
    if (isMentor && attendanceStudentMentorTimeline.length > 0) return;
    let cancelled = false;
    (async () => {
      try {
        const res = await taketiming(attendanceStudentBranch);
        if (cancelled) return;
        const timings = getArray(res, ["timings"]);
        const labels = Array.from(
          new Set(
            timings
              .map((t) => t?.timeSlot || t?.name || "")
              .filter(Boolean)
          )
        );
        if (labels.length > 0) {
          setAttendanceStudentTimes(labels);
          setAttendanceStudentTime((prev) =>
            prev && labels.includes(prev) ? prev : labels[0] || ""
          );
        }
      } catch (err) {
        console.error("Timing fetch error:", err?.message);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [isMentor, attendanceStudentBranch, attendanceStudentMentorTimeline]);

  useEffect(() => {
    attendanceStudentFetchStudents();
  }, [
    attendanceStudentBranch,
    attendanceStudentBatch,
    attendanceStudentSelectedDate,
    attendanceStudentDay,
    attendanceStudentTime,
    attendanceStudentScheduledBatchIds
  ]);

  useEffect(() => {
    if (attendanceStudentActiveTab === "report") {
      attendanceStudentFetchReports();
    }
  }, [
    attendanceStudentActiveTab,
    attendanceStudentYear,
    attendanceStudentMonth,
    attendanceStudentReportBranch
  ]);

  // ============================================
  // FILTER BATCHES BY BRANCH
  // ============================================

  const attendanceStudentFilteredBatches = useMemo(() => {
    const selectedBranchObj = attendanceStudentBranches.find(
      (br) => getId(br) === attendanceStudentBranch
    );
    const selectedBranchName = (
      selectedBranchObj?.branchName ||
      selectedBranchObj?.name ||
      ""
    ).toLowerCase();

    return attendanceStudentBatches.filter((batch) => {
      const bBranch = getId(batch.branch);
      if (bBranch === attendanceStudentBranch) return true;
      if (
        selectedBranchName &&
        typeof batch.branch === "string" &&
        batch.branch.toLowerCase() === selectedBranchName
      ) {
        return true;
      }
      return false;
    });
  }, [
    attendanceStudentBatches,
    attendanceStudentBranch,
    attendanceStudentBranches,
  ]);

  useEffect(() => {
    if (!isMentor) return;
    if (attendanceStudentFilteredBatches.length === 1) {
      const onlyBatchId = getId(attendanceStudentFilteredBatches[0]);
      if (onlyBatchId && attendanceStudentBatch !== onlyBatchId) {
        setAttendanceStudentBatch(onlyBatchId);
      }
    } else if (
      attendanceStudentFilteredBatches.length > 1 &&
      attendanceStudentBatch !== "All Batches" &&
      !attendanceStudentFilteredBatches.some(
        (b) => getId(b) === attendanceStudentBatch
      )
    ) {
      setAttendanceStudentBatch("All Batches");
    }
  }, [isMentor, attendanceStudentFilteredBatches, attendanceStudentBatch]);

  // ============================================
  // SUMMARY CALCULATIONS
  // ============================================

  const attendanceStudentTotal =
    attendanceStudentStudents.length;

  const attendanceStudentPresent =
    attendanceStudentStudents.filter(
      (student) => student.attendance === "present"
    ).length;

  const attendanceStudentAbsent =
    attendanceStudentStudents.filter(
      (student) => student.attendance === "absent"
    ).length;

  // ============================================
  // REPORT FILTERED DATA
  // ============================================

  const attendanceStudentFilteredReports = useMemo(() => {
    return attendanceStudentReportData.filter((record) => {
      const search = attendanceStudentSearch.toLowerCase();

      const searchMatch =
        record.name?.toLowerCase().includes(search) ||
        record.email?.toLowerCase().includes(search);

      const branchMatch =
        attendanceStudentReportBranch === "All Branches" ||
        record.branch ===
          getName(
            attendanceStudentBranches.find(
              (branch) =>
                getId(branch) === attendanceStudentReportBranch
            ),
            attendanceStudentReportBranch
          );

      const mentorMatch =
        attendanceStudentMentor === "All Mentors" ||
        record.mentor === attendanceStudentMentor;

      return searchMatch && branchMatch && mentorMatch;
    });
  }, [
    attendanceStudentReportData,
    attendanceStudentSearch,
    attendanceStudentReportBranch,
    attendanceStudentMentor,
    attendanceStudentBranches
  ]);

  const attendanceStudentMentors = [
    ...new Set(
      attendanceStudentReportData
        .map((record) => record.mentor)
        .filter((mentor) => mentor && mentor !== "Not Assigned")
    )
  ];

  // ============================================
  // TOGGLE STUDENT ATTENDANCE
  // ============================================

  const attendanceStudentHandleToggle = (studentId, checked) => {
    setAttendanceStudentStudents((previousStudents) =>
      previousStudents.map((student) =>
        student.id === studentId
          ? {
              ...student,
              attendance: checked ? "present" : "absent"
            }
          : student
      )
    );
  };

  // ============================================
  // CREATE DAILY ATTENDANCE
  // ============================================

  const attendanceStudentHandleCreate = async () => {
    if (!attendanceStudentBranch) {
      showToast("Please select a branch", "error");
      return;
    }

    try {
      const resolvedBatch =
        attendanceStudentBatch !== "All Batches"
          ? attendanceStudentBatch
          : isMentor && attendanceStudentScheduledBatchIds.length === 1
            ? attendanceStudentScheduledBatchIds[0]
            : attendanceStudentBatch;

      const payload = {
        date: attendanceStudentSelectedDate,
        branch: attendanceStudentBranch,
        batch: resolvedBatch,
        day: attendanceStudentDay,
        time: attendanceStudentTime
      };

      await createDailyAttendance(payload);

      setAttendanceStudentCreated(true);

      setAttendanceStudentStudents((previousStudents) =>
        previousStudents.map((student) => ({
          ...student,
          status: "Created",
          attendance: student.attendance === "unmarked" ? "present" : student.attendance
        }))
      );

      showToast("Daily attendance initialized. You can adjust statuses and click 'Save Attendance'.", "success");
    } catch (error) {
      console.error(
        "Create attendance error:",
        error.response?.data || error.message
      );

      // Even if network returned error, initialize local view so user isn't blocked
      setAttendanceStudentCreated(true);
      setAttendanceStudentStudents((previousStudents) =>
        previousStudents.map((student) => ({
          ...student,
          status: "Created",
          attendance: student.attendance === "unmarked" ? "present" : student.attendance
        }))
      );
    }
  };

  // ============================================
  // SAVE ATTENDANCE
  // ============================================

  const attendanceStudentHandleSave = async () => {
    if (attendanceStudentStudents.length === 0) {
      showToast("No students available to mark attendance", "error");
      return;
    }

    const unmarkedStudents = attendanceStudentStudents.filter(
      (student) => student.attendance === "unmarked"
    );

    if (unmarkedStudents.length > 0) {
      showToast("Please mark attendance for all students (Present or Absent)", "error");
      return;
    }

    try {
      setAttendanceStudentSaving(true);

      const attendancePayload = {
        date: attendanceStudentSelectedDate,
        branch: attendanceStudentBranch,
        batch:
          attendanceStudentBatch !== "All Batches"
            ? attendanceStudentBatch
            : isMentor && attendanceStudentScheduledBatchIds.length === 1
              ? attendanceStudentScheduledBatchIds[0]
              : attendanceStudentBatch,
        day: attendanceStudentDay,
        timeSlot: attendanceStudentTime,
        students: attendanceStudentStudents.map((student) => ({
          internId: student.id,
          studentId: student.id,
          batch: student.batch || (attendanceStudentBatch !== "All Batches" ? attendanceStudentBatch : null),
          status:
            student.attendance === "present" ? "PRESENT" : "ABSENT",
          attendance: student.attendance
        }))
      };

      await saveAttendance(attendancePayload);

      setAttendanceStudentCreated(true);
      setAttendanceStudentStudents((previousStudents) =>
        previousStudents.map((student) => ({
          ...student,
          status: "Created"
        }))
      );

      showToast("Attendance saved successfully", "success");

      attendanceStudentFetchStudents();
    } catch (error) {
      console.error(
        "Save attendance error:",
        error.response?.data || error.message
      );

      showToast(
        error.response?.data?.message ||
          "Failed to save attendance",
        "error"
      );
    } finally {
      setAttendanceStudentSaving(false);
    }
  };

  // ============================================
  // VIEW MENTOR CARD
  // ============================================

  const attendanceStudentHandleViewCard = (student) => {
    if (!student?.id) {
      showToast("Intern details not available", "error");
      return;
    }

    navigate(`/mentor-card?internId=${student.id}`, {
      state: { student },
    });
  };

  // ============================================
  // EXPORT REPORT
  // ============================================

  const attendanceStudentHandleExport = () => {
    if (attendanceStudentFilteredReports.length === 0) {
      showToast("No attendance records available to export", "error");
      return;
    }

    window.print();
  };

  const attendanceStudentHandleDayChange = (nextDay) => {
    setAttendanceStudentDay(nextDay);
    const targetMonIndex = WEEKDAYS.indexOf(nextDay);
    if (targetMonIndex === -1 || !attendanceStudentSelectedDate) return;

    const current = new Date(attendanceStudentSelectedDate + "T00:00:00");
    if (Number.isNaN(current.getTime())) return;

    const jsDay = current.getDay();
    const currentMonIndex = jsDay === 0 ? 6 : jsDay - 1;
    const diff = targetMonIndex - currentMonIndex;

    const nextDate = new Date(current);
    nextDate.setDate(current.getDate() + diff);
    setAttendanceStudentSelectedDate(formatLocalDate(nextDate));
    setAttendanceStudentCreated(false);
  };

  // ============================================
  // MAIN JSX
  // ============================================

  return (
    <div className="attendance-student-page">
      <ToastContainer />
      <div className="attendance-student-main">

        {/* TOP NAVIGATION */}

        <div className="attendance-student-topbar">
          <div className="attendance-student-tabs">
            <button
              type="button"
              className={
                attendanceStudentActiveTab === "student"
                  ? "attendance-student-tab attendance-student-tab-active"
                  : "attendance-student-tab"
              }
              onClick={() => setAttendanceStudentActiveTab("student")}
            >
              Student Attendance
            </button>

            <button
              type="button"
              className={
                attendanceStudentActiveTab === "report"
                  ? "attendance-student-tab attendance-student-tab-active"
                  : "attendance-student-tab"
              }
              onClick={() => setAttendanceStudentActiveTab("report")}
            >
              Report
            </button>
          </div>

          {/* STUDENT ATTENDANCE FILTERS */}

          {attendanceStudentActiveTab === "student" && (
            <div className="attendance-student-top-filters">

              <select
                id="attendance-student-day"
                value={attendanceStudentDay}
                onChange={(e) =>
                  attendanceStudentHandleDayChange(e.target.value)
                }
              >
                {WEEKDAYS.map((day) => (
                  <option key={day} value={day}>
                    {day}
                  </option>
                ))}
              </select>

              {attendanceStudentTimes.length > 0 && (
                <select
                  id="attendance-student-time"
                  value={attendanceStudentTime}
                  onChange={(e) =>
                    setAttendanceStudentTime(e.target.value)
                  }
                >
                  {attendanceStudentTimes.map((slot) => (
                    <option key={slot} value={slot}>
                      {slot}
                    </option>
                  ))}
                </select>
              )}

              {(!isMentor || attendanceStudentBranches.length > 1) && (
                <select
                  id="attendance-student-branch"
                  value={attendanceStudentBranch}
                  onChange={(e) => {
                    setAttendanceStudentBranch(e.target.value);
                    setAttendanceStudentBatch("All Batches");
                  }}
                >
                  <option value="">Select Branch</option>

                  {attendanceStudentBranches.map((branch) => (
                    <option key={getId(branch)} value={getId(branch)}>
                      {getName(branch)}
                    </option>
                  ))}
                </select>
              )}

              {(!isMentor || attendanceStudentFilteredBatches.length > 0) && (
                <select
                  id="attendance-student-batch"
                  value={attendanceStudentBatch}
                  onChange={(e) =>
                    setAttendanceStudentBatch(e.target.value)
                  }
                >
                  {(!isMentor || attendanceStudentFilteredBatches.length > 1) && (
                    <option value="All Batches">All Batches</option>
                  )}

                  {attendanceStudentFilteredBatches.map((batch) => (
                    <option key={getId(batch)} value={getId(batch)}>
                      {getName(batch)}
                    </option>
                  ))}
                </select>
              )}
            </div>
          )}
        </div>

        {/* STUDENT ATTENDANCE SCREEN */}

        {attendanceStudentActiveTab === "student" && (
          <div className="attendance-student-content">

            {/* CREATE DAILY ATTENDANCE */}

            {canMarkAttendance && (
              <div className="attendance-student-create-row">
                <button
                  type="button"
                  className="attendance-student-create-btn"
                  onClick={attendanceStudentHandleCreate}
                >
                  {attendanceStudentCreated
                    ? "Attendance Created"
                    : "Create Daily Attendance"}
                </button>
              </div>
            )}

            {/* SUMMARY CARDS */}

            <div className="attendance-student-summary">
              <div className="attendance-student-summary-card">
                <p>Total Records</p>
                <h2 className="attendance-student-total">
                  {String(attendanceStudentTotal).padStart(2, "0")}
                </h2>
              </div>

              <div className="attendance-student-summary-card">
                <p>Total Present</p>
                <h2 className="attendance-student-present">
                  {String(attendanceStudentPresent).padStart(2, "0")}
                </h2>
              </div>

              <div className="attendance-student-summary-card">
                <p>Total Absent</p>
                <h2 className="attendance-student-absent">
                  {String(attendanceStudentAbsent).padStart(2, "0")}
                </h2>
              </div>
            </div>

            {/* ATTENDANCE TABLE */}

            <div className="attendance-student-table-card">
              <div className="attendance-student-table-heading">
                <h2>Attendance</h2>

                <div className="attendance-student-selected-date">
                  <span>Selected Date:</span>

                  <strong>
                    {new Date(
                      attendanceStudentSelectedDate + "T00:00:00"
                    ).toLocaleDateString("en-GB")}
                  </strong>

                  <div className="attendance-student-date-input">
                    <input
                      id="attendance-student-selected-date"
                      type="date"
                      value={attendanceStudentSelectedDate}
                      onChange={(e) => {
                        const nextDate = e.target.value;
                        setAttendanceStudentSelectedDate(nextDate);
                        setAttendanceStudentCreated(false);
                        if (nextDate) {
                          const parsed = new Date(nextDate + "T00:00:00");
                          if (!Number.isNaN(parsed.getTime())) {
                            setAttendanceStudentDay(
                              parsed.toLocaleDateString("en-US", {
                                weekday: "long",
                              })
                            );
                          }
                        }
                      }}
                    />
                  </div>
                </div>
              </div>

              <div className="attendance-student-table-wrapper">
                <table className="attendance-student-table">
                  <thead>
                    <tr>
                      <th>Intern Name</th>
                      <th>Email</th>
                      <th>Course</th>
                      <th>Status</th>
                      <th>Mentor Card</th>
                      <th>Actions</th>
                    </tr>
                  </thead>

                  <tbody>
                    {attendanceStudentLoading ? (
                      <tr>
                        <td colSpan="6" style={{ padding: "24px 0" }}>
                          <Loader message="Loading students..." minHeight="220px" />
                        </td>
                      </tr>
                    ) : attendanceStudentStudents.length > 0 ? (
                      attendanceStudentStudents.map((student) => (
                        <tr key={student.id}>
                          <td className="attendance-student-name">
                            <div>{student.name}</div>
                            {student.admissionNumber && (
                              <div style={{ fontSize: "12px", color: "#6b7280", fontWeight: 400 }}>
                                {student.admissionNumber}
                              </div>
                            )}
                          </td>

                          <td className="attendance-student-email">
                            {student.email}
                          </td>

                          <td>{student.course}</td>

                          <td>
                            <span
                              className={
                                student.status === "Created"
                                  ? "attendance-student-status attendance-student-status-created"
                                  : "attendance-student-status"
                              }
                            >
                              {student.status}
                            </span>
                          </td>

                          <td>
                            <button
                              type="button"
                              className="attendance-student-view-card"
                              onClick={() =>
                                attendanceStudentHandleViewCard(student)
                              }
                            >
                              {student.mentorCard}
                            </button>
                          </td>

                          <td>
                            <label className="attendance-student-switch">
                              <input
                                id={`attendance-student-toggle-${student.id}`}
                                type="checkbox"
                                checked={student.attendance === "present"}
                                disabled={!attendanceStudentCreated}
                                onChange={(e) =>
                                  attendanceStudentHandleToggle(
                                    student.id,
                                    e.target.checked
                                  )
                                }
                              />

                              <span className="attendance-student-slider"></span>
                            </label>
                          </td>
                        </tr>
                      ))
                    ) : (
                      <tr>
                        <td colSpan="6" className="attendance-student-empty">
                          No students available.
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>

              {/* SAVE BUTTON */}

              {canMarkAttendance && (
                <div className="attendance-student-save-row">
                  <button
                    type="button"
                    className="attendance-student-save-btn"
                    onClick={attendanceStudentHandleSave}
                    disabled={attendanceStudentSaving}
                  >
                    {attendanceStudentSaving
                      ? "Saving..."
                      : "Save Attendance"}
                  </button>
                </div>
              )}
            </div>
          </div>
        )}

        {/* REPORT SCREEN */}

        {attendanceStudentActiveTab === "report" && (
          <div className="attendance-student-report-container">

            {/* REPORT FILTERS */}

            <div className="attendance-student-report-filters">

              <input
                id="attendance-student-search"
                type="search"
                placeholder="Search intern..."
                value={attendanceStudentSearch}
                onChange={(e) =>
                  setAttendanceStudentSearch(e.target.value)
                }
              />

              {(!isMentor || attendanceStudentBranches.length > 1) && (
                <select
                  id="attendance-student-report-branch"
                  value={attendanceStudentReportBranch}
                  onChange={(e) =>
                    setAttendanceStudentReportBranch(e.target.value)
                  }
                >
                  <option value="All Branches">All Branches</option>

                  {attendanceStudentBranches.map((branch) => (
                    <option key={getId(branch)} value={getId(branch)}>
                      {getName(branch)}
                    </option>
                  ))}
                </select>
              )}

              {!isMentor && (
                <select
                  id="attendance-student-mentor"
                  value={attendanceStudentMentor}
                  onChange={(e) =>
                    setAttendanceStudentMentor(e.target.value)
                  }
                >
                  <option value="All Mentors">All Mentors</option>

                  {attendanceStudentMentors.map((mentor) => (
                    <option key={mentor} value={mentor}>
                      {mentor}
                    </option>
                  ))}
                </select>
              )}

              <select
                id="attendance-student-year"
                value={attendanceStudentYear}
                onChange={(e) =>
                  setAttendanceStudentYear(e.target.value)
                }
              >
                {[2025, 2026, 2027].map((year) => (
                  <option key={year} value={String(year)}>
                    {year}
                  </option>
                ))}
              </select>

              <select
                id="attendance-student-month"
                value={attendanceStudentMonth}
                onChange={(e) =>
                  setAttendanceStudentMonth(e.target.value)
                }
              >
                {[
                  "January",
                  "February",
                  "March",
                  "April",
                  "May",
                  "June",
                  "July",
                  "August",
                  "September",
                  "October",
                  "November",
                  "December"
                ].map((month) => (
                  <option key={month} value={month}>
                    {month}
                  </option>
                ))}
              </select>

              <button
                type="button"
                className="attendance-student-export-btn"
                disabled={attendanceStudentFilteredReports.length === 0}
                onClick={attendanceStudentHandleExport}
              >
                Export PDF
              </button>
            </div>

            {/* REPORT RESULTS */}

            <div className="attendance-student-report-results">
              {attendanceStudentReportLoading ? (
                <Loader message="Loading attendance reports..." minHeight="240px" />
              ) : attendanceStudentFilteredReports.length === 0 ? (
                <div className="attendance-student-no-records">
                  <h4>
                    No attendance records found for the selected month
                  </h4>

                  <p>
                    Try selecting a different month or check if
                    attendance has been marked
                  </p>
                </div>
              ) : (
                <div className="attendance-student-report-table-wrapper">
                  <table className="attendance-student-report-table">
                    <thead>
                      <tr>
                        <th>Intern Name</th>
                        <th>Email</th>
                        <th>Mentor</th>
                        <th>Present</th>
                        <th>Absent</th>
                        <th>Percentage</th>
                      </tr>
                    </thead>

                    <tbody>
                      {attendanceStudentFilteredReports.map(
                        (record, index) => (
                          <tr key={record.id || index}>
                            <td>{record.name}</td>
                            <td>{record.email}</td>
                            <td>{record.mentor}</td>
                            <td>{record.present}</td>
                            <td>{record.absent}</td>
                            <td>{record.percentage}%</td>
                          </tr>
                        )
                      )}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default Attendancestudent;
