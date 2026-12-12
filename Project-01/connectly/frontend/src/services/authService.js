import api from "./api";

// Register a new user
export const registerUser = async (userData) => {
  try {
    const response = await api.post("/auth/register", userData);
    return response.data;
  } catch (error) {
    throw new Error(
      error.response?.data?.message ||
        error.message ||
        "Registration failed. Please try again.",
    );
  }
};

// Login an existing user
export const loginUser = async (credentials) => {
  try {
    const response = await api.post("/auth/login", credentials);
    return response.data;
  } catch (error) {
    throw new Error(
      error.response?.data?.message ||
        error.message ||
        "Login failed. Please try again.",
    );
  }
};

// Get the currently authenticated user
export const getCurrentUser = async () => {
  try {
    const response = await api.get("/auth/me");
    return response.data;
  } catch (error) {
    throw new Error(
      error.response?.data?.message ||
        error.message ||
        "Unable to retrieve your account.",
    );
  }
};

// Change authenticated user's password
export const changePassword = async (passwordData) => {
  try {
    const response = await api.patch("/auth/change-password", passwordData);

    return response.data;
  } catch (error) {
    throw new Error(
      error.response?.data?.message ||
        error.message ||
        "Unable to change your password. Please try again.",
    );
  }
};
