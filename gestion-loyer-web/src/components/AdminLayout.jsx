import { Outlet, Link, useNavigate, useLocation } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { useEffect, useState } from "react";
import { useTheme } from "../context/ThemeContext";
import { useToast } from "../context/ToastContext";
import { useNotifications } from "../context/NotificationContext";
import logo from "../assets/logo-akany-flm.png";
import ConfirmationDialog from "./ConfirmationDialog";
import NotificationPopover from "./NotificationPopover";
import ChatbotWidget from "./ChatbotWidget";

function AdminLayout() {
  const { user, logoutUser } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const { addToast } = useToast();
  const { unreadCount } = useNotifications();
  const [searchOpen, setSearchOpen] = useState(false);
  const [notificationsOpen, setNotificationsOpen] = useState(false);
  const [dialogOpen, setDialogOpen] = useState(false);
  const navigate = useNavigate();
  const location = useLocation();

  const handleLogout = () => {
    logoutUser();
    navigate("/login");
  };

  const handleThemeToggle = () => {
    toggleTheme();
  };

  const isActive = (path) => location.pathname.startsWith(path);

  const breadcrumbMap = {
    "/admin": "Vue d'ensemble",
    "/admin/foyers": "Foyers",
    "/admin/contrats": "Contrats",
    "/admin/paiements": "Paiements",
    "/admin/impayes": "Impayés",
    "/admin/reclamations": "Réclamations",
    "/admin/parametres": "Inscription locataire",
    "/admin/rapports": "Rapports",
    "/admin/lots": "Lots",
    "/admin/notifications": "Notifications",
  };

  const currentBreadcrumb =
    Object.entries(breadcrumbMap).find(([path]) => location.pathname === path || location.pathname.startsWith(path))?.[1] ||
    "Vue d'ensemble";

  const navItems = [
    { to: "/admin", label: "Vue d'ensemble", exact: true },
    { to: "/admin/foyers", label: "Foyers & lots" },
    { to: "/admin/contrats", label: "Contrats" },
    { to: "/admin/paiements", label: "Paiements" },
    { to: "/admin/impayes", label: "Impayés" },
    { to: "/admin/reclamations", label: "Réclamations" },
    { to: "/admin/parametres", label: "Inscription locataire" },
    { to: "/admin/rapports", label: "Rapports" },
    { to: "/admin/lots", label: "Lots" },
  ];

  const userName = `${user?.prenom ?? "Marie"} ${user?.nom ?? "Kouamé"}`.trim();

  return (
    <div className="app-layout">
      <aside className="sidebar">
        <div className="sidebar-header">
          <div className="sidebar-brand">
            <div className="sidebar-brand-mark">
              <img src={logo} alt="Akany FLM" className="sidebar-brand-svg" />
            </div>
            <div className="sidebar-brand-text">Akany FLM</div>
          </div>
          <div className="sidebar-role">ESPACE ADMINISTRATEUR</div>
        </div>

        <nav className="sidebar-menu" aria-label="Navigation principale">
          {navItems.map((item) => (
            <Link
              key={item.to}
              to={item.to}
              className={
                item.exact
                  ? location.pathname === item.to
                    ? "sidebar-item active"
                    : "sidebar-item"
                  : isActive(item.to)
                    ? "sidebar-item active"
                    : "sidebar-item"
              }
            >
              <span className="sidebar-item-icon">
                <AdminMenuIcon label={item.label} />
              </span>
              <span>{item.label}</span>
            </Link>
          ))}
        </nav>

        <div className="sidebar-footer">
          <button type="button" className="sidebar-utility" onClick={toggleTheme} aria-label="Changer le thème">
            <span className="utility-icon">
              {theme === "light" ? (
                <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M21 12.8A9 9 0 1 1 11.2 3 7 7 0 0 0 21 12.8z" /></svg>
              ) : (
                <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="4" /><path d="M12 2v2M12 20v2M4.93 4.93l1.42 1.42M17.66 17.66l1.41 1.41M2 12h2M20 12h2M4.93 19.07l1.42-1.42M17.66 6.34l1.41-1.41" /></svg>
              )}
            </span>
            {theme === "light" ? "Mode sombre" : "Mode clair"}
          </button>
          <button type="button" className="sidebar-utility logout" onClick={() => setDialogOpen(true)}>
            <span className="utility-icon">
              <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M10 17l5-5-5-5M15 12H3M15 3h5a1 1 0 0 1 1 1v16a1 1 0 0 1-1 1h-5" /></svg>
            </span>
            Déconnexion
          </button>
        </div>
      </aside>

      <main className="main-shell">
        <header className="topbar">
          <div className="topbar-breadcrumb">
            <span>Gestion locative</span>
            <span className="breadcrumb-separator">/</span>
            <strong>{currentBreadcrumb}</strong>
          </div>

          <div className="topbar-actions">
            <div className="topbar-popover-wrap">
              <button type="button" className="icon-button" aria-label="Recherche" aria-expanded={searchOpen} onClick={() => { setSearchOpen((value) => !value); setNotificationsOpen(false); }}>
                <svg viewBox="0 0 24 24" aria-hidden="true" className="topbar-icon-svg"><circle cx="11" cy="11" r="6" fill="none" stroke="currentColor" strokeWidth="1.8" /><path d="M16 16L21 21" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" /></svg>
              </button>
              {searchOpen && <div className="topbar-popover search-popover"><input autoFocus type="search" placeholder="Rechercher une page..." onChange={(event) => { const value = event.target.value.toLowerCase(); const match = navItems.find((item) => item.label.toLowerCase().includes(value)); if (match && value) window.requestAnimationFrame(() => {}); }} /><div className="popover-links">{navItems.map((item) => <Link key={item.to} to={item.to} onClick={() => setSearchOpen(false)}>{item.label}</Link>)}</div></div>}
            </div>
            <div className="topbar-popover-wrap">
              <button type="button" className="icon-button notification-button" aria-label="Notifications" aria-expanded={notificationsOpen} onClick={() => { setNotificationsOpen((value) => !value); setSearchOpen(false); }}>
                <svg viewBox="0 0 24 24" aria-hidden="true" className="topbar-icon-svg"><path d="M15 17h5l-1.4-1.4A2 2 0 0 1 18 14.2V11a6 6 0 1 0-12 0v3.2a2 2 0 0 1-.6 1.4L4 17h5" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinejoin="round" strokeLinecap="round" /><path d="M10 19a2 2 0 0 0 4 0" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" /></svg>
                {unreadCount > 0 && <span className="notification-dot" aria-label={`${unreadCount} notification(s) non lue(s)`}>{unreadCount > 99 ? "99+" : unreadCount}</span>}
              </button>
              {notificationsOpen && (
                <NotificationPopover
                  role="ADMIN"
                  onClose={() => setNotificationsOpen(false)}
                  onCloseSearch={() => setSearchOpen(false)}
                />
              )}
            </div>
          </div>
        </header>

        <div className="page-content">
          <Outlet />
        </div>
      </main>

      {dialogOpen && (
        <ConfirmationDialog
          open={dialogOpen}
          onClose={() => setDialogOpen(false)}
          onConfirm={handleLogout}
          title="Déconnexion"
          message="Êtes-vous sûr de vouloir vous déconnecter ?"
          confirmText="Oui, déconnecter"
          cancelText="Annuler"
        />
      )}

      <ChatbotWidget />
    </div>
  );
}

