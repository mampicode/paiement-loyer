import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import "./DashboardLocataire.css";
import { useAuth } from "../../context/AuthContext";
import { getPaiementsContrat, getImpayesEnCours } from "../../services/paiementService";
import { getReclamationsLocataire } from "../../services/reclamationService";
import { useSelectedContrat } from "../../context/ContratLocataireContext";

const money = (value) => `${Number(value || 0).toLocaleString("fr-FR")} Ar`;
const dateText = (value) => {
  if (!value) return "—";
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? value : date.toLocaleDateString("fr-FR", { day: "2-digit", month: "short", year: "numeric" });
};
const monthNames = ["Janvier", "Février", "Mars", "Avril", "Mai", "Juin", "Juillet", "Août", "Septembre", "Octobre", "Novembre", "Décembre"];

const periodKey = (periode) => {
  if (!periode) return "";
  const normalized = String(periode).toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");
  const match = normalized.match(/([a-z]+)\s+(\d{4})/);
  if (match) {
    const months = ["janvier", "fevrier", "mars", "avril", "mai", "juin", "juillet", "aout", "septembre", "octobre", "novembre", "decembre"];
    const index = months.indexOf(match[1]);
    if (index >= 0) return `${match[2]}-${String(index + 1).padStart(2, "0")}`;
  }
  const iso = normalized.match(/(\d{4})[-/](\d{1,2})/);
  return iso ? `${iso[1]}-${iso[2].padStart(2, "0")}` : "";
};

