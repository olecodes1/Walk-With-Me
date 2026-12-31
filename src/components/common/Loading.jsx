export default function Loading({ label = "Loading…", fullPage = false, compact = false }) {
  return (
    <div
      className={`selah-loader ${fullPage ? "selah-loader-full" : ""} ${compact ? "selah-loader-compact" : ""}`}
      role="status"
      aria-live="polite"
    >
      <span className="spinner-border spinner-border-sm" aria-hidden="true" />
      <span>{label}</span>
    </div>
  );
}
