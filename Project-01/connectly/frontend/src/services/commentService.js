import axios from "axios";

const API_URL = "http://127.0.0.1:5001/api/comments";

// Authentication configuration
const getAuthConfig = () => {
  const token = localStorage.getItem("connectly_token");

  return {
    headers: {
      Authorization: `Bearer ${token}`,
    },
  };
};

// Get comments for a post
export const getCommentsByPost = async (postId) => {
  try {
    const response = await axios.get(`${API_URL}/${postId}`);
    return response.data;
  } catch (error) {
    throw new Error(
      error.response?.data?.message ||
        error.message ||
        "Unable to fetch comments.",
    );
  }
};

// Create a comment
export const createComment = async (postId, content) => {
  try {
    const response = await axios.post(
      `${API_URL}/${postId}`,
      { content },
      getAuthConfig(),
    );

    return response.data;
  } catch (error) {
    throw new Error(
      error.response?.data?.message ||
        error.message ||
        "Unable to add comment.",
    );
  }
};

// Update a comment
export const updateComment = async (commentId, content) => {
  try {
    const response = await axios.put(
      `${API_URL}/edit/${commentId}`,
      { content },
      getAuthConfig(),
    );

    return response.data;
  } catch (error) {
    throw new Error(
      error.response?.data?.message ||
        error.message ||
        "Unable to update comment.",
    );
  }
};

// Delete a comment
export const deleteComment = async (commentId) => {
  try {
    const response = await axios.delete(
      `${API_URL}/${commentId}`,
      getAuthConfig(),
    );

    return response.data;
  } catch (error) {
    throw new Error(
      error.response?.data?.message ||
        error.message ||
        "Unable to delete comment.",
    );
  }
};
