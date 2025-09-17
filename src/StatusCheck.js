// frontend/src/StatusCheck.js
import React, { useState, useEffect } from "react";
import axios from "axios";
import { useSearchParams } from "react-router-dom";

const api = axios.create({
  baseURL: process.env.REACT_APP_API_BASE_URL || "/api",
  headers: { "Content-Type": "application/json" },
});

function attachToken() {
  const token = localStorage.getItem("app_jwt");
  if (token) {
    api.defaults.headers.common["Authorization"] = `Bearer ${token}`;
  } else {
    delete api.defaults.headers.common["Authorization"];
  }
}

export default function StatusCheck() {
  const [searchParams] = useSearchParams();
  const [orderId, setOrderId] = useState(searchParams.get("custom_order_id") || "");
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState(null);
  const [error, setError] = useState("");

  useEffect(() => {
    // attach token at mount (so protected endpoints can be called)
    attachToken();
  }, []);

  const checkStatus = async (e) => {
    if (e && e.preventDefault) e.preventDefault();
    if (!orderId.trim()) {
      setError("Please enter custom_order_id");
      return;
    }

    setLoading(true);
    setError("");
    setResult(null);

    // ensure token is attached before calling (in case it changed)
    attachToken();

    try {
      const res = await api.get(`/transactions/status/${encodeURIComponent(orderId)}`);
      // backend may return shape { success: true, order: {...} } or direct object
      const payload = res.data?.order || res.data;
      setResult(payload);
      
    } catch (err) {
      console.error("StatusCheck error:", err);
      if (err.response) {
        if (err.response.status === 401) {
          setError("Unauthorized: Please login and try again.");
        } else if (err.response.data?.message) {
          setError(err.response.data.message);
        } else {
          setError(`Error ${err.response.status}: ${err.response.statusText}`);
        }
      } else {
        setError(err.message || "Network error");
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-lg mx-auto mt-10 bg-white p-6 rounded shadow">
      <h2 className="text-xl font-semibold mb-4">Check Transaction Status</h2>

      <form onSubmit={checkStatus} className="flex gap-2 mb-4">
        <input
          type="text"
          placeholder="Enter custom_order_id"
          value={orderId}
          onChange={(e) => setOrderId(e.target.value)}
          className="flex-1 border px-3 py-2 rounded"
        />
        <button
          type="submit"
          disabled={loading}
          className="bg-indigo-600 text-white px-4 py-2 rounded disabled:opacity-60"
        >
          {loading ? "Checking..." : "Check"}
        </button>
      </form>

      {error && <div className="bg-red-100 text-red-700 p-2 rounded mb-3">{error}</div>}

      {result && (
        <div className="bg-gray-50 border rounded p-4">
          <h3 className="font-medium mb-2">Result</h3>

          <div className="grid grid-cols-1 gap-2 text-sm">
            <div><strong>Status:</strong> {result.status || result.last_status || "N/A"}</div>
            <div><strong>Transaction Amount:</strong> {result.transaction_amount ?? "-"}</div>
            <div><strong>Order Amount:</strong> {result.order_amount ?? result.amount ?? "-"}</div>
            <div><strong>Gateway:</strong> {result.gateway ?? (result.raw_payload?.gateway) ?? "-"}</div>
            <div><strong>Collect ID:</strong> {result.collect_id ?? result.collectId ?? "-"}</div>
            <div><strong>Custom Order ID:</strong> {result.custom_order_id ?? result.customOrderId ?? orderId}</div>
            <div><strong>School ID:</strong> {result.school_id ?? "-"}</div>
            <div><strong>Inserted at:</strong> {result.createdAt ? new Date(result.createdAt).toLocaleString() : "-"}</div>
          </div>
        </div>
      )}
    </div>
  );
}
