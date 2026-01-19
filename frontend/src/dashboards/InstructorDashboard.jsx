import { useEffect, useState } from 'react';

export default function FAEnrollmentRequests() {
  const [requests, setRequests] = useState([]);
  const [message, setMessage] = useState('');

  const token = localStorage.getItem('access_token');

  const fetchPendingEnrollments = async () => {
    try {
      const res = await fetch(
        'http://127.0.0.1:8000/fa/enrollments/pending',
        {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        }
      );

      const data = await res.json();

      if (!res.ok) {
        throw new Error(data.error || 'Failed to load enrollment requests');
      }

      // ✅ IMPORTANT: requests (NOT enrollments)
      setRequests(data.requests || []);
    } catch (err) {
      setMessage(err.message);
    }
  };

  const approve = async (id) => {
    await fetch(
      `http://127.0.0.1:8000/fa/enrollments/${id}/approve`,
      {
        method: 'PATCH',
        headers: { Authorization: `Bearer ${token}` },
      }
    );
    fetchPendingEnrollments();
  };

  const reject = async (id) => {
    await fetch(
      `http://127.0.0.1:8000/fa/enrollments/${id}/reject`,
      {
        method: 'PATCH',
        headers: { Authorization: `Bearer ${token}` },
      }
    );
    fetchPendingEnrollments();
  };

  useEffect(() => {
    fetchPendingEnrollments();
  }, []);

  return (
    <div>
      {/* Caption */}
      <p className="text-sm text-gray-600 mb-4">
        Pending enrollment requests: <b>{requests.length}</b>
      </p>

      {message && (
        <p className="text-red-600 mb-4">{message}</p>
      )}

      {requests.length === 0 && (
        <p>No pending enrollment requests</p>
      )}

      {requests.map((req) => (
        <div
          key={req.id}
          className="bg-white p-4 mb-3 rounded shadow"
        >
          <p className="font-medium">
            {req.student.full_name}
          </p>

          <p className="text-sm text-gray-600">
            Course: {req.course.title}
          </p>

          <div className="flex gap-2 mt-3">
            <button
              onClick={() => approve(req.id)}
              className="bg-green-600 text-white px-3 py-1 rounded"
            >
              Approve
            </button>
            <button
              onClick={() => reject(req.id)}
              className="bg-red-600 text-white px-3 py-1 rounded"
            >
              Reject
            </button>
          </div>
        </div>
      ))}
    </div>
  );
}
