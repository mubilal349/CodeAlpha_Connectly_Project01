import api from "./api";

// Get the currently logged-in user's profile
export const getCurrentUserProfile = async () => {
  const response = await api.get("/users/me");
  return response.data;
};

// Get another user's public profile and posts
export const getUserProfile = async (userId) => {
  if (!userId) {
    throw new Error("User ID is required.");
  }

  const response = await api.get(`/users/${userId}`);
  return response.data;
};

// Update profile information
export const updateUserProfile = async (profileData) => {
  const response = await api.put("/users/profile", profileData);
  return response.data;
};

// Update account privacy
export const updateAccountPrivacy = async (isPrivate) => {
  if (typeof isPrivate !== "boolean") {
    throw new Error("Account privacy must be a boolean value.");
  }

  const response = await api.put("/users/privacy", {
    isPrivate,
  });

  return response.data;
};

// Upload or replace profile avatar
export const uploadUserAvatar = async (imageFile) => {
  if (!(imageFile instanceof File)) {
    throw new Error("Please select a valid image.");
  }

  const formData = new FormData();
  formData.append("avatar", imageFile);

  const response = await api.post("/users/avatar", formData);
  return response.data;
};

// Search users
export const searchUsers = async (query, page = 1, limit = 10) => {
  if (!query || query.trim().length < 2) {
    throw new Error("Search query must contain at least 2 characters.");
  }

  const response = await api.get("/users/search", {
    params: {
      q: query.trim(),
      page,
      limit,
    },
  });

  return response.data;
};