function AdminMenuIcon({ label }) {
  const iconProps = {
    viewBox: "0 0 24 24",
    width: 19,
    height: 19,
    fill: "none",
    stroke: "currentColor",
    strokeWidth: 1.7,
    strokeLinecap: "round",
    strokeLinejoin: "round",
    "aria-hidden": true,
  };

  if (label === "Vue d'ensemble") {
    return <svg {...iconProps}><rect x="3" y="3" width="7" height="7" rx="1.5" /><rect x="14" y="3" width="7" height="7" rx="1.5" /><rect x="3" y="14" width="7" height="7" rx="1.5" /><rect x="14" y="14" width="7" height="7" rx="1.5" /></svg>;
  }
  if (label === "Foyers & lots") {
    return <svg {...iconProps}><path d="M3 21V9l9-6 9 6v12" /><path d="M7 21v-7h10v7M9 10h6" /></svg>;
  }
  if (label === "Contrats") {
    return <svg {...iconProps}><path d="M14 2H6a2 2 0 0 0-2 2v16h16V8z" /><path d="M14 2v6h6M8 12h8M8 16h8" /></svg>;
  }
  if (label === "Paiements") {
    return <svg {...iconProps}><rect x="2" y="5" width="20" height="14" rx="2" /><path d="M2 10h20M6 15h4" /></svg>;
  }
  if (label === "Impayés") {
    return <svg {...iconProps}><path d="M10.3 3.7 2.8 17a2 2 0 0 0 1.7 3h15a2 2 0 0 0 1.7-3L13.7 3.7a2 2 0 0 0-3.4 0z" /><path d="M12 9v4M12 17h.01" /></svg>;
  }
  if (label === "Réclamations") {
    return <svg {...iconProps}><path d="M21 15a4 4 0 0 1-4 4H8l-5 3V7a4 4 0 0 1 4-4h10a4 4 0 0 1 4 4z" /><path d="M8 9h8M8 13h5" /></svg>;
  }
  if (label === "Inscription locataire") {
    return <svg {...iconProps}><circle cx="9" cy="8" r="4" /><path d="M3 21v-2a6 6 0 0 1 12 0v2M19 8v6M16 11h6" /></svg>;
  }
  if (label === "Rapports") {
    return <svg {...iconProps}><path d="M4 20V10M10 20V4M16 20v-7M22 20H2" /><path d="M4 10l6-6 6 9 6-7" /></svg>;
  }
  if (label === "Lots") {
    return <svg {...iconProps}><rect x="3" y="3" width="18" height="18" rx="2" /><path d="M3 9h18M9 3v18M15 3v18" /></svg>;
  }
  return null;
}

export default AdminLayout;