import axiosInstance from "../api/axiosInstance";

export const getRapportImpayes = async (mois, annee) => {
  const query = new URLSearchParams({ mois: mois || "", annee: annee || "" }).toString();
  const res = await axiosInstance.get(`/rapports/impayes${query ? `?${query}` : ""}`);
  return res.data;
};

export const getRapportPaiements = async (mois, annee) => {
  const query = new URLSearchParams({
    mois: mois || "",
    annee: annee || "",
  }).toString();

  const res = await axiosInstance.get(`/rapports/paiements${query ? `?${query}` : ""}`);
  return res.data;
};

export const getChiffreAffaires = async (mois, annee) => {
  const query = new URLSearchParams({ mois: mois || "", annee: annee || "" }).toString();
  const res = await axiosInstance.get(`/rapports/ca${query ? `?${query}` : ""}`);
  return res.data;
};