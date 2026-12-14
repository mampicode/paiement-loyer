import axiosInstance from "../api/axiosInstance";

export const getNotifications = async (idUtilisateur) => {
  if (!idUtilisateur) return [];
  const res = await axiosInstance.get(`/notifications/utilisateur/${idUtilisateur}`);
  return res.data;
};

export const markNotificationRead = async (idNotification) => {
  const res = await axiosInstance.patch(`/notifications/${idNotification}/lu`);
  return res.data;
};
