import { useEffect, useState } from 'react';

export default function AdminDashboard({ onLogout }) {
  const token = localStorage.getItem('access_token');
  const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || '';

  const [tab, setTab] = useState('overview');
  const [message, setMessage] = useState('');
  const [loading, setLoading] = useState(false);

  const [overview, setOverview] = useState(null);
  const [courses, setCourses] = useState([]);
  const [enrollments, setEnrollments] = useState([]);
  const [users, setUsers] = useState([]);
  const [announcements, setAnnouncements] = useState([]);

  const fetchAdminData = async (targetTab) => {
    setLoading(true);
    setMessage('');

    const endpointMap = {
      overview: '/admin/overview',
      courses: '/admin/courses',
      enrollments: '/admin/enrollments',
      users: '/admin/users',
      announcements: '/admin/announcements',
    };

    try {
      const res = await fetch(`${API_BASE_URL}${endpointMap[targetTab]}`, {
        headers: { Authorization: `Bearer ${token}` },
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to fetch admin data');

      if (targetTab === 'overview') setOverview(data);
      if (targetTab === 'courses') setCourses(data.courses || []);
      if (targetTab === 'enrollments') setEnrollments(data.enrollments || []);
      if (targetTab === 'users') setUsers(data.users || []);
      if (targetTab === 'announcements') setAnnouncements(data.announcements || []);
    } catch (err) {
      setMessage(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAdminData(tab);
  }, [tab]);

  const statusPill = (status) => (
    <span className="text-xs px-2 py-1 rounded bg-gray-100 text-gray-700 capitalize">
      {String(status || '').replaceAll('_', ' ')}
    </span>
  );

  return (
    <div className="min-h-screen p-8 bg-gray-100">
      <div className="flex justify-between items-center mb-6">
        <div>
          <h1 className="text-2xl font-bold">Admin Stakeholder Dashboard</h1>
          <p className="text-sm text-gray-600 mt-1">Site-wide monitoring and operational visibility</p>
        </div>

        <button
          onClick={onLogout}
          className="bg-red-600 text-white px-4 py-2 rounded"
        >
          Logout
        </button>
      </div>

      <div className="flex gap-3 flex-wrap mb-6">
        <button onClick={() => setTab('overview')} className={`px-4 py-2 rounded ${tab === 'overview' ? 'bg-black text-white' : 'bg-white border'}`}>
          Overview
        </button>
        <button onClick={() => setTab('courses')} className={`px-4 py-2 rounded ${tab === 'courses' ? 'bg-black text-white' : 'bg-white border'}`}>
          Courses
        </button>
        <button onClick={() => setTab('enrollments')} className={`px-4 py-2 rounded ${tab === 'enrollments' ? 'bg-black text-white' : 'bg-white border'}`}>
          Enrollments
        </button>
        <button onClick={() => setTab('users')} className={`px-4 py-2 rounded ${tab === 'users' ? 'bg-black text-white' : 'bg-white border'}`}>
          Users
        </button>
        <button onClick={() => setTab('announcements')} className={`px-4 py-2 rounded ${tab === 'announcements' ? 'bg-black text-white' : 'bg-white border'}`}>
          Announcements
        </button>
      </div>

      {message && <p className="text-red-600 mb-4">{message}</p>}
      {loading && <p className="text-gray-600 mb-4">Loading...</p>}

      {tab === 'overview' && overview && (
        <>
          <div className="grid md:grid-cols-3 gap-4 mb-6">
            <div className="bg-white rounded shadow p-4">
              <p className="text-sm text-gray-600">Current Semester</p>
              <p className="text-xl font-bold">{overview.current_semester || 'Not Set'}</p>
            </div>

            <div className="bg-white rounded shadow p-4">
              <p className="text-sm text-gray-600">Total Users</p>
              <p className="text-xl font-bold">{overview.summary.total_users}</p>
            </div>

            <div className="bg-white rounded shadow p-4">
              <p className="text-sm text-gray-600">Total Courses</p>
              <p className="text-xl font-bold">{overview.summary.total_courses}</p>
            </div>

            <div className="bg-white rounded shadow p-4">
              <p className="text-sm text-gray-600">Total Enrollments</p>
              <p className="text-xl font-bold">{overview.summary.total_enrollments}</p>
            </div>

            <div className="bg-white rounded shadow p-4">
              <p className="text-sm text-gray-600">Total Announcements</p>
              <p className="text-xl font-bold">{overview.summary.total_announcements}</p>
            </div>

            <div className="bg-white rounded shadow p-4">
              <p className="text-sm text-gray-600">Attendance Records</p>
              <p className="text-xl font-bold">{overview.summary.total_attendance_records}</p>
            </div>
          </div>

          <div className="grid md:grid-cols-2 gap-4 mb-6">
            <div className="bg-white rounded shadow p-4">
              <h3 className="font-semibold mb-2">Users by Role</h3>
              {Object.entries(overview.summary.users_by_role || {}).map(([role, count]) => (
                <p key={role} className="text-sm text-gray-700 capitalize">
                  {role}: {count}
                </p>
              ))}
            </div>

            <div className="bg-white rounded shadow p-4">
              <h3 className="font-semibold mb-2">Courses by Status</h3>
              {Object.entries(overview.summary.courses_by_status || {}).map(([status, count]) => (
                <p key={status} className="text-sm text-gray-700 capitalize">
                  {status.replaceAll('_', ' ')}: {count}
                </p>
              ))}
            </div>
          </div>

          <div className="bg-white rounded shadow p-4">
            <h3 className="font-semibold mb-3">Recent Activity</h3>
            {(overview.recent_activity || []).length === 0 && (
              <p className="text-sm text-gray-600">No recent activity available.</p>
            )}

            {(overview.recent_activity || []).map((activity) => (
              <div key={activity.id} className="border-t py-2 first:border-t-0">
                <p className="text-sm font-medium text-gray-800">{activity.label}</p>
                <p className="text-xs text-gray-500">{new Date(activity.at).toLocaleString()}</p>
              </div>
            ))}
          </div>
        </>
      )}

      {tab === 'courses' && (
        <>
          <p className="text-sm text-gray-600 mb-4">Total courses: {courses.length}</p>
          {courses.map((course) => (
            <div key={course.id} className="bg-white rounded shadow p-4 mb-3">
              <div className="flex justify-between items-start gap-3">
                <div>
                  <p className="font-semibold">{course.title}</p>
                  <p className="text-sm text-gray-600">
                    Semester {course.semester} · Credits {course.credits}
                  </p>
                  <p className="text-sm text-gray-600">
                    Instructor: {course.instructor?.full_name || 'N/A'}
                  </p>
                </div>
                {statusPill(course.status)}
              </div>

              <div className="mt-3 text-sm text-gray-700">
                <p>
                  Enrolled: {course.enrollment_stats?.enrolled || 0} | Completed: {course.enrollment_stats?.completed || 0}
                </p>
                <p>
                  Pending Instructor: {course.enrollment_stats?.pending_instructor_approval || 0} | Pending FA: {course.enrollment_stats?.pending_fa_approval || 0}
                </p>
              </div>
            </div>
          ))}
        </>
      )}

      {tab === 'enrollments' && (
        <>
          <p className="text-sm text-gray-600 mb-4">Total enrollments: {enrollments.length}</p>
          {enrollments.map((enrollment) => (
            <div key={enrollment.id} className="bg-white rounded shadow p-4 mb-3 flex justify-between items-start gap-3">
              <div>
                <p className="font-semibold">{enrollment.student?.full_name || 'Unknown Student'}</p>
                <p className="text-sm text-gray-600">
                  {enrollment.course?.title || 'Unknown Course'} · Semester {enrollment.course?.semester || 'N/A'}
                </p>
                {enrollment.grade_letter && (
                  <p className="text-sm text-gray-700 mt-1">
                    Grade: {enrollment.grade_letter} ({enrollment.grade_points} points)
                  </p>
                )}
              </div>
              {statusPill(enrollment.status)}
            </div>
          ))}
        </>
      )}

      {tab === 'users' && (
        <>
          <p className="text-sm text-gray-600 mb-4">Total users: {users.length}</p>
          {users.map((user) => (
            <div key={user.id} className="bg-white rounded shadow p-4 mb-3">
              <div className="flex justify-between items-start gap-3">
                <div>
                  <p className="font-semibold">{user.full_name || 'Unnamed User'}</p>
                  <p className="text-sm text-gray-600">User ID: {user.id}</p>
                  {user.student_profile && (
                    <p className="text-sm text-gray-700 mt-1">
                      {user.student_profile.entry_number} · {user.student_profile.branch} · Batch {user.student_profile.batch} · CGPA {user.student_profile.cgpa}
                    </p>
                  )}
                </div>
                <span className="text-xs px-2 py-1 rounded bg-indigo-100 text-indigo-700 capitalize">
                  {user.role}
                </span>
              </div>
            </div>
          ))}
        </>
      )}

      {tab === 'announcements' && (
        <>
          <p className="text-sm text-gray-600 mb-4">Total announcements: {announcements.length}</p>
          {announcements.map((announcement) => (
            <div key={announcement.id} className="bg-white rounded shadow p-4 mb-3">
              <div className="flex justify-between items-start gap-3">
                <div>
                  <p className="font-semibold">{announcement.title}</p>
                  <p className="text-sm text-gray-600">
                    {announcement.course?.title || 'Unknown Course'} · Semester {announcement.course?.semester || 'N/A'}
                  </p>
                  <p className="text-sm text-gray-600">
                    Posted by: {announcement.creator?.full_name || 'Unknown'}
                  </p>
                </div>
                <p className="text-xs text-gray-500">{new Date(announcement.created_at).toLocaleString()}</p>
              </div>
              <p className="text-sm text-gray-700 mt-2 whitespace-pre-wrap">{announcement.content}</p>
            </div>
          ))}
        </>
      )}
    </div>
  );
}
