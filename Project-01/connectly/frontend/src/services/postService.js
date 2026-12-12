import api from "./api";

// Get all posts
export const getAllPosts = async () => {
  try {
    const response = await api.get("/posts");
    return response.data;
  } catch (error) {
    throw new Error(
      error.response?.data?.message ||
        error.message ||
        "Unable to retrieve posts.",
    );
  }
};

// Get a single post
export const getPostById = async (postId) => {
  try {
    const response = await api.get(`/posts/${postId}`);
    return response.data;
  } catch (error) {
    throw new Error(
      error.response?.data?.message ||
        error.message ||
        "Unable to retrieve this post.",
    );
  }
};

// Create a post
export const createPost = async (postData) => {
  try {
    const formData = new FormData();

    formData.append("content", postData.content || "");

    if (postData.image instanceof File) {
      formData.append("image", postData.image);
    }

    const response = await api.post("/posts", formData);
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

    const response = await api.put(`/posts/${postId}`, formData);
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
  try {
    const response = await api.delete(`/posts/${postId}`);
    return response.data;
  } catch (error) {
    throw new Error(
      error.response?.data?.message ||
        error.message ||
        "Unable to delete post.",
    );
  }
};

// Like a post
export const likePost = async (postId) => {
  try {
    const response = await api.post(`/posts/${postId}/like`);
    return response.data;
  } catch (error) {
    throw new Error(
      error.response?.data?.message ||
        error.message ||
        "Unable to like this post.",
    );
  }
};

// Unlike a post
export const unlikePost = async (postId) => {
  try {
    const response = await api.delete(`/posts/${postId}/like`);
    return response.data;
  } catch (error) {
    throw new Error(
      error.response?.data?.message ||
        error.message ||
        "Unable to unlike this post.",
    );
  }
};
