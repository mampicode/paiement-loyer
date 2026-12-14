export default function ConfirmationDialog({ open = true, title = "Confirmation", message, confirmLabel, confirmText, cancelLabel, cancelText, tone = "danger", onConfirm, onCancel, onClose }) {
  if (!open) return null;

  const resolvedConfirmLabel = confirmLabel || confirmText || "Confirmer";
  const resolvedCancelLabel = cancelLabel || cancelText || "Annuler";
  const closeDialog = onCancel || onClose;
  const confirmColor = tone === "teal" ? "#147d80" : tone === "warning" ? "#d97706" : "#b91c1c";

  return (
    <div
      role="presentation"
      onMouseDown={(event) => event.target === event.currentTarget && closeDialog?.()}
      style={{ position: "fixed", inset: 0, zIndex: 10020, display: "grid", placeItems: "center", background: "rgba(15, 23, 42, 0.35)", padding: 20 }}
    >
      <div role="dialog" aria-modal="true" aria-labelledby="confirmation-dialog-title" style={{ width: 480, maxWidth: "100%", background: "#ffffff", borderRadius: 10, border: "1px solid #e2e8f0", boxShadow: "0 24px 70px rgba(15, 23, 42, 0.22)" }}>
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", padding: "16px 18px", borderBottom: "1px solid #eef2f6" }}>
          <h2 id="confirmation-dialog-title" style={{ margin: 0, fontSize: 15, color: "#0f172a" }}>{title}</h2>
          <button type="button" aria-label="Fermer" onClick={closeDialog} style={{ border: 0, background: "transparent", color: "#94a3b8", cursor: "pointer", fontSize: 20 }}>×</button>
        </div>
        <div style={{ padding: 18, color: "#475569", fontSize: 13, lineHeight: 1.6 }}>{message}</div>
        <div style={{ display: "flex", justifyContent: "flex-end", gap: 10, padding: "14px 18px", background: "#f8fafc", borderTop: "1px solid #eef2f6", borderRadius: "0 0 10px 10px" }}>
          <button type="button" onClick={closeDialog} style={{ border: "1px solid #cbd5e1", background: "#ffffff", color: "#475569", borderRadius: 6, padding: "9px 16px", cursor: "pointer" }}>{resolvedCancelLabel}</button>
          <button type="button" onClick={onConfirm} style={{ border: 0, background: confirmColor, color: "#ffffff", borderRadius: 6, padding: "9px 16px", cursor: "pointer" }}>{resolvedConfirmLabel}</button>
        </div>
      </div>
    </div>
  );
}
