import { NavLink } from "react-router-dom";

const LINKS = [
  { to: "/", label: "Today", icon: "bi-house-door", end: true },
  { to: "/plan", label: "Plan", icon: "bi-calendar3" },
  { to: "/journal", label: "Journal", icon: "bi-journal-text" },
  { to: "/progress", label: "Progress", icon: "bi-graph-up-arrow" },
  { to: "/settings", label: "Settings", icon: "bi-gear" },
];

export default function MobileNavigation() {
  return (
    <nav className="mobile-nav" aria-label="Mobile navigation">
      {LINKS.map((link) => (
        <NavLink
          key={link.to}
          to={link.to}
          end={link.end}
          className={({ isActive }) => (isActive ? "active" : "")}
        >
          <i className={`bi ${link.icon}`} aria-hidden="true" />
          <span>{link.label}</span>
        </NavLink>
      ))}
    </nav>
  );
}
