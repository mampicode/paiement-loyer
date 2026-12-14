import { useEffect, useState } from "react";
import { getDocumentBlob } from "../services/locataireService";

function useFichier(id) {
  const [fichier, setFichier] = useState({ id: null, url: "", erreur: false });

  useEffect(() => {
    let url = "";
    let actif = true;
    getDocumentBlob(id)
      .then((blob) => {
        if (!actif) return;
        url = URL.createObjectURL(blob);
        setFichier({ id, url, erreur: false });
      })
      .catch(() => actif && setFichier({ id, url: "", erreur: true }));
    return () => {
      actif = false;
      if (url) URL.revokeObjectURL(url);
    };
  }, [id]);

  return fichier.id === id ? fichier : { url: "", erreur: false };
}

/** Affiche un document (image ou cadre PDF) ou un lien pour l'ouvrir. */
export default function SecureFile({ id, type = "image", alt, children }) {
  const { url, erreur } = useFichier(id);
  if (erreur) return <span role="alert">Fichier indisponible.</span>;
  if (!url) return <span>Chargement…</span>;
  if (type === "lien") return <a href={url} target="_blank" rel="noreferrer">{children}</a>;
  if (type === "cadre") return <iframe src={url} title={alt} />;
  return <img src={url} alt={alt} />;
}
