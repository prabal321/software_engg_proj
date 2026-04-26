import { useEffect, useState } from 'react';

const ANNOUNCEMENT_SEEN_KEY = 'announcement_seen_by_course';

export default function StudentDashboard({ onLogout }) {
  const token = localStorage.getItem('access_token');
  const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || '';

  /* ================= VIEW STATE ================= */
  const [activeView, setActiveView] = useState('current'); // current | record

  /* ================= CURRENT SEMESTER ================= */
  const [currentSemester, setCurrentSemester] = useState('');
  const [availableCourses, setAvailableCourses] = useState([]);
  const [loadingCourses, setLoadingCourses] = useState(true);

  /* ================= STUDENT SUMMARY (students table) ================= */
  const [cgpa, setCgpa] = useState(0);
  const [creditsAcc, setCreditsAcc] = useState(0);

  /* ================= ACADEMIC RECORD ================= */
  const [records, setRecords] = useState([]);
  const [loadingRecord, setLoadingRecord] = useState(true);

  const [expandedAnnouncementsCourse, setExpandedAnnouncementsCourse] = useState(null);
  const [expandedAttendanceCourse, setExpandedAttendanceCourse] = useState(null);
  const [announcementsByCourse, setAnnouncementsByCourse] = useState({});
  const [latestAnnouncementByCourse, setLatestAnnouncementByCourse] = useState({});
  const [loadingAnnouncementsByCourse, setLoadingAnnouncementsByCourse] = useState({});
  const [attendanceByCourse, setAttendanceByCourse] = useState({});
  const [loadingAttendanceByCourse, setLoadingAttendanceByCourse] = useState({});
  const [seenAnnouncementByCourse, setSeenAnnouncementByCourse] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem(ANNOUNCEMENT_SEEN_KEY) || '{}');
    } catch {
      return {};
    }
  });

  const [message, setMessage] = useState('');

  const isActiveEnrollment = (status) => status === 'enrolled' || status === 'completed';

  /* ================= STATUS BADGE ================= */
  const StatusBadge = ({ status }) => {
    const styles = {
      enrolled: 'bg-blue-100 text-blue-700',
      completed: 'bg-green-100 text-green-700',
      pending_instructor_approval: 'bg-yellow-100 text-yellow-700',
      pending_fa_approval: 'bg-orange-100 text-orange-700',
      rejected: 'bg-red-100 text-red-700',
      dropped: 'bg-gray-200 text-gray-700',
    };

    return (
      <span
        className={`inline-block text-xs px-2 py-1 rounded capitalize ${
          styles[status] || 'bg-gray-100 text-gray-600'
        }`}
      >
        {status.replaceAll('_', ' ')}
      </span>
    );
  };

  const persistSeenAnnouncements = (nextSeen) => {
    setSeenAnnouncementByCourse(nextSeen);
    localStorage.setItem(ANNOUNCEMENT_SEEN_KEY, JSON.stringify(nextSeen));
  };

  const markAnnouncementsSeen = (courseId, announcements = []) => {
    const latest = announcements[0]?.created_at || latestAnnouncementByCourse[courseId];
    if (!latest) return;

    const nextSeen = {
      ...seenAnnouncementByCourse,
      [courseId]: latest,
    };

    persistSeenAnnouncements(nextSeen);
  };

  const hasNewAnnouncement = (courseId) => {
    const latest = latestAnnouncementByCourse[courseId];
    if (!latest) return false;

    const seen = seenAnnouncementByCourse[courseId];
    if (!seen) return true;

    return new Date(latest).getTime() > new Date(seen).getTime();
  };

  const preloadAnnouncementIndicators = async (courses) => {
    const enrolledCourses = (courses || []).filter((c) => isActiveEnrollment(c.enrollment_status));

    if (!enrolledCourses.length) return;

    const results = await Promise.all(
      enrolledCourses.map(async (course) => {
        try {
          const res = await fetch(
            `${API_BASE_URL}/student/courses/${course.course_id}/announcements`,
            { headers: { Authorization: `Bearer ${token}` } }
          );

          const data = await res.json();
          if (!res.ok) return { courseId: course.course_id, announcements: [] };

          return {
            courseId: course.course_id,
            announcements: data.announcements || [],
          };
        } catch {
          return { courseId: course.course_id, announcements: [] };
        }
      })
    );

    const nextAnnouncementsByCourse = {};
    const nextLatestByCourse = {};

    results.forEach((entry) => {
      nextAnnouncementsByCourse[entry.courseId] = entry.announcements;
      nextLatestByCourse[entry.courseId] = entry.announcements[0]?.created_at || null;
    });

    setAnnouncementsByCourse((prev) => ({ ...prev, ...nextAnnouncementsByCourse }));
    setLatestAnnouncementByCourse((prev) => ({ ...prev, ...nextLatestByCourse }));
  };

  /* ================= FETCH CURRENT SEMESTER COURSES ================= */
  const fetchAvailableCourses = async () => {
    try {
      setLoadingCourses(true);

      const res = await fetch(
        `${API_BASE_URL}/student/available-courses`,
        { headers: { Authorization: `Bearer ${token}` } }
      );

      const data = await res.json();
      if (!res.ok) throw new Error(data.error);

      setCurrentSemester(data.semester);
      setAvailableCourses(data.courses || []);
      preloadAnnouncementIndicators(data.courses || []);
    } catch (err) {
      setMessage(err.message);
    } finally {
      setLoadingCourses(false);
    }
  };

  const enroll = async (courseId) => {
    try {
      const res = await fetch(
        `${API_BASE_URL}/student/enrollments`,
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({ course_id: courseId }),
        }
      );

      const data = await res.json();
      if (!res.ok) throw new Error(data.error);

      setMessage('Enrollment request submitted');
      fetchAvailableCourses();
    } catch (err) {
      setMessage(err.message);
    }
  };

  const fetchAnnouncementsForCourse = async (courseId) => {
    setLoadingAnnouncementsByCourse((prev) => ({ ...prev, [courseId]: true }));

    try {
      const res = await fetch(
        `${API_BASE_URL}/student/courses/${courseId}/announcements`,
        { headers: { Authorization: `Bearer ${token}` } }
      );

      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to load announcements');

      setAnnouncementsByCourse((prev) => ({
        ...prev,
        [courseId]: data.announcements || [],
      }));

      setLatestAnnouncementByCourse((prev) => ({
        ...prev,
        [courseId]: data.announcements?.[0]?.created_at || null,
      }));

      return data.announcements || [];
    } catch (err) {
      setMessage(err.message);
      return [];
    } finally {
      setLoadingAnnouncementsByCourse((prev) => ({ ...prev, [courseId]: false }));
    }
  };

  const fetchAttendanceForCourse = async (courseId) => {
    setLoadingAttendanceByCourse((prev) => ({ ...prev, [courseId]: true }));

    try {
      const res = await fetch(
        `${API_BASE_URL}/student/courses/${courseId}/attendance`,
        { headers: { Authorization: `Bearer ${token}` } }
      );

      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to load attendance');

      setAttendanceByCourse((prev) => ({
        ...prev,
        [courseId]: data,
      }));
    } catch (err) {
      setMessage(err.message);
    } finally {
      setLoadingAttendanceByCourse((prev) => ({ ...prev, [courseId]: false }));
    }
  };

  const toggleAnnouncements = (courseId) => {
    const next = expandedAnnouncementsCourse === courseId ? null : courseId;
    setExpandedAnnouncementsCourse(next);
    setExpandedAttendanceCourse(null);

    if (!next) return;

    if (!announcementsByCourse[courseId]) {
      fetchAnnouncementsForCourse(courseId).then((announcements) => {
        markAnnouncementsSeen(courseId, announcements);
      });
      return;
    }

    markAnnouncementsSeen(courseId, announcementsByCourse[courseId]);
  };

  const toggleAttendance = (courseId) => {
    const next = expandedAttendanceCourse === courseId ? null : courseId;
    setExpandedAttendanceCourse(next);
    setExpandedAnnouncementsCourse(null);

    if (next && !attendanceByCourse[courseId]) {
      fetchAttendanceForCourse(courseId);
    }
  };

  /* ================= FETCH STUDENT SUMMARY ================= */
  const fetchStudentSummary = async () => {
    try {
      const res = await fetch(
        `${API_BASE_URL}/student/profile`,
        { headers: { Authorization: `Bearer ${token}` } }
      );

      const data = await res.json();
      if (!res.ok) throw new Error(data.error);

      setCgpa(data.cgpa);
      setCreditsAcc(data.credits_acc);
    } catch (err) {
      setMessage(err.message);
    }
  };

  /* ================= FETCH ACADEMIC RECORD ================= */
  const fetchAcademicRecord = async () => {
    try {
      setLoadingRecord(true);

      const res = await fetch(
        `${API_BASE_URL}/student/academic-record`,
        { headers: { Authorization: `Bearer ${token}` } }
      );

      const data = await res.json();
      if (!res.ok) throw new Error(data.error);

      setRecords(data.records || []);
    } catch (err) {
      setMessage(err.message);
    } finally {
      setLoadingRecord(false);
    }
  };

  /* ================= EFFECT ================= */
  useEffect(() => {
    setMessage('');
    fetchAvailableCourses();
    fetchStudentSummary();
    fetchAcademicRecord();
  }, []);

  /* ================= DERIVED DATA ================= */

  const currentSemesterCourses = availableCourses.filter((c) =>
    [
      'enrolled',
      'completed',
      'pending_instructor_approval',
      'pending_fa_approval',
      'rejected',
      'dropped',
    ].includes(c.enrollment_status)
  );

  const creditsEnrolledThisSemester = currentSemesterCourses
    .filter((c) => isActiveEnrollment(c.enrollment_status))
    .reduce((sum, c) => sum + c.credits, 0);

  const completedCurrentSem = currentSemesterCourses.filter(
    (c) => c.enrollment_status === 'completed'
  );

  const currentSemesterSGPA =
    completedCurrentSem.length === 0
      ? null
      : (
          completedCurrentSem.reduce(
            (sum, c) => sum + c.grade_points * c.credits,
            0
          ) /
          completedCurrentSem.reduce((sum, c) => sum + c.credits, 0)
        ).toFixed(2);

  /* ================= UI ================= */
  return (
    <div className="min-h-screen p-8 bg-gray-100">
      {/* HEADER */}
      <div className="flex justify-between mb-6">
        <h1 className="text-2xl font-bold">Student Dashboard</h1>
        <button
          onClick={onLogout}
          className="bg-red-600 text-white px-4 py-2 rounded"
        >
          Logout
        </button>
      </div>

      {/* TABS */}
      <div className="flex gap-4 mb-6">
        <button
          onClick={() => setActiveView('current')}
          className={`px-4 py-2 rounded ${
            activeView === 'current'
              ? 'bg-black text-white'
              : 'bg-white border'
          }`}
        >
          Current Semester
        </button>

        <button
          onClick={() => setActiveView('record')}
          className={`px-4 py-2 rounded ${
            activeView === 'record'
              ? 'bg-black text-white'
              : 'bg-white border'
          }`}
        >
          Academic Record
        </button>
      </div>

      {message && <p className="text-blue-600 mb-4">{message}</p>}

      {/* ================= CURRENT SEMESTER ================= */}
      {activeView === 'current' && (
        <>
          <p className="text-sm text-gray-600 mb-1">
            Courses available for enrollment this semester (
            <b>{currentSemester}</b>)
          </p>

          <p className="text-sm font-medium mb-4">
            Credits Enrolled This Semester: {creditsEnrolledThisSemester}
          </p>

          {loadingCourses && <p>Loading courses...</p>}

          {!loadingCourses && availableCourses.length === 0 && (
            <p>No courses available</p>
          )}

          {availableCourses.map((c) => (
            <div
              key={c.course_id}
              className="bg-white p-4 mb-3 rounded shadow"
            >
              <p className="font-medium">{c.title}</p>
              <p className="text-sm text-gray-600">
                Credits: {c.credits}
              </p>

              <div className="mt-2">
                {c.enrollment_status === 'not_requested' ? (
                  <button
                    onClick={() => enroll(c.course_id)}
                    className="bg-black text-white px-3 py-1 rounded"
                  >
                    Enroll
                  </button>
                ) : (
                  <StatusBadge status={c.enrollment_status} />
                )}
              </div>

              {isActiveEnrollment(c.enrollment_status) && (
                <div className="mt-3">
                  <div className="flex flex-wrap items-center gap-4">
                    <button
                      onClick={() => toggleAnnouncements(c.course_id)}
                      className="text-sm text-blue-700 underline inline-flex items-center gap-2"
                    >
                      <svg
                        xmlns="http://www.w3.org/2000/svg"
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="1.8"
                        className={`w-4 h-4 ${hasNewAnnouncement(c.course_id) ? 'text-red-600' : 'text-blue-700'}`}
                      >
                        <path strokeLinecap="round" strokeLinejoin="round" d="M14.857 17.082a23.848 23.848 0 0 1 5.454 1.31A8.967 8.967 0 0 1 18 9.75V9A6 6 0 0 0 6 9v.75a8.967 8.967 0 0 1-2.312 6.642 23.848 23.848 0 0 1 5.454-1.31m5.714 0a24.255 24.255 0 0 0-5.714 0m5.714 0a3 3 0 1 1-5.714 0" />
                      </svg>

                      {expandedAnnouncementsCourse === c.course_id
                        ? 'Hide Announcements'
                        : 'View Announcements'}

                      {hasNewAnnouncement(c.course_id) && (
                        <span className="inline-flex items-center gap-1 text-xs font-semibold text-red-700">
                          <span className="w-2 h-2 rounded-full bg-red-600 inline-block" />
                          New
                        </span>
                      )}
                    </button>

                    <button
                      onClick={() => toggleAttendance(c.course_id)}
                      className="text-sm text-green-700 underline"
                    >
                      {expandedAttendanceCourse === c.course_id
                        ? 'Hide Attendance'
                        : 'View Attendance'}
                    </button>
                  </div>

                  {expandedAnnouncementsCourse === c.course_id && (
                    <div className="mt-3 border-t pt-3">
                      {loadingAnnouncementsByCourse[c.course_id] && (
                        <p className="text-sm text-gray-600">Loading announcements...</p>
                      )}

                      {!loadingAnnouncementsByCourse[c.course_id] &&
                        (announcementsByCourse[c.course_id] || []).length === 0 && (
                          <p className="text-sm text-gray-600">No announcements yet.</p>
                        )}

                      {!loadingAnnouncementsByCourse[c.course_id] &&
                        (announcementsByCourse[c.course_id] || []).map((a) => (
                          <div key={a.id} className="bg-gray-50 border rounded p-3 mb-2">
                            <div className="flex justify-between items-start gap-2">
                              <p className="font-medium text-sm">{a.title}</p>
                              <p className="text-xs text-gray-500">
                                {new Date(a.created_at).toLocaleString()}
                              </p>
                            </div>
                            <p className="text-sm text-gray-700 mt-1 whitespace-pre-wrap">{a.content}</p>
                          </div>
                        ))}
                    </div>
                  )}

                  {expandedAttendanceCourse === c.course_id && (
                    <div className="mt-3 border-t pt-3">
                      {loadingAttendanceByCourse[c.course_id] && (
                        <p className="text-sm text-gray-600">Loading attendance...</p>
                      )}

                      {!loadingAttendanceByCourse[c.course_id] && attendanceByCourse[c.course_id] && (
                        <>
                          <div className="bg-green-50 border border-green-100 rounded p-3 mb-3 text-sm">
                            <p>
                              <span className="font-medium">Attendance:</span>{' '}
                              {attendanceByCourse[c.course_id].summary.attendance_percentage}%
                            </p>
                            <p className="text-gray-700 mt-1">
                              Present: {attendanceByCourse[c.course_id].summary.present_classes} | Absent: {attendanceByCourse[c.course_id].summary.absent_classes} | Not Marked: {attendanceByCourse[c.course_id].summary.not_marked_classes} | Total: {attendanceByCourse[c.course_id].summary.total_classes}
                            </p>
                          </div>

                          {(attendanceByCourse[c.course_id].classes || []).length === 0 && (
                            <p className="text-sm text-gray-600">No classes scheduled yet.</p>
                          )}

                          {(attendanceByCourse[c.course_id].classes || []).map((cls) => (
                            <div key={cls.id} className="bg-gray-50 border rounded p-3 mb-2">
                              <div className="flex justify-between items-start gap-2">
                                <p className="font-medium text-sm">Class Date: {cls.class_date}</p>
                                <span
                                  className={`text-xs px-2 py-1 rounded ${
                                    cls.attendance_status === 'present'
                                      ? 'bg-green-100 text-green-700'
                                      : cls.attendance_status === 'absent'
                                        ? 'bg-red-100 text-red-700'
                                        : 'bg-gray-200 text-gray-700'
                                  }`}
                                >
                                  {cls.attendance_status.replaceAll('_', ' ')}
                                </span>
                              </div>

                              {cls.topic && (
                                <p className="text-sm text-gray-700 mt-1">Topic: {cls.topic}</p>
                              )}
                            </div>
                          ))}
                        </>
                      )}
                    </div>
                  )}
                </div>
              )}
            </div>
          ))}
        </>
      )}

      {/* ================= ACADEMIC RECORD ================= */}
      {activeView === 'record' && (
        <>
          <p className="font-medium">CGPA: {cgpa}</p>
          <p className="text-sm text-gray-600 mb-4">
            Total Credits Accumulated: {creditsAcc}
          </p>

          <div className="mb-6">
            <h2 className="font-semibold mb-2">
              Current Semester — {currentSemester}
              {currentSemesterSGPA && (
                <span className="text-sm font-normal text-gray-600">
                  {' '}— SGPA {currentSemesterSGPA}
                </span>
              )}
            </h2>

            {currentSemesterCourses.length === 0 && (
              <p className="text-sm text-gray-600">
                No courses this semester
              </p>
            )}

            {currentSemesterCourses.map((c) => (
              <div
                key={c.course_id}
                className="bg-white p-3 mb-2 rounded shadow flex justify-between items-center"
              >
                <p className="text-sm font-medium">
                  {c.title} ({c.credits} credits)
                </p>
                <StatusBadge status={c.enrollment_status} />
              </div>
            ))}
          </div>

          {loadingRecord && <p>Loading academic record...</p>}

          {!loadingRecord &&
            records.map((sem) => (
              <div key={sem.semester} className="mb-6">
                <h2 className="font-semibold">
                  Semester {sem.semester} — SGPA {sem.sgpa}
                </h2>

                {sem.courses.map((c, idx) => (
                  <div
                    key={idx}
                    className="bg-white p-3 mb-2 rounded shadow"
                  >
                    <p className="text-sm">
                      {c.title} ({c.credits} credits)
                    </p>
                    <p className="text-sm font-medium">
                      Grade: {c.grade_letter}
                    </p>
                  </div>
                ))}
              </div>
            ))}
        </>
      )}
    </div>
  );
}
