import { useEffect, useState } from 'react';

import Login from './pages/Login';
import Signup from './pages/Signup';

import InstructorDashboard from './dashboards/InstructorDashboard';
import StudentDashboard from './dashboards/student/StudentDashboard';
import FADashboard from './dashboards/FADashboard';
import AdminDashboard from './dashboards/AdminDashboard';

import { getAuth, clearAuth } from './auth';

export default function App() {
  const [role, setRole] = useState(null);
  const [screen, setScreen] = useState('choice'); 
  // 'choice' | 'login' | 'signup'

  // Restore login on refresh
  useEffect(() => {
    const auth = getAuth();
    if (auth?.role) {
      setRole(auth.role);
    }
  }, []);

  const handleLogout = () => {
    clearAuth();
    setRole(null);
    setScreen('choice');
  };

  /* ======================
     NOT LOGGED IN
  ====================== */
  if (!role) {
    if (screen === 'choice') {
      return (
        <div className="min-h-screen flex items-center justify-center bg-gray-100">
          <div className="bg-white p-6 rounded shadow w-80 text-center">
            <h1 className="text-xl font-bold mb-4">Welcome</h1>

            <button
              className="w-full bg-black text-white py-2 rounded mb-3"
              onClick={() => setScreen('login')}
            >
              Login
            </button>

            <button
              className="w-full border py-2 rounded"
              onClick={() => setScreen('signup')}
            >
              Signup
            </button>
          </div>
        </div>
      );
    }

    if (screen === 'login') {
      return (
        <Login
          onLogin={(r) => setRole(r)}
          onUserNotFound={() => setScreen('signup')}
        />
      );
    }

    if (screen === 'signup') {
      return <Signup goToLogin={() => setScreen('login')} />;
    }
  }

  /* ======================
     DASHBOARDS
  ====================== */
  if (role === 'instructor') {
    return <InstructorDashboard onLogout={handleLogout} />;
  }

  if (role === 'fa') {
    return <FADashboard onLogout={handleLogout} />;
  }

  if (role === 'admin') {
    return <AdminDashboard onLogout={handleLogout} />;
  }

  if (role === 'student') {
    return <StudentDashboard onLogout={handleLogout} />;
  }

  return null;
}
