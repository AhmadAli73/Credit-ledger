/**
 * Reports page showing 6-month pure CSS bar chart (Udhaar vs Payment),
 * Top Defaulters list, all-time summary numbers, and Print Report button.
 */

import { useEffect, useState } from "react";
import api, { getApiErrorMessage } from "../api";
import { formatMoney } from "../utils";

export default function Reports() {
  const [monthly, setMonthly] = useState([]);
  const [defaulters, setDefaulters] = useState([]);
  const [summary, setSummary] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    async function loadReports() {
      setLoading(true);
      setError("");
      try {
        const [monthlyRes, defaultersRes, summaryRes] = await Promise.all([
          api.get("/reports/monthly"),
          api.get("/reports/top-defaulters"),
          api.get("/reports/summary"),
        ]);
        if (active) {
          setMonthly(monthlyRes.data);
          setDefaulters(defaultersRes.data);
          setSummary(summaryRes.data);
        }
      } catch (err) {
        if (active) {
          setError(getApiErrorMessage(err, "Failed to load reports."));
        }
      } finally {
        if (active) setLoading(false);
      }
    }
    loadReports();
    return () => {
      active = false;
    };
  }, []);

  const maxChartValue = Math.max(
    1,
    ...monthly.flatMap((m) => [m.total_udhaar, m.total_payment])
  );

  return (
    <div className="reports-page">
      <div className="page-header">
        <div>
          <h1 className="page-title">Reports</h1>
          <p className="page-subtitle">Monthly udhaar vs payment summary and top defaulters</p>
        </div>
        <button
          type="button"
          className="btn btn-primary no-print"
          onClick={() => window.print()}
        >
          Print Report
        </button>
      </div>

      {error && <div className="alert-error">{error}</div>}

      {loading ? (
        <div className="card loading-box">Loading reports...</div>
      ) : error ? null : (
        <>
          <div className="summary-grid">
            <div className="stat-card">
              <div className="stat-label">Total Customers</div>
              <div className="stat-value">{summary?.total_customers ?? 0}</div>
            </div>
            <div className="stat-card">
              <div className="stat-label">Total Outstanding</div>
              <div className="stat-value" style={{ color: "var(--danger)" }}>
                Rs {formatMoney(summary?.total_outstanding)}
              </div>
            </div>
            <div className="stat-card">
              <div className="stat-label">All-Time Udhaar</div>
              <div className="stat-value">Rs {formatMoney(summary?.total_udhaar_all_time)}</div>
            </div>
            <div className="stat-card">
              <div className="stat-label">All-Time Payment</div>
              <div className="stat-value" style={{ color: "var(--primary)" }}>
                Rs {formatMoney(summary?.total_payment_all_time)}
              </div>
            </div>
            <div className="stat-card">
              <div className="stat-label">Overdue Customers</div>
              <div className="stat-value" style={{ color: "var(--danger)" }}>
                {summary?.overdue_count ?? 0}
              </div>
            </div>
            <div className="stat-card">
              <div className="stat-label">Clear Customers</div>
              <div className="stat-value" style={{ color: "var(--primary)" }}>
                {summary?.clear_count ?? 0}
              </div>
            </div>
          </div>

          <div className="dashboard-grid">
            <div className="card">
              <h2 className="section-title">Last 6 Months (Udhaar vs Payment)</h2>
              <div className="chart-container">
                {monthly.map((m) => {
                  const udhaarHeight = Math.round((m.total_udhaar / maxChartValue) * 100);
                  const paymentHeight = Math.round((m.total_payment / maxChartValue) * 100);
                  return (
                    <div key={m.month} className="chart-col">
                      <div className="chart-bars">
                        <div
                          className="bar bar-udhaar"
                          style={{ height: `${udhaarHeight}%` }}
                          title={`Udhaar: Rs ${formatMoney(m.total_udhaar)}`}
                        />
                        <div
                          className="bar bar-payment"
                          style={{ height: `${paymentHeight}%` }}
                          title={`Payment: Rs ${formatMoney(m.total_payment)}`}
                        />
                      </div>
                      <div className="chart-label">{m.label}</div>
                    </div>
                  );
                })}
              </div>
              <div className="chart-legend">
                <span className="legend-item">
                  <span className="legend-dot" style={{ backgroundColor: "var(--danger)" }} />
                  Udhaar
                </span>
                <span className="legend-item">
                  <span className="legend-dot" style={{ backgroundColor: "var(--primary)" }} />
                  Payment
                </span>
              </div>
            </div>

            <div className="card">
              <h2 className="section-title">Top Defaulters</h2>
              {defaulters.length === 0 ? (
                <p className="empty-text">No customers with outstanding balance.</p>
              ) : (
                <div className="list-stack">
                  {defaulters.map((d, index) => (
                    <div key={d.id} className="list-row">
                      <div className="row-left">
                        <div className="rank-badge">#{index + 1}</div>
                        <div>
                          <div className="row-title">{d.name}</div>
                          <div className="row-sub">{d.address || d.phone}</div>
                        </div>
                      </div>
                      <div className="num row-amount" style={{ color: "var(--danger)" }}>
                        Rs {formatMoney(d.balance)}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </>
      )}
    </div>
  );
}
