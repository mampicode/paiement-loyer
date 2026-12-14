import { useEffect, useMemo, useState } from "react";
import { useNotifications } from "../context/NotificationContext";

const dateLabel = (value) => {
  if (!value) return "";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return String(value);
  return date.toLocaleDateString("fr-FR", { day: "2-digit", month: "short", year: "numeric" }) + " • " + date.toLocaleTimeString("fr-FR", { hour: "2-digit", minute: "2-digit" });
};

export default function NotificationPopover({ role = "ADMIN", onCloseSearch, onClose }) {
  const [filter, setFilter] = useState("TOUTES");
  const { notifications, unreadCount, loading, error, refreshNotifications, markRead, markAllRead } = useNotifications();

  useEffect(() => {
    const closeWithEscape = (event) => {
      if (event.key === "Escape") onClose?.();
    };
    document.addEventListener("keydown", closeWithEscape);
    return () => document.removeEventListener("keydown", closeWithEscape);
  }, [onClose]);

  const safeNotifications = Array.isArray(notifications) ? notifications : [];
  const sorted = useMemo(() => safeNotifications.slice().sort((a, b) => new Date(b.dateEnvoi || 0) - new Date(a.dateEnvoi || 0)), [safeNotifications]);
  const visible = sorted.filter((item) => filter === "NON_LUES" ? item.lu !== "O" : filter === "LUES" ? item.lu === "O" : true);
  const admin = role === "ADMIN";
  const headerTitle = admin ? "Notifications - Administrateur" : "Notifications - Locataire";

  const markItemRead = async (item) => {
    if (item.lu !== "O") await markRead(item.idNotification);
  };

  return (
    <>
      <div
        onClick={() => onClose?.()}
        aria-hidden="true"
        style={{ position: "fixed", inset: 0, zIndex: 10029, background: "rgba(15, 23, 42, 0.12)" }}
      />
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Centre des notifications"
        style={{ position: "fixed", right: 16, top: 74, zIndex: 10030, width: admin ? 430 : 390, maxWidth: "calc(100vw - 32px)", maxHeight: "calc(100vh - 90px)", overflow: "hidden", background: "#ffffff", border: "1px solid #dfe7e5", borderRadius: 10, boxShadow: "0 18px 45px rgba(15, 23, 42, 0.24)" }}
      >
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", padding: "13px 16px", borderBottom: "1px solid #edf2f1" }}>
          <strong style={{ color: "#0f172a", fontSize: 13 }}>{headerTitle}</strong>
          <div style={{ display: "flex", alignItems: "center", gap: 7 }}>
            <button type="button" onClick={markAllRead} disabled={!unreadCount} style={{ border: 0, background: unreadCount ? "#edfafa" : "#f1f5f4", color: unreadCount ? "#147d80" : "#94a3b8", borderRadius: 999, padding: "5px 9px", fontSize: 10, cursor: unreadCount ? "pointer" : "default" }}>{unreadCount} non lue{unreadCount > 1 ? "s" : ""}</button>
            <button type="button" onClick={() => onClose?.()} aria-label="Fermer les notifications" style={{ width: 28, height: 28, border: 0, borderRadius: "50%", background: "#edf2f3", color: "#64748b", fontSize: 18, lineHeight: 1, cursor: "pointer" }}>×</button>
          </div>
        </div>

        <div style={{ display: "flex", gap: 6, padding: "10px 16px 8px" }}>
          {[["TOUTES", "Toutes"], ["NON_LUES", "Non lues"], ["LUES", "Lues"]].map(([value, label]) => (
            <button key={value} type="button" onClick={() => setFilter(value)} style={{ border: 0, background: filter === value ? "#edfafa" : "transparent", color: filter === value ? "#147d80" : "#64748b", borderRadius: 999, padding: "6px 10px", fontSize: 11, cursor: "pointer" }}>{label}</button>
          ))}
        </div>

        <div style={{ maxHeight: "calc(100vh - 180px)", overflowY: "auto", padding: "0 10px 10px", display: "grid", gap: 7 }}>
          {loading ? (
            <div style={{ padding: 24, textAlign: "center", color: "#94a3b8", fontSize: 12 }}>Chargement des notifications...</div>
          ) : error ? (
            <div style={{ padding: 24, display: "grid", gap: 12, justifyItems: "start", color: "#b91c1c", fontSize: 12 }}>
              <span>{error}</span>
              <button type="button" onClick={refreshNotifications} style={{ border: 0, borderRadius: 6, background: "#147d80", color: "#fff", padding: "8px 12px", cursor: "pointer" }}>Réessayer</button>
            </div>
          ) : visible.length ? visible.map((item) => {
            const unread = item.lu !== "O";
            return (
              <button
                key={item.idNotification}
                type="button"
                onClick={() => markItemRead(item)}
                style={{ position: "relative", width: "100%", textAlign: "left", border: "1px solid #edf2f1", borderLeft: `3px solid ${unread ? "#ef4444" : "#dbe4e3"}`, borderRadius: 7, background: unread ? "#ffffff" : "#f8fafc", padding: admin ? "11px 30px 10px 12px" : "12px 32px 11px 14px", cursor: "pointer" }}
              >
                {unread && <span style={{ position: "absolute", right: 10, top: 13, width: 8, height: 8, borderRadius: "50%", background: "#ef4444", boxShadow: "0 0 0 3px rgba(239,68,68,.12)" }} />}
                <strong style={{ display: "block", color: "#1e293b", fontSize: 12, marginBottom: 4 }}>{item.titre || "Notification"}</strong>
                <span style={{ display: "block", color: "#64748b", fontSize: 11, lineHeight: 1.45 }}>{item.message || "Aucun détail disponible."}</span>
                <span style={{ display: "block", color: "#94a3b8", fontSize: 9, marginTop: 7 }}>{dateLabel(item.dateEnvoi)}</span>
              </button>
            );
          }) : <div style={{ padding: 24, textAlign: "center", color: "#94a3b8", fontSize: 12 }}>Aucune notification à afficher.</div>}
        </div>
      </div>
    </>
  );
}
