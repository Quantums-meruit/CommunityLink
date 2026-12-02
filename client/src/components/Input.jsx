export default function Input({ label, type = "text", value, onChange, placeholder = "", required = false }) {
  return (
    <label style={{ display: "block", marginBottom: "12px" }}>
      {label && (
        <span style={{ display: "block", marginBottom: "6px", fontWeight: "600", fontSize: "14px" }}>
          {label}
        </span>
      )}
      <input
        type={type}
        value={value}
        onChange={onChange}
        placeholder={placeholder}
        required={required}
        style={{
          width: "100%",
          padding: "10px 12px",
          borderRadius: "8px",
          border: "1px solid #d1d5db",
          fontSize: "14px",
          boxSizing: "border-box",
        }}
      />
    </label>
  );
}