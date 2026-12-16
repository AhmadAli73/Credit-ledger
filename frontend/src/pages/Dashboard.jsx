/**
 * Dashboard page showing 4 stat cards, Recent Entries, Overdue Customers,
 * and a customer-picker + EntryModal flow for "+ Add Entry".
 */

import { useCallback, useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import api, { getApiErrorMessage } from "../api";
import EntryModal from "../components/EntryModal";
import { formatMoney, getInitials } from "../utils";

export default function Dashboard() {
  const navigate = useNavigate();
  const [stats, setStats] = useState(null);
  const [overdue, setOverdue] = useState([]);
  const [customers, setCustomers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  // T-19: Customer picker modal -> EntryModal flow
  const [pickerOpen, setPickerOpen] = useState(false);
  const [pickerSearch, setPickerSearch] = useState("");
  const [selectedCustomerId, setSelectedCustomerId] = useState(null);
  const [entryModalOpen, setEntryModalOpen] = useState(false);
  const pickerInputRef = useRef(null);

  const todayLabel = new Date().toLocaleDateString("en-PK", {
    weekday: "long",
    year: "numeric",
    month: "short",
    day: "numeric",
  });

  const loadDashboard = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const [statsRes, overdueRes, custRes] = await Promise.all([
        api.get("/dashboard/stats"),
        api.get("/reminders/overdue"),
        api.get("/customers"),
      ]);
      setStats(statsRes.data);
      setOverdue(overdueRes.data);
      setCustomers(custRes.data);
    } catch (err) {
      setError(getApiErrorMessage(err, "Failed to load dashboard data."));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadDashboard();
  }, [loadDashboard]);

  useEffect(() => {
    if (!pickerOpen) return;
    setPickerSearch("");
    setTimeout(() => pickerInputRef.current?.focus(), 0);
    function onKeyDown(e) {
      if (e.key === "Escape") setPickerOpen(false);
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [pickerOpen]);

  async function handleSendWhatsApp(customerId) {
    setError("");
    try {
      const res = await api.post(`/reminders/${customerId}/send`);
      window.open(res.data.whatsapp_link, "_blank", "noopener,noreferrer");
    } catch (err) {
      setError(getApiErrorMessage(err, "Failed to send WhatsApp reminder."));
    }
  }

  function handlePickCustomer(customerId) {
    setPickerOpen(false);
    setSelectedCustomerId(customerId);
    setEntryModalOpen(true);
  }

  const filteredPickerCustomers = customers.filter((c) => {
    const q = pickerSearch.trim().toLowerCase();
    if (!q) return true;
    return c.name.toLowerCase().includes(q) || c.phone.toLowerCase().includes(q);
  });

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Dashboard</h1>
          <p className="page-subtitle">{todayLabel}</p>
        </div>
        <button type="button" className="btn btn-primary" onClick={() => setPickerOpen(true)}>
          + Add Entry
        </button>
      </div>

      {error && <div className="alert-error">{error}</div>}

      {loading ? (
        <div className="card loading-box">Loading dashboard...</div>
      ) : error ? null : (
        <>
          <div className="stats-grid">
            <div className="stat-card">
              <div className="stat-label">Total Outstanding Udhaar</div>
              <div className="stat-value" style={{ color: "var(--danger)" }}>
                Rs {formatMoney(stats?.total_outstanding)}
              </div>
            </div>
            <div className="stat-card">
              <div className="stat-label">Aaj ka Udhaar</div>
              <div className="stat-value">Rs {formatMoney(stats?.today_udhaar)}</div>
            </div>
            <div className="stat-card">
              <div className="stat-label">Aaj ki Payment</div>
              <div className="stat-value" style={{ color: "var(--primary)" }}>
                Rs {formatMoney(stats?.today_payment)}
              </div>
            </div>
            <div className="stat-card">
              <div className="stat-label">Overdue Customers</div>
              <div className="stat-value" style={{ color: "var(--danger)" }}>
                {stats?.overdue_count ?? 0}
              </div>
            </div>
          </div>

          <div className="dashboard-grid">
            <div className="card">
              <h2 className="section-title">Recent Entries</h2>
              {!stats?.recent_entries?.length ? (
                <p className="empty-text">No ledger entries recorded yet.</p>
              ) : (
                <div className="list-stack">
                  {stats.recent_entries.map((entry) => {
                    const isUdhaar = entry.type === "udhaar";
                    return (
                      <div
                        key={entry.id}
                        className="list-row clickable"
                        tabIndex={0}
                        role="button"
                        aria-label={`Open khata for ${entry.customer_name}`}
                        onClick={() => navigate(`/customers/${entry.customer_id}`)}
                        onKeyDown={(e) => {
                          if (e.key === "Enter" || e.key === " ") {
                            e.preventDefault();
                            navigate(`/customers/${entry.customer_id}`);
                          }
                        }}
                      >
                        <div className="row-left">
                          <div className="avatar-circle">{getInitials(entry.customer_name)}</div>
                          <div>
                            <div className="row-title">{entry.customer_name}</div>
                            <div className="row-sub">
                              {entry.description || (isUdhaar ? "Udhaar" : "Payment")} · {entry.entry_date}
                            </div>
                          </div>
                        </div>
                        <div
                          className="num row-amount"
                          style={{ color: isUdhaar ? "var(--danger)" : "var(--primary)" }}
                        >
                          {isUdhaar ? "+" : "-"} Rs {formatMoney(entry.amount)}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            <div className="card">
              <h2 className="section-title">Overdue Customers</h2>
              {overdue.length === 0 ? (
                <p className="empty-text">No overdue customers right now.</p>
              ) : (
                <div className="list-stack">
                  {overdue.map((item) => (
                    <div key={item.customer_id} className="list-row">
                      <div>
                        <div className="row-title">{item.name}</div>
                        <div className="row-sub">
                          <span className="num" style={{ color: "var(--danger)", fontWeight: 600 }}>
                            Rs {formatMoney(item.balance)}
                          </span>
                          {" · "}
                          {item.last_payment_date
                            ? `Last payment ${item.days_overdue + 30} days ago · ${item.days_overdue} days overdue`
                            : `First udhaar ${item.days_overdue + 30} days ago · ${item.days_overdue} days overdue`}
                        </div>
                      </div>
                      <button
                        type="button"
                        className="btn btn-sm btn-whatsapp"
                        aria-label={`Send WhatsApp reminder to ${item.name}`}
                        onClick={() => handleSendWhatsApp(item.customer_id)}
                      >
                        WhatsApp
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </>
      )}

      {pickerOpen && (
        <div className="modal-backdrop" onClick={() => setPickerOpen(false)}>
          <div className="modal-card" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2 style={{ fontSize: "17px", fontWeight: 700 }}>Select Customer</h2>
            </div>
            <div className="form-group">
              <input
                ref={pickerInputRef}
                type="text"
                className="form-input"
                placeholder="Search customer by name or phone..."
                aria-label="Search customer to add entry"
                value={pickerSearch}
                onChange={(e) => setPickerSearch(e.target.value)}
              />
            </div>
            <div className="list-stack" style={{ maxHeight: "260px", overflowY: "auto" }}>
              {filteredPickerCustomers.length === 0 ? (
                <p className="empty-text">No matching customers found.</p>
              ) : (
                filteredPickerCustomers.map((c) => (
                  <button
                    key={c.id}
                    type="button"
                    className="list-row clickable"
                    style={{ width: "100%", background: "var(--surface)", textAlign: "left" }}
                    onClick={() => handlePickCustomer(c.id)}
                  >
                    <div>
                      <div className="row-title">{c.name}</div>
                      <div className="row-sub">{c.phone}</div>
                    </div>
                    <span className="num" style={{ fontWeight: 700, fontSize: "13px" }}>
                      Rs {formatMoney(c.balance)}
                    </span>
                  </button>
                ))
              )}
            </div>
            <div className="modal-actions">
              <button type="button" className="btn btn-ghost" onClick={() => setPickerOpen(false)}>
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}

      <EntryModal
        isOpen={entryModalOpen}
        customerId={selectedCustomerId}
        entry={null}
        initialType="udhaar"
        onClose={() => setEntryModalOpen(false)}
        onSaved={loadDashboard}
      />
    </div>
  );
}
