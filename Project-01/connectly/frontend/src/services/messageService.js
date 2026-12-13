import api from "./api";

// Get all conversations for the logged-in user
export const getConversations = async () => {
  try {
    const response = await api.get("/messages/conversations");
    return response.data;
  } catch (error) {
    throw new Error(
      error.response?.data?.message ||
        error.message ||
        "Failed to fetch conversations.",
    );
  }
};

// Start a conversation or retrieve an existing one
export const createOrGetConversation = async (userId) => {
  try {
    const response = await api.post(`/messages/conversations/${userId}`);
    return response.data;
  } catch (error) {
    throw new Error(
      error.response?.data?.message ||
        error.message ||
        "Failed to start conversation.",
    );
  }
};

// Get messages from a conversation
export const getMessages = async (conversationId, page = 1, limit = 30) => {
  try {
    const response = await api.get(`/messages/${conversationId}`, {
      params: { page, limit },
    });

    return response.data;
  } catch (error) {
    throw new Error(
      error.response?.data?.message ||
        error.message ||
        "Failed to fetch messages.",
    );
  }
};

// Send a text message or a message with attachments
export const sendMessage = async (
  conversationId,
  content = "",
  attachments = [],
) => {
  try {
    const hasAttachments = attachments.length > 0;

    let payload;

    if (hasAttachments) {
      payload = new FormData();

      payload.append("content", content);

      attachments.forEach((file) => {
        payload.append("attachments", file);
      });
    } else {
      payload = { content };
    }

    const response = await api.post(
      `/messages/${conversationId}`,
      payload,
      hasAttachments
        ? {
            headers: {
              "Content-Type": "multipart/form-data",
            },
          }
        : {},
    );

    return response.data;
  } catch (error) {
    throw new Error(
      error.response?.data?.message ||
        error.message ||
        "Failed to send message.",
    );
  }
};

// Mark incoming messages as read
export const markMessagesAsRead = async (conversationId) => {
  try {
    const response = await api.patch(`/messages/${conversationId}/read`);
    return response.data;
  } catch (error) {
    throw new Error(
      error.response?.data?.message ||
        error.message ||
        "Failed to mark messages as read.",
    );
  }
};

// Delete your own message
export const deleteMessage = async (messageId) => {
  try {
    const response = await api.delete(`/messages/message/${messageId}`);
    return response.data;
  } catch (error) {
    throw new Error(
      error.response?.data?.message ||
        error.message ||
        "Failed to delete message.",
    );
  }
};
