import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import { useAuth } from "./AuthContext";
import { getNotifications, markNotificationRead } from "../services/notificationService";

const NotificationContext = createContext(null);

export function NotificationProvider({ children }) {
  const { user } = useAuth();
  const [notifications, setNotifications] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const requestInProgress = useRef(false);

  const refreshNotifications = useCallback(async () => {
    const id = user?.id || user?.idUtilisateur;
    if (!id || requestInProgress.current) return;

    requestInProgress.current = true;
    setLoading(true);
    try {
      const data = await getNotifications(id);
      setNotifications(Array.isArray(data) ? data : []);
      setError("");
    } catch (loadError) {
      setError(loadError?.response?.status === 404
        ? "Le service des notifications est indisponible."
        : "Impossible de charger les notifications pour le moment.");
    } finally {
      setLoading(false);
      requestInProgress.current = false;
    }
  }, [user]);

  useEffect(() => {
    refreshNotifications();
    if (!user) {
      setNotifications([]);
      return undefined;
    }

    const intervalId = window.setInterval(refreshNotifications, 10000);
    const onVisibilityChange = () => {
      if (document.visibilityState === "visible") refreshNotifications();
    };

    document.addEventListener("visibilitychange", onVisibilityChange);
    window.addEventListener("focus", refreshNotifications);

    return () => {
      window.clearInterval(intervalId);
      document.removeEventListener("visibilitychange", onVisibilityChange);
      window.removeEventListener("focus", refreshNotifications);
    };
  }, [refreshNotifications, user]);

  const markRead = useCallback(async (idNotification) => {
    setNotifications((current) => current.map((item) =>
      item.idNotification === idNotification ? { ...item, lu: "O" } : item
    ));

    try {
      await markNotificationRead(idNotification);
    } catch {
      await refreshNotifications();
    }
  }, [refreshNotifications]);

  const markAllRead = useCallback(async () => {
    const unread = notifications.filter((item) => item.lu !== "O");
    if (!unread.length) return;

    setNotifications((current) => current.map((item) => ({ ...item, lu: "O" })));
    await Promise.all(unread.map((item) =>
      markNotificationRead(item.idNotification).catch(() => null)
    ));
    await refreshNotifications();
  }, [notifications, refreshNotifications]);

  const unreadCount = useMemo(
    () => notifications.filter((item) => item.lu !== "O").length,
    [notifications]
  );

  return (
    <NotificationContext.Provider value={{
      notifications,
      unreadCount,
      loading,
      error,
      refreshNotifications,
      markRead,
      markAllRead,
    }}>
      {children}
    </NotificationContext.Provider>
  );
}

export function useNotifications() {
  const context = useContext(NotificationContext);
  if (!context) throw new Error("useNotifications doit être utilisé dans NotificationProvider");
  return context;
}
