export default function Button({ children, onClick, type = "button", variant = "primary", disabled = false }) {
  const styles = {
    primary: { background: "#2563eb", color: "white" },
    secondary: { background: "#e5e7eb", color: "#111827" },
    danger: { background: "#dc2626", color: "white" },
  };

  return (
    <button
      type={type}
      onClick={onClick}
      disabled={disabled}
      style={{
        padding: "10px 18px",
        border: "none",
        borderRadius: "8px",
        cursor: disabled ? "not-allowed" : "pointer",
        fontWeight: "600",
        opacity: disabled ? 0.6 : 1,
        ...styles[variant],
      }}
    >
      {children}
    </button>
  );
}