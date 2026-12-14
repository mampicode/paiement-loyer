import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { registerLocataire, forgotPassword } from "../../services/authService";
import { getLocataires, getUtilisateurs } from "../../services/locataireService";
import { useToast } from "../../context/ToastContext";
import "../../styles/compte-cree.css";
import "../../styles/tenant-registration.css";
import ActionIcon from "../../components/ActionIcon";

const initialForm = {
  prenom: "",
  nom: "",
  email: "",
  telephone: "",
  adresse: "",
  pieceIdentite: "",
};

function LocatairesPage() {
  const [locataires, setLocataires] = useState([]);
  const [utilisateurs, setUtilisateurs] = useState([]);
  const [search, setSearch] = useState("");
  const [roleFilter, setRoleFilter] = useState("Tous les rôles");
  const [statusFilter, setStatusFilter] = useState("Tous les statuts");
  const [page, setPage] = useState(1);
  const [inviteOpen, setInviteOpen] = useState(false);
  const [message, setMessage] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [form, setForm] = useState(initialForm);
  const [createdLocataire, setCreatedLocataire] = useState(null);
  const [resending, setResending] = useState(false);
  const pageSize = 6;
  const navigate = useNavigate();
  const { addToast } = useToast();

  const load = async () => {
    const [locataireData, utilisateurData] = await Promise.all([
      getLocataires().catch(() => []),
      getUtilisateurs().catch(() => []),
    ]);
    setLocataires(Array.isArray(locataireData) ? locataireData : []);
    setUtilisateurs(Array.isArray(utilisateurData) ? utilisateurData : []);
  };

  useEffect(() => {
    load();
  }, []);

  const rows = useMemo(
    () => {
      const source = utilisateurs.length ? utilisateurs : locataires;
      return source.map((item) => {
        const locataire = item.utilisateur ? item : { utilisateur: item };
        const user = locataire.utilisateur || item;
        const roleName =
          user.role?.libelle ||
          user.role?.nom ||
          user.role?.name ||
          (locataire.idUtilisateur ? "Locataire" : "Utilisateur");
        return {
          id: user.idUtilisateur || item.idUtilisateur || item.id,
          prenom: user.prenom || "",
          nom: user.nom || "",
          email: user.email || "",
          role:
            String(roleName).toUpperCase().includes("LOC")
              ? "Locataire"
              : String(roleName).toUpperCase().includes("ADMIN")
              ? "Administrateur"
              : roleName,
          statut: String(user.statut || "ACTIF").toUpperCase(),
          derniereConnexion: user.derniereConnexion || user.dateCreation,
        };
      });
    },
    [locataires, utilisateurs]
  );

  const filtered = useMemo(
    () =>
      rows.filter((row) => {
        const matchesSearch = `${row.prenom} ${row.nom} ${row.email}`
          .toLowerCase()
          .includes(search.trim().toLowerCase());
        const matchesRole =
          roleFilter === "Tous les rôles" || row.role === roleFilter;
        const matchesStatus =
          statusFilter === "Tous les statuts" ||
          (statusFilter === "Actif" ? row.statut === "ACTIF" : row.statut !== "ACTIF");
        return matchesSearch && matchesRole && matchesStatus;
      }),
    [rows, search, roleFilter, statusFilter]
  );

  const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize));
  const visible = filtered.slice((page - 1) * pageSize, page * pageSize);

  useEffect(() => {
    if (page > totalPages) setPage(totalPages);
  }, [page, totalPages]);

  const formatConnection = (value) => {
    if (!value) return "—";
    const date = new Date(value);
    if (Number.isNaN(date.getTime())) return String(value);
    return `${date.toLocaleDateString("fr-FR", {
      day: "numeric",
      month: "short",
    })} - ${date.toLocaleTimeString("fr-FR", {
      hour: "2-digit",
      minute: "2-digit",
    })}`;
  };

  const handleInvite = async (event) => {
    event.preventDefault();
    if (!form.prenom || !form.nom || !form.email) {
      setMessage("Veuillez renseigner le prénom, le nom et l’adresse e-mail.");
      addToast("Veuillez renseigner les champs obligatoires.", { appearance: "warning" });
      return;
    }
    if (!/^\S+@\S+\.\S+$/.test(form.email)) {
      setMessage("Veuillez saisir une adresse e-mail valide.");
      addToast("Adresse e-mail invalide.", { appearance: "error" });
      return;
    }
    setSubmitting(true);
    setMessage("");
    try {
      const response = await registerLocataire(form);
      const responseMessage = response?.message || "Compte locataire créé avec succès.";
      setMessage(responseMessage);
      if (/existe déjà|introuvable|impossible/i.test(responseMessage)) {
        addToast(responseMessage, { appearance: "error" });
        setInviteOpen(true);
        return;
      }
      setCreatedLocataire({ ...form });
      setForm(initialForm);
      setInviteOpen(false);
      await load();
      addToast(responseMessage, { appearance: "success" });
    } catch (error) {
      const message = error?.response?.data?.message || "Impossible d’inscrire ce locataire.";
      setMessage(message);
      addToast(message, { appearance: "error" });
    } finally {
      setSubmitting(false);
    }
  };

  const handlePasswordReset = async (email) => {
    if (!email) return;
    setResending(true);
    try {
      await forgotPassword(email);
      addToast("E-mail d’activation renvoyé avec succès.", {
        appearance: "success",
      });
    } catch (error) {
      addToast("Erreur lors de l'envoi de l'e-mail.", { appearance: "error" });
    } finally {
      setResending(false);
    }
  };

  const activeCount = rows.filter((row) => row.statut === "ACTIF").length;
  const pendingCount = rows.filter((row) =>
    ["INACTIF", "INVITE", "EN_ATTENTE", "PENDING"].includes(row.statut)
  ).length;

  if (createdLocataire) {
    const createdName = `${createdLocataire.prenom} ${createdLocataire.nom}`.trim();

    return (
      <div className="compte-cree-page">
        <div className="compte-cree-breadcrumb">
          <button type="button" onClick={() => setCreatedLocataire(null)}>
            Gestion locative
          </button>
          <span>/</span>
          <strong>Compte créé</strong>
        </div>

        <div className="compte-cree-heading">
          <button
            type="button"
            className="compte-cree-back"
            onClick={() => setCreatedLocataire(null)}
          >
            ← Retour aux utilisateurs
          </button>
          <h1>Le compte locataire est créé</h1>
          <p>{createdLocataire.prenom} peut maintenant accéder à son espace personnel.</p>
        </div>

        <section className="compte-cree-card" aria-label="Compte locataire créé">
          <span className="compte-cree-success-badge">Compte créé avec succès</span>

          <h2>L’accès temporaire a été envoyé.</h2>
          <p className="compte-cree-email-label">Un e-mail d’activation a été envoyé à :</p>
          <strong className="compte-cree-email">{createdLocataire.email}</strong>

          <div className="compte-cree-profile">
            <div>
              <strong>{createdName}</strong>
              <p>
                Locataire
                <span>•</span>
                En attente d’activation
                <span>•</span>
                Sans contrat
              </p>
            </div>
          </div>

          <p className="compte-cree-help">
            À sa première connexion, {createdLocataire.prenom} remplacera son mot de passe temporaire.
            <br />
            Vous pourrez dès maintenant préparer son contrat de location.
          </p>

          <div className="compte-cree-actions">
            <button
              type="button"
              className="compte-cree-secondary"
              onClick={() => setCreatedLocataire(null)}
            >
              Voir les utilisateurs
            </button>
            <button
              type="button"
              className="compte-cree-primary"
              onClick={() => navigate("/admin/contrats")}
            >
              Créer son contrat <span aria-hidden="true">→</span>
            </button>
          </div>
        </section>

        <button
          type="button"
          className="compte-cree-resend"
          disabled={resending}
          onClick={() => handlePasswordReset(createdLocataire.email)}
        >
          {resending ? "Envoi en cours..." : "Renvoyer l’e-mail d’activation"}
        </button>

        <p className="compte-cree-footnote">
          En cas de non-réception, invitez le locataire à vérifier ses courriers indésirables.
        </p>
      </div>
    );
  }

  if (inviteOpen) {
    return (
      <div className="tenant-registration-page">
        <div className="tenant-registration-header-row">
          <div className="tenant-registration-breadcrumb">
            <span>Gestion locative</span>
            <span className="tenant-registration-separator">/</span>
            <span className="tenant-registration-current">Inscription locataire</span>
          </div>
        </div>

        <div className="tenant-registration-back-row">
          <button
            type="button"
            className="tenant-registration-back"
            onClick={() => setInviteOpen(false)}
          >
            ‹ Retour aux utilisateurs
          </button>
        </div>

        <div className="tenant-registration-title-block">
          <h1>Inscrire un locataire</h1>
          <p>Créez son dossier et envoyez-lui un accès temporaire par e-mail.</p>
        </div>

        <div className="tenant-registration-layout">
          <div className="tenant-registration-main">
            <form onSubmit={handleInvite} className="tenant-registration-form-card">
              <div className="tenant-registration-card-title">
                01 Informations du locataire
              </div>

              <div className="tenant-registration-grid">
                <div className="tenant-form-field">
                  <label htmlFor="prenom">Prénom <span>*</span></label>
                  <input
                    id="prenom"
                    name="prenom"
                    value={form.prenom}
                    onChange={(event) => setForm((previous) => ({ ...previous, prenom: event.target.value }))}
                    placeholder="Nadia"
                    required
                  />
                </div>

                <div className="tenant-form-field">
                  <label htmlFor="nom">Nom <span>*</span></label>
                  <input
                    id="nom"
                    name="nom"
                    value={form.nom}
                    onChange={(event) => setForm((previous) => ({ ...previous, nom: event.target.value }))}
                    placeholder="Coulibaly"
                    required
                  />
                </div>

                <div className="tenant-form-field tenant-form-field-full">
                  <label htmlFor="email">Adresse e-mail <span>*</span></label>
                  <input
                    id="email"
                    name="email"
                    type="email"
                    value={form.email}
                    onChange={(event) => setForm((previous) => ({ ...previous, email: event.target.value }))}
                    placeholder="nadia.coulibaly@email.com"
                    required
                  />
                </div>

                <div className="tenant-form-field tenant-form-field-full">
                  <label htmlFor="telephone">Téléphone (facultatif)</label>
                  <input
                    id="telephone"
                    name="telephone"
                    value={form.telephone}
                    onChange={(event) => setForm((previous) => ({ ...previous, telephone: event.target.value }))}
                    placeholder="+225 07 00 00 00 00"
                  />
                </div>
              </div>

              {message && <div className="tenant-registration-alert">{message}</div>}

              <div className="tenant-registration-actionrow">
                <div className="tenant-registration-required-note">
                  <span>*</span> Champs obligatoires
                </div>
                <div className="tenant-registration-actions">
                  <button
                    type="button"
                    className="tenant-btn-secondary"
                    onClick={() => setInviteOpen(false)}
                  >
                    Annuler
                  </button>
                  <button
                    type="submit"
                    className="tenant-btn-primary"
                    disabled={submitting}
                  >
                    {submitting ? "Envoi..." : "Inscrire et envoyer l’accès"}
                    {!submitting && <span>→</span>}
                  </button>
                </div>
              </div>
            </form>

            <section className="tenant-registration-access-card">
              <div>
                <h2>02 Création de l’accès</h2>
                <div className="tenant-registration-access-role">
                  Rôle attribué : <strong>Locataire</strong>
                </div>
              </div>
              <p>
                Un mot de passe temporaire sera généré et envoyé par e-mail.<br />
                Le locataire devra le remplacer lors de sa première connexion.
              </p>
            </section>
          </div>

          <aside className="tenant-registration-side-card">
            <div className="tenant-registration-card-title">Un accès, en trois étapes</div>
            <ol className="tenant-registration-steps">
              <li>
                <span>1</span>
                <div>
                  <strong>Inscrire le locataire</strong>
                  <p>Enregistrez son nom et son adresse e-mail.</p>
                </div>
              </li>
              <li>
                <span>2</span>
                <div>
                  <strong>Envoyer les identifiants</strong>
                  <p>Il reçoit un accès temporaire personnel.</p>
                </div>
              </li>
              <li>
                <span>3</span>
                <div>
                  <strong>Activer son espace</strong>
                  <p>Il choisit son mot de passe définitif.</p>
                </div>
              </li>
            </ol>
          </aside>
        </div>
      </div>
    );
  }

  return (
    <div className="users-page">
      {message && (
        <div className="tenant-registration-alert success">{message}</div>
      )}
      <div className="users-header-row">
        <div>
          <h1>Utilisateurs & accès</h1>
          <p>Des comptes sécurisés, des rôles clairement définis.</p>
        </div>
        <button
          type="button"
          className="invite-btn"
          onClick={() => {
            setForm(initialForm);
            setMessage("");
            setInviteOpen(true);
          }}
        >
          <ActionIcon name="tenant" />
          <span>Inviter un locataire</span>
        </button>
      </div>
      <div className="users-summary-grid">
        <div className="user-summary-card">
          <span>Utilisateurs</span>
          <strong>{rows.length}</strong>
          <small>
            {activeCount} administrateurs • {rows.length - activeCount} locataires
          </small>
        </div>
        <div className="user-summary-card">
          <span>Invitations en attente</span>
          <strong>{pendingCount}</strong>
          <small>Mails de passe temporaire transmis</small>
        </div>
        <div className="user-summary-card">
          <span>Comptes actifs</span>
          <strong>{activeCount}</strong>
          <small>Accès à l’espace personnel</small>
        </div>
      </div>
      <div className="users-toolbar">
        <label className="users-search-wrap">
          <span className="search-icon">⌕</span>
          <input
            value={search}
            onChange={(event) => {
              setSearch(event.target.value);
              setPage(1);
            }}
            placeholder="Rechercher un nom, un e-mail..."
          />
        </label>
        <div className="users-select-wrap">
          <select
            value={roleFilter}
            onChange={(event) => {
              setRoleFilter(event.target.value);
              setPage(1);
            }}
          >
            <option>Tous les rôles</option>
            <option>Administrateur</option>
            <option>Locataire</option>
          </select>
        </div>
        <div className="users-select-wrap">
          <select
            value={statusFilter}
            onChange={(event) => {
              setStatusFilter(event.target.value);
              setPage(1);
            }}
          >
            <option>Tous les statuts</option>
            <option>Actif</option>
            <option>En attente</option>
          </select>
        </div>
      </div>
      <div className="users-table-panel">
        <table className="users-table">
          <thead>
            <tr>
              <th>Utilisateur</th>
              <th>Adresse e-mail</th>
              <th>Rôle</th>
              <th>Statut</th>
              <th>Dernière connexion</th>
              <th />
            </tr>
          </thead>
          <tbody>
            {visible.length ? (
              visible.map((row) => (
                <tr key={row.id}>
                  <td>
                    <strong>
                      {row.prenom} {row.nom}
                    </strong>
                  </td>
                  <td>{row.email}</td>
                  <td>
                    <span
                      className={`role-badge ${
                        row.role === "Administrateur" ? "admin" : "tenant"
                      }`}
                    >
                      {row.role}
                    </span>
                  </td>
                  <td>
                    <span
                      className={`status-badge ${
                        row.statut === "ACTIF" ? "active" : "pending"
                      }`}
                    >
                      {row.statut === "ACTIF" ? "Actif" : "En attente"}
                    </span>
                  </td>
                  <td>{formatConnection(row.derniereConnexion)}</td>
                  <td className="users-actions-col">
                    <button
                      type="button"
                      className="more-btn"
                      aria-label="Actions"
                    >
                      •••
                    </button>
                  </td>
                </tr>
              ))
            ) : (
              <tr>
                <td
                  colSpan="6"
                  style={{ textAlign: "center", height: "220px" }}
                >
                  Aucun utilisateur trouvé.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
      <div className="users-footer">
        <span>
          {filtered.length} utilisateurs affichés - {rows.length} au total
        </span>
        <div className="users-pagination">
          <button
            type="button"
            className="pagination-arrow"
            disabled={page === 1}
            onClick={() => setPage((value) => Math.max(1, value - 1))}
          >
            ‹
          </button>
          {Array.from({ length: totalPages }, (_, index) => index + 1).map(
            (number) => (
              <button
                type="button"
                key={number}
                className={`page-number ${
                  number === page ? "active" : ""
                }`}
                onClick={() => setPage(number)}
              >
                {number}
              </button>
            )
          )}
          <button
            type="button"
            className="pagination-arrow"
            disabled={page === totalPages}
            onClick={() => setPage((value) => Math.min(totalPages, value + 1))}
          >
            ›
          </button>
        </div>
      </div>
    </div>
  );
}

export default LocatairesPage;