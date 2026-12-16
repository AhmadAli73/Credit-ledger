/**
 * Customers page with 300ms debounced search, status filter, sorting,
 * keyboard-accessible table rows, CustomerModal, and ConfirmDialog.
 */

import { useCallback, useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import api, { getApiErrorMessage } from "../api";
import ConfirmDialog from "../components/ConfirmDialog";
import CustomerModal from "../components/CustomerModal";
import { downloadCsv, formatMoney } from "../utils";

const STATUS_ORDER = { overdue: 0, active: 1, clear: 2 };

export default function Customers() {
  const navigate = useNavigate();

  const [customers, setCustomers] = useState([]);
  const [totalCustomers, setTotalCustomers] = useState(0);
  const [totalOutstanding, setTotalOutstanding] = useState(0);

  const [search, setSearch] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [sortBy, setSortBy] = useState("default");

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [modalOpen, setModalOpen] = useState(false);
  const [editingCustomer, setEditingCustomer] = useState(null);

  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const requestSeqRef = useRef(0);

  // Debounce search input by 300ms
  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(search.trim());
    }, 300);
    return () => clearTimeout(timer);
  }, [search]);

  const loadCustomers = useCallback(async () => {
    const reqId = ++requestSeqRef.current;
    setLoading(true);
    setError("");
    try {
      const [custRes, statsRes] = await Promise.all([
        api.get("/customers", {
          params: { search: debouncedSearch, status: statusFilter },
        }),
        api.get("/dashboard/stats"),
      ]);
      // Ignore stale responses if a newer request was already fired
      if (reqId !== requestSeqRef.current) return;
      setCustomers(custRes.data);
      setTotalCustomers(statsRes.data.customer_count);
      setTotalOutstanding(statsRes.data.total_outstanding);
    } catch (err) {
      if (reqId !== requestSeqRef.current) return;
      setError(getApiErrorMessage(err, "Failed to load customers."));
    } finally {
      if (reqId === requestSeqRef.current) {
        setLoading(false);
      }
    }
  }, [debouncedSearch, statusFilter]);

  useEffect(() => {
    loadCustomers();
  }, [loadCustomers]);

  const sortedCustomers = [...customers].sort((a, b) => {
    if (sortBy === "balance_desc") return b.balance - a.balance;
    if (sortBy === "name_asc") return a.name.localeCompare(b.name);
    if (sortBy === "overdue_first") {
      const diff = (STATUS_ORDER[a.status] ?? 9) - (STATUS_ORDER[b.status] ?? 9);
      return diff !== 0 ? diff : b.balance - a.balance;
    }
    return a.id - b.id;
  });

  function openAddModal() {
    setEditingCustomer(null);
    setModalOpen(true);
  }

  function openEditModal(e, customer) {
    e.stopPropagation();
    setEditingCustomer(customer);
    setModalOpen(true);
  }

  function openDeleteDialog(e, customer) {
    e.stopPropagation();
    setDeleteTarget(customer);
  }

  async function handleConfirmDelete() {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await api.delete(`/customers/${deleteTarget.id}`);
      setDeleteTarget(null);
      window.dispatchEvent(new Event("ledger:refresh"));
      await loadCustomers();
    } catch (err) {
      setError(getApiErrorMessage(err, "Failed to delete customer."));
    } finally {
      setDeleting(false);
    }
  }

  function handleExportCsv() {
    downloadCsv(
      "customers.csv",
      ["Name", "Phone", "Address", "Balance", "Status"],
      sortedCustomers.map((c) => [c.name, c.phone, c.address || "", c.balance, c.status])
    );
  }

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Customers</h1>
          <p className="page-subtitle">
            Showing {customers.length} of {totalCustomers} customers · Total Outstanding:{" "}
            <strong className="num">Rs {formatMoney(totalOutstanding)}</strong>
          </p>
        </div>
        <div style={{ display: "flex", gap: "8px", flexWrap: "wrap" }}>
          <button
            type="button"
            className="btn btn-ghost"
            onClick={handleExportCsv}
            disabled={sortedCustomers.length === 0}
          >
            Export CSV
          </button>
          <button type="button" className="btn btn-primary" onClick={openAddModal}>
            + Add Customer
          </button>
        </div>
      </div>

      <div className="toolbar">
        <input
          type="text"
          className="form-input search-input"
          placeholder="Search by name or phone..."
          aria-label="Search customers by name or phone"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
        <select
          className="form-select status-select"
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          aria-label="Filter by status"
        >
          <option value="all">All Statuses</option>
          <option value="active">Active</option>
          <option value="overdue">Overdue</option>
          <option value="clear">Clear</option>
        </select>
        <select
          className="form-select status-select"
          value={sortBy}
          onChange={(e) => setSortBy(e.target.value)}
          aria-label="Sort customers"
        >
          <option value="default">Sort: Default</option>
          <option value="balance_desc">Balance: High to Low</option>
          <option value="name_asc">Name: A to Z</option>
          <option value="overdue_first">Overdue First</option>
        </select>
      </div>

      {error && <div className="alert-error">{error}</div>}

      <div className="card" style={{ padding: 0 }}>
        {loading ? (
          <div className="loading-box">Loading customers...</div>
        ) : sortedCustomers.length === 0 ? (
          <div className="empty-box">
            {search.trim() || statusFilter !== "all" ? (
              <>
                <p className="empty-text" style={{ marginBottom: "12px" }}>
                  No customers match your current search or filter.
                </p>
                <button
                  type="button"
                  className="btn btn-ghost btn-sm"
                  onClick={() => {
                    setSearch("");
                    setDebouncedSearch("");
                    setStatusFilter("all");
                  }}
                >
                  Clear Filters
                </button>
              </>
            ) : (
              <>
                <p className="empty-text" style={{ marginBottom: "12px" }}>
                  No customers added yet. Add your first customer to start their khata.
                </p>
                <button type="button" className="btn btn-primary btn-sm" onClick={openAddModal}>
                  + Add Customer
                </button>
              </>
            )}
          </div>
        ) : (
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Customer</th>
                  <th>Phone</th>
                  <th>Balance</th>
                  <th>Status</th>
                  <th style={{ textAlign: "right" }}>Actions</th>
                </tr>
              </thead>
              <tbody>
                {sortedCustomers.map((customer) => {
                  const isAdvance = customer.balance < 0;
                  return (
                    <tr
                      key={customer.id}
                      className="clickable-row"
                      tabIndex={0}
                      aria-label={`Open khata for ${customer.name}`}
                      onClick={() => navigate(`/customers/${customer.id}`)}
                      onKeyDown={(e) => {
                        if (e.key === "Enter" || e.key === " ") {
                          e.preventDefault();
                          navigate(`/customers/${customer.id}`);
                        }
                      }}
                    >
                      <td>
                        <div style={{ fontWeight: 600 }}>{customer.name}</div>
                        {customer.address && (
                          <div style={{ fontSize: "12px", color: "var(--muted)" }}>
                            {customer.address}
                          </div>
                        )}
                      </td>
                      <td className="num">{customer.phone}</td>
                      <td
                        className="num"
                        style={{
                          fontWeight: 700,
                          color: customer.balance > 0 ? "var(--danger)" : "var(--primary)",
                        }}
                      >
                        {isAdvance
                          ? `Advance Rs ${formatMoney(Math.abs(customer.balance))}`
                          : `Rs ${formatMoney(customer.balance)}`}
                      </td>
                      <td>
                        <span className={`pill pill-${customer.status}`}>{customer.status}</span>
                      </td>
                      <td style={{ textAlign: "right" }}>
                        <div className="row-actions">
                          <button
                            type="button"
                            className="btn btn-sm btn-ghost"
                            aria-label={`Edit ${customer.name}`}
                            onClick={(e) => openEditModal(e, customer)}
                          >
                            Edit
                          </button>
                          <button
                            type="button"
                            className="btn btn-sm btn-danger"
                            aria-label={`Delete ${customer.name}`}
                            onClick={(e) => openDeleteDialog(e, customer)}
                          >
                            Delete
                          </button>
                          <span className="chevron" aria-hidden="true">›</span>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <CustomerModal
        isOpen={modalOpen}
        customer={editingCustomer}
        onClose={() => setModalOpen(false)}
        onSaved={loadCustomers}
      />

      <ConfirmDialog
        isOpen={Boolean(deleteTarget)}
        title="Delete Customer"
        message={`Are you sure you want to delete ${deleteTarget?.name}? All their ledger entries and reminders will also be deleted.`}
        loading={deleting}
        onConfirm={handleConfirmDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}
