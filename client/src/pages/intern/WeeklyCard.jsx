import React, { useState, useEffect, useRef } from 'react';
import './WeeklyCard.css';
import UserService from '../../services/user-api-services/UserService';
import Loader from '../../components/common/Loader';

const deriveInitials = (name = '') => {
  const parts = String(name).trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'IN';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
};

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
      admissionNumber: u?.admissionNumber || '',
      email: u?.email || u?.officialEmail || '',
      name: (u?.name || u?.fullName || '').toUpperCase(),
      batch: typeof u?.batch === 'object' ? u?.batch?.batchName || '' : '',
      course: typeof u?.course === 'object' ? u?.course?.courseName || '' : '',
    };
  } catch {
    return {};
  }
};

const formatDisplayDate = (value) => {
  if (!value) return '-';
  const dt = new Date(value);
  if (Number.isNaN(dt.getTime())) return '-';
  const day = String(dt.getDate()).padStart(2, '0');
  const month = String(dt.getMonth() + 1).padStart(2, '0');
  const year = dt.getFullYear();
  return `${day}/${month}/${year}`;
};

const TABLE_COLUMNS = [
  '#',
  'DATE',
  'SUBJECT',
  'TOPIC',
  'TEST SCORE',
  'MENTOR NOTE',
  'MENTOR',
];

