import axiosInstance from "../api/axiosInstance";

// L'identite et le role sont deduits du jeton par le serveur.
export const sendChatMessage = async ({ message, history }) => {
  const response = await axiosInstance.post("/chat", { message, history }, { timeout: 70000 });
  return response.data;
};
