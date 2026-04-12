"use client";

import { useState, useEffect, useMemo } from "react";
import { useRouter } from "next/navigation";
import Navbar from "../../../components/Navbar";
import TabBar from "../../../components/TabBar";
import StatCard from "../../../components/StatCard";
import DataTable from "../../../components/DataTable";
import { LoadingSpinner, ErrorState } from "../../../components/LoadingState";
import useApi from "../../../lib/useApi";
import { getUser, propertyAPI, bookingAPI, maintenanceAPI, noticeAPI, paymentAPI } from "../../../lib/api";

const TABS = [
  { key: "overview", label: "Overview" },
  { key: "properties", label: "My Properties" },
  { key: "bookings", label: "Bookings" },
  { key: "payments", label: "Payments" },
  { key: "maintenance", label: "Maintenance" },
  { key: "notices", label: "Notices" },
];

const STATUS_STYLES = {
  paid: { background: "#d1fae5", color: "#065f46", label: "Paid" },
  pending: { background: "#fef3c7", color: "#92400e", label: "Pending" },
  failed: { background: "#fee2e2", color: "#991b1b", label: "Failed" },
  refunded: { background: "#ede9fe", color: "#5b21b6", label: "Refunded" },
};

function StatusBadge({ status }) {
  const s = STATUS_STYLES[status] ?? { background: "#f3f4f6", color: "#374151", label: status };
  return (
    <span style={{
      display: "inline-block",
      padding: "0.2rem 0.65rem",
      borderRadius: "9999px",
      fontSize: "0.75rem",
      fontWeight: "600",
      background: s.background,
      color: s.color,
    }}>
      {s.label}
    </span>
  );
}

const fmtDate = (d) => d ? new Date(d).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" }) : "—";
const fmtMoney = (n) => n != null ? `BDT ${Number(n).toLocaleString()}` : "—";

