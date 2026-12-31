import { useEffect, useRef } from "react";
import { Link, NavLink, useLocation, useNavigate } from "react-router-dom";
import { useAuth } from "../../context/AuthContext";
import { useData } from "../../context/DataContext";
import { useTheme } from "../../context/ThemeContext";
import { demoMode } from "../../services/backend";

const LINKS = [
  { to: "/", label: "Today", end: true },
  { to: "/plan", label: "Plan" },
  { to: "/journal", label: "Journal" },
  { to: "/progress", label: "Progress" },
  { to: "/admin", label: "Admin", adminOnly: true },
  { to: "/settings", label: "Settings" },
];

function initialsOf(user) {
  const source = (user.name || user.email || "W").trim();
  return source
    .split(/\s+/)
    .map((part) => part[0])
    .slice(0, 2)
    .join("")
    .toUpperCase();
}

export default function Navbar() {
  const { user, signOut } = useAuth();
  const { updatePreferences } = useData();
  const { resolvedTheme } = useTheme();
  const navigate = useNavigate();
  const location = useLocation();
  const menuRef = useRef(null);

  useEffect(() => {
    if (menuRef.current) menuRef.current.removeAttribute("open");
  }, [location.pathname]);

  if (!user) return null;

  const isDark = resolvedTheme === "dark";
  const toggleTheme = () => {
    updatePreferences({ theme: isDark ? "light" : "dark" }).catch(() => {});
  };
  const handleSignOut = async () => {
    try {
      await signOut();
    } finally {
      navigate("/login", { replace: true });
    }
  };

  const links = LINKS.filter((link) => !link.adminOnly || user.role === "admin");

  return (
    <header className="app-header">
      <div className="container-xxl px-3 px-lg-4 d-flex align-items-center gap-2 gap-lg-3 app-header-inner">
        <Link to="/" className="brand" aria-label="Walk With Me home">
          <span className="brand-mark" aria-hidden="true">
            W
          </span>
          <span className="brand-text">Walk With Me</span>
        </Link>

        {demoMode && (
          <span className="demo-pill d-none d-md-inline-flex" title="Demo mode: accounts and data stay in this browser.">
            <i className="bi bi-hdd" aria-hidden="true" /> Demo
          </span>
        )}

        <nav className="desktop-nav mx-auto" aria-label="Main navigation">
          {links.map((link) => (
            <NavLink
              key={link.to}
              to={link.to}
              end={link.end}
              className={({ isActive }) => `top-nav-link ${isActive ? "active" : ""}`}
            >
              {link.label}
            </NavLink>
          ))}
        </nav>

        <div className="ms-auto ms-lg-0 d-flex align-items-center gap-2">
          <button
            type="button"
            className="icon-btn"
            onClick={toggleTheme}
            aria-label={isDark ? "Switch to light mode" : "Switch to dark mode"}
            title={isDark ? "Switch to light mode" : "Switch to dark mode"}
          >
            <i className={`bi ${isDark ? "bi-sun" : "bi-moon-stars"}`} aria-hidden="true" />
          </button>

          <details className="user-menu" ref={menuRef}>
            <summary aria-label="Account menu">
              <span className="avatar" aria-hidden="true">
                {initialsOf(user)}
              </span>
              <span className="user-menu-name">{user.name || "Reader"}</span>
              <i className="bi bi-chevron-down small text-muted-2" aria-hidden="true" />
            </summary>
            <div className="user-menu-panel">
              <div className="user-meta">
                <div className="fw-semibold text-truncate">{user.name || "Reader"}</div>
                <div className="small text-muted-2 text-truncate">{user.email}</div>
                {user.role === "admin" && <span className="badge-role mt-2">Admin</span>}
              </div>
              <Link to="/settings" className="user-menu-item">
                <i className="bi bi-gear" aria-hidden="true" /> Settings
              </Link>
              {user.role === "admin" && (
                <Link to="/admin" className="user-menu-item">
                  <i className="bi bi-shield-lock" aria-hidden="true" /> Admin dashboard
                </Link>
              )}
              <button type="button" className="user-menu-item" onClick={handleSignOut}>
                <i className="bi bi-box-arrow-right" aria-hidden="true" /> Sign out
              </button>
            </div>
          </details>
        </div>
      </div>
    </header>
  );
}
