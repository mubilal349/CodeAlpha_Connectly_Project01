import api from "./api";

// Save a post
export const savePost = async (postId) => {
  const response = await api.post(`/posts/${postId}/save`);
  return response.data;
};

// Remove a saved post
export const unsavePost = async (postId) => {
  const response = await api.delete(`/posts/${postId}/save`);
  return response.data;
};

// Get saved posts
export const getSavedPosts = async () => {
  const response = await api.get("/posts/saved");
  return response.data;
};
