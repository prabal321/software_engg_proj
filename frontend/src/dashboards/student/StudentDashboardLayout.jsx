import { NavLink, Outlet } from 'react-router-dom';

export default function StudentDashboardLayout({ onLogout }) {
  return (
    <div className="min-h-screen bg-gray-100 p-8">
      {/* HEADER */}
      <div className="flex justify-between items-center mb-6">
        <h1 className="text-2xl font-bold">Student Dashboard</h1>
        <button
          onClick={onLogout}
          className="bg-red-600 text-white px-4 py-2 rounded"
        >
          Logout
        </button>
      </div>

      {/* NAV */}
      <div className="flex gap-4 mb-6">
        <NavLink
          to="current"
          className={({ isActive }) =>
            `px-4 py-2 rounded ${
              isActive
                ? 'bg-black text-white'
                : 'bg-white text-black border'
            }`
          }
        >
          Current Semester
        </NavLink>

        <NavLink
          to="record"
          className={({ isActive }) =>
            `px-4 py-2 rounded ${
              isActive
                ? 'bg-black text-white'
                : 'bg-white text-black border'
            }`
          }
        >
          Academic Record
        </NavLink>
      </div>

      {/* PAGE CONTENT */}
      <Outlet />
    </div>
  );
}
