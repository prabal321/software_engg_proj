import { useEffect, useState } from 'react';

export default function StudentDashboard({ onLogout }) {
  const [courses, setCourses] = useState([]);
  const [message, setMessage] = useState('');

  const token = localStorage.getItem('access_token');

  // 🔹 Fetch available courses
  const fetchCourses = async () => {
    try {
      const res = await fetch('http://127.0.0.1:8000/student/courses', {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      const data = await res.json();

      if (!res.ok) {
        throw new Error(data.error || 'Failed to load courses');
      }

      setCourses(data.courses || []);
    } catch (err) {
      setMessage(err.message);
    }
  };

  // 🔹 Enroll in a course
  const enroll = async (courseId) => {
    console.log('ENROLL CLICKED WITH COURSE ID:', courseId);

    try {
      const res = await fetch('http://127.0.0.1:8000/student/enrollments', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          course_id: courseId,
        }),
      });

      const data = await res.json();

      if (!res.ok) {
        throw new Error(data.error || 'Enrollment failed');
      }

      setMessage(`Enrollment request sent for course ${courseId}`);
    } catch (err) {
      setMessage(err.message);
    }
  };

  useEffect(() => {
    fetchCourses();
  }, []);

  return (
    <div className="min-h-screen p-8 bg-gray-100">
      {/* Header */}
      <div className="flex justify-between items-center mb-6">
        <h1 className="text-2xl font-bold">Student Dashboard</h1>
        <button
          onClick={onLogout}
          className="bg-red-600 text-white px-4 py-2 rounded"
        >
          Logout
        </button>
      </div>

      {message && (
        <p className="mb-4 text-blue-600">{message}</p>
      )}

      {/* Courses */}
      <div className="bg-white p-4 rounded shadow">
        <h2 className="font-semibold mb-4">Available Courses</h2>

        {courses.length === 0 && <p>No courses available</p>}

        {courses.map((course) => (
  <div key={course.course_id} className="border-b py-3">
    <p className="font-medium">{course.title}</p>

    <p className="text-xs text-gray-500 mb-2">
      Course ID: <span className="font-mono">{course.course_id}</span>
    </p>

    {/* BUTTON LOGIC */}
    {course.enrollment_status === 'not_requested' && (
      <button
        onClick={() => enroll(course.course_id)}
        className="bg-black text-white px-3 py-1 rounded"
      >
        Enroll
      </button>
    )}

    {course.enrollment_status === 'pending_instructor_approval' && (
      <button
        disabled
        className="bg-yellow-500 text-white px-3 py-1 rounded cursor-not-allowed"
      >
        Pending Instructor Approval
      </button>
    )}

    {course.enrollment_status === 'pending_fa_approval' && (
      <button
        disabled
        className="bg-orange-500 text-white px-3 py-1 rounded cursor-not-allowed"
      >
        Pending FA Approval
      </button>
    )}

    {course.enrollment_status === 'enrolled' && (
      <button
        disabled
        className="bg-green-600 text-white px-3 py-1 rounded cursor-not-allowed"
      >
        Enrolled
      </button>
    )}

    {course.enrollment_status === 'rejected' && (
      <button
        disabled
        className="bg-red-600 text-white px-3 py-1 rounded cursor-not-allowed"
      >
        Rejected
      </button>
    )}

    {course.enrollment_status === 'dropped' && (
      <button
        onClick={() => enroll(course.course_id)}
        className="bg-black text-white px-3 py-1 rounded"
      >
        Enroll Again
      </button>
    )}
  </div>
))}
      </div>
    </div>
  );
}
