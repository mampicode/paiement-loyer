import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../../context/AuthContext";
import { useSelectedContrat } from "../../context/ContratLocataireContext";
import { getPaiementsContrat, getImpayesEnCours } from "../../services/paiementService";
import "./ContratLocataire.css";

const money = (value) => `${Number(value || 0).toLocaleString("fr-FR")} Ar`;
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

const dateText = (value) => {
  if (!value) return "—";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  return date.toLocaleDateString("fr-FR", { day: "2-digit", month: "long", year: "numeric" });
};

function ContratLocataire() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const { contratSelectionne, loading: contratsLoading } = useSelectedContrat();
  const [paiements, setPaiements] = useState([]);
  const [impayes, setImpayes] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const load = async () => {
      setLoading(true);
      try {
        const idContrat = contratSelectionne?.idContrat;
        const [paiementData, impayeData] = await Promise.all([
          idContrat ? getPaiementsContrat(idContrat).catch(() => []) : Promise.resolve([]),
          getImpayesEnCours().catch(() => []),
        ]);
        setPaiements(Array.isArray(paiementData) ? paiementData : []);
        setImpayes(Array.isArray(impayeData) ? impayeData : []);
      } finally {
        setLoading(false);
      }
    };
    if (!contratsLoading) load();
  }, [contratSelectionne, contratsLoading]);

  const contrat = contratSelectionne;

  const lot = contrat?.lot || {};
  const foyer = lot.foyer || {};
  const locataire = contrat?.locataire || {};
  const locataireUser = locataire.utilisateur || locataire;
  const tenantName = `${locataireUser.prenom || user?.prenom || ""} ${locataireUser.nom || user?.nom || "Locataire"}`.trim();
  const typeLot = lot.typeLot || "Appartement";
  const lotNumber = lot.numero || "";
  const montantLoyer = Number(contrat?.montantLoyer || lot.loyerBase || 0);

  const paid = paiements
    .filter((item) => String(item.statut || "VALIDE").toUpperCase() === "VALIDE")
    .reduce((sum, item) => sum + Number(item.montant || 0), 0);
  const impaye = impayes.find((item) => String(item.contrat?.idContrat) === String(contrat?.idContrat));
  const solde = impaye?.montantDu != null
    ? Number(impaye.montantDu)
    : Math.max(0, montantLoyer - paid);

  const address = foyer.adresse
    ? `${foyer.quartier ? `${foyer.quartier} • ` : ""}${foyer.adresse}${foyer.ville ? ` • ${foyer.ville}` : ""}`
    : "Adresse non renseignée";

  const echeanceText = "le 5 du mois au plus tard";

  const duePeriodLabel = (() => {
    const start = contrat?.dateDebut ? new Date(contrat.dateDebut) : new Date();
    const cursor = Number.isNaN(start.getTime()) ? new Date() : new Date(start.getFullYear(), start.getMonth(), 1);

    for (let index = 0; index < 120; index += 1) {
      const key = `${cursor.getFullYear()}-${String(cursor.getMonth() + 1).padStart(2, "0")}`;
      const paidForPeriod = paiements
        .filter((item) => String(item.statut || "VALIDE").toUpperCase() === "VALIDE" && periodKey(item.periode) === key)
        .reduce((sum, item) => sum + Number(item.montant || 0), 0);

      if (paidForPeriod < montantLoyer - 0.009) {
        return `${monthNames[cursor.getMonth()]} ${cursor.getFullYear()}`;
      }
      cursor.setMonth(cursor.getMonth() + 1);
    }

    return "PÉRIODE SOLDÉE";
  })();

  return (
    <div className="locataire-contract-page">
      <div className="locataire-contract-heading">
        <div>
          <h1>Mon contrat de location</h1>
          <p>Les informations essentielles de votre logement et vos échéances.</p>
        </div>
        {contrat && <span className="locataire-contract-active">Contrat actif</span>}
      </div>

      {loading ? (
        <div className="locataire-contract-loading">Chargement du contrat…</div>
      ) : !contrat ? (
        <div className="locataire-contract-empty">Aucun contrat actif n’est associé à votre compte.</div>
      ) : (
        <div className="locataire-contract-layout">
          <section className="locataire-contract-main">
            <div className="locataire-contract-reference">CTR-{String(contrat.idContrat || "").padStart(6, "0")}</div>
            <h2>{foyer.nom || "Logement"} • {typeLot} {lotNumber}</h2>
            <p className="locataire-contract-address">{address}</p>

            <div className="locataire-contract-info-grid">
              <div><span>Titulaire du contrat</span><strong>{tenantName}</strong></div>
              <div><span>Type de lot</span><strong>{typeLot}</strong></div>
              <div><span>Date de début</span><strong>{dateText(contrat.dateDebut)}</strong></div>
              <div><span>Date de fin</span><strong>{dateText(contrat.dateFin)}</strong></div>
              <div><span>Loyer mensuel</span><strong>{money(montantLoyer)}</strong></div>
              <div><span>Jour d’échéance</span><strong>Le 5 de chaque mois</strong></div>
            </div>

            <div className="locataire-contract-next">
              <strong>Votre prochaine échéance</strong>
              <p>{money(montantLoyer)} à régler {echeanceText}</p>
            </div>
          </section>

          <aside className="locataire-contract-sidebar">
            <div className="locataire-manager-card">
              <h2>Votre gestionnaire</h2>
              <strong>Service de gestion locative</strong>
              <p>Pour une demande liée au logement, utilisez votre espace réclamations.</p>
              <button type="button" onClick={() => navigate("/locataire/reclamations")}>Signaler un problème <span>→</span></button>
            </div>

            <div className="locataire-contract-solde">
              <span>SOLDE DE {duePeriodLabel.toUpperCase()}</span>
              <strong>{money(solde)}</strong>
              <small>Situation calculée selon les paiements validés</small>
              <button type="button" onClick={() => navigate("/locataire/paiements/declarer")}>Déclarer un paiement <span>→</span></button>
            </div>
          </aside>
        </div>
      )}
    </div>
  );
}

export default ContratLocataire;
