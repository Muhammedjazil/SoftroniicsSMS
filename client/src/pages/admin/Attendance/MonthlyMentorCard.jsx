import React, { useEffect, useMemo, useState } from "react";
import { useLocation, useNavigate, useSearchParams } from "react-router-dom";
import {
  FiArrowLeft,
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
import "./MonthlyMentorCard.css";

const buildInitials = (name = "") => {
  const parts = String(name).trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "IN";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
};

const createEmptyMonthlyForm = (nextMonth = 1) => ({
  month: nextMonth,
  attend: "",
  totalDays: 0,
  isAptitude: false,
  aptitude: "",
  aptitude_marks: 0,
  aptitude_total: 100,
  isLogical: false,
  logical: "",
  logical_marks: 0,
  logical_total: 100,
  isTechnical: false,
  technical: "",
  technical_marks: 0,
  technical_total: 100,
  isCommunication: false,
  communication: "",
  communication_marks: 0,
  communication_total: 100,
  note: "",
});

const getScorePercent = (marks, total) => {
  if (typeof marks !== "number") return null;
  const denom = typeof total === "number" && total > 0 ? total : 100;
  return Math.min(100, Math.max(0, (marks / denom) * 100));
};

const MonthlyMentorCard = () => {
  const [searchParams] = useSearchParams();
  const location = useLocation();
  const navigate = useNavigate();
  const { showToast, ToastContainer } = useToast();

  const {
    getMonthlyCardsByIntern,
    saveMonthlyCard,
    deleteMonthlyCard,
  } = AdminService();

  const internId =
    searchParams.get("internId") || location.state?.intern?._id || "";

  const [intern, setIntern] = useState(location.state?.intern || null);
  const [evaluations, setEvaluations] = useState([]);
  const [loading, setLoading] = useState(true);

  const [showModal, setShowModal] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState(() => createEmptyMonthlyForm(1));

  const fetchMonthlyCards = async () => {
    if (!internId) {
      setLoading(false);
      return;
    }

    try {
      setLoading(true);
      const data = await getMonthlyCardsByIntern(internId);
      if (data?.intern) {
        setIntern(data.intern);
      }
      setEvaluations(Array.isArray(data?.evaluations) ? data.evaluations : []);
    } catch (error) {
      console.error("Failed to fetch monthly cards:", error);
      showToast(
        error.response?.data?.message || "Failed to load monthly mentor cards",
        "error"
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchMonthlyCards();
  }, [internId]);

  const averages = useMemo(() => {
    const calcAvg = (enabledKey, marksKey, totalKey) => {
      let sum = 0;
      let count = 0;
      evaluations.forEach((ev) => {
        if (ev[enabledKey] !== false && typeof ev[marksKey] === "number") {
          const pct = getScorePercent(ev[marksKey], ev[totalKey]);
          if (pct !== null) {
            sum += pct;
            count += 1;
          }
        }
      });
      return count > 0 ? Math.round(sum / count) : 0;
    };

    let attSum = 0;
    let attCount = 0;
    evaluations.forEach((ev) => {
      const attended = Number(ev.attend);
      const totalDays = Number(ev.totalDays);
      if (!Number.isNaN(attended) && totalDays > 0) {
        attSum += Math.min(100, Math.round((attended / totalDays) * 100));
        attCount += 1;
      }
    });

    return {
      technical: calcAvg("isTechnical", "technical_marks", "technical_total"),
      aptitude: calcAvg("isAptitude", "aptitude_marks", "aptitude_total"),
      logical: calcAvg("isLogical", "logical_marks", "logical_total"),
      communication: calcAvg(
        "isCommunication",
        "communication_marks",
        "communication_total"
      ),
      attendance: attCount > 0 ? Math.round(attSum / attCount) : 0,
    };
  }, [evaluations]);

  const openAddModal = () => {
    const maxMonth = evaluations.reduce(
      (max, item) => Math.max(max, Number(item.month) || 0),
      0
    );
    setEditingId(null);
    setForm(createEmptyMonthlyForm(maxMonth + 1));
    setShowModal(true);
  };

  const openEditModal = (ev) => {
    setEditingId(ev._id);
    setForm({
      month: ev.month || 1,
      attend: ev.attend ?? "",
      totalDays: ev.totalDays ?? 0,
      isAptitude: Boolean(
        ev.isAptitude ?? typeof ev.aptitude_marks === "number"
      ),
      aptitude: ev.aptitude || "",
      aptitude_marks:
        typeof ev.aptitude_marks === "number" ? ev.aptitude_marks : 0,
      aptitude_total:
        typeof ev.aptitude_total === "number" ? ev.aptitude_total : 100,
      isLogical: Boolean(
        ev.isLogical ?? typeof ev.logical_marks === "number"
      ),
      logical: ev.logical || "",
      logical_marks:
        typeof ev.logical_marks === "number" ? ev.logical_marks : 0,
      logical_total:
        typeof ev.logical_total === "number" ? ev.logical_total : 100,
      isTechnical: Boolean(
        ev.isTechnical ?? typeof ev.technical_marks === "number"
      ),
      technical: ev.technical || "",
      technical_marks:
        typeof ev.technical_marks === "number" ? ev.technical_marks : 0,
      technical_total:
        typeof ev.technical_total === "number" ? ev.technical_total : 100,
      isCommunication: Boolean(
        ev.isCommunication ?? typeof ev.communication_marks === "number"
      ),
      communication: ev.communication || "",
      communication_marks:
        typeof ev.communication_marks === "number"
          ? ev.communication_marks
          : 0,
      communication_total:
        typeof ev.communication_total === "number"
          ? ev.communication_total
          : 100,
      note: ev.note || "",
    });
    setShowModal(true);
  };

  const closeModal = () => {
    if (saving) return;
    setShowModal(false);
    setEditingId(null);
  };

  const handleSave = async (e) => {
    e.preventDefault();

    if (!internId) {
      showToast("Intern ID is missing", "error");
      return;
    }

    if (!form.month || Number(form.month) < 1) {
      showToast("Please enter a valid Month Number", "error");
      return;
    }

    try {
      setSaving(true);
      await saveMonthlyCard({
        ...(editingId ? { _id: editingId } : {}),
        internId,
        month: Number(form.month),
        attend: String(form.attend ?? "").trim(),
        totalDays: Number(form.totalDays || 0),
        isAptitude: form.isAptitude,
        aptitude: form.aptitude.trim(),
        aptitude_marks: Number(form.aptitude_marks || 0),
        aptitude_total: Number(form.aptitude_total || 100),
        isLogical: form.isLogical,
        logical: form.logical.trim(),
        logical_marks: Number(form.logical_marks || 0),
        logical_total: Number(form.logical_total || 100),
        isTechnical: form.isTechnical,
        technical: form.technical.trim(),
        technical_marks: Number(form.technical_marks || 0),
        technical_total: Number(form.technical_total || 100),
        isCommunication: form.isCommunication,
        communication: form.communication.trim(),
        communication_marks: Number(form.communication_marks || 0),
        communication_total: Number(form.communication_total || 100),
        note: form.note.trim(),
      });

      showToast(
        editingId
          ? "Monthly mentor card updated successfully"
          : "Monthly mentor card added successfully",
        "success"
      );
      setShowModal(false);
      setEditingId(null);
      await fetchMonthlyCards();
    } catch (error) {
      console.error("Save monthly card error:", error);
      showToast(
        error.response?.data?.message || "Failed to save monthly mentor card",
        "error"
      );
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm("Are you sure you want to delete this monthly card?")) {
      return;
    }

    try {
      await deleteMonthlyCard(id);
      showToast("Monthly mentor card deleted successfully", "success");
      await fetchMonthlyCards();
    } catch (error) {
      console.error("Delete monthly card error:", error);
      showToast(
        error.response?.data?.message || "Failed to delete monthly mentor card",
        "error"
      );
    }
  };

  const internDisplayName = (intern?.fullName || "Intern").toUpperCase();
  const internInitials = intern?.initial || buildInitials(intern?.fullName);

  const renderEvaluationCell = (enabled, topic, marks, total) => {
    if (!enabled && typeof marks !== "number") return "—";
    if (typeof marks !== "number") return topic || "—";
    return (
      <div className="mmc-score-cell">
        <span className="mc-test-pill">
          {marks} / {total || 100}
        </span>
        {topic && <small className="mmc-topic-sub">{topic}</small>}
      </div>
    );
  };

  if (!internId) {
    return (
      <div className="mc-page">
        <PageHeader
          title="Monthly Card"
          parent="Student Attendance"
          current="Monthly Card"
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
        title={`${internDisplayName}'s Monthly Card`}
        parent={`${internDisplayName}'s Monthly Card`}
        current="Monthly Card"
      />

      {loading ? (
        <Loader message="Loading monthly mentor cards..." minHeight="320px" />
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
                onClick={() =>
                  navigate(`/mentor-card?internId=${internId}`, {
                    state: { intern },
                  })
                }
              >
                <FiArrowLeft />
                Mentor Card
              </button>

              <button
                type="button"
                className="mc-btn-primary"
                onClick={openAddModal}
              >
                <FiPlus />
                Add Monthly Card
              </button>
            </div>
          </div>

          {/* 5 STATS CARDS */}
          <div className="mmc-stats-grid">
            <div className="mc-stat-card">
              <div className="mc-stat-top">
                <span className="mc-stat-label">AVG TECHNICAL</span>
                <span className="mc-score-tag">AVG</span>
              </div>
              <div className="mc-stat-value">
                {averages.technical}
                <span className="mc-stat-sub"> / 100</span>
              </div>
            </div>

            <div className="mc-stat-card">
              <div className="mc-stat-top">
                <span className="mc-stat-label">AVG APTITUDE</span>
                <span className="mc-score-tag">AVG</span>
              </div>
              <div className="mc-stat-value">
                {averages.aptitude}
                <span className="mc-stat-sub"> / 100</span>
              </div>
            </div>

            <div className="mc-stat-card">
              <div className="mc-stat-top">
                <span className="mc-stat-label">AVG LOGICAL</span>
                <span className="mc-score-tag">AVG</span>
              </div>
              <div className="mc-stat-value">
                {averages.logical}
                <span className="mc-stat-sub"> / 100</span>
              </div>
            </div>

            <div className="mc-stat-card">
              <div className="mc-stat-top">
                <span className="mc-stat-label">AVG COMMUNICATION</span>
                <span className="mc-score-tag">AVG</span>
              </div>
              <div className="mc-stat-value">
                {averages.communication}
                <span className="mc-stat-sub"> / 100</span>
              </div>
            </div>

            <div className="mc-stat-card">
              <span className="mc-stat-label">ATTENDANCE</span>
              <div className="mc-stat-value">
                {averages.attendance}
                <span className="mc-stat-sub"> %</span>
              </div>
            </div>
          </div>

          {/* MONTHLY CARDS TABLE */}
          <div className="mc-table-card">
            <div className="mc-table-wrapper">
              <table className="mc-table">
                <thead>
                  <tr>
                    <th>MONTH</th>
                    <th>APTITUDE</th>
                    <th>LOGICAL</th>
                    <th>TECHNICAL</th>
                    <th>COMMUNICATION</th>
                    <th>ATTENDANCE</th>
                    <th>MENTOR NOTE</th>
                    <th>MENTOR</th>
                    <th>ACTIONS</th>
                  </tr>
                </thead>

                <tbody>
                  {evaluations.length > 0 ? (
                    evaluations.map((ev) => (
                      <tr key={ev._id}>
                        <td className="mc-col-index">Month {ev.month}</td>
                        <td>
                          {renderEvaluationCell(
                            ev.isAptitude,
                            ev.aptitude,
                            ev.aptitude_marks,
                            ev.aptitude_total
                          )}
                        </td>
                        <td>
                          {renderEvaluationCell(
                            ev.isLogical,
                            ev.logical,
                            ev.logical_marks,
                            ev.logical_total
                          )}
                        </td>
                        <td>
                          {renderEvaluationCell(
                            ev.isTechnical,
                            ev.technical,
                            ev.technical_marks,
                            ev.technical_total
                          )}
                        </td>
                        <td>
                          {renderEvaluationCell(
                            ev.isCommunication,
                            ev.communication,
                            ev.communication_marks,
                            ev.communication_total
                          )}
                        </td>
                        <td>
                          {ev.attend !== undefined &&
                          ev.attend !== null &&
                          ev.attend !== ""
                            ? ev.totalDays
                              ? `${ev.attend} / ${ev.totalDays}`
                              : ev.attend
                            : "—"}
                        </td>
                        <td className="mc-col-note">{ev.note || "—"}</td>
                        <td className="mc-col-mentor">
                          {ev.mentorName || ev.mentorId?.fullName || "Mentor"}
                        </td>
                        <td>
                          <div className="mc-row-actions">
                            <button
                              type="button"
                              className="mc-action-edit"
                              onClick={() => openEditModal(ev)}
                            >
                              <FiEdit2 />
                              Edit
                            </button>

                            <button
                              type="button"
                              className="mc-action-delete"
                              onClick={() => handleDelete(ev._id)}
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
                      <td colSpan="9" className="mc-empty-row">
                        No monthly mentor cards added yet. Click &quot;+ Add Monthly Card&quot; to get started.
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
          ADD / EDIT MONTHLY MENTOR CARD MODAL
      ======================================= */}
      {showModal && (
        <div className="mc-modal-overlay" onClick={closeModal}>
          <div className="mmc-modal" onClick={(e) => e.stopPropagation()}>
            <div className="mmc-modal-header">
              <h3>
                {editingId
                  ? "Edit Monthly Mentor Card"
                  : "Add Monthly Mentor Card"}
              </h3>

              <button
                type="button"
                className="mmc-modal-close"
                onClick={closeModal}
                aria-label="Close modal"
              >
                <FiX />
              </button>
            </div>

            <form onSubmit={handleSave} className="mc-modal-form">
              <div className="mmc-modal-body">
                {/* Top Box: Month Number, Days Attended, Total Days in Month */}
                <div className="mmc-section-box">
                  <div className="mc-form-grid-3">
                    <div className="mmc-field">
                      <label>Month Number</label>
                      <input
                        type="number"
                        min="1"
                        value={form.month}
                        onChange={(e) =>
                          setForm((prev) => ({
                            ...prev,
                            month: e.target.value,
                          }))
                        }
                        required
                      />
                    </div>

                    <div className="mmc-field">
                      <label>Days Attended</label>
                      <input
                        type="text"
                        placeholder="e.g. 22"
                        value={form.attend}
                        onChange={(e) =>
                          setForm((prev) => ({
                            ...prev,
                            attend: e.target.value,
                          }))
                        }
                      />
                    </div>

                    <div className="mmc-field">
                      <label>Total Days in Month</label>
                      <input
                        type="number"
                        min="0"
                        value={form.totalDays}
                        onChange={(e) =>
                          setForm((prev) => ({
                            ...prev,
                            totalDays: e.target.value,
                          }))
                        }
                      />
                    </div>
                  </div>
                </div>

                {/* Include Aptitude Evaluation */}
                <div className="mmc-section-box">
                  <label className="mc-checkbox-label">
                    <input
                      type="checkbox"
                      checked={form.isAptitude}
                      onChange={(e) =>
                        setForm((prev) => ({
                          ...prev,
                          isAptitude: e.target.checked,
                        }))
                      }
                    />
                    <span>Include Aptitude Evaluation</span>
                  </label>

                  {form.isAptitude && (
                    <div className="mmc-eval-fields">
                      <div className="mmc-field">
                        <label>Topic / Description</label>
                        <input
                          type="text"
                          placeholder="Aptitude topic / test"
                          value={form.aptitude}
                          onChange={(e) =>
                            setForm((prev) => ({
                              ...prev,
                              aptitude: e.target.value,
                            }))
                          }
                        />
                      </div>

                      <div className="mmc-field">
                        <label>Marks Obtained</label>
                        <input
                          type="number"
                          min="0"
                          value={form.aptitude_marks}
                          onChange={(e) =>
                            setForm((prev) => ({
                              ...prev,
                              aptitude_marks: e.target.value,
                            }))
                          }
                        />
                      </div>

                      <div className="mmc-field">
                        <label>Total Marks</label>
                        <input
                          type="number"
                          min="1"
                          value={form.aptitude_total}
                          onChange={(e) =>
                            setForm((prev) => ({
                              ...prev,
                              aptitude_total: e.target.value,
                            }))
                          }
                        />
                      </div>
                    </div>
                  )}
                </div>

                {/* Include Logical Reasoning Evaluation */}
                <div className="mmc-section-box">
                  <label className="mc-checkbox-label">
                    <input
                      type="checkbox"
                      checked={form.isLogical}
                      onChange={(e) =>
                        setForm((prev) => ({
                          ...prev,
                          isLogical: e.target.checked,
                        }))
                      }
                    />
                    <span>Include Logical Reasoning Evaluation</span>
                  </label>

                  {form.isLogical && (
                    <div className="mmc-eval-fields">
                      <div className="mmc-field">
                        <label>Topic / Description</label>
                        <input
                          type="text"
                          placeholder="Logical reasoning topic / test"
                          value={form.logical}
                          onChange={(e) =>
                            setForm((prev) => ({
                              ...prev,
                              logical: e.target.value,
                            }))
                          }
                        />
                      </div>

                      <div className="mmc-field">
                        <label>Marks Obtained</label>
                        <input
                          type="number"
                          min="0"
                          value={form.logical_marks}
                          onChange={(e) =>
                            setForm((prev) => ({
                              ...prev,
                              logical_marks: e.target.value,
                            }))
                          }
                        />
                      </div>

                      <div className="mmc-field">
                        <label>Total Marks</label>
                        <input
                          type="number"
                          min="1"
                          value={form.logical_total}
                          onChange={(e) =>
                            setForm((prev) => ({
                              ...prev,
                              logical_total: e.target.value,
                            }))
                          }
                        />
                      </div>
                    </div>
                  )}
                </div>

                {/* Include Technical Evaluation */}
                <div className="mmc-section-box">
                  <label className="mc-checkbox-label">
                    <input
                      type="checkbox"
                      checked={form.isTechnical}
                      onChange={(e) =>
                        setForm((prev) => ({
                          ...prev,
                          isTechnical: e.target.checked,
                        }))
                      }
                    />
                    <span>Include Technical Evaluation</span>
                  </label>

                  {form.isTechnical && (
                    <div className="mmc-eval-fields">
                      <div className="mmc-field">
                        <label>Topic / Description</label>
                        <input
                          type="text"
                          placeholder="Technical topic / test"
                          value={form.technical}
                          onChange={(e) =>
                            setForm((prev) => ({
                              ...prev,
                              technical: e.target.value,
                            }))
                          }
                        />
                      </div>

                      <div className="mmc-field">
                        <label>Marks Obtained</label>
                        <input
                          type="number"
                          min="0"
                          value={form.technical_marks}
                          onChange={(e) =>
                            setForm((prev) => ({
                              ...prev,
                              technical_marks: e.target.value,
                            }))
                          }
                        />
                      </div>

                      <div className="mmc-field">
                        <label>Total Marks</label>
                        <input
                          type="number"
                          min="1"
                          value={form.technical_total}
                          onChange={(e) =>
                            setForm((prev) => ({
                              ...prev,
                              technical_total: e.target.value,
                            }))
                          }
                        />
                      </div>
                    </div>
                  )}
                </div>

                {/* Include Communication Evaluation */}
                <div className="mmc-section-box">
                  <label className="mc-checkbox-label">
                    <input
                      type="checkbox"
                      checked={form.isCommunication}
                      onChange={(e) =>
                        setForm((prev) => ({
                          ...prev,
                          isCommunication: e.target.checked,
                        }))
                      }
                    />
                    <span>Include Communication Evaluation</span>
                  </label>

                  {form.isCommunication && (
                    <div className="mmc-eval-fields">
                      <div className="mmc-field">
                        <label>Topic / Description</label>
                        <input
                          type="text"
                          placeholder="Communication topic / test"
                          value={form.communication}
                          onChange={(e) =>
                            setForm((prev) => ({
                              ...prev,
                              communication: e.target.value,
                            }))
                          }
                        />
                      </div>

                      <div className="mmc-field">
                        <label>Marks Obtained</label>
                        <input
                          type="number"
                          min="0"
                          value={form.communication_marks}
                          onChange={(e) =>
                            setForm((prev) => ({
                              ...prev,
                              communication_marks: e.target.value,
                            }))
                          }
                        />
                      </div>

                      <div className="mmc-field">
                        <label>Total Marks</label>
                        <input
                          type="number"
                          min="1"
                          value={form.communication_total}
                          onChange={(e) =>
                            setForm((prev) => ({
                              ...prev,
                              communication_total: e.target.value,
                            }))
                          }
                        />
                      </div>
                    </div>
                  )}
                </div>

                {/* Mentor Note & Feedback */}
                <div className="mmc-field">
                  <label>Mentor Note &amp; Feedback</label>
                  <textarea
                    rows={3}
                    placeholder="Enter overall monthly performance review and recommendations..."
                    value={form.note}
                    onChange={(e) =>
                      setForm((prev) => ({ ...prev, note: e.target.value }))
                    }
                  />
                </div>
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
                  disabled={saving}
                >
                  {saving
                    ? "Saving..."
                    : editingId
                    ? "Update Card"
                    : "Save Card"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default MonthlyMentorCard;
