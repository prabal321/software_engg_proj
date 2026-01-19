import { useEffect, useState } from 'react';
import Login from './pages/Login';
import InstructorDashboard from './dashboards/InstructorDashboard';
import StudentDashboard from './dashboards/StudentDashboard';
import FADashboard from './dashboards/FADashboard';
import { getAuth, clearAuth } from './auth';

export default function App() {
  const [role, setRole] = useState(null);

  // Restore login on refresh
  useEffect(() => {
    const auth = getAuth();
    if (auth.role) {
      setRole(auth.role);
    }
  }, []);

  const handleLogout = () => {
    clearAuth();
    setRole(null);
  };

  // Not logged in
  if (!role) {
    return <Login onLogin={(r) => setRole(r)} />;
  }

  // Instructor
  if (role === 'instructor') {
    return <InstructorDashboard onLogout={handleLogout} />;
  }

  // FA
  if (role === 'fa') {
    return <FADashboard onLogout={handleLogout} />;
  }

  if (role === 'student') {
    return <StudentDashboard onLogout={handleLogout} />;
  }

  // Fallback (prevents blank screen)
  return (
    <div className="min-h-screen flex flex-col items-center justify-center">
      <h1 className="text-xl font-bold">Unknown role: {role}</h1>
      <button
        onClick={handleLogout}
        className="mt-4 bg-red-600 text-white px-4 py-2 rounded"
      >
        Logout
      </button>
    </div>
  );
}
