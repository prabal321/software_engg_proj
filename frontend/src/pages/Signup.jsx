import { useState } from 'react';

export default function Signup({ onSignupSuccess }) {
  const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || '';
  const [form, setForm] = useState({
    email: '',
    password: '',
    role: 'student',
    branch: '',
    batch: '',
  });

  const [message, setMessage] = useState('');

  const branches = ['CSE', 'EE', 'AI', 'M&C', 'Civil', 'Chem', 'Mech'];

  const handleChange = (e) => {
    setForm({ ...form, [e.target.name]: e.target.value });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    try {
      const payload = {
        email: form.email,
        password: form.password,
        role: form.role,
      };

      // 👇 send academic data only for students
      if (form.role === 'student') {
        payload.branch = form.branch;
        payload.batch = parseInt(form.batch, 10);
      }

      const res = await fetch(`${API_BASE_URL}/auth/signup`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });

      const data = await res.json();

      if (!res.ok) {
        throw new Error(data.error || 'Signup failed');
      }

      setMessage('Signup successful');
      onSignupSuccess(data);
    } catch (err) {
      setMessage(err.message);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-100">
      <form
        onSubmit={handleSubmit}
        className="bg-white p-6 rounded shadow w-96"
      >
        <h2 className="text-xl font-bold mb-4">Sign Up</h2>

        {message && <p className="mb-3 text-blue-600">{message}</p>}

        <input
          name="email"
          type="email"
          placeholder="Email"
          value={form.email}
          onChange={handleChange}
          className="w-full mb-3 p-2 border rounded"
          required
        />

        <input
          name="password"
          type="password"
          placeholder="Password"
          value={form.password}
          onChange={handleChange}
          className="w-full mb-3 p-2 border rounded"
          required
        />

        <select
          name="role"
          value={form.role}
          onChange={handleChange}
          className="w-full mb-3 p-2 border rounded"
        >
          <option value="student">Student</option>
          <option value="instructor">Instructor</option>
          <option value="fa">Faculty Advisor</option>
        </select>

        {/* 👇 STUDENT-ONLY FIELDS */}
        {form.role === 'student' && (
          <>
            <select
              name="branch"
              value={form.branch}
              onChange={handleChange}
              className="w-full mb-3 p-2 border rounded"
              required
            >
              <option value="">Select Branch</option>
              {branches.map((b) => (
                <option key={b} value={b}>
                  {b}
                </option>
              ))}
            </select>

            <input
              name="batch"
              type="number"
              placeholder="Batch (e.g. 2023)"
              value={form.batch}
              onChange={handleChange}
              className="w-full mb-3 p-2 border rounded"
              required
            />
          </>
        )}

        <button
          type="submit"
          className="w-full bg-black text-white py-2 rounded"
        >
          Create Account
        </button>
      </form>
    </div>
  );
}
