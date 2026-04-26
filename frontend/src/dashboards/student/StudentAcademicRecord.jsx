import { useEffect, useState } from 'react';

export default function StudentAcademicRecord() {
  const token = localStorage.getItem('access_token');
  const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || '';

  const [records, setRecords] = useState([]);
  const [cgpa, setCgpa] = useState(0);
  const [creditsAcc, setCreditsAcc] = useState(0);
  const [message, setMessage] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch(`${API_BASE_URL}/student/academic-record`, {
      headers: { Authorization: `Bearer ${token}` },
    })
      .then((res) => {
        if (!res.ok) throw new Error();
        return res.json();
      })
      .then((data) => {
        setCgpa(data.cgpa);
        setCreditsAcc(data.credits_acc);
        setRecords(data.records || []);
        setLoading(false);
      })
      .catch(() => {
        setMessage('Failed to load academic record');
        setLoading(false);
      });
  }, []);

  /* ===== CURRENT SEMESTER CREDITS ===== */
  const currentSemester = records[0]?.semester;
  const currentSemesterCredits =
    records.find((r) => r.semester === currentSemester)?.courses.reduce(
      (sum, c) => sum + c.credits,
      0
    ) || 0;

  return (
    <div className="bg-white p-6 rounded shadow">
      <h2 className="text-lg font-semibold mb-2">Academic Record</h2>

      {/* Summary */}
      <div className="mb-4">
        <p className="font-medium">CGPA: {cgpa}</p>
        <p className="text-sm text-gray-600">
          Accumulated Credits: {creditsAcc}
        </p>
        <p className="text-sm text-gray-600">
          Credits Enrolled This Semester: {currentSemesterCredits}
        </p>
      </div>

      {message && <p className="text-red-600 mb-3">{message}</p>}
      {loading && <p>Loading academic record...</p>}

      {!loading && records.length === 0 && (
        <p className="text-sm text-gray-600">
          No completed courses yet
        </p>
      )}

      {/* Semester-wise record */}
      {!loading &&
        records.map((sem) => (
          <div key={sem.semester} className="mb-6">
            <h3 className="font-semibold mb-2">
              Semester {sem.semester} — SGPA {sem.sgpa}
            </h3>

            <div className="pl-4">
              {sem.courses.map((c, idx) => (
                <div
                  key={idx}
                  className="flex justify-between border-b py-1 text-sm"
                >
                  <span>
                    {c.title} ({c.credits} cr)
                  </span>
                  <span className="font-medium">
                    {c.grade_letter}
                  </span>
                </div>
              ))}
            </div>
          </div>
        ))}
    </div>
  );
}
