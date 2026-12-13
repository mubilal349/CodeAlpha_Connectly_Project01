import api from "./api";

// Get all conversations for the logged-in user.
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

// Create or retrieve an existing conversation.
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

// Get messages from a conversation.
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

// Send a text message, attachments, or both.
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

    const response = await api.post(`/messages/${conversationId}`, payload);

    return response.data;
  } catch (error) {
    throw new Error(
      error.response?.data?.message ||
        error.message ||
        "Failed to send message.",
    );
  }
};

// Edit an existing message.
export const editMessage = async (messageId, content) => {
  try {
    const response = await api.put(`/messages/message/${messageId}`, {
      content,
    });

    return response.data;
  } catch (error) {
    throw new Error(
      error.response?.data?.message ||
        error.message ||
        "Failed to edit message.",
    );
  }
};

// Delete a message only for the logged-in user.
export const deleteMessageForMe = async (messageId) => {
  try {
    const response = await api.delete(`/messages/message/${messageId}/me`);

    return response.data;
  } catch (error) {
    throw new Error(
      error.response?.data?.message ||
        error.message ||
        "Failed to delete message for you.",
    );
  }
};

// Delete a message for everyone.
export const deleteMessageForEveryone = async (messageId) => {
  try {
    const response = await api.delete(
      `/messages/message/${messageId}/everyone`,
    );

    return response.data;
  } catch (error) {
    throw new Error(
      error.response?.data?.message ||
        error.message ||
        "Failed to delete message for everyone.",
    );
  }
};

// Mark incoming messages as read.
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
