import { useEffect } from "react";
import "../styles/payment-receipt.css";

const money = (value) => `${Number(value || 0).toLocaleString("fr-FR")} Ar`;

const dateTimeText = (value) => {
  const date = value ? new Date(value) : new Date();
  if (Number.isNaN(date.getTime())) return String(value || "");
  return `${date.toLocaleDateString("fr-FR", { day: "2-digit", month: "2-digit", year: "numeric" })} à ${date.toLocaleTimeString("fr-FR", { hour: "2-digit", minute: "2-digit", second: "2-digit" })}`;
};

function playConfirmationSound() {
  try {
    const AudioContext = window.AudioContext || window.webkitAudioContext;
    if (!AudioContext) return;
    const context = new AudioContext();
    const gain = context.createGain();
    gain.gain.setValueAtTime(0.0001, context.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.12, context.currentTime + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.0001, context.currentTime + 0.38);
    gain.connect(context.destination);

    [659.25, 783.99].forEach((frequency, index) => {
      const oscillator = context.createOscillator();
      oscillator.type = "sine";
      oscillator.frequency.value = frequency;
      oscillator.connect(gain);
      oscillator.start(context.currentTime + index * 0.13);
      oscillator.stop(context.currentTime + 0.38);
    });
  } catch (error) {
    // La notification sonore reste optionnelle si le navigateur la bloque.
  }
}

export default function PaymentReceiptModal({ open, payment, onClose }) {
  useEffect(() => {
    if (open) playConfirmationSound();
  }, [open]);

  if (!open) return null;

  const details = payment || {};

  return (
    <div className="payment-receipt-backdrop" role="presentation">
      <section className="payment-receipt-modal" role="dialog" aria-modal="true" aria-label="Paiement confirmé">
        <button type="button" className="payment-receipt-close" onClick={onClose} aria-label="Fermer">×</button>

        <div className="payment-receipt-brand">
          <span className="payment-receipt-brand-icon">A</span>
          <strong>Akany FLM</strong>
        </div>

        <div className="payment-receipt-success">✓</div>
        <h2>Paiement validé</h2>

        <div className="payment-receipt-reference">
          <strong>Réf. {details.reference || `PAY-${details.idPaiement || "000000"}`}</strong>
          <span>{dateTimeText(details.datePaiement)}</span>
        </div>

        <div className="payment-receipt-details">
          <div><span>Période</span><strong>{details.periode || "Loyer mensuel"}</strong></div>
          <div><span>Détails du paiement</span><strong>{details.modePaiement === "MOBILE_MONEY" ? "Mobile Money" : "Espèces"}</strong></div>
          <div><span>Montant</span><strong>{money(details.montant)}</strong></div>
          <div><span>Statut</span><strong className="payment-receipt-status">Validé</strong></div>
        </div>

        <div className="payment-receipt-total">
          <span>Montant enregistré</span>
          <strong>{money(details.montant)}</strong>
        </div>

        <button type="button" className="payment-receipt-confirm" onClick={onClose}>Terminé</button>
      </section>
    </div>
  );
}
