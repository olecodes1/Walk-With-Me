export default function ProgressBar({ value = 0, label = "Progress", tone = "accent", height }) {
  const percent = Math.max(0, Math.min(100, Math.round(Number(value) || 0)));
  return (
    <div
      className={`progress selah-progress ${tone === "gold" ? "selah-progress-gold" : ""}`}
      style={height ? { height } : undefined}
      role="progressbar"
      aria-label={label}
      aria-valuenow={percent}
      aria-valuemin="0"
      aria-valuemax="100"
    >
      <div className="progress-bar" style={{ width: `${percent}%` }} />
    </div>
  );
}
