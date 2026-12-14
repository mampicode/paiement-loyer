import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { useToast } from "../../context/ToastContext";
import { forgotPassword } from "../../services/authService";
import logo from "../../assets/logo-akany-flm.png";
import "../../styles/mot-de-passe-oublie.css";

function ForgotPassword() {
  const navigate = useNavigate();
  const { addToast } = useToast();
  const [email, setEmail] = useState("");
  const [message, setMessage] = useState("");
  const [isError, setIsError] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (event) => {
    event.preventDefault();
    setMessage("");
    setIsError(false);

    if (!/^\S+@\S+\.\S+$/.test(email)) {
      setMessage("Veuillez saisir une adresse e-mail valide.");
      setIsError(true);
      addToast("Adresse e-mail invalide.", { appearance: "error" });
      return;
    }

    setSubmitting(true);
    try {
      const response = await forgotPassword(email);
      const responseMessage =
        response?.message || "Un code de récupération a été envoyé à votre adresse e-mail.";

      if (/aucun|introuvable|incorrect/i.test(responseMessage)) {
        setMessage(responseMessage);
        setIsError(true);
        addToast(responseMessage, { appearance: "error" });
        return;
      }

      setMessage(responseMessage);
      addToast(responseMessage, { appearance: "success" });
      navigate("/reset-password", { state: { email } });
    } catch (error) {
      const errorMessage =
        error?.response?.data?.message ||
        "Impossible de contacter le backend. Vérifiez que Spring Boot est démarré.";
      setMessage(errorMessage);
      setIsError(true);
      addToast(errorMessage, { appearance: "error" });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="forgot-page">
      <div className="forgot-shell">
        <aside className="forgot-visual">
          <div className="forgot-brand-row">
            <div className="forgot-brand-mark" aria-label="Logo Akany FLM">
              <img src={logo} alt="Logo Akany FLM" className="forgot-brand-svg" />
            </div>
            <div className="forgot-brand-name">Akany FLM</div>
          </div>

          <div className="forgot-visual-copy">
            <p className="forgot-tagline">LA GESTION LOCATIVE, SIMPLEMENT.</p>
            <h1>
              Vos résidences.
              <br />
              Vos loyers.
              <br />
              L’esprit tranquille.
            </h1>
            <p className="forgot-summary">
              Un seul espace pour vos biens, vos paiements
              <br />
              et les personnes qui y habitent.
            </p>
          </div>

          <div className="forgot-footer">
            <div className="forgot-footer-line">Clarté au quotidien. Confiance à chaque échéance.</div>
            <div className="forgot-footer-meta">Maquettes • Données d’exemple en FCFA</div>
          </div>
        </aside>

        <main className="forgot-panel">
          <div className="forgot-lang" aria-label="Choisir la langue">
            <span>Français</span>
            <span className="forgot-caret">▾</span>
          </div>

          <div className="forgot-card">
            <p className="forgot-kicker">ESPACE SÉCURISÉ</p>
            <h2 className="forgot-title">Mot de passe oublié ?</h2>
            <p className="forgot-subtitle">Recevez un code pour récupérer votre compte.</p>

            <form onSubmit={handleSubmit} className="forgot-form">
              <div className="forgot-field-group">
                <label htmlFor="email">Adresse e-mail</label>
                <input
                  id="email"
                  type="email"
                  className="forgot-input"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="aicha.diallo@email.com"
                  required
                />
              </div>

              <button className="forgot-submit" type="submit" disabled={submitting}>
                {submitting ? "Envoi en cours..." : "Recevoir un code"} <span aria-hidden="true">→</span>
              </button>
            </form>

            <div className="forgot-help">Le code est valable pendant 10 minutes.</div>

            <div className="forgot-back-link" onClick={() => navigate("/login")}>
              ← Retour à la connexion
            </div>

            {message && <div className={`forgot-alert ${isError ? "error" : "success"}`}>{message}</div>}

            <div className="forgot-legal">Vos données restent confidentielles et protégées.</div>
          </div>
        </main>
      </div>
    </div>
  );
}

export default ForgotPassword;