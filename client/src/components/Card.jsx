export default function Card({ title, children, footer }) {
  return (
    <div
      style={{
        background: "white",
        borderRadius: "12px",
        padding: "20px",
        boxShadow: "0 2px 10px rgba(0,0,0,0.08)",
        border: "1px solid #e5e7eb",
      }}
    >
      {title && <h3 style={{ margin: "0 0 12px 0" }}>{title}</h3>}
      <div>{children}</div>
      {footer && <div style={{ marginTop: "16px" }}>{footer}</div>}
    </div>
  );
}