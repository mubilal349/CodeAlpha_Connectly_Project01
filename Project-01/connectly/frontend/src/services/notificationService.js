import api from "./api";

// Get all notifications
export const getNotifications = async (page = 1, limit = 10) => {
  const response = await api.get("/notifications", {
    params: { page, limit },
  });

  return response.data;
};

// Get unread notification count
export const getUnreadNotificationCount = async () => {
  const response = await api.get("/notifications/unread-count");

  return response.data;
};

// Mark one notification as read
export const markNotificationAsRead = async (notificationId) => {
  if (!notificationId) {
    throw new Error("Notification ID is required.");
  }

  const response = await api.patch(`/notifications/${notificationId}/read`);

  return response.data;
};

// Mark all notifications as read
export const markAllNotificationsAsRead = async () => {
  const response = await api.patch("/notifications/read-all");

  return response.data;
};
