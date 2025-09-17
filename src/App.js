import React, { useEffect, useState, useMemo } from 'react';
import axios from 'axios';
import { Routes, Route, Link, useNavigate, useSearchParams, useParams } from 'react-router-dom';
import logo from './logo.svg';
import './App.css';
import Register from './Register';
import StatusCheck from "./StatusCheck";

/**
 * Axios instance: uses REACT_APP_API_BASE_URL or /api (CRA proxy)
 */
const api = axios.create({
  baseURL: process.env.REACT_APP_API_BASE_URL || '/api',
  headers: { 'Content-Type': 'application/json' }
});

// auth helpers: store token in localStorage and set default header
function setAuthToken(token) {
  if (token) {
    localStorage.setItem('app_jwt', token);
    api.defaults.headers.common['Authorization'] = `Bearer ${token}`;
  } else {
    localStorage.removeItem('app_jwt');
    delete api.defaults.headers.common['Authorization'];
  }
}

function getStoredToken() {
  return localStorage.getItem('app_jwt') || '';
}

/* ---------- App ---------- */
export default function App() {
  const [token, setToken] = useState(getStoredToken());

  useEffect(() => {
    if (token) setAuthToken(token);
    else setAuthToken(null);
  }, [token]);

  return (
    <div className="min-h-screen bg-gray-50 text-gray-800">
      <Header token={token} setToken={setToken} />
      <main className="container mx-auto p-4">
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/transactions" element={<TransactionsOverview />} />
          <Route path="/schools/:schoolId" element={<SchoolTransactions />} />
          <Route path="/status" element={<StatusCheck />} />
          <Route path="/login" element={<Login setToken={setToken} />} />
          <Route path="/register" element={<Register />} />
        </Routes>
      </main>
    </div>
  );
}

/* ---------- Header ---------- */
function Header({ token, setToken }) {
  const navigate = useNavigate();
  const logout = () => {
    setToken('');
    navigate('/login');
  };

  return (
    <header className="bg-white shadow-sm">
      <div className="container mx-auto px-4 py-3 flex items-center justify-between">
        <Link to="/" className="flex items-center gap-3">
          <img src={logo} alt="logo" className="w-24 h-24" />
          <div>
            <div className="text-lg font-semibold">School Payments</div>
            <div className="text-xs text-gray-500">Dashboard</div>
          </div>
        </Link>
        <nav className="flex items-center gap-3">
          <Link className="text-sm hover:underline" to="/transactions">Transactions</Link>
          <Link className="text-sm hover:underline" to="/status">Check Status</Link>
          <Link className="text-sm hover:underline" to="/schools/65b0e6293e9f76a9694d84b4">By School</Link>
          {!token ? (
            <Link to="/login" className="ml-4 bg-indigo-600 text-white px-3 py-1 rounded">Login</Link>
          ) : (
            <button onClick={logout} className="ml-4 bg-red-500 text-white px-3 py-1 rounded">Logout</button>
          )}
        </nav>
      </div>
    </header>
  );
}

/* ---------- Home ---------- */
function Home() {
  return (
    <div className="py-12 flex flex-col items-center">
      <h1 className="text-3xl font-bold text-center">Welcome to School Payments Dashboard</h1>
      <p className="text-center text-gray-600 mt-4">Use the navigation to view transactions, check status, or inspect by school.</p>
      <img
        src={process.env.PUBLIC_URL + '/school_dashboard_logo.png'}
        alt="School Dashboard Logo"
        className="mt-8 w-full max-w-3xl h-auto object-contain"
      />
    </div>
  );
}

