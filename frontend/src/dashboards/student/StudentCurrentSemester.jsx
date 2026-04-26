import { useEffect, useState } from 'react';

export default function StudentCurrentSemester() {
  const token = localStorage.getItem('access_token');
  const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || '';

  const [courses, setCourses] = useState([]);
  const [semester, setSemester] = useState('');
  const [message, setMessage] = useState('');

  const fetchCourses = async () => {
    try {
      const res = await fetch(
        `${API_BASE_URL}/student/available-courses`,
        {
          headers: { Authorization: `Bearer ${token}` },
        }
      );

      const data = await res.json();

      if (!res.ok) {
        throw new Error(data.error || 'Failed to load courses');
      }

      setSemester(data.semester);
      setCourses(data.courses);
    } catch (err) {
      setMessage(err.message);
    }
  };

  useEffect(() => {
    fetchCourses();
  }, []);

  return (
    <div className="bg-white p-6 rounded shadow">
      <h2 className="text-lg font-semibold mb-4">
        Ongoing Courses — Semester {semester}
      </h2>

      {message && <p className="text-blue-600 mb-3">{message}</p>}

      {courses.length === 0 && <p>No courses found</p>}

      {courses.map((course) => (
        <div
          key={course.course_id}
          className="border-b py-4 flex justify-between"
        >
          <div>
            <p className="font-medium">{course.title}</p>
            <p className="text-sm text-gray-500">
              Credits: {course.credits}
            </p>
          </div>

          <span className="text-sm font-medium">
            {course.enrollment_status === 'enrolled'
              ? 'Enrolled'
              : course.enrollment_status.replaceAll('_', ' ')}
          </span>
        </div>
      ))}
    </div>
  );
}
