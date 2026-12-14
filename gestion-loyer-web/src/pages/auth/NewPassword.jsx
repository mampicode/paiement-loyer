import { useMemo, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { resetPassword } from "../../services/authService";
import { useToast } from "../../context/ToastContext";
import logo from "../../assets/logo-akany-flm.png";
import "../../styles/nouveau-mot-de-passe.css";

function NewPassword() {
  const navigate = useNavigate();
  const location = useLocation();
  const { addToast } = useToast();
  const email = location.state?.email || "";
  const codeOtp = location.state?.codeOtp || "";
  const [password, setPassword] = useState("");
  const [confirmation, setConfirmation] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmation, setShowConfirmation] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const checks = useMemo(() => ({
    length: password.length >= 8,
    upper: /[A-Z]/.test(password),
    number: /(?:\d|[^A-Za-z0-9\s])/.test(password),
  }), [password]);

  const handleSubmit = async (event) => {
    event.preventDefault();

    if (!email || !codeOtp) {
      addToast("Votre demande de récupération a expiré. Recommencez la procédure.", { appearance: "error" });
      navigate("/forgot-password");
      return;
    }

    if (!checks.length || !checks.upper || !checks.number) {
      addToast("Votre mot de passe ne respecte pas toutes les règles.", { appearance: "error" });
      return;
    }

    if (password !== confirmation) {
      addToast("Les deux mots de passe ne correspondent pas.", { appearance: "error" });
      return;
    }

    setSubmitting(true);
    try {
      const response = await resetPassword({
        email,
        codeOtp,
        nouveauMotDePasse: password,
      });
      const responseMessage = response?.message || "Mot de passe réinitialisé avec succès";

      if (/invalid|expiré|introuvable/i.test(responseMessage)) {
        addToast(responseMessage, { appearance: "error" });
        return;
      }

      addToast(responseMessage, { appearance: "success" });
      navigate("/login", { replace: true });
    } catch (error) {
      const message = error?.response?.data?.message || "Impossible de réinitialiser le mot de passe.";
      addToast(message, { appearance: "error" });
    } finally {
      setSubmitting(false);
    }
  };

  const EyeButton = ({ visible, onToggle, label }) => (
    <button type="button" className="new-password-eye" onClick={onToggle} aria-label={label}>
      {visible ? (
        <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 3l18 18M10.6 10.6A2 2 0 0012 14a2 2 0 001.4-.6M9.5 5.4A10.8 10.8 0 0112 5c6 0 9.5 7 9.5 7a15.6 15.6 0 01-3.1 3.6M6.2 6.2A15.5 15.5 0 002.5 12s3.5 7 9.5 7c1.1 0 2.1-.2 3-.5" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" /></svg>
      ) : (
        <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M2.5 12s3.5-7 9.5-7 9.5 7 9.5 7-3.5 7-9.5 7-9.5-7-9.5-7Z" fill="none" stroke="currentColor" strokeWidth="1.7" /><circle cx="12" cy="12" r="2.5" fill="currentColor" /></svg>
      )}
    </button>
  );

  return (
    <div className="new-password-page">
      <div className="new-password-shell">
        <aside className="new-password-visual">
          <div className="new-password-brand-row">
            <div className="new-password-brand-mark" aria-label="Logo Akany FLM">
              <img src={logo} alt="Logo Akany FLM" className="new-password-brand-svg" />
            </div>
            <div className="new-password-brand-name">Akany FLM</div>
          </div>

          <div className="new-password-visual-copy">
            <p className="new-password-tagline">LA GESTION LOCATIVE, SIMPLEMENT.</p>
            <h1>Vos résidences.<br />Vos loyers.<br />L’esprit tranquille.</h1>
            <p className="new-password-summary">Un seul espace pour vos biens, vos paiements<br />et les personnes qui y habitent.</p>
          </div>

          <div className="new-password-footer">Clarté au quotidien. Confiance à chaque échéance.</div>
        </aside>

        <main className="new-password-panel">
          <div className="new-password-lang">Français <span>▾</span></div>
          <div className="new-password-card">
            <p className="new-password-kicker">ESPACE SÉCURISÉ</p>
            <h2>Un nouveau départ.</h2>
            <p className="new-password-subtitle">Choisissez un mot de passe pour sécuriser votre compte.</p>

            <form onSubmit={handleSubmit} className="new-password-form">
              <div className="new-password-field">
                <label htmlFor="new-password">Nouveau mot de passe</label>
                <div className="new-password-wrap">
                  <input
                    id="new-password"
                    type={showPassword ? "text" : "password"}
                    value={password}
                    onChange={(event) => setPassword(event.target.value)}
                    placeholder="••••••••••"
                    required
                  />
                  <EyeButton visible={showPassword} onToggle={() => setShowPassword((value) => !value)} label={showPassword ? "Masquer le mot de passe" : "Afficher le mot de passe"} />
                </div>
              </div>

              <div className="new-password-field">
                <label htmlFor="confirm-password">Confirmer le mot de passe</label>
                <div className="new-password-wrap">
                  <input
                    id="confirm-password"
                    type={showConfirmation ? "text" : "password"}
                    value={confirmation}
                    onChange={(event) => setConfirmation(event.target.value)}
                    placeholder="••••••••••"
                    required
                  />
                  <EyeButton visible={showConfirmation} onToggle={() => setShowConfirmation((value) => !value)} label={showConfirmation ? "Masquer la confirmation" : "Afficher la confirmation"} />
                </div>
              </div>

              <div className="new-password-rules">
                <span className={checks.length ? "valid" : ""}><i>{checks.length ? "✓" : "•"}</i> Au moins 8 caractères</span>
                <span className={checks.upper ? "valid" : ""}><i>{checks.upper ? "✓" : "•"}</i> Une majuscule</span>
                <span className={checks.number ? "valid" : ""}><i>{checks.number ? "✓" : "•"}</i> Un chiffre ou un caractère spécial</span>
              </div>

              <button className="new-password-submit" type="submit" disabled={submitting}>
                {submitting ? "Enregistrement..." : "Enregistrer et se connecter"} <span aria-hidden="true">→</span>
              </button>
            </form>

            <div className="new-password-legal">Vos données restent confidentielles et protégées.</div>
          </div>
        </main>
      </div>
    </div>
  );
}

export default NewPassword;
