export function Loading() {
  return (
    <p className="page-state" role="status" aria-live="polite">
      Loading…
    </p>
  );
}

export function ErrorMessage({ children }) {
  return children ? (
    <p className="alert alert-error" role="alert">
      {children}
    </p>
  ) : null;
}

export function EmptyState({
  title = "Nothing here yet",
  text = "Check back later.",
}) {
  return (
    <div className="empty-state">
      <h3>{title}</h3>
      <p>{text}</p>
    </div>
  );
}
