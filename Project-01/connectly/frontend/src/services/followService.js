import api from "./api";

// Follow a user or send a follow request
export const followUser = async (userId) => {
  const response = await api.post(`/users/${userId}/follow`);
  return response.data;
};

// Unfollow a user
export const unfollowUser = async (userId) => {
  const response = await api.delete(`/users/${userId}/follow`);
  return response.data;
};

// Get a user's followers
export const getFollowers = async (userId) => {
  const response = await api.get(`/users/${userId}/followers`);
  return response.data;
};

// Get accounts a user follows
export const getFollowing = async (userId) => {
  const response = await api.get(`/users/${userId}/following`);
  return response.data;
};

// Get incoming follow requests
export const getReceivedFollowRequests = async () => {
  const response = await api.get("/users/requests/received");
  return response.data;
};

// Get outgoing follow requests
export const getSentFollowRequests = async () => {
  const response = await api.get("/users/requests/sent");
  return response.data;
};

// Accept an incoming follow request
export const acceptFollowRequest = async (requestId) => {
  const response = await api.put(`/users/requests/${requestId}/accept`);
  return response.data;
};

// Reject an incoming follow request
export const rejectFollowRequest = async (requestId) => {
  const response = await api.put(`/users/requests/${requestId}/reject`);
  return response.data;
};

// Cancel an outgoing follow request
export const cancelFollowRequest = async (requestId) => {
  const response = await api.delete(`/users/requests/${requestId}`);
  return response.data;
};
