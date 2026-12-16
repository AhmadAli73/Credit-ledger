/**
 * Modal for adding a new customer or editing an existing customer.
 */

import { useEffect, useRef, useState } from "react";
import api, { getApiErrorMessage } from "../api";
import { normalizePakistaniPhone } from "../utils";

export default function CustomerModal({ isOpen, customer, onClose, onSaved }) {
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [address, setAddress] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const nameInputRef = useRef(null);

  const isEdit = Boolean(customer);

  useEffect(() => {
    if (isOpen) {
      setName(customer?.name || "");
      setPhone(customer?.phone || "");
      setAddress(customer?.address || "");
      setError("");
      setTimeout(() => nameInputRef.current?.focus(), 0);
    }
  }, [isOpen, customer]);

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

    if (!name.trim() || !phone.trim()) {
      setError("Customer name and phone number are required.");
      return;
    }

    const normalizedPhone = normalizePakistaniPhone(phone);
    if (!normalizedPhone) {
      setError("Enter a valid Pakistani mobile number (e.g. 0301-1234567).");
      return;
    }

    setLoading(true);
    try {
      const payload = {
        name: name.trim(),
        phone: normalizedPhone,
        address: address.trim() || null,
      };
      if (isEdit) {
        await api.put(`/customers/${customer.id}`, payload);
      } else {
        await api.post("/customers", payload);
      }
      onSaved();
      onClose();
    } catch (err) {
      setError(getApiErrorMessage(err, "Could not save customer."));
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal-card" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <h2 style={{ fontSize: "17px", fontWeight: 700 }}>
            {isEdit ? "Edit Customer" : "Add Customer"}
          </h2>
        </div>

        {error && <div className="alert-error">{error}</div>}

        <form onSubmit={handleSubmit} noValidate>
          <div className="form-group">
            <label className="form-label" htmlFor="cust-name">Name *</label>
            <input
              ref={nameInputRef}
              id="cust-name"
              type="text"
              className="form-input"
              placeholder="e.g. Muhammad Ramzan"
              value={name}
              onChange={(e) => setName(e.target.value)}
              required
            />
          </div>

          <div className="form-group">
            <label className="form-label" htmlFor="cust-phone">Phone *</label>
            <input
              id="cust-phone"
              type="text"
              className="form-input"
              placeholder="e.g. 0301-1234567"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              required
            />
          </div>

          <div className="form-group">
            <label className="form-label" htmlFor="cust-address">Address</label>
            <input
              id="cust-address"
              type="text"
              className="form-input"
              placeholder="e.g. Mohalla Islam Nagar"
              value={address}
              onChange={(e) => setAddress(e.target.value)}
            />
          </div>

          <div className="modal-actions">
            <button type="button" className="btn btn-ghost" onClick={onClose} disabled={loading}>
              Cancel
            </button>
            <button type="submit" className="btn btn-primary" disabled={loading}>
              {loading ? "Saving..." : isEdit ? "Update Customer" : "Add Customer"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
