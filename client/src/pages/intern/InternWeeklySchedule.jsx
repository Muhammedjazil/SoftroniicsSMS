import React, { useState, useEffect, useMemo, useCallback } from 'react';
import './InternWeeklySchedule.css';
import { LuUser, LuCalendar, LuDownload, LuBriefcase, LuClock, LuUserCheck } from 'react-icons/lu';
import { FiCalendar } from 'react-icons/fi';
import UserService from "../../services/user-api-services/UserService";
import Loader from "../../components/common/Loader";

const InternWeeklySchedule = () => {
  const { takeinternweeklyschedule } = UserService();

  const [selectedDate, setSelectedDate] = useState(() => {
    const today = new Date();
    return today.toISOString().split('T')[0];
  });

  const [internProfile, setInternProfile] = useState({
    name: 'INTERN',
    role: 'Intern',
    badgeRole: 'INTERN',
    email: '',
  });
  const [myBatches, setMyBatches] = useState([]);
  const [weeklySlots, setWeeklySlots] = useState([]);
  const [loading, setLoading] = useState(false);

  // Resolve logged-in intern identifier from localStorage if available
  const getStoredUserQuery = () => {
    try {
      const rawUser =
        localStorage.getItem('user') ||
        localStorage.getItem('intern') ||
        localStorage.getItem('auth');
      if (!rawUser) return {};
      const parsed = JSON.parse(rawUser);
      const u = parsed?.user || parsed;
      return {
        internId: u?._id || u?.id || '',
        email: u?.email || u?.officialEmail || '',
      };
    } catch {
      return {};
    }
  };

  const fetchInternSchedule = useCallback(async () => {
    setLoading(true);
    let isSettled = false;
    const timeoutId = setTimeout(() => {
      if (!isSettled) {
        setLoading(false);
      }
    }, 6000);

    try {
      const userQuery = getStoredUserQuery();
      const data = await Promise.race([
        takeinternweeklyschedule({
          ...userQuery,
          startDate: selectedDate,
        }),
        new Promise((_, reject) =>
          setTimeout(() => reject(new Error('Request timeout')), 6000)
        ),
      ]);

      if (data?.intern) {
        setInternProfile(data.intern);
      }
      setMyBatches(Array.isArray(data?.myBatches) ? data.myBatches : []);
      setWeeklySlots(Array.isArray(data?.weeklySlots) ? data.weeklySlots : []);
    } catch (error) {
      console.error('Failed to load intern weekly schedule:', error);
      setWeeklySlots([]);
    } finally {
      isSettled = true;
      clearTimeout(timeoutId);
      setLoading(false);
    }
  }, [selectedDate]);

  useEffect(() => {
    fetchInternSchedule();
  }, [fetchInternSchedule]);

  // Calculates "To: DD/MM/YYYY" (6 days after selected start date)
  const endDateFormatted = useMemo(() => {
    if (!selectedDate) return '';
    const [year, month, day] = selectedDate.split('-').map(Number);
    const dt = new Date(year, month - 1, day);
    dt.setDate(dt.getDate() + 6);
    const dd = String(dt.getDate()).padStart(2, '0');
    const mm = String(dt.getMonth() + 1).padStart(2, '0');
    const yyyy = dt.getFullYear();
    return `${dd}/${mm}/${yyyy}`;
  }, [selectedDate]);

  const handleExport = () => {
    const csvRows = [
      ['Batch', 'Branch', 'Day', 'Time', 'Subject', 'Mentor'],
      ...(weeklySlots.length > 0
        ? weeklySlots.map((s) => [
            s.batch,
            s.branch,
            s.day,
            s.time,
            s.subject,
            s.mentor,
          ])
        : [
            [
              myBatches[0]?.name || '',
              myBatches[0]?.branch || '',
              '-',
              '-',
              'No classes scheduled',
              '-',
            ],
          ]),
    ];

    const csvContent =
      'data:text/csv;charset=utf-8,' +
      csvRows
        .map((row) =>
          row.map((cell) => `"${String(cell || '').replace(/"/g, '""')}"`).join(',')
        )
        .join('\n');

    const encodedUri = encodeURI(csvContent);
    const link = document.createElement('a');
    link.setAttribute('href', encodedUri);
    link.setAttribute('download', `Weekly_Schedule_${selectedDate}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const groupedByDay = useMemo(() => {
    const dayOrder = [
      'MONDAY',
      'TUESDAY',
      'WEDNESDAY',
      'THURSDAY',
      'FRIDAY',
      'SATURDAY',
      'SUNDAY',
    ];
    const map = new Map();
    weeklySlots.forEach((slot) => {
      const dayKey = String(slot.day || 'SCHEDULED').toUpperCase();
      if (!map.has(dayKey)) {
        map.set(dayKey, []);
      }
      map.get(dayKey).push(slot);
    });
    return Array.from(map.entries()).sort((a, b) => {
      const idxA = dayOrder.indexOf(a[0]);
      const idxB = dayOrder.indexOf(b[0]);
      if (idxA === -1 && idxB === -1) return a[0].localeCompare(b[0]);
      if (idxA === -1) return 1;
      if (idxB === -1) return -1;
      return idxA - idxB;
    });
  }, [weeklySlots]);

  return (
    <div className="int-sched-container">
      

      {/* Top Banner Card: My Weekly Timeline */}
      <section className="int-sched-banner-card">
        <div className="int-sched-banner-left">
          <div className="int-sched-icon-box int-sched-icon-box--orange">
            <LuCalendar />
          </div>
          <div className="int-sched-banner-text">
            <h2 className="int-sched-banner-title">My Weekly Timeline</h2>
            <p className="int-sched-banner-subtitle">
              View class timings, subjects, and mentors
            </p>
          </div>
        </div>

        <div className="int-sched-banner-controls">
          <div className="int-sched-date-wrap">
            <input
              type="date"
              className="int-sched-date-input"
              value={selectedDate}
              onChange={(e) => setSelectedDate(e.target.value)}
            />
          </div>

          <span className="int-sched-to-pill">To: {endDateFormatted}</span>

          <button
            type="button"
            className="int-sched-download-btn"
            onClick={handleExport}
            title="Download Schedule"
          >
            <LuDownload />
          </button>
        </div>
      </section>

      {/* Main Content Grid */}
      <div className="int-sched-grid">
        {/* Left Column */}
        <div className="int-sched-left-col">
          {/* Intern Profile Summary Card */}
          <div className="int-sched-card">
            <div className="int-sched-intern-top">
              <div className="int-sched-intern-avatar-box">
                <div className="int-sched-intern-avatar-circle">
                  <LuUser />
                </div>
              </div>
              <div className="int-sched-intern-meta">
                <span className="int-sched-role-badge">{internProfile.badgeRole}</span>
                <h3 className="int-sched-intern-name">{internProfile.name}</h3>
                <p className="int-sched-intern-email">{internProfile.email || '—'}</p>
              </div>
            </div>

            <div className="int-sched-stats-row">
              <div className="int-sched-stat-box">
                <span className="int-sched-stat-num int-sched-stat-num--orange">
                  {myBatches.length}
                </span>
                <span className="int-sched-stat-label">MY BATCHES</span>
              </div>

              <div className="int-sched-stat-box">
                <span className="int-sched-stat-num int-sched-stat-num--orange">
                  {weeklySlots.length}
                </span>
                <span className="int-sched-stat-label">WEEKLY SLOTS</span>
              </div>
            </div>
          </div>

          {/* My Batches Card */}
          <div className="int-sched-card">
            <div className="int-sched-card-header">
              <div className="int-sched-mini-icon int-sched-mini-icon--orange">
                <LuBriefcase />
              </div>
              <h3 className="int-sched-card-title">My Batches ({myBatches.length})</h3>
            </div>

            {myBatches.length === 0 ? (
              <p className="int-sched-empty-text">No batches assigned yet.</p>
            ) : (
              <div className="int-sched-batches-list">
                {myBatches.map((batch) => (
                  <div key={batch.id} className="int-sched-batch-item">
                    <span className="int-sched-batch-name">{batch.name}</span>
                    <span className="int-sched-batch-branch">{batch.branch}</span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Right Column: Weekly Schedule Timeline */}
        <div className="int-sched-right-col">
          <div className="int-sched-card int-sched-timeline-card">
            <div className="int-sched-card-header int-sched-card-header--bordered">
              <div className="int-sched-mini-icon int-sched-mini-icon--orange">
                <FiCalendar />
              </div>
              <h3 className="int-sched-card-title">Weekly Schedule Timeline</h3>
            </div>

            {loading ? (
              <div className="int-sched-empty-state" style={{ padding: '24px 0' }}>
                <Loader message="Loading weekly schedule..." minHeight="240px" />
              </div>
            ) : weeklySlots.length === 0 ? (
              <div className="int-sched-empty-state">
                <p className="int-sched-empty-text">
                  No classes scheduled for your batches this week.
                </p>
              </div>
            ) : (
              <div className="int-sched-timeline-scroll">
                <div className="int-sched-timeline-track">
                  {groupedByDay.map(([dayName, slots]) => (
                    <div key={dayName} className="int-sched-day-group">
                      <span className="int-sched-day-dot" />
                      <div className="int-sched-day-card">
                        <div className="int-sched-day-header">
                          <span className="int-sched-day-pill">{dayName}</span>
                        </div>
                        <div className="int-sched-day-slots">
                          {slots.map((slot) => (
                            <div key={slot.id} className="int-sched-slot-item">
                              <span className="int-sched-time-pill">
                                <LuClock size={13} />
                                <span>{slot.time || 'Scheduled'}</span>
                              </span>
                              <div className="int-sched-slot-meta">
                                {slot.subject && slot.subject !== 'Scheduled Class' && (
                                  <span className="int-sched-slot-subject-inline">
                                    {slot.subject}
                                  </span>
                                )}
                                <span className="int-sched-slot-mentor">
                                  <LuUserCheck size={13} />
                                  <span>Mentor: {slot.mentor || 'Not Assigned'}</span>
                                </span>
                              </div>
                            </div>
                          ))}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default InternWeeklySchedule;