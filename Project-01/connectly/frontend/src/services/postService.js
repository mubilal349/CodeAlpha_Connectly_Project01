import axios from "axios";

const API_URL = "http://127.0.0.1:5001/api/posts";

// Get authentication token
const getAuthConfig = () => {
  const token = localStorage.getItem("connectly_token");

  return {
    headers: {
      Authorization: `Bearer ${token}`,
    },
  };
};

// Get all posts
export const getAllPosts = async () => {
  const response = await axios.get(API_URL);
  return response.data;
};

// Get a single post
export const getPostById = async (postId) => {
  const response = await axios.get(`${API_URL}/${postId}`);
  return response.data;
};

// Create a post

export const createPost = async (postData) => {
  try {
    const formData = new FormData();

    formData.append("content", postData.content || "");

    if (postData.image instanceof File) {
      formData.append("image", postData.image);
    }

    const response = await axios.post(API_URL, formData, getAuthConfig());

    return response.data;
  } catch (error) {
    throw new Error(
      error.response?.data?.message ||
        error.message ||
        "Unable to create post. Please try again.",
    );
  }
};

// Update a post

// Update a post
export const updatePost = async (postId, postData) => {
  try {
    const formData = new FormData();

    if (postData.content !== undefined) {
      formData.append("content", postData.content);
    }

    if (postData.image instanceof File) {
      formData.append("image", postData.image);
    }

    if (postData.removeImage) {
      formData.append("removeImage", "true");
    }

    const response = await axios.put(
      `${API_URL}/${postId}`,
      formData,
      getAuthConfig(),
    );

    return response.data;
  } catch (error) {
    throw new Error(
      error.response?.data?.message ||
        error.message ||
        "Unable to update post. Please try again.",
    );
  }
};

// Delete a post
export const deletePost = async (postId) => {
  const response = await axios.delete(`${API_URL}/${postId}`, getAuthConfig());

  return response.data;
};

// Like a post
export const likePost = async (postId) => {
  const response = await axios.post(
    `${API_URL}/${postId}/like`,
    {},
    getAuthConfig(),
  );

  return response.data;
};

// Unlike a post
export const unlikePost = async (postId) => {
  const response = await axios.delete(
    `${API_URL}/${postId}/like`,
    getAuthConfig(),
  );

  return response.data;
};