function DashboardLocataire() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const { contrats, contratSelectionne, loading: contratsLoading } = useSelectedContrat();
  const contratsCount = contrats.length;
  const [paiements, setPaiements] = useState([]);
  const [reclamations, setReclamations] = useState([]);
  const [impayes, setImpayes] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const idLocataire = user?.id || user?.idUtilisateur;
    const load = async () => {
      setLoading(true);
      try {
        const idContrat = contratSelectionne?.idContrat;
        const [paiementData, reclamationData, impayeData] = await Promise.all([
          idContrat ? getPaiementsContrat(idContrat).catch(() => []) : Promise.resolve([]),
          idLocataire ? getReclamationsLocataire(idLocataire).catch(() => []) : Promise.resolve([]),
          getImpayesEnCours().catch(() => []),
        ]);
        setPaiements(Array.isArray(paiementData) ? paiementData : []);
        setReclamations(Array.isArray(reclamationData) ? reclamationData : []);
        setImpayes(Array.isArray(impayeData) ? impayeData : []);
      } finally {
        setLoading(false);
      }
    };
    if (!contratsLoading) load();
  }, [user, contratSelectionne, contratsLoading]);

  const contrat = contratSelectionne;
  const lot = contrat?.lot || {};
  const foyer = lot.foyer || {};
  const impaye = impayes.find((item) => String(item.contrat?.idContrat) === String(contrat?.idContrat));
  const montantLoyer = Number(contrat?.montantLoyer || lot.loyerBase || 0);

  const start = contrat?.dateDebut ? new Date(contrat.dateDebut) : new Date();
  const cursor = Number.isNaN(start.getTime()) ? new Date() : new Date(start.getFullYear(), start.getMonth(), 1);
  let duePeriodLabel = "PÉRIODE À DÉTERMINER";
  let duePaid = 0;

  for (let index = 0; index < 120; index += 1) {
    const key = `${cursor.getFullYear()}-${String(cursor.getMonth() + 1).padStart(2, "0")}`;
    const paidForPeriod = paiements
      .filter((item) => String(item.statut || "VALIDE").toUpperCase() === "VALIDE" && periodKey(item.periode) === key)
      .reduce((sum, item) => sum + Number(item.montant || 0), 0);

    if (paidForPeriod < montantLoyer - 0.009) {
      duePeriodLabel = `${monthNames[cursor.getMonth()].toUpperCase()} ${cursor.getFullYear()}`;
      duePaid = paidForPeriod;
      break;
    }
    cursor.setMonth(cursor.getMonth() + 1);
  }

  const solde = Math.max(0, montantLoyer - duePaid);
  const progress = montantLoyer ? Math.min(100, (duePaid / montantLoyer) * 100) : 0;
  const openReclamations = reclamations.filter((item) => !["RESOLUE", "FERME", "FERMEE", "CLOTURE", "CLOTUREE"].includes(String(item.statut || "OUVERT").toUpperCase())).length;
  const sortedPayments = [...paiements].sort((a, b) => new Date(b.datePaiement || 0) - new Date(a.datePaiement || 0));
  const firstName = user?.prenom || "";

  return (
    <div className="locataire-dashboard">
      <div className="locataire-dashboard-heading">
        <div><h1>Bonjour {firstName},</h1><p>Bienvenue chez vous. Retrouvez votre situation locative en toute simplicité.</p></div>
        <span>{new Date().toLocaleDateString("fr-FR", { day: "numeric", month: "long", year: "numeric" })}</span>
      </div>

      <div className="locataire-dashboard-grid">
        <section className="locataire-rent-card">
          <div className="locataire-rent-card-header"><div><span>VOTRE RESTE À PAYER : {duePeriodLabel}</span><strong>{money(solde)}</strong></div><span className="locataire-rent-status">{loading ? "Chargement" : solde > 0 ? "Paiement à effectuer" : "À jour"}</span></div>
          <div className="locataire-rent-progress"><span>Loyer : {money(montantLoyer)} • Déjà réglé sur ce mois : {money(duePaid)}</span><div className="locataire-progress-track"><div style={{ width: `${progress}%` }} /></div></div>
          <div className="locataire-rent-actions"><button type="button" className="locataire-pay-button" onClick={() => navigate("/locataire/paiements/declarer")}>Déclarer un paiement <span>→</span></button><span>Échéance : le 5 de chaque mois</span></div>
        </section>

        <aside className="locataire-property-card">
          <span className="locataire-contract-status">{contrat ? "Contrat actif" : "Aucun contrat"}</span>
          <h2>{foyer.nom || "Aucun logement"}</h2>
          <p>{lot.numero ? `${lot.typeLot || "Appartement"} ${lot.numero}` : lot.typeLot || "—"}</p>
          <address>{foyer.adresse || "—"}</address>
          <button type="button" onClick={() => navigate("/locataire/contrat")}>Voir mon contrat <span>→</span></button>
        </aside>
      </div>

      <section className="locataire-reclamation-banner"><div><h2>Un problème dans votre logement ?</h2><p>{openReclamations ? `${openReclamations} réclamation(s) en cours` : "Aucune réclamation en cours"}</p></div><button type="button" onClick={() => navigate("/locataire/reclamations")}>Suivre mes réclamations <span>→</span></button></section>

      <section className="locataire-payment-history">
        <div className="locataire-payment-history-header"><h2>Historique des paiements</h2><button type="button" onClick={() => navigate("/locataire/paiements")}>Tout voir <span>→</span></button></div>
        <div className="locataire-payment-table-wrap"><table className="locataire-payment-table"><thead><tr><th>Période</th><th>Date</th><th>Montant</th><th>Mode</th><th>Référence</th><th>Statut</th></tr></thead><tbody>
          {sortedPayments.length ? sortedPayments.slice(0, 6).map((paiement) => (
            <tr key={paiement.idPaiement}><td>{paiement.periode || "—"}</td><td>{dateText(paiement.datePaiement)}</td><td><strong>{money(paiement.montant)}</strong></td><td>{paiement.modePaiement === "MOBILE_MONEY" ? "Mobile Money" : "Espèces"}</td><td>{paiement.reference || `PAY-${paiement.idPaiement}`}</td><td><span className="locataire-payment-status">{{ EN_ATTENTE: "En attente", ANNULE: "Annulé" }[String(paiement.statut || "").toUpperCase()] || "Validé"}</span></td></tr>
          )) : <tr><td colSpan="6" className="locataire-payment-empty">Aucun paiement enregistré.</td></tr>}
        </tbody></table></div>
      </section>
    </div>
  );
}

export default DashboardLocataire;