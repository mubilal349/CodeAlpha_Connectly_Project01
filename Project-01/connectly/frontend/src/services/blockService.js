import api from "./api";

// Block a user
export const blockUser = async (userId) => {
  const response = await api.post(`/blocks/${userId}`);
  return response.data;
};

// Unblock a user
export const unblockUser = async (userId) => {
  const response = await api.delete(`/blocks/${userId}`);
  return response.data;
};

// Get blocked accounts
export const getBlockedUsers = async () => {
  const response = await api.get("/blocks");
  return response.data;
};
