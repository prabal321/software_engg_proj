import { useState } from 'react';
import { apiRequest } from '../api';

export default function Signup({ goToLogin }) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [role, setRole] = useState('student');
  const [message, setMessage] = useState('');

  const handleSignup = async () => {
    try {
      await apiRequest('/auth/signup', {
        method: 'POST',
        body: JSON.stringify({ email, password, role }),
      });

      setMessage('Signup successful. Please login.');
    } catch (err) {
      setMessage(err.message);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-100">
      <div className="bg-white p-6 rounded shadow w-96">
        <h2 className="text-xl font-bold mb-4">Signup</h2>

        <input
          className="w-full border p-2 rounded mb-3"
          placeholder="Email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
        />

        <input
          type="password"
          className="w-full border p-2 rounded mb-3"
          placeholder="Password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
        />

        <select
          className="w-full border p-2 rounded mb-4"
          value={role}
          onChange={(e) => setRole(e.target.value)}
        >
          <option value="student">Student</option>
          <option value="instructor">Instructor</option>
          <option value="fa">Faculty Advisor</option>
        </select>

        <button
          onClick={handleSignup}
          className="w-full bg-black text-white py-2 rounded"
        >
          Signup
        </button>

        <p
          onClick={goToLogin}
          className="text-sm text-blue-600 mt-4 cursor-pointer"
        >
          Already have an account? Login
        </p>

        {message && <p className="mt-3 text-sm">{message}</p>}
      </div>
    </div>
  );
}
