import api from "./api";

// Create a new story with an image and optional caption
export const createStory = async (formData) => {
  const response = await api.post("/stories", formData);
  return response.data;
};

// Get all active stories available to the authenticated user
export const getStories = async () => {
  const response = await api.get("/stories");
  return response.data;
};

// Get a single story by ID
export const getStoryById = async (storyId) => {
  const response = await api.get(`/stories/${storyId}`);
  return response.data;
};

// Record a view on a story
export const viewStory = async (storyId) => {
  const response = await api.post(`/stories/${storyId}/view`);
  return response.data;
};

// Delete your own story
export const deleteStory = async (storyId) => {
  const response = await api.delete(`/stories/${storyId}`);
  return response.data;
};

// Like a story
export const likeStory = async (storyId) => {
  const response = await api.post(`/stories/${storyId}/like`);
  return response.data;
};

// Unlike a story
export const unlikeStory = async (storyId) => {
  const response = await api.delete(`/stories/${storyId}/like`);
  return response.data;
};
