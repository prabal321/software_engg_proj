import { useEffect, useState } from 'react';

export default function FADashboard({ onLogout }) {
  const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || '';
  const [view, setView] = useState('courses'); // courses | enrollments
  const [courses, setCourses] = useState([]);
  const [requests, setRequests] = useState([]);
  const [message, setMessage] = useState('');

  const token = localStorage.getItem('access_token');

  /* ================= COURSE REQUESTS ================= */

  const fetchPendingCourses = async () => {
    try {
      const res = await fetch(
        `${API_BASE_URL}/fa/courses/pending`,
        {
          headers: { Authorization: `Bearer ${token}` },
        }
      );

      const data = await res.json();
      if (!res.ok) throw new Error(data.error);

      setCourses(data.courses || []);
    } catch (err) {
      setMessage(err.message);
    }
  };

  const approveCourse = async (courseId) => {
    await fetch(
      `${API_BASE_URL}/fa/courses/${courseId}/approve`,
      {
        method: 'PATCH',
        headers: { Authorization: `Bearer ${token}` },
      }
    );
    fetchPendingCourses();
  };

  const rejectCourse = async (courseId) => {
    await fetch(
      `${API_BASE_URL}/fa/courses/${courseId}/reject`,
      {
        method: 'PATCH',
        headers: { Authorization: `Bearer ${token}` },
      }
    );
    fetchPendingCourses();
  };

  /* ================= ENROLLMENT REQUESTS ================= */

  const fetchPendingEnrollments = async () => {
    try {
      const res = await fetch(
        `${API_BASE_URL}/fa/enrollments/pending`,
        {
          headers: { Authorization: `Bearer ${token}` },
        }
      );

      const data = await res.json();
      if (!res.ok) throw new Error(data.error);

      // IMPORTANT: backend returns { requests: [...] }
      setRequests(data.requests || []);
    } catch (err) {
      setMessage(err.message);
    }
  };

  const approveEnrollment = async (id) => {
    await fetch(
      `${API_BASE_URL}/fa/enrollments/${id}/approve`,
      {
        method: 'PATCH',
        headers: { Authorization: `Bearer ${token}` },
      }
    );
    fetchPendingEnrollments();
  };

  const rejectEnrollment = async (id) => {
    await fetch(
      `${API_BASE_URL}/fa/enrollments/${id}/reject`,
      {
        method: 'PATCH',
        headers: { Authorization: `Bearer ${token}` },
      }
    );
    fetchPendingEnrollments();
  };

  /* ================= EFFECT ================= */

  useEffect(() => {
    setMessage('');
    if (view === 'courses') fetchPendingCourses();
    if (view === 'enrollments') fetchPendingEnrollments();
  }, [view]);

  return (
    <div className="min-h-screen p-8 bg-gray-100">
      {/* Header */}
      <div className="flex justify-between mb-6">
        <h1 className="text-2xl font-bold">Faculty Advisor Dashboard</h1>
        <button
          onClick={onLogout}
          className="bg-red-600 text-white px-4 py-2 rounded"
        >
          Logout
        </button>
      </div>

      {/* Tabs */}
      <div className="flex gap-4 mb-6">
        <button
          onClick={() => setView('courses')}
          className={`px-4 py-2 rounded ${
            view === 'courses' ? 'bg-black text-white' : 'bg-white border'
          }`}
        >
          Course Requests
        </button>

        <button
          onClick={() => setView('enrollments')}
          className={`px-4 py-2 rounded ${
            view === 'enrollments' ? 'bg-black text-white' : 'bg-white border'
          }`}
        >
          Enrollment Requests
        </button>
      </div>

      {message && <p className="text-red-600 mb-4">{message}</p>}

      {/* ================= COURSE REQUESTS ================= */}
      {view === 'courses' && (
        <>
          <p className="text-sm text-gray-600 mb-4">
            Pending course requests: <b>{courses.length}</b>
          </p>

          {courses.length === 0 && <p>No pending course requests</p>}

          {courses.map((c) => (
            <div key={c.id} className="bg-white p-4 mb-3 rounded shadow">
              <p className="font-medium">{c.title}</p>
              <p className="text-sm text-gray-600 mb-2">
                Instructor: {c.instructor.full_name}
              </p>

              <div className="flex gap-2">
                <button
                  onClick={() => approveCourse(c.id)}
                  className="bg-green-600 text-white px-3 py-1 rounded"
                >
                  Approve
                </button>
                <button
                  onClick={() => rejectCourse(c.id)}
                  className="bg-red-600 text-white px-3 py-1 rounded"
                >
                  Reject
                </button>
              </div>
            </div>
          ))}
        </>
      )}

      {/* ================= ENROLLMENT REQUESTS ================= */}
      {view === 'enrollments' && (
        <>
          <p className="text-sm text-gray-600 mb-4">
            Pending enrollment requests: <b>{requests.length}</b>
          </p>

          {requests.length === 0 && <p>No pending enrollment requests</p>}

          {requests.map((r) => (
            <div key={r.id} className="bg-white p-4 mb-3 rounded shadow">
              <p className="font-medium">{r.student.full_name}</p>
              <p className="text-sm text-gray-600 mb-2">
                Course: {r.course.title}
              </p>

              <div className="flex gap-2">
                <button
                  onClick={() => approveEnrollment(r.id)}
                  className="bg-green-600 text-white px-3 py-1 rounded"
                >
                  Approve
                </button>
                <button
                  onClick={() => rejectEnrollment(r.id)}
                  className="bg-red-600 text-white px-3 py-1 rounded"
                >
                  Reject
                </button>
              </div>
            </div>
          ))}
        </>
      )}
    </div>
  );
}
