"use client";
import { useState, useEffect } from "react";
import axios from "axios";
 
const API_HOST = (process.env.NEXT_PUBLIC_API_URL || "http://localhost:1494").replace(/\/api\/?$/, "");
const scoreColor = (score) => {
  if (score >= 80) return "#10b981";
  if (score >= 60) return "#f59e0b";
  return "#6b7280";
};
 
export default function MatchingPage() {
  const [matches, setMatches] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
 
  const token = typeof window !== "undefined" ? localStorage.getItem("token") : null;
  const headers = { Authorization: `Bearer ${token}` };
 
  const fetchMatches = async () => {
    if (!token) {
      window.location.href = "/login";
      return;
    }
    setLoading(true);
    setError("");
    try {
      const res = await axios.get(`${API_HOST}/api/compatibility/students/matches`, { headers });
      setMatches(res.data.matches || []);
    } catch (err) {
      if (err.response?.status === 400) {
        setError("Please complete your lifestyle preferences in your profile first.");
      } else {
        setError("Could not load matches. Please try again.");
      }
    }
    setLoading(false);
  };
 
  useEffect(() => { fetchMatches(); }, []);
 
  return (
    <div style={{ padding: "24px", maxWidth: "860px", margin: "0 auto", fontFamily: "sans-serif" }}>
      <h2 style={{ fontSize: "24px", fontWeight: "bold", marginBottom: "6px" }}>🤝 Roommate Matching</h2>
      <p style={{ color: "#6b7280", marginBottom: "24px" }}>
        Students matched based on your lifestyle preferences.
      </p>
 
      {loading && <p style={{ color: "#9ca3af" }}>Finding your matches...</p>}
 
      {error && (
        <div style={{ background: "#fef2f2", border: "1px solid #fca5a5", padding: "16px", borderRadius: "10px", color: "#991b1b", marginBottom: "20px" }}>
          ⚠️ {error}
          {error.includes("preferences") && (
            <a href="/profile" style={{ display: "block", marginTop: "10px", color: "#4f46e5", fontWeight: "600" }}>
              → Go to Profile to set preferences
            </a>
          )}
        </div>
      )}
 
      {!loading && !error && matches.length === 0 && (
        <div style={{ textAlign: "center", padding: "48px", color: "#9ca3af", background: "#f9fafb", borderRadius: "12px" }}>
          <p style={{ fontSize: "40px", margin: "0 0 10px" }}>🔍</p>
          <p style={{ fontSize: "16px" }}>No matches found yet.</p>
          <p style={{ fontSize: "14px" }}>More students will appear as they complete their profiles.</p>
        </div>
      )}
 
      {matches.map((m) => (
        <div key={m.id} style={{ background: "#fff", border: "1px solid #e5e7eb", borderRadius: "12px", padding: "20px", marginBottom: "16px" }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start" }}>
 
            {/* Student Info */}
            <div style={{ flex: 1 }}>
              <div style={{ display: "flex", alignItems: "center", gap: "12px", marginBottom: "10px" }}>
                <div style={{ width: "44px", height: "44px", borderRadius: "50%", background: "#4f46e5", display: "flex", alignItems: "center", justifyContent: "center", color: "#fff", fontWeight: "bold", fontSize: "18px" }}>
                  {m.name?.[0]?.toUpperCase()}
                </div>
                <div>
                  <h3 style={{ margin: 0, fontSize: "17px" }}>{m.name}</h3>
                  <p style={{ margin: 0, fontSize: "13px", color: "#6b7280" }}>
                    {m.gender && `${m.gender}`}{m.university && ` · ${m.university}`}
                  </p>
                </div>
              </div>
 
              {/* Breakdown tags */}
              <div style={{ display: "flex", flexWrap: "wrap", gap: "6px", marginBottom: "12px" }}>
                {m.breakdown?.filter(b => b.match === "full").map((b, i) => (
                  <span key={i} style={{ background: "#d1fae5", color: "#065f46", padding: "3px 10px", borderRadius: "20px", fontSize: "12px" }}>
                    ✓ {b.label}
                  </span>
                ))}
                {m.breakdown?.filter(b => b.match === "partial").map((b, i) => (
                  <span key={i} style={{ background: "#fef3c7", color: "#92400e", padding: "3px 10px", borderRadius: "20px", fontSize: "12px" }}>
                    ~ {b.label}
                  </span>
                ))}
                {m.breakdown?.filter(b => b.match === "none").map((b, i) => (
                  <span key={i} style={{ background: "#fee2e2", color: "#991b1b", padding: "3px 10px", borderRadius: "20px", fontSize: "12px" }}>
                    ✗ {b.label}
                  </span>
                ))}
              </div>
 
              {/* Message button */}
              <a href={`/messages?userId=${m.id}`} style={{ display: "inline-block", background: "#4f46e5", color: "#fff", padding: "8px 18px", borderRadius: "8px", textDecoration: "none", fontSize: "14px" }}>
                💬 Send Message
              </a>
            </div>
 
            {/* Score */}
            <div style={{ textAlign: "center", minWidth: "90px", marginLeft: "16px" }}>
              <div style={{ fontSize: "30px", fontWeight: "bold", color: scoreColor(m.score) }}>
                {m.score}%
              </div>
              <div style={{ fontSize: "12px", color: "#9ca3af", marginBottom: "6px" }}>Match</div>
              <div style={{ width: "70px", height: "8px", background: "#e5e7eb", borderRadius: "4px" }}>
                <div style={{ width: `${m.score}%`, height: "100%", background: scoreColor(m.score), borderRadius: "4px", transition: "width 0.5s" }} />
              </div>
            </div>
 
          </div>
        </div>
      ))}
    </div>
  );
}