export default function OwnerDashboard() {
  const router = useRouter();
  const [user, setUser] = useState(null);
  const [active, setActive] = useState("overview");

  useEffect(() => {
    const u = getUser();
    if (!u) { router.push("/login"); return; }
    if (u.role !== "owner") { router.push("/login"); return; }
    setUser(u);
  }, [router]);

  const properties = useApi(propertyAPI.getMy);
  const bookings = useApi(bookingAPI.getReceived);
  const maintenance = useApi(maintenanceAPI.getProperty);
  const notices = useApi(noticeAPI.getMy);
  const payments = useApi(paymentAPI.getProperty);

  const currentMonth = useMemo(() => {
    const now = new Date();
    return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}`;
  }, []);

  const [selectedMonth, setSelectedMonth] = useState("");

  // Build unique month list for filter dropdown
  const availableMonths = useMemo(() => {
    const months = (payments.data?.payments ?? []).map((p) => p.month).filter(Boolean);
    return [...new Set(months)].sort().reverse();
  }, [payments.data]);

  const filteredPayments = useMemo(() => {
    const all = payments.data?.payments ?? [];
    if (!selectedMonth) return all;
    return all.filter((p) => p.month === selectedMonth);
  }, [payments.data, selectedMonth]);

  const collectedThisMonth = useMemo(() =>
    (payments.data?.payments ?? []).filter(
      (p) => p.paymentStatus === "paid" && p.month === currentMonth
    ).length
    , [payments.data, currentMonth]);

  if (!user) return null;

  const totalRooms = properties.data?.properties?.reduce((s, p) => s + (p.rooms?.length ?? 0), 0) ?? 0;
  const availableRooms = properties.data?.properties?.reduce((s, p) => s + (p.rooms?.filter(r => r.status === "available").length ?? 0), 0) ?? 0;
  const pendingBookings = bookings.data?.bookings?.filter(b => b.status === "pending").length ?? 0;
  const openMaintenance = maintenance.data?.requests?.filter(r => r.status !== "resolved").length ?? 0;

  return (
    <div style={{ minHeight: "100vh", background: "var(--color-neutral-50)" }}>
      <Navbar />
      <TabBar tabs={TABS} active={active} onChange={setActive} />

      <div style={{ maxWidth: "1200px", margin: "0 auto", padding: "2rem 1.5rem" }}>

        {/* ── Overview ───────────────────────────────────── */}
        {active === "overview" && (
          <div>
            <h2 style={{ marginBottom: "0.25rem" }}>Owner Dashboard</h2>
            <p style={{ color: "var(--color-neutral-500)", marginBottom: "2rem", fontSize: "0.9375rem" }}>
              Manage your properties, tenants, and bookings.
            </p>

            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(180px, 1fr))", gap: "1rem", marginBottom: "2rem" }}>
              <StatCard label="Total properties" value={properties.data?.count ?? "—"} sub={`${totalRooms} rooms total`} accent="primary" />
              <StatCard label="Available rooms" value={availableRooms} sub="across all properties" accent="success" />
              <StatCard label="Rents collected" value={collectedThisMonth} sub="paid this month" accent="success" />
              <StatCard label="Pending bookings" value={pendingBookings} sub="awaiting your response" accent="warning" />
              <StatCard label="Open maintenance" value={openMaintenance} sub="unresolved requests" accent="error" />
            </div>

            {/* Pending bookings preview */}
            <div className="card" style={{ marginBottom: "1.5rem" }}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "1rem" }}>
                <h4>Pending booking requests</h4>
                <button className="btn btn-ghost btn-sm" onClick={() => setActive("bookings")}>View all</button>
              </div>
              {bookings.loading ? <LoadingSpinner /> : bookings.error ? <ErrorState message={bookings.error} /> : (
                <DataTable
                  headers={["Tenant", "Property", "Room", "Compatibility", "Requested"]}
                  emptyMessage="No pending booking requests."
                  rows={(bookings.data?.bookings ?? []).filter(b => b.status === "pending").slice(0, 5).map(b => [
                    b.tenantId?.name ?? "—",
                    b.propertyId?.title ?? "—",
                    b.roomId?.label ?? "—",
                    b.compatibilityScore != null ? `${b.compatibilityScore}%` : "—",
                    fmtDate(b.createdAt),
                  ])}
                />
              )}
            </div>

            {/* Open maintenance preview */}
            <div className="card">
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "1rem" }}>
                <h4>Open maintenance requests</h4>
                <button className="btn btn-ghost btn-sm" onClick={() => setActive("maintenance")}>View all</button>
              </div>
              {maintenance.loading ? <LoadingSpinner /> : maintenance.error ? <ErrorState message={maintenance.error} /> : (
                <DataTable
                  headers={["Title", "Category", "Property", "Room", "Status"]}
                  emptyMessage="No open maintenance requests."
                  rows={(maintenance.data?.requests ?? []).filter(r => r.status !== "resolved").slice(0, 5).map(r => [
                    r.title,
                    r.category,
                    r.propertyId?.title ?? "—",
                    r.roomId?.label ?? "—",
                    r.status,
                  ])}
                />
              )}
            </div>
          </div>
        )}

        {/* ── My Properties ──────────────────────────────── */}
        {active === "properties" && (
          <div>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "1.5rem" }}>
              <h3>My properties</h3>
              <button className="btn btn-primary btn-sm">+ Add property</button>
            </div>
            {properties.loading ? <LoadingSpinner /> : properties.error ? <ErrorState message={properties.error} /> :
              properties.data?.properties?.length === 0 ? (
                <div className="card" style={{ textAlign: "center", padding: "3rem" }}>
                  <p style={{ color: "var(--color-neutral-500)", marginBottom: "1rem" }}>You have not listed any properties yet.</p>
                  <button className="btn btn-primary">+ Add your first property</button>
                </div>
              ) : (
                <div style={{ display: "flex", flexDirection: "column", gap: "1rem" }}>
                  {(properties.data?.properties ?? []).map((p) => {
                    const avail = p.rooms?.filter(r => r.status === "available").length ?? 0;
                    return (
                      <div key={p._id} className="card" style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: "1rem" }}>
                        <div>
                          <p style={{ fontWeight: "600", fontSize: "1rem", marginBottom: "0.25rem" }}>{p.title}</p>
                          <p style={{ fontSize: "0.875rem", color: "var(--color-neutral-500)" }}>
                            {p.city} · {p.rooms?.length ?? 0} rooms · {fmtMoney(p.rentRange?.min)}–{fmtMoney(p.rentRange?.max)}/mo
                          </p>
                        </div>
                        <div style={{ display: "flex", alignItems: "center", gap: "1rem" }}>
                          <span style={{ fontSize: "0.875rem", color: "var(--color-neutral-600)" }}>
                            {avail}/{p.rooms?.length ?? 0} available
                          </span>
                          <button className="btn btn-secondary btn-sm">Manage</button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )
            }
          </div>
        )}

        {/* ── Bookings ───────────────────────────────────── */}
        {active === "bookings" && (
          <div>
            <h3 style={{ marginBottom: "1.5rem" }}>All booking requests</h3>
            <div className="card">
              {bookings.loading ? <LoadingSpinner /> : bookings.error ? <ErrorState message={bookings.error} /> : (
                <DataTable
                  headers={["Tenant", "Property", "Room", "Rent", "Compatibility", "Status", "Date"]}
                  emptyMessage="No booking requests received yet."
                  rows={(bookings.data?.bookings ?? []).map(b => [
                    b.tenantId?.name ?? "—",
                    b.propertyId?.title ?? "—",
                    b.roomId?.label ?? "—",
                    fmtMoney(b.roomId?.rent),
                    b.compatibilityScore != null ? `${b.compatibilityScore}%` : "—",
                    b.status,
                    fmtDate(b.createdAt),
                  ])}
                />
              )}
            </div>
          </div>
        )}

        {/* ── Payments ───────────────────────────────────── */}
        {active === "payments" && (
          <div>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "1.5rem", flexWrap: "wrap", gap: "1rem" }}>
              <h3>Tenant Payment Status</h3>
              <select
                value={selectedMonth}
                onChange={(e) => setSelectedMonth(e.target.value)}
                style={{
                  padding: "0.45rem 0.85rem",
                  border: "1px solid var(--color-neutral-200)",
                  borderRadius: "var(--radius-md)",
                  fontSize: "0.875rem",
                  background: "white",
                  cursor: "pointer",
                }}
              >
                <option value="">All months</option>
                {availableMonths.map((m) => (
                  <option key={m} value={m}>{m}</option>
                ))}
              </select>
            </div>

            {/* Summary cards for current month */}
            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(160px, 1fr))", gap: "1rem", marginBottom: "1.5rem" }}>
              <StatCard
                label="Paid this month"
                value={(payments.data?.payments ?? []).filter(p => p.paymentStatus === "paid" && p.month === currentMonth).length}
                sub={currentMonth}
                accent="success"
              />
              <StatCard
                label="Pending this month"
                value={(payments.data?.payments ?? []).filter(p => p.paymentStatus === "pending" && p.month === currentMonth).length}
                sub={currentMonth}
                accent="warning"
              />
              <StatCard
                label="Failed / unpaid"
                value={(payments.data?.payments ?? []).filter(p => p.paymentStatus === "failed" && p.month === currentMonth).length}
                sub={currentMonth}
                accent="error"
              />
            </div>

            <div className="card">
              {payments.loading ? <LoadingSpinner /> : payments.error ? <ErrorState message={payments.error} /> : (
                filteredPayments.length === 0 ? (
                  <p style={{ color: "var(--color-neutral-500)", textAlign: "center", padding: "2rem" }}>
                    No payment records found{selectedMonth ? ` for ${selectedMonth}` : "."}
                  </p>
                ) : (
                  <div style={{ overflowX: "auto" }}>
                    <table style={{ width: "100%", borderCollapse: "collapse", fontSize: "0.875rem" }}>
                      <thead>
                        <tr style={{ borderBottom: "2px solid var(--color-neutral-200)" }}>
                          {["Tenant", "Property", "Room", "Month", "Amount", "Status", "Paid On"].map((h) => (
                            <th key={h} style={{ textAlign: "left", padding: "0.6rem 0.75rem", color: "var(--color-neutral-500)", fontWeight: "600", whiteSpace: "nowrap" }}>{h}</th>
                          ))}
                        </tr>
                      </thead>
                      <tbody>
                        {filteredPayments.map((p) => (
                          <tr key={p._id} style={{ borderBottom: "1px solid var(--color-neutral-100)" }}>
                            <td style={{ padding: "0.65rem 0.75rem" }}>{p.tenantId?.name ?? "—"}</td>
                            <td style={{ padding: "0.65rem 0.75rem" }}>{p.propertyId?.title ?? "—"}</td>
                            <td style={{ padding: "0.65rem 0.75rem" }}>{p.roomId?.label ?? "—"}</td>
                            <td style={{ padding: "0.65rem 0.75rem" }}>{p.month ?? "—"}</td>
                            <td style={{ padding: "0.65rem 0.75rem" }}>{fmtMoney(p.amount)}</td>
                            <td style={{ padding: "0.65rem 0.75rem" }}><StatusBadge status={p.paymentStatus} /></td>
                            <td style={{ padding: "0.65rem 0.75rem" }}>{fmtDate(p.paidAt)}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )
              )}
            </div>
          </div>
        )}

        {/* ── Maintenance ────────────────────────────────── */}
        {active === "maintenance" && (
          <div>
            <h3 style={{ marginBottom: "1.5rem" }}>Maintenance requests</h3>
            <div className="card">
              {maintenance.loading ? <LoadingSpinner /> : maintenance.error ? <ErrorState message={maintenance.error} /> : (
                <DataTable
                  headers={["Title", "Category", "Property", "Room", "Submitted by", "Status", "Date"]}
                  emptyMessage="No maintenance requests for your properties yet."
                  rows={(maintenance.data?.requests ?? []).map(r => [
                    r.title,
                    r.category,
                    r.propertyId?.title ?? "—",
                    r.roomId?.label ?? "—",
                    r.createdBy?.name ?? "—",
                    r.status,
                    fmtDate(r.createdAt),
                  ])}
                />
              )}
            </div>
          </div>
        )}

        {/* ── Notices ────────────────────────────────────── */}
        {active === "notices" && (
          <div>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "1.5rem" }}>
              <h3>Notices</h3>
              <button className="btn btn-primary btn-sm">+ Post notice</button>
            </div>
            {notices.loading ? <LoadingSpinner /> : notices.error ? <ErrorState message={notices.error} /> :
              notices.data?.notices?.length === 0 ? (
                <div className="card" style={{ textAlign: "center", padding: "3rem" }}>
                  <p style={{ color: "var(--color-neutral-500)" }}>No notices posted yet.</p>
                </div>
              ) : (
                <div style={{ display: "flex", flexDirection: "column", gap: "1rem" }}>
                  {(notices.data?.notices ?? []).map((n) => (
                    <div key={n._id} className="card">
                      <div style={{ display: "flex", justifyContent: "space-between", flexWrap: "wrap", gap: "0.5rem", marginBottom: "0.5rem" }}>
                        <p style={{ fontWeight: "600" }}>{n.title}</p>
                        <span style={{ fontSize: "0.75rem", color: "var(--color-neutral-400)" }}>{fmtDate(n.createdAt)}</span>
                      </div>
                      <p style={{ fontSize: "0.8125rem", color: "var(--color-neutral-500)", marginBottom: "0.5rem" }}>{n.propertyId?.title ?? "—"}</p>
                      <p style={{ fontSize: "0.875rem", color: "var(--color-neutral-700)" }}>{n.message}</p>
                    </div>
                  ))}
                </div>
              )
            }
          </div>
        )}

      </div>
    </div>
  );
}