/* ---------- Login ---------- */
function Login({ setToken }) {
  const navigate = useNavigate();
  const [email, setEmail] = useState('admin@school.com');
  const [password, setPassword] = useState('Secret123');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const submit = async (e) => {
    e.preventDefault();
    setLoading(true); setError('');
    try {
      const res = await api.post('/auth/login', { email, password });
      const token = res.data.token || res.data?.data?.token || res.data?.token;
      if (!token) throw new Error('Token not returned');
      setToken(token);
      navigate('/transactions');
    } catch (err) {
      console.error(err);
      setError(err.response?.data?.message || err.message || 'Login failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-md mx-auto mt-12 bg-white p-6 rounded shadow">
      <h2 className="text-xl font-semibold mb-4">Login</h2>
      {error && <div className="bg-red-100 text-red-700 p-2 rounded mb-3">{error}</div>}
      <form onSubmit={submit} className="space-y-3">
        <div>
          <label className="block text-sm">Email</label>
          <input className="w-full border px-3 py-2 rounded" value={email} onChange={(e)=>setEmail(e.target.value)} />
        </div>
        <div>
          <label className="block text-sm">Password</label>
          <input type="password" className="w-full border px-3 py-2 rounded" value={password} onChange={(e)=>setPassword(e.target.value)} />
        </div>
        <div className="flex items-center justify-between">
          <button disabled={loading} className="bg-indigo-600 text-white px-4 py-2 rounded">
            {loading ? 'Signing in...' : 'Sign in'}
          </button>
          <Link to="/" className="text-sm text-gray-600">Back</Link>
        </div>
      </form>
      <p className="text-sm text-gray-600 mt-4">
  Don’t have an account? <Link to="/register" className="text-indigo-600">Register</Link>
</p>

    </div>
  );
}

/* ---------- TransactionsOverview ---------- */
function TransactionsOverview() {
  const [searchParams, setSearchParams] = useSearchParams();
  const [data, setData] = useState([]);
  const [total, setTotal] = useState(0);
  const page = parseInt(searchParams.get('page') || '1', 10);
  const limit = parseInt(searchParams.get('limit') || '20', 10);
  const statusFilter = searchParams.get('status') || '';
  const schoolFilter = searchParams.get('school_id') || '';
  const [loading, setLoading] = useState(false);

  const fetch = async () => {
    setLoading(true);
    try {
      const params = { page, limit };
      if (statusFilter) params.status = statusFilter;
      if (schoolFilter) params.school_id = schoolFilter;
      const res = await api.get('/transactions', { params });
      // Expecting { total, data } shape from order.service aggregate
      const payload = res.data || {};
      let items = payload.data || payload;
      if (payload.data && payload.total !== undefined) {
        setTotal(payload.total || 0);
      } else if (Array.isArray(items)) {
        setTotal(items.length);
      }
      setData(items || []);
    } catch (err) {
      console.error('fetch transactions', err);
      setData([]);
      setTotal(0);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetch();
    // eslint-disable-next-line
  }, [page, limit, statusFilter, schoolFilter]);

  const setFilter = (key, value) => {
    const next = new URLSearchParams(Object.fromEntries(searchParams.entries()));
    if (value) next.set(key, value); else next.delete(key);
    next.set('page', '1'); // reset page
    setSearchParams(next);
  };

  const goPage = (p) => {
    const next = new URLSearchParams(Object.fromEntries(searchParams.entries()));
    next.set('page', String(p));
    setSearchParams(next);
  };

  return (
    <div>
      <div className="flex justify-between items-center mb-4">
        <h2 className="text-xl font-semibold">Transactions</h2>
        <div className="flex gap-2 items-center">
          <select value={statusFilter} onChange={(e)=>setFilter('status', e.target.value)} className="border px-2 py-1 rounded">
            <option value="">All Statuses</option>
            <option value="SUCCESS">Success</option>
            <option value="PENDING">Pending</option>
            <option value="FAILED">Failed</option>
          </select>
          <input value={schoolFilter} onChange={(e)=>setFilter('school_id', e.target.value)} placeholder="school_id" className="border px-2 py-1 rounded" />
        </div>
      </div>

      <div className="bg-white rounded shadow overflow-x-auto">
        <table className="min-w-full divide-y">
          <thead className="bg-gray-50">
            <tr>
              <th className="px-3 py-2 text-left text-xs font-medium text-gray-500">collect_id</th>
              <th className="px-3 py-2 text-left text-xs font-medium text-gray-500">school_id</th>
              <th className="px-3 py-2 text-left text-xs font-medium text-gray-500">gateway</th>
              <th className="px-3 py-2 text-left text-xs font-medium text-gray-500">order_amount</th>
              <th className="px-3 py-2 text-left text-xs font-medium text-gray-500">transaction_amount</th>
              <th className="px-3 py-2 text-left text-xs font-medium text-gray-500">status</th>
              <th className="px-3 py-2 text-left text-xs font-medium text-gray-500">custom_order_id</th>
            </tr>
          </thead>
          <tbody className="bg-white divide-y">
            {loading ? (
              <tr><td className="p-4" colSpan={7}>Loading...</td></tr>
            ) : data.length === 0 ? (
              <tr><td className="p-4" colSpan={7}>No transactions found</td></tr>
            ) : data.map((row, idx) => (
              <tr key={idx} className="hover:bg-gray-50">
                <td className="px-3 py-2 text-sm">{row.collect_id || row.collectId || row.collect_request_id || '-'}</td>
                <td className="px-3 py-2 text-sm">{row.school_id || '-'}</td>
                <td className="px-3 py-2 text-sm">{row.gateway || (row.raw_payload && row.raw_payload.gateway) || '-'}</td>
                <td className="px-3 py-2 text-sm">{row.order_amount ?? row.amount ?? '-'}</td>
                <td className="px-3 py-2 text-sm">{row.transaction_amount ?? (row.transaction_amount) ?? '-'}</td>
                <td className="px-3 py-2 text-sm">{(row.status || row.last_status || (row.raw_payload && row.raw_payload.status) || '-').toString()}</td>
                <td className="px-3 py-2 text-sm">{row.custom_order_id || '-'}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="mt-4 flex items-center justify-between">
        <div>Showing {data.length} of {total}</div>
        <div className="flex gap-2">
          <button disabled={page<=1} onClick={()=>goPage(page-1)} className="px-3 py-1 border rounded disabled:opacity-50">Prev</button>
          <div className="px-3 py-1 border rounded">{page}</div>
          <button onClick={()=>goPage(page+1)} className="px-3 py-1 border rounded">Next</button>
        </div>
      </div>
    </div>
  );
}

/* ---------- SchoolTransactions ---------- */
function SchoolTransactions() {
  const { schoolId } = useParams();
  const [id, setId] = useState(schoolId || '');
  const [rows, setRows] = useState([]);
  const [loading, setLoading] = useState(false);

  const fetch = async (sid) => {
    setLoading(true);
    try {
      const res = await api.get(`/transactions/school/${encodeURIComponent(sid)}`);
      setRows(res.data?.data || res.data || []);
    } catch (err) {
      console.error(err);
      setRows([]);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div>
      <h2 className="text-xl font-semibold mb-3">Transactions by School</h2>
      <div className="flex gap-2 mb-4">
        <input className="border px-2 py-1 rounded" placeholder="Enter school_id" value={id} onChange={(e)=>setId(e.target.value)} />
        <button className="bg-indigo-600 text-white px-3 py-1 rounded" onClick={()=>fetch(id)}>Fetch</button>
      </div>

      <div className="bg-white rounded shadow overflow-auto">
        {loading ? <div className="p-4">Loading...</div> : (
          <table className="min-w-full">
            <thead className="bg-gray-50"><tr>
              <th className="p-2">collect_id</th><th className="p-2">amount</th><th className="p-2">status</th>
            </tr></thead>
            <tbody>
              {rows.length === 0 ? <tr><td className="p-4">No records</td></tr> : rows.map((r, i)=>(
                <tr key={i}><td className="p-2">{r.collect_id || r.collectId || '-'}</td><td className="p-2">{r.amount||r.order_amount||'-'}</td><td className="p-2">{r.status||r.last_status||'-'}</td></tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}

/* ---------- StatusCheck ---------- */
