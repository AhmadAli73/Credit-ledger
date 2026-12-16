/**
 * Left navigation sidebar with Shop Ledger brand, nav links,
 * overdue count badge (fetched from /dashboard/stats), user chip, and logout.
 */

import { useCallback, useEffect, useState } from "react";
import { NavLink, useLocation, useNavigate } from "react-router-dom";
import api from "../api";
import { getInitials } from "../utils";

export default function Sidebar() {
  const navigate = useNavigate();
  const location = useLocation();
  const [overdueCount, setOverdueCount] = useState(0);

  // Read logged-in user info saved at login
  let user = { name: "Shopkeeper", shop_name: "My Shop" };
  try {
    const stored = localStorage.getItem("user");
    if (stored) {
      user = JSON.parse(stored);
    }
  } catch {
    // Fallback to default display values if localStorage JSON is invalid
  }

  const fetchBadge = useCallback(() => {
    api
      .get("/dashboard/stats")
      .then((res) => {
        if (typeof res.data?.overdue_count === "number") {
          setOverdueCount(res.data.overdue_count);
        }
      })
      .catch(() => {
        // Ignore badge fetch errors if backend/DB is temporarily unavailable
      });
  }, []);

  useEffect(() => {
    fetchBadge();
  }, [fetchBadge, location.pathname]);

  useEffect(() => {
    window.addEventListener("ledger:refresh", fetchBadge);
    return () => window.removeEventListener("ledger:refresh", fetchBadge);
  }, [fetchBadge]);

  function handleLogout() {
    localStorage.removeItem("token");
    localStorage.removeItem("user");
    navigate("/login", { replace: true });
  }

  return (
    <aside className="sidebar">
      <div className="sidebar-brand">
        <div className="brand-logo" aria-hidden="true">
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20" />
            <path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z" />
          </svg>
        </div>
        <div className="brand-text">
          <div className="brand-title">Shop Ledger</div>
          <div className="brand-shop" title={user.shop_name}>
            {user.shop_name}
          </div>
        </div>
      </div>

      <nav className="nav-list">
        <NavLink to="/" end className={({ isActive }) => (isActive ? "nav-item active" : "nav-item")}>
          <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <rect x="3" y="3" width="7" height="9" rx="1" />
            <rect x="14" y="3" width="7" height="5" rx="1" />
            <rect x="14" y="12" width="7" height="9" rx="1" />
            <rect x="3" y="16" width="7" height="5" rx="1" />
          </svg>
          <span className="nav-label">Dashboard</span>
        </NavLink>

        <NavLink to="/customers" className={({ isActive }) => (isActive ? "nav-item active" : "nav-item")}>
          <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2" />
            <circle cx="9" cy="7" r="4" />
            <path d="M23 21v-2a4 4 0 0 0-3-3.87" />
            <path d="M16 3.13a4 4 0 0 1 0 7.75" />
          </svg>
          <span className="nav-label">Customers</span>
        </NavLink>

        <NavLink to="/reminders" className={({ isActive }) => (isActive ? "nav-item active" : "nav-item")}>
          <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9" />
            <path d="M13.73 21a2 2 0 0 1-3.46 0" />
          </svg>
          <span className="nav-label">Reminders</span>
          {overdueCount > 0 && <span className="nav-badge">{overdueCount}</span>}
        </NavLink>

        <NavLink to="/reports" className={({ isActive }) => (isActive ? "nav-item active" : "nav-item")}>
          <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <line x1="18" y1="20" x2="18" y2="10" />
            <line x1="12" y1="20" x2="12" y2="4" />
            <line x1="6" y1="20" x2="6" y2="14" />
          </svg>
          <span className="nav-label">Reports</span>
        </NavLink>
      </nav>

      <div className="sidebar-footer">
        <div className="user-chip">
          <div className="user-avatar">{getInitials(user.name)}</div>
          <div className="user-meta">
            <div className="user-name">{user.name}</div>
            <div className="user-role">Shopkeeper</div>
          </div>
        </div>
        <button type="button" className="logout-btn" onClick={handleLogout}>
          <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" />
            <polyline points="16 17 21 12 16 7" />
            <line x1="21" y1="12" x2="9" y2="12" />
          </svg>
          <span className="logout-label">Logout</span>
        </button>
      </div>
    </aside>
  );
}
