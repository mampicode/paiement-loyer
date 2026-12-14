import { Outlet, Link, useLocation, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { useTheme } from "../context/ThemeContext";
import { useEffect, useState } from "react";
import logo from "../assets/logo-akany-flm.png";
import ConfirmationDialog from "./ConfirmationDialog";
import { ContratLocataireProvider, useSelectedContrat } from "../context/ContratLocataireContext";
import "../styles/selection-contrat.css";
import ChatbotWidget from "./ChatbotWidget";
import NotificationPopover from "./NotificationPopover";
import LocataireMenuIcon from "./LocataireMenuIcon";
import { useNotifications } from "../context/NotificationContext";

function LocataireLayoutContent() {
  const { user, logoutUser } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const navigate = useNavigate();
  const location = useLocation();
  const [dialogOpen, setDialogOpen] = useState(false);
  const [notificationsOpen, setNotificationsOpen] = useState(false);
  const [selectorOpen, setSelectorOpen] = useState(false);
  const { contrats, contratSelectionne, choisirContrat, loading: contratsLoading } = useSelectedContrat();
  const { unreadCount } = useNotifications();

  const navItems = [
    { to: "/locataire", label: "Mon espace", icon: "dashboard" },
    { to: "/locataire/paiements", label: "Mes paiements", icon: "payments" },
    { to: "/locataire/contrat", label: "Mon contrat", icon: "contract" },
    { to: "/locataire/reclamations", label: "Réclamations", icon: "complaints" },
  ];

  const firstName = user?.prenom || "";
  const lastName = user?.nom || "";
  const initials = `${firstName[0] || ""}${lastName[0] || ""}`.toUpperCase();
  const breadcrumb = location.pathname.includes("paiements") ? "Mes paiements" : location.pathname.includes("contrat") ? "Mon contrat" : location.pathname.includes("reclamations") ? "Réclamations" : "Mon espace";

  useEffect(() => {
    if (!contratsLoading && contrats.length > 1 && !localStorage.getItem("selectedContratId")) {
      setSelectorOpen(true);
    }
  }, [contratsLoading, contrats.length]);

  const lotSelectionne = contratSelectionne?.lot || {};
  const foyerSelectionne = lotSelectionne.foyer || {};
  const contratLabel = contratSelectionne
    ? `${foyerSelectionne.nom || "Logement"} • ${lotSelectionne.numero || `Contrat ${contratSelectionne.idContrat}`}`
    : "Choisir un contrat";

  return (
    <div className="locataire-app app-layout">
      <aside className="sidebar">
        <div className="sidebar-header">
          <div className="sidebar-brand">
            <div className="sidebar-brand-mark"><img src={logo} alt="Akany FLM" className="sidebar-brand-svg" /></div>
            <div className="sidebar-brand-text">Akany FLM</div>
          </div>
          <div className="sidebar-role">ESPACE LOCATAIRE</div>
        </div>
        <nav className="sidebar-menu">
          {navItems.map((item) => (
            <Link key={item.to} to={item.to} className={location.pathname === item.to ? "sidebar-item active" : "sidebar-item"}>
              <span className="sidebar-item-icon"><LocataireMenuIcon name={item.icon} /></span><span>{item.label}</span>
            </Link>
          ))}
        </nav>
        <div className="sidebar-footer">
          <button type="button" className="sidebar-utility" onClick={toggleTheme}>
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
          <div className="topbar-breadcrumb"><span>Espace locataire</span><span className="breadcrumb-separator">/</span><strong>{breadcrumb}</strong></div>
          <div className="topbar-actions">
            <button type="button" className="icon-button" aria-label="Rechercher">⌕</button>
            <div className="topbar-popover-wrap">
              <button type="button" className="icon-button notification-button" aria-label="Notifications" aria-expanded={notificationsOpen} onClick={() => setNotificationsOpen((value) => !value)}>
                <svg viewBox="0 0 24 24" aria-hidden="true" className="topbar-icon-svg"><path d="M15 17h5l-1.4-1.4A2 2 0 0 1 18 14.2V11a6 6 0 1 0-12 0v3.2a2 2 0 0 1-.6 1.4L4 17h5" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinejoin="round" strokeLinecap="round" /><path d="M10 19a2 2 0 0 0 4 0" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" /></svg>
                {unreadCount > 0 && <span className="notification-dot" aria-label={`${unreadCount} notification(s) non lue(s)`}>{unreadCount > 99 ? "99+" : unreadCount}</span>}
              </button>
              {notificationsOpen && (
                <NotificationPopover
                  role="LOCATAIRE"
                  onClose={() => setNotificationsOpen(false)}
                />
              )}
            </div>
            {contrats.length > 1 && (
              <button type="button" className="locataire-contrat-switcher" onClick={() => setSelectorOpen(true)} title="Changer de contrat">
                <span>Contrat</span><strong>{contratLabel}</strong><i>⌄</i>
              </button>
            )}
            <div className="user-chip"><div className="user-avatar">{initials}</div><div className="user-meta"><span className="user-name">{firstName} {lastName}</span><small>Locataire{lotSelectionne.numero ? ` • ${lotSelectionne.numero}` : ""}</small></div></div>
          </div>
        </header>
        <div className="page-content">
          <Outlet />
        </div>
      </main>
      <ConfirmationDialog open={dialogOpen} onClose={() => setDialogOpen(false)} onConfirm={() => { logoutUser(); navigate("/login"); }} title="Déconnexion" message="Êtes-vous sûr de vouloir vous déconnecter ?" />
      {selectorOpen && contrats.length > 1 && (
        <div className="locataire-contrat-modal-backdrop" role="presentation">
          <section className="locataire-contrat-modal" role="dialog" aria-modal="true" aria-labelledby="contrat-modal-title">
            <p>ESPACE LOCATAIRE</p>
            <h2 id="contrat-modal-title">Quel logement souhaitez-vous utiliser ?</h2>
            <span>Votre sélection sera appliquée à tous les espaces locataires.</span>
            <div className="locataire-contrat-options">
              {contrats.map((contrat) => {
                const lot = contrat.lot || {};
                const foyer = lot.foyer || {};
                const selected = contratSelectionne?.idContrat === contrat.idContrat;
                return (
                  <button
                    type="button"
                    key={contrat.idContrat}
                    className={selected ? "selected" : ""}
                    onClick={() => choisirContrat(contrat)}
                  >
                    <div>
                      <strong>{foyer.nom || "Logement"}</strong>
                      <span>{lot.typeLot || "Appartement"} {lot.numero || ""}</span>
                    </div>
                    <small>{String(contrat.statut || "").toUpperCase() === "EN_COURS" ? "Contrat actif" : "Contrat"} • CTR-{String(contrat.idContrat || "").padStart(6, "0")}</small>
                    {selected && <b>✓</b>}
                  </button>
                );
              })}
            </div>
            <button type="button" className="locataire-contrat-confirm" onClick={() => setSelectorOpen(false)}>
              Utiliser ce contrat <span>→</span>
            </button>
          </section>
        </div>
      )}
      <ChatbotWidget />
    </div>
  );
}

function LocataireLayout() {
  return (
    <ContratLocataireProvider>
      <LocataireLayoutContent />
    </ContratLocataireProvider>
  );
}

export default LocataireLayout;