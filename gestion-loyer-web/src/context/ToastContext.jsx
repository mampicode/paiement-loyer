import { createContext, useCallback, useContext, useRef, useState } from "react";

const ToastContext = createContext(null);

export function ToastProvider({ children }) {
  const [toasts, setToasts] = useState([]);
  const timers = useRef(new Set());

  const dismissToast = useCallback((id) => {
    setToasts((current) => current.filter((toast) => toast.id !== id));
  }, []);

  const showToast = useCallback((title, description = "", type = "success") => {
    const id = `${Date.now()}-${Math.random()}`;
    setToasts((current) => [...current, { id, title, description, type }]);

    const timer = window.setTimeout(() => {
      timers.current.delete(timer);
      dismissToast(id);
    }, 4500);
    timers.current.add(timer);
  }, [dismissToast]);

  const addToast = useCallback((options, maybeOptions) => {
    if (typeof options === "string") {
      const appearance = maybeOptions?.appearance || maybeOptions?.type;
      const type = appearance === "error" || appearance === "warning" ? appearance : "success";
      showToast(options, maybeOptions?.description || "", type);
      return;
    }
    const objectType = options?.type === "error" || options?.type === "warning" ? options.type : "success";
    showToast(options?.message || options?.title || "Notification", options?.description || "", objectType);
  }, [showToast]);

  const toastApi = (title, description = "", type = "success") => showToast(title, description, type);
  toastApi.success = (message) => showToast(message, "", "success");
  toastApi.error = (message) => showToast(message, "", "error");
  toastApi.warning = (message) => showToast(message, "", "warning");

  const toast = toastApi;

  return (
    <ToastContext.Provider value={{ showToast, addToast, toast }}>
      {children}
      <div
        aria-live="polite"
        aria-label="Notifications"
        style={{ position: "fixed", top: 18, right: 18, zIndex: 10000, width: "360px", maxWidth: "calc(100vw - 36px)", display: "grid", gap: 10 }}
      >
        {toasts.map((toast) => (
          <div
            key={toast.id}
            role="status"
            style={{ background: "#ffffff", border: "1px solid #dfe7e5", borderLeft: `4px solid ${toast.type === "error" ? "#ef4444" : toast.type === "warning" ? "#f59e0b" : "#12a4a4"}`, borderRadius: 8, boxShadow: "0 10px 30px rgba(15, 23, 42, 0.12)", padding: "13px 38px 13px 15px", position: "relative", color: "#0f172a" }}
          >
            <button
              type="button"
              aria-label="Fermer"
              onClick={() => dismissToast(toast.id)}
              style={{ position: "absolute", top: 8, right: 10, border: 0, background: "transparent", color: "#94a3b8", cursor: "pointer", fontSize: 18, lineHeight: 1 }}
            >×</button>
            <div style={{ fontWeight: 700, fontSize: 13, marginBottom: 4 }}>{toast.title}</div>
            <div style={{ color: "#64748b", fontSize: 12, lineHeight: 1.4 }}>{toast.description}</div>
          </div>
        ))}
      </div>
    </ToastContext.Provider>
  );
}

export function useToast() {
  const context = useContext(ToastContext);
  if (!context) throw new Error("useToast must be used inside ToastProvider");
  return context;
}
