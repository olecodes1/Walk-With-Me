import { dayStatusLabel } from "../../utils/progressUtils";

const ICONS = {
  completed: "bi-check-circle-fill",
  in_progress: "bi-circle-half",
  not_started: "bi-circle",
};

export default function StatusBadge({ status = "not_started", small = false }) {
  return (
    <span className={`status-badge status-${status} ${small ? "status-badge-sm" : ""}`}>
      <i className={`bi ${ICONS[status] || ICONS.not_started}`} aria-hidden="true" />
      {dayStatusLabel(status)}
    </span>
  );
}
