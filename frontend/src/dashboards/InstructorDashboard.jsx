import { useEffect, useState } from 'react';

export default function InstructorDashboard({ onLogout }) {
  const token = localStorage.getItem('access_token');

  /* ================= STATE ================= */
  const [activeTab, setActiveTab] = useState('current'); // current | record | create
  const [currentSemester, setCurrentSemester] = useState('');

  const [allCourses, setAllCourses] = useState([]);
  const [selectedCourse, setSelectedCourse] = useState(null);
  const [courseView, setCourseView] = useState('requests'); // requests | students | attendance

  const [requests, setRequests] = useState(null);
  const [students, setStudents] = useState([]);
  const [attendanceStudents, setAttendanceStudents] = useState([]);
  const [attendanceClasses, setAttendanceClasses] = useState([]);
  const [attendanceDraftByClass, setAttendanceDraftByClass] = useState({});
  const [announcements, setAnnouncements] = useState([]);
  const [announcementsLoading, setAnnouncementsLoading] = useState(false);
  const [announcementTitle, setAnnouncementTitle] = useState('');
  const [announcementContent, setAnnouncementContent] = useState('');
  const [announcementMessage, setAnnouncementMessage] = useState('');

  const [newClassDate, setNewClassDate] = useState('');
  const [newClassTopic, setNewClassTopic] = useState('');
  const [attendanceLoading, setAttendanceLoading] = useState(false);
  const [attendanceMessage, setAttendanceMessage] = useState('');
  const [requestsByCourse, setRequestsByCourse] = useState({});
  const [enrolledCountByCourse, setEnrolledCountByCourse] = useState({});

  /* CREATE COURSE */
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [credits, setCredits] = useState('');

  /* ================= STATUS BADGE ================= */

  const StatusBadge = ({ status }) => {
    const styles = {
      pending_fa_approval: 'bg-yellow-100 text-yellow-700',
      approved: 'bg-green-100 text-green-700',
      rejected: 'bg-red-100 text-red-700',
      completed: 'bg-blue-100 text-blue-700',
    };

    return (
      <span className={`text-xs px-2 py-1 rounded ${styles[status] || 'bg-gray-200 text-gray-700'}`}>
        {status.replaceAll('_', ' ')}
      </span>
    );
  };

  /* ================= FETCH CURRENT SEMESTER ================= */

  const fetchCurrentSemester = async () => {
    const res = await fetch('http://127.0.0.1:8000/system/current-semester', {
      headers: { Authorization: `Bearer ${token}` },
    });
    const data = await res.json();
    setCurrentSemester(data.semester);
  };

  /* ================= FETCH COURSES ================= */

  const fetchCourses = async () => {
    const res = await fetch('http://127.0.0.1:8000/instructor/courses', {
      headers: { Authorization: `Bearer ${token}` },
    });
    const data = await res.json();
    setAllCourses(data.courses || []);
  };

  /* ================= FETCH REQUESTS ================= */

  const fetchRequests = async () => {
    const res = await fetch(
      'http://127.0.0.1:8000/instructor/enrollments/requests',
      { headers: { Authorization: `Bearer ${token}` } }
    );
    const data = await res.json();

    const grouped = {};
    (data.requests || []).forEach((r) => {
      const courseId = r.course_id ?? r.course?.id; // ✅ FIX
      if (!courseId) return;

      if (!grouped[courseId]) grouped[courseId] = [];
      grouped[courseId].push(r);
    });

    setRequestsByCourse(grouped);
  };

  const fetchRequestsForCourse = async (courseId) => {
    setRequests(null); // reset before fetch
    const res = await fetch(
      'http://127.0.0.1:8000/instructor/enrollments/requests',
      { headers: { Authorization: `Bearer ${token}` } }
    );
    const data = await res.json();

    setRequests(
      (data.requests || []).filter(
        (r) => (r.course_id ?? r.course?.id) === courseId // ✅ FIX
      )
    );
  };

  /* ================= FETCH STUDENTS ================= */

  const fetchStudents = async (courseId) => {
    const res = await fetch(
      `http://127.0.0.1:8000/instructor/courses/${courseId}/students`,
      { headers: { Authorization: `Bearer ${token}` } }
    );
    const data = await res.json();
    setStudents(data.students || []);
  };

  const fetchAttendance = async (courseId) => {
    setAttendanceLoading(true);
    setAttendanceMessage('');

    try {
      const res = await fetch(
        `http://127.0.0.1:8000/instructor/courses/${courseId}/attendance`,
        { headers: { Authorization: `Bearer ${token}` } }
      );

      const data = await res.json();

      if (!res.ok) {
        setAttendanceMessage(data.error || 'Failed to fetch attendance data');
        setAttendanceStudents([]);
        setAttendanceClasses([]);
        setAttendanceDraftByClass({});
        return;
      }

      const studentsList = data.students || [];
      const classesList = data.classes || [];

      const draft = {};
      classesList.forEach((cls) => {
        const recordMap = {};
        (cls.records || []).forEach((record) => {
          recordMap[record.course_enrollment_id] = record.status;
        });

        studentsList.forEach((student) => {
          if (!recordMap[student.id]) {
            recordMap[student.id] = 'present';
          }
        });

        draft[cls.id] = recordMap;
      });

      setAttendanceStudents(studentsList);
      setAttendanceClasses(classesList);
      setAttendanceDraftByClass(draft);
    } catch {
      setAttendanceMessage('Failed to fetch attendance data');
      setAttendanceStudents([]);
      setAttendanceClasses([]);
      setAttendanceDraftByClass({});
    } finally {
      setAttendanceLoading(false);
    }
  };

  const fetchAnnouncements = async (courseId) => {
    setAnnouncementsLoading(true);
    setAnnouncementMessage('');

    try {
      const res = await fetch(
        `http://127.0.0.1:8000/instructor/courses/${courseId}/announcements`,
        { headers: { Authorization: `Bearer ${token}` } }
      );

      const data = await res.json();

      if (!res.ok) {
        setAnnouncementMessage(data.error || 'Failed to fetch announcements');
        setAnnouncements([]);
        return;
      }

      setAnnouncements(data.announcements || []);
    } catch {
      setAnnouncementMessage('Failed to fetch announcements');
      setAnnouncements([]);
    } finally {
      setAnnouncementsLoading(false);
    }
  };

  const postAnnouncement = async () => {
    if (!selectedCourse) return;

    if (!announcementTitle.trim() || !announcementContent.trim()) {
      setAnnouncementMessage('Title and content are required');
      return;
    }

    setAnnouncementMessage('');

    const res = await fetch(
      `http://127.0.0.1:8000/instructor/courses/${selectedCourse.id}/announcements`,
      {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          title: announcementTitle,
          content: announcementContent,
        }),
      }
    );

    const data = await res.json();

    if (!res.ok) {
      setAnnouncementMessage(data.error || 'Failed to post announcement');
      return;
    }

    setAnnouncementTitle('');
    setAnnouncementContent('');
    setAnnouncementMessage('Announcement posted successfully');
    fetchAnnouncements(selectedCourse.id);
  };

  const scheduleClass = async () => {
    if (!selectedCourse || !newClassDate) {
      setAttendanceMessage('Please select a class date');
      return;
    }

    setAttendanceMessage('');

    const res = await fetch(
      `http://127.0.0.1:8000/instructor/courses/${selectedCourse.id}/attendance/classes`,
      {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          class_date: newClassDate,
          topic: newClassTopic,
        }),
      }
    );

    const data = await res.json();

    if (!res.ok) {
      setAttendanceMessage(data.error || 'Failed to schedule class');
      return;
    }

    setNewClassDate('');
    setNewClassTopic('');
    setAttendanceMessage('Class scheduled successfully');
    fetchAttendance(selectedCourse.id);
  };

  const setAttendanceForStudent = (classId, enrollmentId, status) => {
    setAttendanceDraftByClass((prev) => ({
      ...prev,
      [classId]: {
        ...(prev[classId] || {}),
        [enrollmentId]: status,
      },
    }));
  };

  const saveAttendanceForClass = async (classId) => {
    if (!selectedCourse) return;

    const classDraft = attendanceDraftByClass[classId] || {};
    const records = attendanceStudents.map((student) => ({
      course_enrollment_id: student.id,
      status: classDraft[student.id] || 'present',
    }));

    const res = await fetch(
      `http://127.0.0.1:8000/instructor/courses/${selectedCourse.id}/attendance/classes/${classId}/records`,
      {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ records }),
      }
    );

    const data = await res.json();

    if (!res.ok) {
      setAttendanceMessage(data.error || 'Failed to update attendance');
      return;
    }

    setAttendanceMessage('Attendance saved successfully');
    fetchAttendance(selectedCourse.id);
  };

  /* ================= APPROVE / REJECT ================= */

  const approveRequest = async (id) => {
    await fetch(
      `http://127.0.0.1:8000/instructor/enrollments/${id}/approve`,
      { method: 'PATCH', headers: { Authorization: `Bearer ${token}` } }
    );
    fetchRequestsForCourse(selectedCourse.id);
    fetchRequests();
  };

  const rejectRequest = async (id) => {
    await fetch(
      `http://127.0.0.1:8000/instructor/enrollments/${id}/reject`,
      { method: 'PATCH', headers: { Authorization: `Bearer ${token}` } }
    );
    fetchRequestsForCourse(selectedCourse.id);
    fetchRequests();
  };

  /* ================= GRADE ================= */

  const gradeStudent = async (enrollmentId, grade_letter) => {
    await fetch(
      `http://127.0.0.1:8000/instructor/enrollments/${enrollmentId}/grade`,
      {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ grade_letter }),
      }
    );
    fetchStudents(selectedCourse.id);
  };

  /* ================= CREATE COURSE ================= */

  const createCourse = async () => {
    const res = await fetch(
      'http://127.0.0.1:8000/instructor/courses',
      {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          title,
          description,
          credits: Number(credits),
        }),
      }
    );

    if (res.ok) {
      setTitle('');
      setDescription('');
      setCredits('');
      setActiveTab('current');
      fetchCourses();
    }
  };

  /* ================= EFFECT ================= */

  useEffect(() => {
    fetchCurrentSemester();
    fetchCourses();
    fetchRequests();
  }, []);

  /* ================= DERIVED ================= */

  const currentSemesterCourses = allCourses.filter(
    (c) => c.semester === currentSemester
  );

  const pastSemesterCourses = allCourses.filter(
    (c) => c.semester !== currentSemester
  );

  const academicRecordBySemester = pastSemesterCourses.reduce((acc, course) => {
    acc[course.semester] = acc[course.semester] || [];
    acc[course.semester].push(course);
    return acc;
  }, {});

  /* ================= LOAD ENROLLED COUNTS ================= */

  useEffect(() => {
    const loadCounts = async () => {
      const counts = {};
      for (const c of currentSemesterCourses) {
        const res = await fetch(
          `http://127.0.0.1:8000/instructor/courses/${c.id}/students`,
          { headers: { Authorization: `Bearer ${token}` } }
        );
        const data = await res.json();
        counts[c.id] = (data.students || []).length;
      }
      setEnrolledCountByCourse(counts);
    };

    if (currentSemesterCourses.length) loadCounts();
  }, [currentSemesterCourses]);

  /* ================= UI ================= */

  return (
    <div className="min-h-screen bg-gray-100 p-8">
      {/* HEADER */}
      <div className="flex justify-between mb-6">
        <div className="flex gap-6">
          <button onClick={() => setActiveTab('current')} className={activeTab === 'current' ? 'font-bold underline' : ''}>
            Current Semester
          </button>
          <button onClick={() => setActiveTab('record')} className={activeTab === 'record' ? 'font-bold underline' : ''}>
            Academic Record
          </button>
          <button onClick={() => setActiveTab('create')} className={activeTab === 'create' ? 'font-bold underline' : ''}>
            Add Course
          </button>
        </div>

        <button onClick={onLogout} className="bg-red-600 text-white px-4 py-2 rounded">
          Logout
        </button>
      </div>

      {/* ================= CREATE ================= */}
      {activeTab === 'create' && (
        <div className="bg-white p-6 rounded shadow max-w-md">
          <h2 className="font-semibold mb-4">Add Course (Semester {currentSemester})</h2>

          <input className="border p-2 w-full mb-3" placeholder="Title" value={title} onChange={(e) => setTitle(e.target.value)} />
          <textarea className="border p-2 w-full mb-3" placeholder="Description" value={description} onChange={(e) => setDescription(e.target.value)} />
          <input type="number" className="border p-2 w-full mb-4" placeholder="Credits" value={credits} onChange={(e) => setCredits(e.target.value)} />

          <button onClick={createCourse} className="bg-black text-white px-4 py-2 rounded">
            Create Course
          </button>
        </div>
      )}

      {/* ================= CURRENT SEMESTER ================= */}
      {activeTab === 'current' && !selectedCourse &&
        currentSemesterCourses.map((c) => (
          <div
            key={c.id}
            onClick={() => {
              setSelectedCourse(c);
              setCourseView('requests');
              setAttendanceMessage('');
              setAnnouncementMessage('');
              setAnnouncementTitle('');
              setAnnouncementContent('');
              fetchRequestsForCourse(c.id);
            }}
            className="bg-white p-4 mb-3 rounded shadow cursor-pointer"
          >
            <div className="flex justify-between items-center">
              <p className="font-medium">{c.title}</p>
              <StatusBadge status={c.status} />
            </div>
            <p className="text-sm text-gray-600">
              Pending Requests: {requestsByCourse[c.id]?.length || 0} | Enrolled Students: {enrolledCountByCourse[c.id] || 0}
            </p>
            <p className="text-sm text-600">Credits: {c.credits}</p>
          </div>
        ))}



      {/* ================= ACADEMIC RECORD ================= */}
      {activeTab === 'record' &&
        Object.entries(academicRecordBySemester).map(
          ([semester, courses]) => (
            <div key={semester} className="mb-6">
              {/* Semester heading */}
              <h2 className="font-semibold text-lg mb-2">
                Semester {semester}
              </h2>

              {/* Courses under the semester */}
              {courses.map((c) => (
                <div
                  key={c.id}
                  className="bg-white p-4 mb-2 rounded shadow"
                >
                  <p className="font-medium">{c.title}</p>
                  <p className="text-sm text-gray-600">
                    Credits: {c.credits} · Completed
                  </p>
                </div>
              ))}
            </div>
          )
        )}


      {/* ================= COURSE DETAIL ================= */}
      {selectedCourse && (
        <>
          <button onClick={() => setSelectedCourse(null)} className="text-blue-600 mb-4">
            ← Back
          </button>

          <div className="flex gap-4 mb-6">
            <button onClick={() => { setCourseView('requests'); fetchRequestsForCourse(selectedCourse.id); }} className={courseView === 'requests' ? 'font-bold underline' : ''}>
              Requests
            </button>
            <button onClick={() => { setCourseView('students'); fetchStudents(selectedCourse.id); }} className={courseView === 'students' ? 'font-bold underline' : ''}>
              Students
            </button>
            <button onClick={() => { setCourseView('attendance'); fetchAttendance(selectedCourse.id); }} className={courseView === 'attendance' ? 'font-bold underline' : ''}>
              Attendance
            </button>
            <button onClick={() => { setCourseView('announcements'); fetchAnnouncements(selectedCourse.id); }} className={courseView === 'announcements' ? 'font-bold underline' : ''}>
              Announcements
            </button>
          </div>

          {/* -------- REQUESTS -------- */}
          {courseView === 'requests' &&
            requests &&
            requests.map((r) => (
              <div
                key={r.id}
                className="bg-white p-4 mb-2 rounded shadow flex justify-between"
              >
                <div>
                  <p className="font-medium">{r.student.full_name}</p>
                  <p className="text-sm text-gray-600">
                    Student ID: {r.student.id} 
                  </p>
                </div>

                <div className="flex gap-2">
                  <button
                    onClick={() => approveRequest(r.id)}
                    className="bg-green-600 text-white px-3 py-1 rounded"
                  >
                    Approve
                  </button>
                  <button
                    onClick={() => rejectRequest(r.id)}
                    className="bg-red-600 text-white px-3 py-1 rounded"
                  >
                    Reject
                  </button>
                </div>
              </div>
            ))}


          {/* -------- STUDENTS / GRADING -------- */}
          {courseView === 'students' &&
            students.map((s) => (
              <div key={s.id} className="bg-white p-4 mb-2 rounded shadow flex justify-between">
                <div>
                  <p className="font-medium">{s.profile.full_name}</p>
                  <p className="text-sm text-gray-600">
                    {s.profile.student.entry_number} · {s.profile.student.batch} · {s.profile.student.branch}
                  </p>
                </div>
                {s.status === 'completed' ? (
                  <span>Grade: {s.grade_letter}</span>
                ) : (
                  <select onChange={(e) => gradeStudent(s.id, e.target.value)} defaultValue="">
                    <option value="" disabled>Assign Grade</option>
                    <option>A</option>
                    <option>A-</option>
                    <option>B</option>
                    <option>B-</option>
                    <option>C</option>
                    <option>C-</option>
                    <option>D</option>
                  </select>
                )}
              </div>
            ))}

          {/* -------- ATTENDANCE -------- */}
          {courseView === 'attendance' && (
            <>
              <div className="bg-white p-4 rounded shadow mb-4">
                <h3 className="font-semibold mb-3">Schedule New Class</h3>

                <div className="grid md:grid-cols-3 gap-3">
                  <input
                    type="date"
                    value={newClassDate}
                    onChange={(e) => setNewClassDate(e.target.value)}
                    className="border p-2 rounded"
                  />
                  <input
                    type="text"
                    value={newClassTopic}
                    onChange={(e) => setNewClassTopic(e.target.value)}
                    placeholder="Topic (optional)"
                    className="border p-2 rounded"
                  />
                  <button onClick={scheduleClass} className="bg-black text-white rounded px-4 py-2">
                    Add Class
                  </button>
                </div>

                {attendanceMessage && (
                  <p className="text-sm text-gray-700 mt-3">{attendanceMessage}</p>
                )}
              </div>

              {attendanceLoading && (
                <p className="text-sm text-gray-600">Loading attendance...</p>
              )}

              {!attendanceLoading && attendanceClasses.length === 0 && (
                <div className="bg-white p-4 rounded shadow text-sm text-gray-600">
                  No classes scheduled yet.
                </div>
              )}

              {!attendanceLoading && attendanceClasses.map((cls) => (
                <div key={cls.id} className="bg-white p-4 mb-4 rounded shadow">
                  <div className="flex items-center justify-between mb-3">
                    <div>
                      <p className="font-semibold">Class Date: {cls.class_date}</p>
                      {cls.topic && (
                        <p className="text-sm text-gray-600">Topic: {cls.topic}</p>
                      )}
                    </div>

                    <button
                      onClick={() => saveAttendanceForClass(cls.id)}
                      className="bg-blue-600 text-white px-3 py-1 rounded"
                    >
                      Save Attendance
                    </button>
                  </div>

                  {attendanceStudents.length === 0 && (
                    <p className="text-sm text-gray-600">No enrolled students found.</p>
                  )}

                  {attendanceStudents.map((student) => (
                    <div key={`${cls.id}-${student.id}`} className="border-t py-2 flex items-center justify-between">
                      <div>
                        <p className="font-medium">{student.profile.full_name}</p>
                        <p className="text-sm text-gray-600">
                          {student.profile.student.entry_number} · {student.profile.student.batch} · {student.profile.student.branch}
                        </p>
                      </div>

                      <select
                        value={attendanceDraftByClass[cls.id]?.[student.id] || 'present'}
                        onChange={(e) => setAttendanceForStudent(cls.id, student.id, e.target.value)}
                        className="border rounded px-2 py-1"
                      >
                        <option value="present">Present</option>
                        <option value="absent">Absent</option>
                      </select>
                    </div>
                  ))}
                </div>
              ))}
            </>
          )}

          {/* -------- ANNOUNCEMENTS -------- */}
          {courseView === 'announcements' && (
            <>
              <div className="bg-white p-4 rounded shadow mb-4">
                <h3 className="font-semibold mb-3">Post Announcement</h3>

                <input
                  type="text"
                  value={announcementTitle}
                  onChange={(e) => setAnnouncementTitle(e.target.value)}
                  placeholder="Title"
                  className="border p-2 rounded w-full mb-3"
                />

                <textarea
                  value={announcementContent}
                  onChange={(e) => setAnnouncementContent(e.target.value)}
                  placeholder="Announcement content"
                  className="border p-2 rounded w-full mb-3"
                  rows={4}
                />

                <button onClick={postAnnouncement} className="bg-black text-white rounded px-4 py-2">
                  Post Announcement
                </button>

                {announcementMessage && (
                  <p className="text-sm text-gray-700 mt-3">{announcementMessage}</p>
                )}
              </div>

              {announcementsLoading && (
                <p className="text-sm text-gray-600">Loading announcements...</p>
              )}

              {!announcementsLoading && announcements.length === 0 && (
                <div className="bg-white p-4 rounded shadow text-sm text-gray-600">
                  No announcements posted yet.
                </div>
              )}

              {!announcementsLoading && announcements.map((a) => (
                <div key={a.id} className="bg-white p-4 mb-3 rounded shadow">
                  <div className="flex justify-between items-start gap-3">
                    <p className="font-semibold">{a.title}</p>
                    <p className="text-xs text-gray-500">
                      {new Date(a.created_at).toLocaleString()}
                    </p>
                  </div>
                  <p className="text-sm text-gray-700 mt-2 whitespace-pre-wrap">{a.content}</p>
                </div>
              ))}
            </>
          )}
        </>
      )}
    </div>
  );
}
