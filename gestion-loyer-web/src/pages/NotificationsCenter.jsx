import { useMemo, useState } from "react";
import { useNotifications } from "../context/NotificationContext";

function dateLabel(value) {
  if (!value) return "Date inconnue";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return String(value);
  return date.toLocaleDateString("fr-FR", { day: "2-digit", month: "short", year: "numeric" }) + " • " + date.toLocaleTimeString("fr-FR", { hour: "2-digit", minute: "2-digit" });
}

export default function NotificationsCenter() {
  const [filter, setFilter] = useState("TOUTES");
  const { notifications, unreadCount, loading, error, refreshNotifications, markRead, markAllRead } = useNotifications();

  const visible = useMemo(() => notifications.filter((item) => {
    if (filter === "NON_LUES") return item.lu !== "O";
    if (filter === "LUES") return item.lu === "O";
    return true;
  }).sort((a, b) => new Date(b.dateEnvoi || 0) - new Date(a.dateEnvoi || 0)), [notifications, filter]);

  const markItemRead = async (item) => {
    if (item.lu !== "O") await markRead(item.idNotification);
  };

  return (
    <div style={{ maxWidth: 1180, margin: "0 auto", padding: "24px 8px 40px" }}>
      <div style={{ display: "flex", justifyContent: "space-between", gap: 16, alignItems: "center", marginBottom: 18 }}>
        <div>
          <h1 style={{ margin: 0, fontSize: 24, color: "#0f172a" }}>Centre de notifications</h1>
          <p style={{ margin: "6px 0 0", color: "#64748b", fontSize: 13 }}>
            {unreadCount} notification{unreadCount > 1 ? "s" : ""} non lue{unreadCount > 1 ? "s" : ""}
          </p>
        </div>
        {unreadCount > 0 && <button type="button" onClick={markAllRead} style={{ border: 0, borderRadius: 6, background: "#147d80", color: "#fff", padding: "9px 14px", cursor: "pointer" }}>Tout marquer comme lu</button>}
      </div>

      <div style={{ display: "flex", gap: 8, marginBottom: 14 }}>
        {[["TOUTES", "Toutes"], ["NON_LUES", "Non lues"], ["LUES", "Lues"]].map(([value, label]) => (
          <button key={value} type="button" onClick={() => setFilter(value)} style={{ border: "1px solid " + (filter === value ? "#147d80" : "#dbe4e3"), background: filter === value ? "#edfafa" : "#fff", color: filter === value ? "#147d80" : "#64748b", borderRadius: 999, padding: "7px 12px", cursor: "pointer", fontSize: 12 }}>{label}</button>
        ))}
      </div>

      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(340px, 1fr))", gap: 12 }}>
        {loading ? (
          <div style={{ gridColumn: "1 / -1", background: "#fff", border: "1px solid #e2e8f0", borderRadius: 8, padding: 24, color: "#64748b" }}>Chargement des notifications...</div>
        ) : error ? (
          <div style={{ gridColumn: "1 / -1", background: "#fff", border: "1px solid #fecaca", borderRadius: 8, padding: 24, color: "#b91c1c", display: "grid", gap: 12, justifyItems: "start" }}>
            <span>{error}</span>
            <button type="button" onClick={refreshNotifications} style={{ border: 0, borderRadius: 6, background: "#147d80", color: "#fff", padding: "8px 12px", cursor: "pointer" }}>Réessayer</button>
          </div>
        ) : visible.length === 0 ? (
          <div style={{ gridColumn: "1 / -1", background: "#fff", border: "1px solid #e2e8f0", borderRadius: 8, padding: 24, color: "#64748b" }}>Aucune notification à afficher.</div>
        ) : visible.map((item) => {
          const unreadItem = item.lu !== "O";
          return (
            <article key={item.idNotification} onClick={() => markItemRead(item)} style={{ position: "relative", background: unreadItem ? "#ffffff" : "#f8fafc", border: "1px solid #e2e8f0", borderLeft: `4px solid ${unreadItem ? "#147d80" : "#cbd5e1"}`, borderRadius: 8, padding: "14px 42px 14px 16px", cursor: unreadItem ? "pointer" : "default" }}>
              {unreadItem && <span aria-label="Non lue" style={{ position: "absolute", right: 14, top: 15, width: 7, height: 7, borderRadius: "50%", background: "#ef4444" }} />}
              <strong style={{ display: "block", color: "#1e293b", fontSize: 13, marginBottom: 5 }}>{item.titre || "Notification"}</strong>
              <p style={{ margin: 0, color: "#64748b", fontSize: 12, lineHeight: 1.5 }}>{item.message || "Aucun détail disponible."}</p>
              <div style={{ marginTop: 10, display: "flex", justifyContent: "space-between", color: "#94a3b8", fontSize: 10 }}>
                <span>{item.typeNotif || "APP"}</span>
                <span>{dateLabel(item.dateEnvoi)}</span>
              </div>
            </article>
          );
        })}
      </div>
    </div>
  );
}
