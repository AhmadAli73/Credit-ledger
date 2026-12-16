/**
 * Reminders page listing overdue customers (> 30 days) with ready Roman Urdu
 * WhatsApp messages, one-click wa.me launch, and a 7-day "Reminder Sent" cooldown.
 */

import { useEffect, useState } from "react";
import api, { getApiErrorMessage } from "../api";
import { formatMoney, getInitials } from "../utils";

const SEVEN_DAYS_MS = 7 * 24 * 60 * 60 * 1000;

function isWithinSevenDays(dateString) {
  if (!dateString) return false;
  const sentTime = new Date(dateString).getTime();
  if (Number.isNaN(sentTime)) return false;
  return Date.now() - sentTime < SEVEN_DAYS_MS;
}

export default function Reminders() {
  const [overdueList, setOverdueList] = useState([]);
  const [history, setHistory] = useState([]);
  // Map of customer_id -> most recent sent_at ISO string
  const [lastSentMap, setLastSentMap] = useState({});
  const [sendingId, setSendingId] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    async function loadReminders() {
      setLoading(true);
      setError("");
      try {
        const [overdueRes, historyRes] = await Promise.all([
          api.get("/reminders/overdue"),
          api.get("/reminders"),
        ]);
        if (active) {
          setOverdueList(overdueRes.data);
          setHistory(historyRes.data);
          const sentMap = {};
          for (const item of historyRes.data) {
            if (item.status === "sent" && !(item.customer_id in sentMap)) {
              sentMap[item.customer_id] = item.sent_at || item.created_at;
            }
          }
          setLastSentMap(sentMap);
        }
      } catch (err) {
        if (active) {
          setError(getApiErrorMessage(err, "Failed to load overdue reminders."));
        }
      } finally {
        if (active) setLoading(false);
      }
    }
    loadReminders();
    return () => {
      active = false;
    };
  }, []);

  async function handleSendReminder(item) {
    setSendingId(item.customer_id);
    setError("");
    try {
      const res = await api.post(`/reminders/${item.customer_id}/send`);
      window.open(res.data.whatsapp_link, "_blank", "noopener,noreferrer");
      setHistory((prev) => [res.data, ...prev]);
      setLastSentMap((prev) => ({
        ...prev,
        [item.customer_id]: res.data.sent_at || new Date().toISOString(),
      }));
    } catch (err) {
      setError(getApiErrorMessage(err, "Could not mark reminder as sent."));
    } finally {
      setSendingId(null);
    }
  }

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Overdue Reminders</h1>
          <p className="page-subtitle">
            Customers with udhaar older than 30 days since last payment (or first udhaar)
          </p>
        </div>
      </div>

      {error && <div className="alert-error">{error}</div>}

      {loading ? (
        <div className="card loading-box">Loading overdue customers...</div>
      ) : overdueList.length === 0 ? (
        <div className="card" style={{ textAlign: "center", padding: "32px 20px" }}>
          <div style={{ fontSize: "16px", fontWeight: 700, marginBottom: "6px" }}>
            Koi overdue customer nahi hai
          </div>
          <p className="empty-text">
            All customer accounts are within the 30-day window or already clear.
          </p>
        </div>
      ) : (
        <div className="reminder-grid">
          {overdueList.map((item) => {
            const lastSent = lastSentMap[item.customer_id];
            const recentlySent = isWithinSevenDays(lastSent);
            const isSending = sendingId === item.customer_id;
            const lastSentDateLabel = lastSent ? String(lastSent).slice(0, 10) : null;

            return (
              <div key={item.customer_id} className="card reminder-card">
                <div className="reminder-top">
                  <div className="row-left">
                    <div className="avatar-circle">{getInitials(item.name)}</div>
                    <div>
                      <div className="row-title" style={{ fontSize: "15px" }}>{item.name}</div>
                      <div className="row-sub">
                        {item.phone} · Last payment: {item.last_payment_date || "Never paid"}
                      </div>
                    </div>
                  </div>
                  <div style={{ textAlign: "right" }}>
                    <div className="num" style={{ color: "var(--danger)", fontWeight: 800, fontSize: "18px" }}>
                      Rs {formatMoney(item.balance)}
                    </div>
                    <span className="pill pill-overdue" style={{ marginTop: "4px" }}>
                      {item.last_payment_date
                        ? `Last payment ${item.days_overdue + 30} days ago · ${item.days_overdue} days overdue`
                        : `First udhaar ${item.days_overdue + 30} days ago · ${item.days_overdue} days overdue`}
                    </span>
                  </div>
                </div>

                <div className="message-preview">{item.message}</div>

                <div className="reminder-actions" style={{ alignItems: "center", gap: "10px" }}>
                  {lastSentDateLabel && !recentlySent && (
                    <span className="row-sub">Last sent on {lastSentDateLabel}</span>
                  )}
                  {recentlySent ? (
                    <button type="button" className="btn btn-sent" disabled>
                      Reminder Sent
                    </button>
                  ) : (
                    <button
                      type="button"
                      className="btn btn-whatsapp"
                      disabled={isSending}
                      onClick={() => handleSendReminder(item)}
                    >
                      {isSending ? "Sending..." : "WhatsApp Reminder"}
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {!loading && (
        <div className="card" style={{ marginTop: "24px" }}>
          <h2 className="section-title">Reminder History</h2>
          {history.length === 0 ? (
            <p className="empty-text">No reminders sent yet.</p>
          ) : (
            <div className="table-wrap">
              <table>
                <thead>
                  <tr>
                    <th>Customer</th>
                    <th>Message</th>
                    <th>Sent At</th>
                    <th>Status</th>
                  </tr>
                </thead>
                <tbody>
                  {history.map((h) => (
                    <tr key={h.id}>
                      <td style={{ fontWeight: 600 }}>{h.customer_name}</td>
                      <td style={{ maxWidth: "420px" }}>{h.message}</td>
                      <td className="num">
                        {h.sent_at ? new Date(h.sent_at).toLocaleString("en-PK") : "—"}
                      </td>
                      <td>
                        <span className="pill pill-clear">{h.status}</span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
