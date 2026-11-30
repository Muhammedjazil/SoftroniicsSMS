import React, { useEffect, useMemo, useState } from "react";
import { useLocation, useNavigate, useSearchParams } from "react-router-dom";
import {
  FiCalendar,
  FiEdit2,
  FiPlus,
  FiTrash2,
  FiX,
} from "react-icons/fi";
import PageHeader from "../../../components/admin/PageHeader";
import Loader from "../../../components/common/Loader";
import { useToast } from "../../../components/common/Toast";
import AdminService from "../../../services/admin-api-services/AdminService";
import "./MentorCard.css";

const getTodayISO = () => {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, "0");
  const d = String(now.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
};

const toDateInputValue = (value) => {
  if (!value) return getTodayISO();
  const parsed = new Date(value);
  if (Number.isNaN(parsed.getTime())) return getTodayISO();
  const y = parsed.getFullYear();
  const m = String(parsed.getMonth() + 1).padStart(2, "0");
  const d = String(parsed.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
};

const formatDisplayDate = (value) => {
  if (!value) return "—";
  const parsed = new Date(value);
  if (Number.isNaN(parsed.getTime())) return "—";
  return parsed.toLocaleDateString("en-GB");
};

const formatDayCardDate = (isoDate) => {
  if (!isoDate) return "";
  const [y, m, d] = isoDate.split("-").map(Number);
  const dt = new Date(y, m - 1, d);
  if (Number.isNaN(dt.getTime())) return isoDate;
  return dt.toLocaleDateString("en-GB", {
    weekday: "short",
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
};

const buildInitials = (name = "") => {
  const parts = String(name).trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "IN";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
};

const generateDateRange = (startStr, endStr, excludeSundays) => {
  if (!startStr || !endStr) return [];
  const [sy, sm, sd] = startStr.split("-").map(Number);
  const [ey, em, ed] = endStr.split("-").map(Number);
  const start = new Date(sy, sm - 1, sd);
  const end = new Date(ey, em - 1, ed);

  if (
    Number.isNaN(start.getTime()) ||
    Number.isNaN(end.getTime()) ||
    end < start
  ) {
    return [];
  }

  const dates = [];
  const cursor = new Date(start);
  let guard = 0;

  while (cursor <= end && guard < 180) {
    if (!excludeSundays || cursor.getDay() !== 0) {
      const y = cursor.getFullYear();
      const m = String(cursor.getMonth() + 1).padStart(2, "0");
      const d = String(cursor.getDate()).padStart(2, "0");
      dates.push(`${y}-${m}-${d}`);
    }
    cursor.setDate(cursor.getDate() + 1);
    guard += 1;
  }

  return dates;
};

const createEmptySingleForm = () => ({
  date: getTodayISO(),
  subject: "",
  topic: "",
  isTest: false,
  test_name: "",
  test_marks: 0,
  test_total: 100,
  note: "",
});

const MentorCard = () => {
  const [searchParams] = useSearchParams();
  const location = useLocation();
  const navigate = useNavigate();
  const { showToast, ToastContainer } = useToast();

  const {
    getMentorCardsByIntern,
    createMentorCards,
    updateMentorCard,
    deleteMentorCard,
  } = AdminService();

  const internId = searchParams.get("internId") || location.state?.student?.id || "";

  const [intern, setIntern] = useState(() => {
    const s = location.state?.student;
    if (!s) return null;
    return {
      _id: s.id,
      fullName: s.name || "Intern",
      initial: buildInitials(s.name),
      mode: "FULL TIME",
      batch: "Batch",
      studentId: s.admissionNumber || "STU-001",
      course: s.course || "Course",
      email: s.email || "",
    };
  });

  const [cards, setCards] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  // Add / Edit Mentor Card Modal State
  const [showModal, setShowModal] = useState(false);
  const [editingCardId, setEditingCardId] = useState(null);
  const [modalMode, setModalMode] = useState("single"); // "single" | "multiple"
  const [singleForm, setSingleForm] = useState(createEmptySingleForm);

  // Multiple Days State
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const [excludeSundays, setExcludeSundays] = useState(false);
  const [multiCards, setMultiCards] = useState([]);

  const fetchMentorCards = async () => {
    if (!internId) {
      setLoading(false);
      return;
    }

    try {
      setLoading(true);
      const data = await getMentorCardsByIntern(internId);
      if (data?.intern) {
        setIntern(data.intern);
      }
      setCards(Array.isArray(data?.cards) ? data.cards : []);
    } catch (error) {
      console.error("Failed to fetch mentor cards:", error);
      showToast(
        error.response?.data?.message || "Failed to load mentor cards",
        "error"
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchMentorCards();
  }, [internId]);

  // Regenerate multi-day forms when startDate, endDate, or excludeSundays changes
  useEffect(() => {
    if (modalMode !== "multiple") return;

    const dates = generateDateRange(startDate, endDate, excludeSundays);
    setMultiCards((prev) => {
      const existingByDate = new Map(prev.map((item) => [item.date, item]));
      return dates.map((dateStr) => {
        if (existingByDate.has(dateStr)) {
          return existingByDate.get(dateStr);
        }
        return {
          date: dateStr,
          subject: "",
          topic: "",
          isTest: false,
          test_name: "",
          test_marks: 0,
          test_total: 100,
          note: "",
        };
      });
    });
  }, [startDate, endDate, excludeSundays, modalMode]);

  const stats = useMemo(() => {
    const totalCards = cards.length;
    let testsConducted = 0;
    let scorePctSum = 0;

    cards.forEach((c) => {
      if (c.isTest && typeof c.test_marks === "number") {
        testsConducted += 1;
        const total = c.test_total && c.test_total > 0 ? c.test_total : 100;
        const pct = Math.min(100, Math.max(0, (c.test_marks / total) * 100));
        scorePctSum += pct;
      }
    });

    const avgTestScore =
      testsConducted > 0 ? Math.round(scorePctSum / testsConducted) : 0;

    return { totalCards, testsConducted, avgTestScore };
  }, [cards]);

  const openAddModal = () => {
    setEditingCardId(null);
    setModalMode("single");
    setSingleForm(createEmptySingleForm());
    setStartDate("");
    setEndDate("");
    setExcludeSundays(false);
    setMultiCards([]);
    setShowModal(true);
  };

  const openEditModal = (card) => {
    setEditingCardId(card._id);
    setModalMode("single");
    setSingleForm({
      date: toDateInputValue(card.date || card.startDate),
      subject: card.subject || "",
      topic: card.topic || "",
      isTest: Boolean(card.isTest),
      test_name: card.test_name || "",
      test_marks:
        typeof card.test_marks === "number" ? card.test_marks : 0,
      test_total:
        typeof card.test_total === "number" ? card.test_total : 100,
      note: card.note || "",
    });
    setShowModal(true);
  };

  const closeModal = () => {
    if (saving) return;
    setShowModal(false);
    setEditingCardId(null);
  };

  const handleMultiCardChange = (index, field, value) => {
    setMultiCards((prev) =>
      prev.map((item, idx) =>
        idx === index ? { ...item, [field]: value } : item
      )
    );
  };

  const handleRemoveMultiDay = (index) => {
    setMultiCards((prev) => prev.filter((_, idx) => idx !== index));
  };

  const handleApplyDay1Subject = () => {
    if (multiCards.length === 0) return;
    const day1Subject = multiCards[0].subject;
    if (!day1Subject.trim()) {
      showToast("Enter Day 1 Subject first", "error");
      return;
    }

    setMultiCards((prev) =>
      prev.map((item) => ({ ...item, subject: day1Subject }))
    );
    showToast("Day 1 Subject applied to all days", "success");
  };

  const handleSaveCards = async (e) => {
    e.preventDefault();

    if (!internId) {
      showToast("Intern ID is missing", "error");
      return;
    }

    if (modalMode === "single") {
      if (!singleForm.date) {
        showToast("Please select a date", "error");
        return;
      }
      if (!singleForm.subject.trim()) {
        showToast("Please enter a subject", "error");
        return;
      }
      if (singleForm.isTest && !singleForm.test_name.trim()) {
        showToast("Please enter a test name", "error");
        return;
      }

      try {
        setSaving(true);
        const payload = {
          internId,
          date: singleForm.date,
          subject: singleForm.subject.trim(),
          topic: singleForm.topic.trim(),
          isTest: singleForm.isTest,
          ...(singleForm.isTest
            ? {
                test_name: singleForm.test_name.trim(),
                test_marks: Number(singleForm.test_marks || 0),
                test_total: Number(singleForm.test_total || 100),
              }
            : {}),
          note: singleForm.note.trim(),
        };

        if (editingCardId) {
          await updateMentorCard(editingCardId, payload);
          showToast("Mentor card updated successfully", "success");
        } else {
          await createMentorCards(payload);
          showToast("Mentor card added successfully", "success");
        }

        setShowModal(false);
        setEditingCardId(null);
        await fetchMentorCards();
      } catch (error) {
        console.error("Save mentor card error:", error);
        showToast(
          error.response?.data?.message || "Failed to save mentor card",
          "error"
        );
      } finally {
        setSaving(false);
      }
      return;
    }

    // Multiple Days mode
    if (multiCards.length === 0) {
      showToast("Please select a valid Start Date and End Date", "error");
      return;
    }

    const missingSubjectIndex = multiCards.findIndex(
      (c) => !String(c.subject || "").trim()
    );
    if (missingSubjectIndex !== -1) {
      showToast(
        `Please enter Subject for Day ${missingSubjectIndex + 1}`,
        "error"
      );
      return;
    }

    const missingTestIndex = multiCards.findIndex(
      (c) => c.isTest && !String(c.test_name || "").trim()
    );
    if (missingTestIndex !== -1) {
      showToast(
        `Please enter Test Name for Day ${missingTestIndex + 1}`,
        "error"
      );
      return;
    }

    try {
      setSaving(true);
      await createMentorCards({
        internId,
        cards: multiCards.map((c) => ({
          date: c.date,
          subject: c.subject.trim(),
          topic: c.topic.trim(),
          isTest: Boolean(c.isTest),
          ...(c.isTest
            ? {
                test_name: c.test_name.trim(),
                test_marks: Number(c.test_marks || 0),
                test_total: Number(c.test_total || 100),
              }
            : {}),
          note: c.note.trim(),
        })),
      });

      showToast(
        `${multiCards.length} mentor ${
          multiCards.length === 1 ? "card" : "cards"
        } added successfully`,
        "success"
      );
      setShowModal(false);
      await fetchMentorCards();
    } catch (error) {
      console.error("Save multiple mentor cards error:", error);
      showToast(
        error.response?.data?.message || "Failed to save mentor cards",
        "error"
      );
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteCard = async (cardId) => {
    const confirmed = window.confirm(
      "Are you sure you want to delete this mentor card?"
    );
    if (!confirmed) return;

    try {
      await deleteMentorCard(cardId);
      showToast("Mentor card deleted successfully", "success");
      await fetchMentorCards();
    } catch (error) {
      console.error("Delete mentor card error:", error);
      showToast(
        error.response?.data?.message || "Failed to delete mentor card",
        "error"
      );
    }
  };

  const openMonthlyPage = () => {
    navigate(`/monthly-mentor-card?internId=${internId}`, {
      state: { intern },
    });
  };

  const internDisplayName = (intern?.fullName || "Intern").toUpperCase();
  const internInitials = intern?.initial || buildInitials(intern?.fullName);

  if (!internId) {
    return (
      <div className="mc-page">
        <PageHeader
          title="Mentor Card"
          parent="Student Attendance"
          current="Mentor Card"
        />
        <div className="mc-empty-card">
          <p>No intern selected. Please open a student from Student Attendance.</p>
          <button
            type="button"
            className="mc-btn-primary"
            onClick={() => navigate("/attendancestudent")}
          >
            Back to Student Attendance
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="mc-page">
      <ToastContainer />

      <PageHeader
        title={`${internDisplayName}'s Card`}
        parent={`${internDisplayName}'s Card`}
        current="Mentor Card"
      />

      {loading ? (
        <Loader message="Loading mentor cards..." minHeight="320px" />
      ) : (
        <>
          {/* INTERN PROFILE BANNER */}
          <div className="mc-profile-card">
            <div className="mc-profile-left">
              <div className="mc-avatar">{internInitials}</div>

              <div className="mc-profile-meta">
                <h3 className="mc-intern-name">{internDisplayName}</h3>
                <div className="mc-badges-row">
                  <span className="mc-badge mc-badge--orange">
                    {intern?.mode || "FULL TIME"}
                  </span>
                  <span className="mc-badge mc-badge--orange">
                    {intern?.batch || "GENERAL"}
                  </span>
                  <span className="mc-badge mc-badge--gray">
                    {intern?.studentId || "STU-001"}
                  </span>
                  {intern?.course && (
                    <span className="mc-badge mc-badge--orange">
                      {intern.course.toUpperCase()}
                    </span>
                  )}
                </div>
              </div>
            </div>

            <div className="mc-profile-actions">
              <button
                type="button"
                className="mc-btn-outline"
                onClick={openMonthlyPage}
              >
                <FiCalendar />
                Monthly Card
              </button>

              <button
                type="button"
                className="mc-btn-primary"
                onClick={openAddModal}
              >
                <FiPlus />
                Add Mentor Card
              </button>
            </div>
          </div>

          {/* STATS CARDS */}
          <div className="mc-stats-grid">
            <div className="mc-stat-card">
              <span className="mc-stat-label">TOTAL CARDS</span>
              <div className="mc-stat-value">{stats.totalCards}</div>
            </div>

            <div className="mc-stat-card">
              <span className="mc-stat-label">TESTS CONDUCTED</span>
              <div className="mc-stat-value">{stats.testsConducted}</div>
            </div>

            <div className="mc-stat-card">
              <div className="mc-stat-top">
                <span className="mc-stat-label">AVG TEST SCORE</span>
                <span className="mc-score-tag">SCORE</span>
              </div>
              <div className="mc-stat-value">
                {stats.avgTestScore}
                <span className="mc-stat-sub"> / 100</span>
              </div>
            </div>
          </div>

          {/* MENTOR CARDS TABLE */}
          <div className="mc-table-card">
            <div className="mc-table-wrapper">
              <table className="mc-table">
                <thead>
                  <tr>
                    <th>#</th>
                    <th>DATE</th>
                    <th>SUBJECT</th>
                    <th>TOPIC</th>
                    <th>TEST SCORE</th>
                    <th>MENTOR NOTE</th>
                    <th>MENTOR</th>
                    <th>ACTIONS</th>
                  </tr>
                </thead>

                <tbody>
                  {cards.length > 0 ? (
                    cards.map((card, index) => (
                      <tr key={card._id}>
                        <td className="mc-col-index">#{index + 1}</td>
                        <td>{formatDisplayDate(card.date || card.startDate)}</td>
                        <td className="mc-col-subject">{card.subject || "—"}</td>
                        <td>{card.topic || "—"}</td>
                        <td>
                          {card.isTest && typeof card.test_marks === "number" ? (
                            <span className="mc-test-pill">
                              {card.test_marks} / {card.test_total || 100}
                              {card.test_name ? ` (${card.test_name})` : ""}
                            </span>
                          ) : (
                            "—"
                          )}
                        </td>
                        <td className="mc-col-note">
                          {card.note || "—"}
                        </td>
                        <td className="mc-col-mentor">
                          {card.mentorName || "Mentor"}
                        </td>
                        <td>
                          <div className="mc-row-actions">
                            <button
                              type="button"
                              className="mc-action-edit"
                              onClick={() => openEditModal(card)}
                            >
                              <FiEdit2 />
                              Edit
                            </button>

                            <button
                              type="button"
                              className="mc-action-delete"
                              onClick={() => handleDeleteCard(card._id)}
                            >
                              <FiTrash2 />
                              Delete
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))
                  ) : (
                    <tr>
                      <td colSpan="8" className="mc-empty-row">
                        No mentor cards added yet. Click &quot;+ Add Mentor Card&quot; to get started.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </>
      )}

      {/* =======================================
          ADD / EDIT MENTOR CARD MODAL
      ======================================= */}
      {showModal && (
        <div className="mc-modal-overlay" onClick={closeModal}>
          <div
            className="mc-modal"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="mc-modal-header">
              <div>
                <h3>{editingCardId ? "Edit Mentor Card" : "Add Mentor Card"}</h3>
                <p>
                  {editingCardId
                    ? "Update mentor evaluation details for this day"
                    : "Choose single day or a date range to add cards"}
                </p>
              </div>

              <button
                type="button"
                className="mc-modal-close"
                onClick={closeModal}
                aria-label="Close modal"
              >
                <FiX />
              </button>
            </div>

            <form onSubmit={handleSaveCards} className="mc-modal-form">
              <div className="mc-modal-body">
                {!editingCardId && (
                  <div className="mc-mode-bar">
                    <div className="mc-mode-tabs">
                      <button
                        type="button"
                        className={`mc-mode-tab ${
                          modalMode === "single" ? "mc-mode-tab--active" : ""
                        }`}
                        onClick={() => setModalMode("single")}
                      >
                        Single Day
                      </button>

                      <button
                        type="button"
                        className={`mc-mode-tab ${
                          modalMode === "multiple" ? "mc-mode-tab--active" : ""
                        }`}
                        onClick={() => setModalMode("multiple")}
                      >
                        Multiple Days
                      </button>
                    </div>

                    <span className="mc-mode-hint">
                      {modalMode === "single"
                        ? "Enter data for one specific day"
                        : "Choose date range to generate daily forms"}
                    </span>
                  </div>
                )}

                {modalMode === "single" ? (
                  <div className="mc-single-form">
                    <div className="mc-form-grid-3">
                      <div className="mc-field">
                        <label>
                          DATE <span className="mc-req">*</span>
                        </label>
                        <input
                          type="date"
                          value={singleForm.date}
                          onChange={(e) =>
                            setSingleForm((prev) => ({
                              ...prev,
                              date: e.target.value,
                            }))
                          }
                          required
                        />
                      </div>

                      <div className="mc-field">
                        <label>
                          SUBJECT <span className="mc-req">*</span>
                        </label>
                        <input
                          type="text"
                          placeholder="e.g. React.js"
                          value={singleForm.subject}
                          onChange={(e) =>
                            setSingleForm((prev) => ({
                              ...prev,
                              subject: e.target.value,
                            }))
                          }
                          required
                        />
                      </div>

                      <div className="mc-field">
                        <label>TOPIC</label>
                        <input
                          type="text"
                          placeholder="e.g. Hooks & Context API"
                          value={singleForm.topic}
                          onChange={(e) =>
                            setSingleForm((prev) => ({
                              ...prev,
                              topic: e.target.value,
                            }))
                          }
                        />
                      </div>
                    </div>

                    <div className="mc-test-box">
                      <label className="mc-checkbox-label">
                        <input
                          type="checkbox"
                          checked={singleForm.isTest}
                          onChange={(e) =>
                            setSingleForm((prev) => ({
                              ...prev,
                              isTest: e.target.checked,
                            }))
                          }
                        />
                        <span>Include Test</span>
                      </label>

                      {singleForm.isTest && (
                        <div className="mc-test-fields">
                          <div className="mc-field">
                            <label>
                              TEST NAME <span className="mc-req">*</span>
                            </label>
                            <input
                              type="text"
                              placeholder="e.g. Weekly Quiz 1"
                              value={singleForm.test_name}
                              onChange={(e) =>
                                setSingleForm((prev) => ({
                                  ...prev,
                                  test_name: e.target.value,
                                }))
                              }
                              required
                            />
                          </div>

                          <div className="mc-field">
                            <label>MARKS OBTAINED</label>
                            <input
                              type="number"
                              min="0"
                              value={singleForm.test_marks}
                              onChange={(e) =>
                                setSingleForm((prev) => ({
                                  ...prev,
                                  test_marks: e.target.value,
                                }))
                              }
                            />
                          </div>

                          <div className="mc-field">
                            <label>TOTAL MARKS</label>
                            <input
                              type="number"
                              min="1"
                              value={singleForm.test_total}
                              onChange={(e) =>
                                setSingleForm((prev) => ({
                                  ...prev,
                                  test_total: e.target.value,
                                }))
                              }
                            />
                          </div>
                        </div>
                      )}
                    </div>

                    <div className="mc-field">
                      <label>MENTOR NOTE / OBSERVATIONS</label>
                      <textarea
                        rows={4}
                        placeholder="Enter performance observations or feedback..."
                        value={singleForm.note}
                        onChange={(e) =>
                          setSingleForm((prev) => ({
                            ...prev,
                            note: e.target.value,
                          }))
                        }
                      />
                    </div>
                  </div>
                ) : (
                  <div className="mc-multi-form">
                    <div className="mc-range-box">
                      <div className="mc-range-inputs">
                        <div className="mc-field">
                          <label>
                            START DATE <span className="mc-req">*</span>
                          </label>
                          <input
                            type="date"
                            value={startDate}
                            onChange={(e) => setStartDate(e.target.value)}
                          />
                        </div>

                        <div className="mc-field">
                          <label>
                            END DATE <span className="mc-req">*</span>
                          </label>
                          <input
                            type="date"
                            value={endDate}
                            onChange={(e) => setEndDate(e.target.value)}
                          />
                        </div>

                        <label className="mc-checkbox-label mc-exclude-sundays">
                          <input
                            type="checkbox"
                            checked={excludeSundays}
                            onChange={(e) => setExcludeSundays(e.target.checked)}
                          />
                          <span>Exclude Sundays</span>
                        </label>
                      </div>

                      {multiCards.length > 0 && (
                        <div className="mc-range-summary">
                          <span className="mc-days-count">
                            {multiCards.length}{" "}
                            {multiCards.length === 1 ? "day" : "days"} generated
                          </span>

                          <button
                            type="button"
                            className="mc-apply-subject-btn"
                            onClick={handleApplyDay1Subject}
                          >
                            Apply Day 1 Subject to all days
                          </button>
                        </div>
                      )}
                    </div>

                    {multiCards.length === 0 ? (
                      <div className="mc-range-empty">
                        <div className="mc-range-empty-icon">
                          <FiCalendar />
                        </div>
                        <h4>No dates selected yet</h4>
                        <p>
                          Select a Start Date and End Date above to automatically
                          generate forms for each day.
                        </p>
                      </div>
                    ) : (
                      <div className="mc-days-list">
                        {multiCards.map((item, idx) => (
                          <div className="mc-day-card" key={item.date}>
                            <div className="mc-day-card-header">
                              <div className="mc-day-title">
                                <span className="mc-day-badge">
                                  Day {idx + 1}
                                </span>
                                <strong>{formatDayCardDate(item.date)}</strong>
                              </div>

                              <button
                                type="button"
                                className="mc-remove-day-btn"
                                onClick={() => handleRemoveMultiDay(idx)}
                              >
                                Remove
                              </button>
                            </div>

                            <div className="mc-day-fields-2">
                              <div className="mc-field">
                                <label>
                                  SUBJECT <span className="mc-req">*</span>
                                </label>
                                <input
                                  type="text"
                                  placeholder="e.g. React.js"
                                  value={item.subject}
                                  onChange={(e) =>
                                    handleMultiCardChange(
                                      idx,
                                      "subject",
                                      e.target.value
                                    )
                                  }
                                  required
                                />
                              </div>

                              <div className="mc-field">
                                <label>TOPIC COVERED</label>
                                <input
                                  type="text"
                                  placeholder="e.g. State & Props"
                                  value={item.topic}
                                  onChange={(e) =>
                                    handleMultiCardChange(
                                      idx,
                                      "topic",
                                      e.target.value
                                    )
                                  }
                                />
                              </div>
                            </div>

                            <div className="mc-day-extra">
                              <label className="mc-checkbox-label">
                                <input
                                  type="checkbox"
                                  checked={item.isTest}
                                  onChange={(e) =>
                                    handleMultiCardChange(
                                      idx,
                                      "isTest",
                                      e.target.checked
                                    )
                                  }
                                />
                                <span>Include Test</span>
                              </label>

                              {item.isTest && (
                                <div className="mc-test-fields">
                                  <div className="mc-field">
                                    <label>
                                      TEST NAME <span className="mc-req">*</span>
                                    </label>
                                    <input
                                      type="text"
                                      placeholder="e.g. Weekly Quiz 1"
                                      value={item.test_name}
                                      onChange={(e) =>
                                        handleMultiCardChange(
                                          idx,
                                          "test_name",
                                          e.target.value
                                        )
                                      }
                                      required
                                    />
                                  </div>

                                  <div className="mc-field">
                                    <label>MARKS OBTAINED</label>
                                    <input
                                      type="number"
                                      min="0"
                                      value={item.test_marks}
                                      onChange={(e) =>
                                        handleMultiCardChange(
                                          idx,
                                          "test_marks",
                                          e.target.value
                                        )
                                      }
                                    />
                                  </div>

                                  <div className="mc-field">
                                    <label>TOTAL MARKS</label>
                                    <input
                                      type="number"
                                      min="1"
                                      value={item.test_total}
                                      onChange={(e) =>
                                        handleMultiCardChange(
                                          idx,
                                          "test_total",
                                          e.target.value
                                        )
                                      }
                                    />
                                  </div>
                                </div>
                              )}

                              <div className="mc-field">
                                <label>MENTOR NOTE</label>
                                <input
                                  type="text"
                                  placeholder="Enter observation or feedback..."
                                  value={item.note}
                                  onChange={(e) =>
                                    handleMultiCardChange(
                                      idx,
                                      "note",
                                      e.target.value
                                    )
                                  }
                                />
                              </div>
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                )}
              </div>

              <div className="mc-modal-footer">
                <button
                  type="button"
                  className="mc-modal-cancel"
                  onClick={closeModal}
                  disabled={saving}
                >
                  Cancel
                </button>

                <button
                  type="submit"
                  className="mc-modal-save"
                  disabled={
                    saving ||
                    (modalMode === "multiple" && multiCards.length === 0)
                  }
                >
                  {saving
                    ? "Saving..."
                    : editingCardId
                    ? "Update Card"
                    : modalMode === "single"
                    ? "Save Card"
                    : `Save ${multiCards.length} ${
                        multiCards.length === 1 ? "Card" : "Cards"
                      }`}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default MentorCard;
