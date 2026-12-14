import { useEffect, useMemo, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../../context/AuthContext";
import { useToast } from "../../context/ToastContext";
import { getContratsLocataire } from "../../services/contratService";
import { getPaiementsContrat, getImpayesEnCours, createPaiement } from "../../services/paiementService";
import { uploadDocument } from "../../services/locataireService";
import { useSelectedContrat } from "../../context/ContratLocataireContext";
import "./DeclarerPaiementLocataire.css";

const money = (value) => `${Number(value || 0).toLocaleString("fr-FR")} Ar`;
const monthNames = ["Janvier", "Février", "Mars", "Avril", "Mai", "Juin", "Juillet", "Août", "Septembre", "Octobre", "Novembre", "Décembre"];

const periodKey = (periode) => {
  if (!periode) return "";
  const normalized = String(periode).toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");
  const match = normalized.match(/([a-z]+)\s+(\d{4})/);
  if (match) {
    const index = ["janvier", "fevrier", "mars", "avril", "mai", "juin", "juillet", "aout", "septembre", "octobre", "novembre", "decembre"].indexOf(match[1]);
    if (index >= 0) return `${match[2]}-${String(index + 1).padStart(2, "0")}`;
  }
  const iso = normalized.match(/(\d{4})[-/](\d{1,2})/);
  return iso ? `${iso[1]}-${iso[2].padStart(2, "0")}` : "";
};

function DeclarerPaiementLocataire() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const fileInputRef = useRef(null);
  const { toast } = useToast();
  const [contrats, setContrats] = useState([]);
  const [paiements, setPaiements] = useState([]);
  const [impayes, setImpayes] = useState([]);
  const [justificatif, setJustificatif] = useState(null);
  const [submitting, setSubmitting] = useState(false);
  const [message, setMessage] = useState("");
  const today = new Date();
  const initialPeriode = `${monthNames[today.getMonth()]} ${today.getFullYear()}`;
  const [form, setForm] = useState({
    periode: initialPeriode,
    montant: "",
    datePaiement: new Date().toISOString().slice(0, 10),
    modePaiement: "ESPECES",
    reference: "",
  });

  const { contratSelectionne, loading: contratsLoading } = useSelectedContrat();

  useEffect(() => {
    const load = async () => {
      const idContrat = contratSelectionne?.idContrat;
      const [paiementData, impayeData] = await Promise.all([
        idContrat ? getPaiementsContrat(idContrat).catch(() => []) : Promise.resolve([]),
        getImpayesEnCours().catch(() => []),
      ]);
      setPaiements(Array.isArray(paiementData) ? paiementData : []);
      setImpayes(Array.isArray(impayeData) ? impayeData : []);
    };
    if (!contratsLoading) load();
  }, [contratSelectionne, contratsLoading]);

  const contrat = contratSelectionne;
  const lot = contrat?.lot || {};
  const foyer = lot.foyer || {};
  const montantLoyer = Number(contrat?.montantLoyer || lot.loyerBase || 0);
  const registered = paiements.filter((item) => String(item.statut || "VALIDE").toUpperCase() === "VALIDE").reduce((sum, item) => sum + Number(item.montant || 0), 0);
  const impaye = impayes.find((item) => String(item.contrat?.idContrat) === String(contrat?.idContrat));
  const solde = impaye?.montantDu != null ? Number(impaye.montantDu) : Math.max(0, montantLoyer - registered);

  const periodOptions = useMemo(() => {
    if (!contrat) return [];

    const start = contrat.dateDebut ? new Date(contrat.dateDebut) : new Date();
    if (Number.isNaN(start.getTime())) return [];

    const cursor = new Date(start.getFullYear(), start.getMonth(), 1);
    const limit = new Date(cursor.getFullYear() + 10, cursor.getMonth(), 1);

    while (cursor <= limit) {
      const key = `${cursor.getFullYear()}-${String(cursor.getMonth() + 1).padStart(2, "0")}`;
      const paid = paiements
        .filter((payment) => String(payment.statut || "VALIDE").toUpperCase() === "VALIDE" && periodKey(payment.periode) === key)
        .reduce((sum, payment) => sum + Number(payment.montant || 0), 0);

      if (paid < montantLoyer - 0.009) {
        return [{ key, label: `${monthNames[cursor.getMonth()]} ${cursor.getFullYear()}` }];
      }

      cursor.setMonth(cursor.getMonth() + 1);
    }

    return [];
  }, [contrat, paiements, montantLoyer]);

  useEffect(() => {
    if (!periodOptions.length) return;
    const currentStillAvailable = periodOptions.find((option) => option.label === form.periode);
    if (!currentStillAvailable) {
      setForm((previous) => ({
        ...previous,
        periode: periodOptions[0].label,
        montant: String(Math.max(0, montantLoyer - paiements
          .filter((payment) => periodKey(payment.periode) === periodOptions[0].key)
          .reduce((sum, payment) => sum + Number(payment.montant || 0), 0))),
      }));
    }
  }, [periodOptions]);

  const handleFile = (event) => {
    const file = event.target.files?.[0] || null;
    if (!file) return;
    const allowed = ["application/pdf", "image/jpeg", "image/png"];
    if (!allowed.includes(file.type)) {
      setMessage("Le justificatif doit être au format PDF, JPG ou PNG.");
      event.target.value = "";
      setJustificatif(null);
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      setMessage("Le justificatif ne doit pas dépasser 5 Mo.");
      event.target.value = "";
      setJustificatif(null);
      return;
    }
    setMessage("");
    setJustificatif(file);
  };

  const generateEspacesReference = () => {
    const now = new Date();
    const date = now.toISOString().slice(2, 10).replace(/-/g, "");
    return `ESP-${date}-${String(Date.now()).slice(-4)}`;
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    if (!contrat?.idContrat) {
      setMessage("Aucun contrat actif n’est associé à votre compte.");
      return;
    }
    if (Number(form.montant) <= 0) {
      setMessage("Le montant reçu doit être supérieur à zéro.");
      return;
    }
    const selectedPeriod = periodOptions.find((option) => option.label === form.periode);
    const selectedReserved = selectedPeriod
      ? paiements
          .filter((payment) => !["ANNULE", "ANNULÉ"].includes(String(payment.statut || "").toUpperCase()) && periodKey(payment.periode) === selectedPeriod.key)
          .reduce((sum, payment) => sum + Number(payment.montant || 0), 0)
      : 0;
    const selectedValidated = selectedPeriod
      ? paiements
          .filter((payment) => String(payment.statut || "VALIDE").toUpperCase() === "VALIDE" && periodKey(payment.periode) === selectedPeriod.key)
          .reduce((sum, payment) => sum + Number(payment.montant || 0), 0)
      : 0;
    const selectedPending = selectedPeriod
      ? paiements
          .filter((payment) => String(payment.statut || "").toUpperCase() === "EN_ATTENTE" && periodKey(payment.periode) === selectedPeriod.key)
          .reduce((sum, payment) => sum + Number(payment.montant || 0), 0)
      : 0;
    const selectedRemaining = Math.max(0, montantLoyer - selectedReserved);
    const selectedPeriodRemainder = Math.max(0, montantLoyer - selectedValidated);
    if (!selectedPeriod || selectedRemaining <= 0) {
      setMessage("Cette période est déjà payée en totalité. Choisissez un mois suivant.");
      return;
    }
    if (Number(form.montant) > selectedRemaining) {
      setMessage(`Le reste à payer pour cette période est de ${money(selectedRemaining)}.`);
      return;
    }
    setSubmitting(true);
    setMessage("");
    try {
      const paymentReference = form.modePaiement === "MOBILE_MONEY"
        ? form.reference.trim()
        : generateEspacesReference();

      if (!paymentReference) {
        setMessage("Veuillez saisir la référence du paiement Mobile Money.");
        setSubmitting(false);
        return;
      }

      const paymentResponse = await createPaiement(contrat.idContrat, {
        montant: Number(form.montant),
        datePaiement: form.datePaiement,
        modePaiement: form.modePaiement,
        periode: form.periode,
        reference: paymentReference,
        statut: "EN_ATTENTE",
      });
      const idLocataire = user?.id || user?.idUtilisateur;
      if (justificatif && idLocataire) {
        await uploadDocument(
          idLocataire,
          "JUSTIFICATIF_PAIEMENT",
          justificatif,
          paymentResponse?.idPaiement,
          contrat.idContrat
        );
      }
      toast.success("Déclaration de paiement envoyée avec succès.");
      navigate("/locataire/paiements", {
        replace: true,
        state: {
          declarationPending: true,
          payment: paymentResponse || {
            montant: Number(form.montant),
            datePaiement: form.datePaiement,
            modePaiement: form.modePaiement,
            periode: form.periode,
            reference: form.reference,
            statut: "EN_ATTENTE",
          },
        },
      });
    } catch (error) {
      const message = error?.response?.data?.message || "La déclaration n’a pas pu être enregistrée.";
      setMessage(message);
      toast.error(message);
    } finally {
      setSubmitting(false);
    }
  };

  const selectedPeriod = periodOptions.find((option) => option.label === form.periode);
  const selectedReserved = selectedPeriod
    ? paiements
        .filter((payment) => !["ANNULE", "ANNULÉ"].includes(String(payment.statut || "").toUpperCase()) && periodKey(payment.periode) === selectedPeriod.key)
        .reduce((sum, payment) => sum + Number(payment.montant || 0), 0)
    : 0;
  const selectedValidated = selectedPeriod
    ? paiements
        .filter((payment) => String(payment.statut || "VALIDE").toUpperCase() === "VALIDE" && periodKey(payment.periode) === selectedPeriod.key)
        .reduce((sum, payment) => sum + Number(payment.montant || 0), 0)
    : 0;
  const selectedPending = selectedPeriod
    ? paiements
        .filter((payment) => String(payment.statut || "").toUpperCase() === "EN_ATTENTE" && periodKey(payment.periode) === selectedPeriod.key)
        .reduce((sum, payment) => sum + Number(payment.montant || 0), 0)
    : 0;
  const selectedRemaining = Math.max(0, montantLoyer - selectedReserved);
  const selectedPeriodRemainder = Math.max(0, montantLoyer - selectedValidated);

  const latestPayment = paiements
    .filter((payment) => !["ANNULE", "ANNULÉ"].includes(String(payment.statut || "").toUpperCase()))
    .slice()
    .sort((a, b) => {
      const dateA = new Date(a.dateCreation || a.datePaiement || 0).getTime();
      const dateB = new Date(b.dateCreation || b.datePaiement || 0).getTime();
      if (dateB !== dateA) return dateB - dateA;
      return Number(b.idPaiement || 0) - Number(a.idPaiement || 0);
    })[0] || null;

  const latestPeriodKey = latestPayment ? periodKey(latestPayment.periode) : "";
  const latestPeriodPayments = latestPeriodKey
    ? paiements.filter((payment) => periodKey(payment.periode) === latestPeriodKey)
    : [];
  const latestValidated = latestPeriodPayments
    .filter((payment) => String(payment.statut || "VALIDE").toUpperCase() === "VALIDE")
    .reduce((sum, payment) => sum + Number(payment.montant || 0), 0);
  const latestPending = latestPeriodPayments
    .filter((payment) => String(payment.statut || "").toUpperCase() === "EN_ATTENTE")
    .reduce((sum, payment) => sum + Number(payment.montant || 0), 0);
  const latestPeriodRemainder = Math.max(0, montantLoyer - latestValidated);

  return (
    <div className="locataire-declaration-page">
      <button type="button" className="locataire-declaration-back" onClick={() => navigate("/locataire/paiements")}>‹ <span>Mes paiements</span></button>
      <div className="locataire-declaration-heading"><h1>Déclarer un paiement</h1><p>Vous avez déjà réglé votre loyer ? Transmettez les informations au gestionnaire.</p></div>
      {message && <div className="locataire-declaration-message" role="status">{message}</div>}

      <form onSubmit={handleSubmit} className="locataire-declaration-layout">
        <section className="locataire-declaration-form-card">
          <h2>Informations du règlement</h2>
          <div className="locataire-declaration-grid">
            <label>Période concernée <span>*</span><select value={form.periode} onChange={(event) => {
              const option = periodOptions.find((item) => item.label === event.target.value);
              const reserved = option ? paiements
                .filter((payment) => periodKey(payment.periode) === option.key)
                .reduce((sum, payment) => sum + Number(payment.montant || 0), 0) : 0;
              setForm((previous) => ({ ...previous, periode: event.target.value, montant: String(Math.max(0, montantLoyer - reserved)) }));
            }}>{periodOptions.map((option) => <option key={option.key}>{option.label}</option>)}</select></label>
            <label>Montant payé (Ar) <span>*</span><input type="number" min="1" max={selectedRemaining || undefined} value={form.montant} onChange={(event) => setForm((previous) => ({ ...previous, montant: event.target.value }))} required />{selectedRemaining > 0 && <small>Reste disponible : {money(selectedRemaining)}</small>}</label>
            <label>Date du paiement <span>*</span><input type="date" value={form.datePaiement} onChange={(event) => setForm((previous) => ({ ...previous, datePaiement: event.target.value }))} required /></label>
            <label>Mode de paiement <span>*</span><select value={form.modePaiement} onChange={(event) => {
              const mode = event.target.value;
              setForm((previous) => ({
                ...previous,
                modePaiement: mode,
                reference: mode === "ESPECES" ? generateEspacesReference() : "",
              }));
            }}><option value="ESPECES">Espèces</option><option value="MOBILE_MONEY">Mobile Money</option></select></label>
            <label className="locataire-declaration-full">Référence du paiement <span>*</span>
              <input
                value={form.reference}
                onChange={(event) => setForm((previous) => ({ ...previous, reference: event.target.value }))}
                placeholder={form.modePaiement === "MOBILE_MONEY" ? "Exemple : 29021090472107" : "Générée automatiquement"}
                disabled={form.modePaiement === "ESPECES"}
                required
              />
            </label>
            <div className="locataire-declaration-upload locataire-declaration-full"><label>Justificatif (facultatif)</label><button type="button" onClick={() => fileInputRef.current?.click()}><strong>↑</strong> {justificatif ? justificatif.name : "Cliquez pour joindre votre justificatif"}</button><input ref={fileInputRef} type="file" accept=".pdf,.jpg,.jpeg,.png" onChange={handleFile} hidden /><small>PDF, JPG ou PNG · 5 Mo maximum</small></div>
          </div>
          <p className="locataire-declaration-hint">Cette déclaration ne déclenche pas directement de paiement en ligne.<br />Modes acceptés : Espèces • Mobile Money</p>
        </section>

        <aside className="locataire-declaration-summary">
          <h2>Votre situation</h2>
          <div className="locataire-declaration-property">
            <strong>{foyer.nom || "Logement"}</strong>
            <span>{lot.numero ? `${lot.typeLot || "Appartement"} ${lot.numero}` : "—"}</span>
          </div>
          <div className="locataire-declaration-status-row"><span>Loyer de {latestPayment?.periode || (selectedPeriod ? selectedPeriod.label : form.periode)}</span><strong>{money(montantLoyer)}</strong></div>
          <div className="locataire-declaration-status-row"><span>Montant validé</span><strong>{money(latestValidated)}</strong></div>
          <div className="locataire-declaration-status-row"><span>Reste à payer</span><strong>{money(latestPeriodRemainder)}</strong></div>
          {latestPending > 0 ? (
            <div className="locataire-declaration-pending">
              <strong>En attente de validation</strong>
              <p>{money(latestPending)} sont déclarés. Votre solde sera mis à jour uniquement après confirmation par le gestionnaire.</p>
            </div>
          ) : latestPeriodRemainder === 0 ? (
            <div className="locataire-declaration-pending">
              <strong>Période soldée</strong>
              <p>Le loyer de cette période est entièrement validé.</p>
            </div>
          ) : (
            <div className="locataire-declaration-pending">
              <strong>Paiement à déclarer</strong>
              <p>Il reste {money(latestPeriodRemainder)} à régler pour cette période.</p>
            </div>
          )}
        </aside>

        <div className="locataire-declaration-actions"><button type="button" onClick={() => navigate("/locataire/paiements")}>Annuler</button><button type="submit" disabled={submitting}>{submitting ? "Envoi…" : "Envoyer la déclaration"} {!submitting && <span>→</span>}</button></div>
      </form>
    </div>
  );
}

export default DeclarerPaiementLocataire;
