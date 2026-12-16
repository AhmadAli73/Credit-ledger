/**
 * Customer Khata page showing customer header card, Add Udhaar / Add Payment /
 * WhatsApp Reminder buttons, and ledger entries table with running balance.
 */

import { useCallback, useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import api, { getApiErrorMessage } from "../api";
import ConfirmDialog from "../components/ConfirmDialog";
import EntryModal from "../components/EntryModal";
import { formatMoney, getInitials } from "../utils";

export default function CustomerKhata() {
  const { id } = useParams();
  const navigate = useNavigate();

  const [customer, setCustomer] = useState(null);
  const [entries, setEntries] = useState([]);
  const [risk, setRisk] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [entryModalOpen, setEntryModalOpen] = useState(false);
  const [entryModalType, setEntryModalType] = useState("udhaar");
  const [editingEntry, setEditingEntry] = useState(null);

  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const loadKhata = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const [custRes, entriesRes] = await Promise.all([
        api.get(`/customers/${id}`),
        api.get(`/customers/${id}/entries`),
      ]);
      setCustomer(custRes.data);
      setEntries(entriesRes.data);

      // Fetch optional AI risk label silently (non-blocking)
      api
        .post("/predict/risk", { customer_id: Number(id) })
        .then((riskRes) => setRisk(riskRes.data))
        .catch(() => setRisk(null));
    } catch (err) {
      setError(getApiErrorMessage(err, "Could not load customer khata."));
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    loadKhata();
  }, [loadKhata]);

  function openAddEntry(type) {
    setEditingEntry(null);
    setEntryModalType(type);
    setEntryModalOpen(true);
  }

  function openEditEntry(entry) {
    setEditingEntry(entry);
    setEntryModalType(entry.type);
    setEntryModalOpen(true);
  }

  async function handleConfirmDelete() {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await api.delete(`/entries/${deleteTarget.id}`);
      setDeleteTarget(null);
      window.dispatchEvent(new Event("ledger:refresh"));
      await loadKhata();
    } catch (err) {
      setError(err.response?.data?.detail || "Failed to delete entry.");
    } finally {
      setDeleting(false);
    }
  }

  if (loading) {
    return <div className="card">Loading customer khata...</div>;
  }

  if (error && !customer) {
    return (
      <div>
        <button type="button" className="btn btn-ghost" onClick={() => navigate("/customers")}>
          ← Back to Customers
        </button>
        <div className="alert-error" style={{ marginTop: "16px" }}>{error}</div>
      </div>
    );
  }

  async function handleSendWhatsApp() {
    if (!customer || customer.balance <= 0) return;
    setError("");
    try {
      const res = await api.post(`/reminders/${customer.id}/send`);
      window.open(res.data.whatsapp_link, "_blank", "noopener,noreferrer");
    } catch (err) {
      setError(getApiErrorMessage(err, "Failed to record WhatsApp reminder."));
    }
  }

  return (
    <div>
      <div className="page-header">
        <button type="button" className="btn btn-ghost" onClick={() => navigate("/customers")}>
          ← Back to Customers
        </button>
        <div style={{ display: "flex", gap: "8px", alignItems: "center" }}>
          {risk && (
            <span
              className={`pill pill-${
                risk.risk_label === "high"
                  ? "overdue"
                  : risk.risk_label === "medium"
                  ? "active"
                  : "clear"
              }`}
              title={risk.reason}
            >
              AI Risk: {risk.risk_label} ({Math.round(risk.risk_score * 100)}%)
            </span>
          )}
          <span className={`pill pill-${customer.status}`}>{customer.status}</span>
        </div>
      </div>

      {error && <div className="alert-error">{error}</div>}

      <div className="card khata-header-card">
        <div className="khata-info">
          <div className="avatar-circle avatar-lg">{getInitials(customer.name)}</div>
          <div>
            <h1 className="page-title">{customer.name}</h1>
            <div className="row-sub" style={{ marginTop: "4px" }}>
              {customer.phone}
              {customer.address ? ` · ${customer.address}` : ""}
            </div>
            <div className="row-sub" style={{ marginTop: "4px" }}>
              Last payment: {customer.last_payment_date || "No payments yet"}
            </div>
          </div>
        </div>

        <div className="khata-balance-box">
          <div className="stat-label">
            {customer.balance < 0 ? "Advance Balance" : "Current Balance"}
          </div>
          <div
            className="num khata-big-balance"
            style={{ color: customer.balance > 0 ? "var(--danger)" : "var(--primary)" }}
          >
            {customer.balance < 0
              ? `Advance Rs ${formatMoney(Math.abs(customer.balance))}`
              : `Rs ${formatMoney(customer.balance)}`}
          </div>
        </div>
      </div>

      <div className="khata-actions">
        <button type="button" className="btn btn-primary" onClick={() => openAddEntry("udhaar")}>
          + Add Udhaar
        </button>
        <button type="button" className="btn btn-amber" onClick={() => openAddEntry("payment")}>
          + Add Payment
        </button>
        {customer.balance > 0 && (
          <button type="button" className="btn btn-whatsapp" onClick={handleSendWhatsApp}>
            WhatsApp Reminder
          </button>
        )}
      </div>

      <div className="card" style={{ padding: 0 }}>
        {entries.length === 0 ? (
          <div className="empty-box">
            <p className="empty-text" style={{ marginBottom: "12px" }}>
              No entries in this khata yet. Record an udhaar or payment to get started.
            </p>
            <button type="button" className="btn btn-primary btn-sm" onClick={() => openAddEntry("udhaar")}>
              + Add Udhaar
            </button>
          </div>
        ) : (
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Date</th>
                  <th>Description</th>
                  <th>Udhaar</th>
                  <th>Payment</th>
                  <th>Running Balance</th>
                  <th style={{ textAlign: "right" }}>Actions</th>
                </tr>
              </thead>
              <tbody>
                {entries.map((entry) => (
                  <tr key={entry.id}>
                    <td className="num">{entry.entry_date}</td>
                    <td>{entry.description || "—"}</td>
                    <td className="num" style={{ color: "var(--danger)", fontWeight: 600 }}>
                      {entry.type === "udhaar" ? `Rs ${formatMoney(entry.amount)}` : "—"}
                    </td>
                    <td className="num" style={{ color: "var(--primary)", fontWeight: 600 }}>
                      {entry.type === "payment" ? `Rs ${formatMoney(entry.amount)}` : "—"}
                    </td>
                    <td
                      className="num"
                      style={{
                        fontWeight: 700,
                        color: entry.running_balance < 0 ? "var(--primary)" : "var(--text)",
                      }}
                    >
                      {entry.running_balance < 0
                        ? `Advance Rs ${formatMoney(Math.abs(entry.running_balance))}`
                        : `Rs ${formatMoney(entry.running_balance)}`}
                    </td>
                    <td style={{ textAlign: "right" }}>
                      <div className="row-actions">
                        <button
                          type="button"
                          className="btn btn-sm btn-ghost"
                          aria-label={`Edit entry ${entry.id}`}
                          onClick={() => openEditEntry(entry)}
                        >
                          Edit
                        </button>
                        <button
                          type="button"
                          className="btn btn-sm btn-danger"
                          aria-label={`Delete entry ${entry.id}`}
                          onClick={() => setDeleteTarget(entry)}
                        >
                          Delete
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <EntryModal
        isOpen={entryModalOpen}
        customerId={customer.id}
        entry={editingEntry}
        initialType={entryModalType}
        onClose={() => setEntryModalOpen(false)}
        onSaved={loadKhata}
      />

      <ConfirmDialog
        isOpen={Boolean(deleteTarget)}
        title="Delete Entry"
        message={`Delete this ${deleteTarget?.type} entry of Rs ${formatMoney(deleteTarget?.amount)}?`}
        loading={deleting}
        onConfirm={handleConfirmDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}
