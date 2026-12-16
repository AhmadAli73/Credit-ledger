/**
 * Reusable confirmation modal for delete actions (customers or ledger entries).
 */

import { useEffect, useRef } from "react";

export default function ConfirmDialog({
  isOpen,
  title = "Confirm Delete",
  message,
  confirmText = "Delete",
  loading = false,
  onConfirm,
  onCancel,
}) {
  const cancelBtnRef = useRef(null);

  useEffect(() => {
    if (!isOpen) return;
    setTimeout(() => cancelBtnRef.current?.focus(), 0);
    function onKeyDown(e) {
      if (e.key === "Escape") onCancel();
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [isOpen, onCancel]);

  if (!isOpen) return null;

  return (
    <div className="modal-backdrop" onClick={onCancel}>
      <div className="modal-card" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <h2 style={{ fontSize: "17px", fontWeight: 700 }}>{title}</h2>
        </div>
        <p style={{ fontSize: "14px", color: "var(--muted)", lineHeight: 1.5 }}>
          {message}
        </p>
        <div className="modal-actions">
          <button ref={cancelBtnRef} type="button" className="btn btn-ghost" onClick={onCancel} disabled={loading}>
            Cancel
          </button>
          <button type="button" className="btn btn-danger" onClick={onConfirm} disabled={loading}>
            {loading ? "Deleting..." : confirmText}
          </button>
        </div>
      </div>
    </div>
  );
}
