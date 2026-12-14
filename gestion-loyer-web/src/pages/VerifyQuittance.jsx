import { useEffect, useState } from "react";
import { useParams } from "react-router-dom";
import axiosInstance from "../api/axiosInstance";
import logo from "../assets/logo-akany-flm.png";

export default function VerifyQuittance() {
  const { numero } = useParams();
  const [details, setDetails] = useState(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    axiosInstance.get(`/paiements/verifier/${encodeURIComponent(numero)}`)
      .then(({ data }) => active && setDetails(data))
      .catch(() => active && setError("Cette quittance est introuvable ou n'est pas authentique."))
      .finally(() => active && setLoading(false));
    return () => { active = false; };
  }, [numero]);

  const formatDate = (value) => value
    ? new Date(value).toLocaleDateString("fr-FR")
    : "—";
  const formatAmount = (value) => value == null
    ? "—"
    : new Intl.NumberFormat("fr-FR").format(value) + " Ar";

  return (
    <main style={{ minHeight: "100vh", background: "#eef3f5", display: "grid", placeItems: "center", padding: 24 }}>
      <section style={{ width: "min(680px, 100%)", background: "white", borderRadius: 14, border: "1px solid #dde5e8", boxShadow: "0 18px 50px rgba(38,55,73,.12)", overflow: "hidden" }}>
        <header style={{ display: "flex", justifyContent: "space-between", alignItems: "center", padding: "18px 24px", borderBottom: "1px solid #dde5e8" }}>
          <div>
            <strong style={{ color: "#1b8080", letterSpacing: ".04em", fontSize: 12 }}>FIANCONANA LOTERANA MALAGASY</strong>
            <div style={{ color: "#657788", fontSize: 11, marginTop: 3 }}>SYNODAN-PARITANY AFOVOANY</div>
          </div>
          <img src={logo} alt="Akany FLM" style={{ width: 58, height: 58, objectFit: "contain" }} />
        </header>

        <div style={{ padding: "28px 24px" }}>
          {loading && <p style={{ textAlign: "center", color: "#657788" }}>Vérification en cours…</p>}
          {error && (
            <div style={{ textAlign: "center", color: "#ab444c" }}>
              <div style={{ fontSize: 48 }}>×</div>
              <h1 style={{ margin: "8px 0" }}>Quittance non vérifiée</h1>
              <p>{error}</p>
              <small>{numero}</small>
            </div>
          )}
          {details && (
            <>
              <div style={{ textAlign: "center", marginBottom: 22 }}>
                <div style={{ width: 58, height: 58, margin: "0 auto 10px", borderRadius: "50%", background: "#18755f", color: "white", display: "grid", placeItems: "center", fontSize: 30 }}>✓</div>
                <h1 style={{ color: "#263749", fontSize: 24, margin: 0 }}>Quittance authentique</h1>
                <p style={{ color: "#657788", marginBottom: 0 }}>{details.numeroQuittance}</p>
              </div>

              <div style={{ display: "grid", gridTemplateColumns: "repeat(2, minmax(0, 1fr))", gap: 12 }}>
                {[
                  ["LOCATAIRE", details.locataire],
                  ["MONTANT", formatAmount(details.montant)],
                  ["DATE DE PAIEMENT", formatDate(details.datePaiement)],
                  ["PÉRIODE", details.periode || "—"],
                  ["MODE", details.modePaiement || "—"],
                  ["RÉFÉRENCE", details.reference || "—"],
                ].map(([label, value]) => (
                  <div key={label} style={{ border: "1px solid #dde5e8", borderRadius: 8, padding: 12 }}>
                    <div style={{ color: "#657788", fontSize: 10, fontWeight: 800, marginBottom: 5 }}>{label}</div>
                    <strong style={{ color: "#263749", fontSize: 13 }}>{value}</strong>
                  </div>
                ))}
              </div>
            </>
          )}
        </div>
      </section>
    </main>
  );
}
