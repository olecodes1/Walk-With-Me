export default function EmptyState({ icon = "bi-journal", title, children, action }) {
  return (
    <div className="empty-state">
      <i className={`bi ${icon}`} aria-hidden="true" />
      {title && <h2 className="h5 mt-3 mb-2">{title}</h2>}
      {children && <div className="text-muted-2">{children}</div>}
      {action && <div className="mt-3">{action}</div>}
    </div>
  );
}