const WeeklyCard = () => {
  const { takeMyMentorCard } = UserService();
  const fetchRef = useRef(takeMyMentorCard);

  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState('');
  const [internData, setInternData] = useState(null);
  const [stats, setStats] = useState({
    totalCards: 0,
    testsConducted: 0,
    avgTestScore: 0,
  });
  const [cards, setCards] = useState([]);

  useEffect(() => {
    fetchRef.current = takeMyMentorCard;
  });

  useEffect(() => {
    let isMounted = true;
    const userQuery = getStoredUserQuery();

    const loadMentorCards = async () => {
      try {
        const res = await fetchRef.current({
          internId: userQuery.internId || undefined,
          email: userQuery.email || undefined,
        });
        if (!isMounted) return;

        if (res?.intern) {
          const fullName = (res.intern.fullName || userQuery.name || 'INTERN').toUpperCase();
          setInternData({
            name: fullName,
            initial: res.intern.initial || deriveInitials(fullName),
            mode: (res.intern.mode || 'FULL TIME').toUpperCase(),
            batch: res.intern.batch || userQuery.batch || 'BATCH',
            studentId:
              res.intern.studentId ||
              userQuery.admissionNumber ||
              (userQuery.internId ? `STU-${userQuery.internId.slice(-4).toUpperCase()}` : 'STU-001'),
            course: (res.intern.course || userQuery.course || '').toUpperCase(),
          });
        } else {
          const fallbackName = userQuery.name || 'INTERN';
          setInternData({
            name: fallbackName,
            initial: deriveInitials(fallbackName),
            mode: 'FULL TIME',
            batch: userQuery.batch || 'BATCH',
            studentId:
              userQuery.admissionNumber ||
              (userQuery.internId ? `STU-${userQuery.internId.slice(-4).toUpperCase()}` : 'STU-001'),
            course: (userQuery.course || '').toUpperCase(),
          });
        }

        const list = Array.isArray(res?.cards) ? res.cards : [];
        setCards(list);
        setStats({
          totalCards:
            typeof res?.stats?.totalCards === 'number'
              ? res.stats.totalCards
              : list.length,
          testsConducted: Number(res?.stats?.testsConducted) || 0,
          avgTestScore: Number(res?.stats?.avgTestScore) || 0,
        });
        setError('');
      } catch (err) {
        if (!isMounted) return;
        console.error('Failed to load intern mentor cards:', err);
        const fallbackName = userQuery.name || 'INTERN';
        setInternData({
          name: fallbackName,
          initial: deriveInitials(fallbackName),
          mode: 'FULL TIME',
          batch: userQuery.batch || 'BATCH',
          studentId:
            userQuery.admissionNumber ||
            (userQuery.internId ? `STU-${userQuery.internId.slice(-4).toUpperCase()}` : 'STU-001'),
          course: (userQuery.course || '').toUpperCase(),
        });
        setCards([]);
        setStats({ totalCards: 0, testsConducted: 0, avgTestScore: 0 });
        setError(err?.message || 'Failed to load mentor cards.');
      } finally {
        if (isMounted) {
          setIsLoading(false);
        }
      }
    };

    loadMentorCards();

    return () => {
      isMounted = false;
    };
  }, []);

  return (
    <div className="wk-card-container">
      {/* Main Content Wrapper */}
      <div className="wk-card-body">
        {/* Intern Identity Banner */}
        <section className="wk-card-identity-card">
          <div className="wk-card-avatar-square">
            {isLoading ? '...' : internData?.initial || 'IN'}
          </div>

          <div className="wk-card-identity-details">
            <h2 className="wk-card-intern-title">
              {isLoading ? 'Loading...' : internData?.name || 'INTERN'}
            </h2>

            {!isLoading && (
              <div className="wk-card-badges-row">
                <span className="wk-card-badge wk-card-badge--indigo">
                  {internData?.mode || 'FULL TIME'}
                </span>
                <span className="wk-card-badge wk-card-badge--teal">
                  {internData?.batch || 'BATCH'}
                </span>
                <span className="wk-card-badge wk-card-badge--slate">
                  {internData?.studentId || 'STU-001'}
                </span>
                {internData?.course && (
                  <span className="wk-card-badge wk-card-badge--purple">
                    {internData.course}
                  </span>
                )}
              </div>
            )}
          </div>
        </section>

        {/* Three Metric Summary Cards */}
        <section className="wk-card-metrics-grid">
          <div className="wk-card-metric-box wk-card-metric-box--teal">
            <div className="wk-card-metric-top">
              <span className="wk-card-metric-label">TOTAL CARDS</span>
            </div>
            <div className="wk-card-metric-value-row">
              <span className="wk-card-metric-num">
                {isLoading ? 0 : stats.totalCards}
              </span>
            </div>
          </div>

          <div className="wk-card-metric-box wk-card-metric-box--purple">
            <div className="wk-card-metric-top">
              <span className="wk-card-metric-label">TESTS CONDUCTED</span>
            </div>
            <div className="wk-card-metric-value-row">
              <span className="wk-card-metric-num">
                {isLoading ? 0 : stats.testsConducted}
              </span>
            </div>
          </div>

          <div className="wk-card-metric-box wk-card-metric-box--orange">
            <div className="wk-card-metric-top">
              <span className="wk-card-metric-label">AVG TEST SCORE</span>
              <span className="wk-card-score-tag">SCORE</span>
            </div>
            <div className="wk-card-metric-value-row">
              <span className="wk-card-metric-num">
                {isLoading ? 0 : stats.avgTestScore}
              </span>
              <span className="wk-card-metric-denom">/ 100</span>
            </div>
          </div>
        </section>

        {/* Mentor Cards Table */}
        <section className="wk-card-table-card">
          <div className="wk-card-table-scroll">
            <table className="wk-card-table">
              <thead>
                <tr>
                  {TABLE_COLUMNS.map((col) => (
                    <th key={col}>{col}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {isLoading ? (
                  <tr>
                    <td
                      colSpan={TABLE_COLUMNS.length}
                      style={{ padding: '32px 0', border: 'none', background: '#fff' }}
                    >
                      <Loader message="Loading mentor cards..." minHeight="260px" />
                    </td>
                  </tr>
                ) : error ? (
                  <tr>
                    <td colSpan={TABLE_COLUMNS.length} className="wk-card-table-status">
                      {error}
                    </td>
                  </tr>
                ) : cards.length === 0 ? (
                  <tr>
                    <td colSpan={TABLE_COLUMNS.length} className="wk-card-table-status">
                      No mentor card details are currently available for you.
                    </td>
                  </tr>
                ) : (
                  cards.map((card, idx) => (
                    <tr key={card._id || idx}>
                      <td className="wk-card-col-index">#{cards.length - idx}</td>
                      <td>{formatDisplayDate(card.date || card.startDate)}</td>
                      <td className="wk-card-col-subject">{card.subject || '-'}</td>
                      <td>{card.topic || '-'}</td>
                      <td>
                        {card.isTest && typeof card.test_marks === 'number' ? (
                          <div className="wk-card-test-cell">
                            {card.test_name && (
                              <span className="wk-card-test-name">{card.test_name}</span>
                            )}
                            <span className="wk-card-test-pill">
                              {card.test_marks} / {card.test_total || 100}
                            </span>
                          </div>
                        ) : (
                          '—'
                        )}
                      </td>
                      <td className="wk-card-col-note">{card.note || '-'}</td>
                      <td className="wk-card-col-mentor">{card.mentorName || 'Mentor'}</td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </section>
      </div>
    </div>
  );
};

export default WeeklyCard;
