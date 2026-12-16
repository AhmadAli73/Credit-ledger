/**
 * Modal for adding or editing a ledger entry (Udhaar or Payment).
 * Validates amount > 0 and entry_date <= today.
 */

import { useEffect, useRef, useState } from "react";
import api, { getApiErrorMessage } from "../api";

function getTodayISO() {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, "0");
  const d = String(now.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

export default function EntryModal({
  isOpen,
  customerId,
  entry,
  initialType = "udhaar",
  onClose,
  onSaved,
}) {
  const [type, setType] = useState("udhaar");
  const [amount, setAmount] = useState("");
  const [description, setDescription] = useState("");
  const [entryDate, setEntryDate] = useState(getTodayISO());
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const amountInputRef = useRef(null);

  const isEdit = Boolean(entry);

  useEffect(() => {
    if (isOpen) {
      setType(entry?.type || initialType);
      setAmount(entry ? String(entry.amount) : "");
      setDescription(entry?.description || "");
      setEntryDate(entry?.entry_date || getTodayISO());
      setError("");
      setTimeout(() => amountInputRef.current?.focus(), 0);
    }
  }, [isOpen, entry, initialType]);

  useEffect(() => {
    if (!isOpen) return;
    function onKeyDown(e) {
      if (e.key === "Escape") onClose();
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  async function handleSubmit(e) {
    e.preventDefault();
    setError("");

    const numericAmount = Number(amount);
    if (!numericAmount || numericAmount <= 0) {
      setError("Amount must be greater than 0.");
      return;
    }

    const today = getTodayISO();
    if (!entryDate || entryDate > today) {
      setError("Entry date cannot be in the future.");
      return;
    }

    setLoading(true);
    try {
      const payload = {
        type,
        amount: numericAmount,
        description: description.trim() || null,
        entry_date: entryDate,
      };
      if (isEdit) {
        await api.put(`/entries/${entry.id}`, payload);
      } else {
        await api.post(`/customers/${customerId}/entries`, payload);
      }
      window.dispatchEvent(new Event("ledger:refresh"));
      onSaved();
      onClose();
    } catch (err) {
      setError(getApiErrorMessage(err, "Could not save entry."));
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal-card" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <h2 style={{ fontSize: "17px", fontWeight: 700 }}>
            {isEdit ? "Edit Entry" : "Add Ledger Entry"}
          </h2>
        </div>

        {error && <div className="alert-error">{error}</div>}

        <form onSubmit={handleSubmit} noValidate>
          <div className="form-group">
            <label className="form-label">Entry Type</label>
            <div className="type-toggle">
              <button
                type="button"
                className={`type-btn ${type === "udhaar" ? "selected-udhaar" : ""}`}
                onClick={() => setType("udhaar")}
              >
                Udhaar (Credit)
              </button>
              <button
                type="button"
                className={`type-btn ${type === "payment" ? "selected-payment" : ""}`}
                onClick={() => setType("payment")}
              >
                Payment (Received)
              </button>
            </div>
          </div>

          <div className="form-group">
            <label className="form-label" htmlFor="entry-amount">Amount (Rs) *</label>
            <input
              ref={amountInputRef}
              id="entry-amount"
              type="number"
              step="0.01"
              min="0.01"
              className="form-input"
              placeholder="e.g. 2000"
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              required
            />
          </div>

          <div className="form-group">
            <label className="form-label" htmlFor="entry-desc">Description</label>
            <input
              id="entry-desc"
              type="text"
              className="form-input"
              placeholder="e.g. Atta 10kg + cheeni"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
            />
          </div>

          <div className="form-group">
            <label className="form-label" htmlFor="entry-date">Date *</label>
            <input
              id="entry-date"
              type="date"
              max={getTodayISO()}
              className="form-input"
              value={entryDate}
              onChange={(e) => setEntryDate(e.target.value)}
              required
            />
          </div>

          <div className="modal-actions">
            <button type="button" className="btn btn-ghost" onClick={onClose} disabled={loading}>
              Cancel
            </button>
            <button type="submit" className="btn btn-primary" disabled={loading}>
              {loading ? "Saving..." : "Save"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
