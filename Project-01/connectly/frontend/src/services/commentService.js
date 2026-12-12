import api from "./api";

// Get comments for a post
export const getCommentsByPost = async (postId) => {
  try {
    const response = await api.get(`/comments/${postId}`);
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
    const response = await api.post(`/comments/${postId}`, {
      content,
    });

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
    const response = await api.put(`/comments/edit/${commentId}`, {
      content,
    });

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
    const response = await api.delete(`/comments/${commentId}`);
    return response.data;
  } catch (error) {
    throw new Error(
      error.response?.data?.message ||
        error.message ||
        "Unable to delete comment.",
    );
  }
};
