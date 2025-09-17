import React, { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import axios from 'axios';

const api = axios.create({
  baseURL: process.env.REACT_APP_API_BASE_URL || '/api',
  headers: { 'Content-Type': 'application/json' }
});

export default function Register() {
  const navigate = useNavigate();
  const [form, setForm] = useState({ name: '', email: '', password: '' });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const handleChange = (e) => {
    setForm({ ...form, [e.target.name]: e.target.value });
  };

  const submit = async (e) => {
    e.preventDefault();
    setLoading(true); setError(''); setSuccess('');
    try {
      const res = await api.post('/auth/register', form);
      setSuccess('Registration successful! Please login.');
      setTimeout(() => navigate('/login'), 1500);
    } catch (err) {
      setError(err.response?.data?.message || err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-md mx-auto mt-12 bg-white p-6 rounded shadow">
      <h2 className="text-xl font-semibold mb-4">Register</h2>
      {error && <div className="bg-red-100 text-red-700 p-2 rounded mb-3">{error}</div>}
      {success && <div className="bg-green-100 text-green-700 p-2 rounded mb-3">{success}</div>}
      <form onSubmit={submit} className="space-y-3">
        <div>
          <label className="block text-sm">Name</label>
          <input name="name" value={form.name} onChange={handleChange} required
                 className="w-full border px-3 py-2 rounded"/>
        </div>
        <div>
          <label className="block text-sm">Email</label>
          <input type="email" name="email" value={form.email} onChange={handleChange} required
                 className="w-full border px-3 py-2 rounded"/>
        </div>
        <div>
          <label className="block text-sm">Password</label>
          <input type="password" name="password" value={form.password} onChange={handleChange} required
                 className="w-full border px-3 py-2 rounded"/>
        </div>
        <button disabled={loading}
                className="bg-indigo-600 text-white px-4 py-2 rounded w-full">
          {loading ? 'Registering...' : 'Register'}
        </button>
      </form>
      <p className="text-sm text-gray-600 mt-4">
        Already have an account? <Link to="/login" className="text-indigo-600">Login</Link>
      </p>
    </div>
  );
}
