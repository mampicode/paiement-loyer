import axiosInstance from "../api/axiosInstance";

export const getLocataires = async () => {
  const res = await axiosInstance.get("/locataires");
  return res.data;
};

export const getUtilisateurs = async () => {
  const res = await axiosInstance.get("/utilisateurs");
  return res.data;
};

export const getLocataireById = async (id) => {
  const res = await axiosInstance.get(`/utilisateurs/${id}`);
  return res.data;
};

export const uploadDocument = async (idUtilisateur, typeDocument, file, idPaiement, idContrat) => {
  const formData = new FormData();
  formData.append("typeDocument", typeDocument);
  formData.append("file", file);
  if (idPaiement) formData.append("idPaiement", String(idPaiement));
  if (idContrat) formData.append("idContrat", String(idContrat));
  const res = await axiosInstance.post(`/documents/paiement-utilisateur/${idUtilisateur}`, formData, {
    headers: { "Content-Type": "multipart/form-data" },
  });
  return res.data;
};

export const getDocumentsUtilisateur = async (idUtilisateur) => {
  const res = await axiosInstance.get(`/documents/utilisateur/${idUtilisateur}`);
  return res.data;
};

export const getDocumentsPaiement = async (idPaiement) => {
  const res = await axiosInstance.get(`/documents/paiement/${idPaiement}`);
  return res.data;
};

// Le fichier est protege : on le telecharge avec le jeton, une balise <img src> ne suffirait pas.
export const getDocumentBlob = async (idDocument) => {
  const res = await axiosInstance.get(`/documents/${idDocument}/fichier`, { responseType: "blob" });
  return res.data;
};
