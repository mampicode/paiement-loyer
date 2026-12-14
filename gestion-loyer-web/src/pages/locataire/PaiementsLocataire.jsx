import { useEffect, useMemo, useState } from "react";
import { useAuth } from "../../context/AuthContext";
import { getContratsLocataire } from "../../services/contratService";
import { getPaiementsContrat, getImpayesEnCours, createPaiement } from "../../services/paiementService";
import { getDocumentsUtilisateur } from "../../services/locataireService";
import { useLocation, useNavigate } from "react-router-dom";
import { useToast } from "../../context/ToastContext";
import { useSelectedContrat } from "../../context/ContratLocataireContext";
import "./PaiementsLocataire.css";
import SecureFile from "../../components/SecureFile";
import PaymentReceiptModal from "../../components/PaymentReceiptModal";
import ActionIcon from "../../components/ActionIcon";

const money = (value) => `${Number(value || 0).toLocaleString("fr-FR")} Ar`;

const dateText = (value) => {
  if (!value) return "—";
  const date = new Date(value);
  return Number.isNaN(date.getTime())
    ? value
    : date.toLocaleDateString("fr-FR", { day: "2-digit", month: "short", year: "numeric" });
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

function PaiementsLocataire() {
  const { user } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();
  const { toast } = useToast();
  const { contratSelectionne, loading: contratsLoading } = useSelectedContrat();
  const [contrats, setContrats] = useState([]);
  const [paiements, setPaiements] = useState([]);
  const [impayes, setImpayes] = useState([]);
  const [annee, setAnnee] = useState(String(new Date().getFullYear()));
  const [page, setPage] = useState(1);
  const [message, setMessage] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const currentMonthLabel = `${["Janvier", "Février", "Mars", "Avril", "Mai", "Juin", "Juillet", "Août", "Septembre", "Octobre", "Novembre", "Décembre"][new Date().getMonth()]} ${new Date().getFullYear()}`;
  const [form, setForm] = useState({ periode: currentMonthLabel, montant: "", datePaiement: new Date().toISOString().slice(0, 10), modePaiement: "MOBILE_MONEY", reference: "" });
  const [receiptModalOpen, setReceiptModalOpen] = useState(false);
  const [currentPayment, setCurrentPayment] = useState(null);
  const [pendingPayment, setPendingPayment] = useState(location.state?.declarationPending ? location.state.payment : null);
  const [documents, setDocuments] = useState([]);
  const [proofDocument, setProofDocument] = useState(null);
  const pageSize = 6;

  const load = async () => {
    const idContrat = contratSelectionne?.idContrat;
    const idLocataire = user?.id || user?.idUtilisateur;
    const [paiementData, impayeData, documentData] = await Promise.all([
      idContrat ? getPaiementsContrat(idContrat).catch(() => []) : Promise.resolve([]),
      getImpayesEnCours().catch(() => []),
      idLocataire ? getDocumentsUtilisateur(idLocataire).catch(() => []) : Promise.resolve([]),
    ]);
    setPaiements(Array.isArray(paiementData) ? paiementData : []);
    setImpayes(Array.isArray(impayeData) ? impayeData : []);
    setDocuments(Array.isArray(documentData) ? documentData : []);
  };

  useEffect(() => {
    if (!contratsLoading) load();
  }, [contratSelectionne, contratsLoading]);

  const contrat = contratSelectionne;
  const lot = contrat?.lot || {};
  const montantLoyer = Number(contrat?.montantLoyer || lot.loyerBase || 0);
  const validPayments = paiements.filter((item) => String(item.statut || "VALIDE").toUpperCase() === "VALIDE");
  const totalPaid = validPayments.reduce((sum, item) => sum + Number(item.montant || 0), 0);
  const impaye = impayes.find((item) => String(item.contrat?.idContrat) === String(contrat?.idContrat));
  const start = contrat?.dateDebut ? new Date(contrat.dateDebut) : new Date();
  const cursor = Number.isNaN(start.getTime()) ? new Date() : new Date(start.getFullYear(), start.getMonth(), 1);
  let duePeriodLabel = "Période à déterminer";
  let duePaid = 0;

  for (let index = 0; index < 120; index += 1) {
    const key = `${cursor.getFullYear()}-${String(cursor.getMonth() + 1).padStart(2, "0")}`;
    const paidForPeriod = validPayments
      .filter((item) => periodKey(item.periode) === key)
      .reduce((sum, item) => sum + Number(item.montant || 0), 0);

    if (paidForPeriod < montantLoyer - 0.009) {
      duePeriodLabel = `${monthNames[cursor.getMonth()]} ${cursor.getFullYear()}`;
      duePaid = paidForPeriod;
      break;
    }
    cursor.setMonth(cursor.getMonth() + 1);
  }

  const solde = Math.max(0, montantLoyer - duePaid);

  const filtered = useMemo(() => paiements.filter((item) => {
    if (annee === "Toutes les années") return true;
    const year = item.datePaiement ? new Date(item.datePaiement).getFullYear() : new Date().getFullYear();
    return String(year) === annee;
  }).sort((a, b) => new Date(b.datePaiement || 0) - new Date(a.datePaiement || 0)), [paiements, annee]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize));
  const visible = filtered.slice((page - 1) * pageSize, page * pageSize);

  useEffect(() => { if (page > totalPages) setPage(totalPages); }, [page, totalPages]);

  const openDeclaration = () => {
    setForm((previous) => ({ ...previous, montant: String(Math.max(0, solde)), reference: `DECL-${new Date().toISOString().slice(2, 10).replace(/-/g, "")}-001` }));
    setMessage("");
    navigate("/locataire/paiements/declarer");
  };

  const submitDeclaration = async (event) => {
    event.preventDefault();
    if (!contrat?.idContrat || Number(form.montant) <= 0) {
      setMessage("Sélectionnez un montant valide pour déclarer votre paiement.");
      return;
    }
    setSubmitting(true);
    setMessage("");
    try {
      await createPaiement(contrat.idContrat, {
        montant: Number(form.montant),
        datePaiement: form.datePaiement,
        modePaiement: form.modePaiement,
        periode: form.periode,
        reference: form.reference,
        statut: "EN_ATTENTE",
      });
      setMessage("Votre déclaration est prise en compte et attend la validation du gestionnaire.");
      toast.success("Paiement déclaré avec succès.");
      toast("Déclaration envoyée", "Elle attend la validation du gestionnaire.");
      toast.warning("Votre déclaration attend la validation", "Le paiement sera pris en compte après contrôle du gestionnaire.");
      await load();
    } catch (error) {
      const message = error?.response?.data?.message || "La déclaration n’a pas pu être enregistrée.";
      setMessage(message);
      toast.error(message);
    } finally {
      setSubmitting(false);
    }
  };

  const modeLabel = (mode) => ({ MOBILE_MONEY: "Mobile Money", ESPECES: "Espèces" }[mode] || "Espèces");

  useEffect(() => {
    if (!pendingPayment) return;

    const reference = pendingPayment.reference;
    const validated = paiements.find((payment) =>
      String(payment.statut || "").toUpperCase() === "VALIDE" &&
      (reference ? String(payment.reference || "") === String(reference) :
        Number(payment.montant) === Number(pendingPayment.montant))
    );

    if (validated) {
      setCurrentPayment(validated);
      setReceiptModalOpen(true);
      setPendingPayment(null);
    }
  }, [paiements, pendingPayment]);

  useEffect(() => {
    if (!pendingPayment || contratsLoading) return;
    const interval = window.setInterval(load, 8000);
    return () => window.clearInterval(interval);
  }, [pendingPayment, contratsLoading, contratSelectionne]);

  return (
    <div className="locataire-paiements-page">
      <div className="locataire-paiements-heading"><div><h1>Mes paiements</h1><p>Consultez vos règlements et le solde de votre loyer.</p></div><button type="button" className="locataire-declare-button" onClick={openDeclaration}><ActionIcon name="payment" /><span>Déclarer un paiement</span></button></div>

      {message && <div className="locataire-paiements-message" role="status">{message}</div>}
      {pendingPayment && (
        <div className="locataire-paiements-pending" role="status">
          <span>Demande envoyée</span>
          <strong>Votre paiement attend une confirmation du gestionnaire.</strong>
          <small>Vous serez notifié dès que l’encaissement sera validé.</small>
        </div>
      )}

      <div className="locataire-paiements-metrics">
        <div><span>Total réglé</span><strong>{money(totalPaid)}</strong><small>{validPayments.length} paiements validés</small></div>
        <div><span>Reste à payer</span><strong>{money(solde)}</strong><small>Loyer de {duePeriodLabel}</small></div>
        <div><span>Loyer mensuel</span><strong>{money(montantLoyer)}</strong><small>{contrat ? `Échéance le ${dateText(contrat.dateFin)}` : "Aucun contrat actif"}</small></div>
      </div>

      <div className="locataire-paiements-notice">Une déclaration est prise en compte dans votre solde après validation par le gestionnaire.</div>

      <section className="locataire-paiements-history">
        <div className="locataire-paiements-history-header"><h2>Historique des paiements</h2><select value={annee} onChange={(event) => { setAnnee(event.target.value); setPage(1); }}><option value="Toutes les années">Toutes les années</option>{[0, 1, 2].map((ecart) => <option key={ecart}>{new Date().getFullYear() - ecart}</option>)}</select></div>
        <div className="locataire-paiements-table-wrap">
          <table className="locataire-paiements-table"><thead><tr><th>Période</th><th>Date</th><th>Montant</th><th>Mode</th><th>Référence</th><th>Justificatif</th><th>Statut</th></tr></thead><tbody>
            {visible.length ? visible.map((paiement) => {
              const statut = String(paiement.statut || "VALIDE").toUpperCase();
              const proof = documents.find((document) =>
                document.typeDocument === "JUSTIFICATIF_PAIEMENT" &&
                (String(document.paiementId || "") === String(paiement.idPaiement) ||
                  String(document.paiement?.idPaiement || "") === String(paiement.idPaiement))
              );
              return <tr key={paiement.idPaiement}><td>{paiement.periode || currentMonthLabel}</td><td>{dateText(paiement.datePaiement)}</td><td><strong>{money(paiement.montant)}</strong></td><td>{modeLabel(paiement.modePaiement)}</td><td>{paiement.reference || `PAY-${paiement.idPaiement}`}</td><td>{proof ? <button type="button" className="locataire-proof-button" onClick={() => setProofDocument(proof)}>Voir l’image</button> : <span>—</span>}</td><td><span className={`locataire-paiement-status ${statut === "EN_ATTENTE" ? "pending" : ""}`}>{statut === "EN_ATTENTE" ? "En attente" : statut === "ANNULE" ? "Annulé" : "Validé"}</span></td></tr>;
            }) : <tr><td colSpan="7" className="locataire-paiements-empty">Aucun paiement trouvé.</td></tr>}
          </tbody></table>
        </div>
      </section>

      <div className="locataire-paiements-footer"><span>{filtered.length} paiements affichés - {paiements.length} au total</span><div className="locataire-paiements-pagination"><button type="button" disabled={page === 1} onClick={() => setPage((value) => Math.max(1, value - 1))}>‹</button>{Array.from({ length: totalPages }, (_, index) => index + 1).map((number) => <button type="button" key={number} className={number === page ? "active" : ""} onClick={() => setPage(number)}>{number}</button>)}<button type="button" disabled={page === totalPages} onClick={() => setPage((value) => Math.min(totalPages, value + 1))}>›</button></div></div>

      {receiptModalOpen && (
        <PaymentReceiptModal
          open={receiptModalOpen}
          payment={currentPayment}
          onClose={() => setReceiptModalOpen(false)}
        />
      )}

      {proofDocument && (
        <div className="locataire-proof-backdrop" role="presentation" onClick={() => setProofDocument(null)}>
          <section className="locataire-proof-modal" role="dialog" aria-modal="true" aria-label="Justificatif du paiement" onClick={(event) => event.stopPropagation()}>
            <header>
              <div><strong>Justificatif du paiement</strong><span>{proofDocument.nom || "Pièce jointe"}</span></div>
              <button type="button" onClick={() => setProofDocument(null)} aria-label="Fermer">×</button>
            </header>
            {["JPG", "JPEG", "PNG", "GIF", "WEBP"].includes(String(proofDocument.format || "").toUpperCase()) ? (
              <SecureFile id={proofDocument.idDocument} alt={proofDocument.nom || "Justificatif de paiement"} />
            ) : (
              <SecureFile id={proofDocument.idDocument} type="cadre" alt="Justificatif du paiement" />
            )}
          </section>
        </div>
      )}
    </div>
  );
}

export default PaiementsLocataire;
