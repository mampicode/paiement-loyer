import { createContext, useContext, useEffect, useMemo, useState } from "react";
import { getContratsLocataire } from "../services/contratService";
import { useAuth } from "./AuthContext";

const ContratLocataireContext = createContext(null);

export function ContratLocataireProvider({ children }) {
  const { user } = useAuth();
  const [contrats, setContrats] = useState([]);
  const [contratSelectionne, setContratSelectionne] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const idLocataire = user?.id || user?.idUtilisateur;
    if (!idLocataire) {
      setContrats([]);
      setContratSelectionne(null);
      setLoading(false);
      return;
    }

    let active = true;
    setLoading(true);
    getContratsLocataire(idLocataire)
      .then((data) => {
        if (!active) return;
        const list = Array.isArray(data) ? data : [];
        setContrats(list);

        const savedId = localStorage.getItem("selectedContratId");
        const saved = list.find((item) => String(item.idContrat) === String(savedId));
        const activeContract = list.find((item) => String(item.statut || "").toUpperCase() === "EN_COURS");
        setContratSelectionne(saved || activeContract || list[0] || null);
      })
      .catch(() => {
        if (active) {
          setContrats([]);
          setContratSelectionne(null);
        }
      })
      .finally(() => active && setLoading(false));

    return () => {
      active = false;
    };
  }, [user]);

  const choisirContrat = (contrat) => {
    setContratSelectionne(contrat);
    if (contrat?.idContrat != null) {
      localStorage.setItem("selectedContratId", String(contrat.idContrat));
    }
  };

  const value = useMemo(() => ({
    contrats,
    contratSelectionne,
    choisirContrat,
    loading,
  }), [contrats, contratSelectionne, loading]);

  return (
    <ContratLocataireContext.Provider value={value}>
      {children}
    </ContratLocataireContext.Provider>
  );
}

export const useSelectedContrat = () => {
  const context = useContext(ContratLocataireContext);
  if (!context) throw new Error("useSelectedContrat doit être utilisé dans ContratLocataireProvider");
  return context;
};
