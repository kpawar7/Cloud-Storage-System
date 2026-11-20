export default function IconButton({ label, onClick, danger = false, children }) {
  return (
    <button className={`icon-btn ${danger ? "danger" : ""}`} onClick={onClick} title={label} aria-label={label}>
      {children}
    </button>
  );
}
