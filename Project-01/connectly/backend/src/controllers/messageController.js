import mongoose from "mongoose";

import User from "../models/User.js";
import Conversation from "../models/Conversation.js";
import Message from "../models/Message.js";
import { getIO } from "../config/socket.js";
import uploadToCloudinary from "../services/cloudinaryService.js";
import { canUsersInteract } from "../utils/blockUtils.js";

// Check whether a user belongs to a conversation.
const isConversationParticipant = (conversation, userId) => {
  return conversation.participants.some(
    (participant) => participant.toString() === userId.toString(),
  );
};

// Get the other participant in a private conversation.
const getOtherParticipantId = (conversation, userId) => {
  return conversation.participants.find(
    (participant) => participant.toString() !== userId.toString(),
  );
};

// Check whether the current user can interact with the other participant.
const canAccessConversation = async (conversation, userId) => {
  const otherParticipantId = getOtherParticipantId(conversation, userId);

  if (!otherParticipantId) return true;

  return canUsersInteract(userId, otherParticipantId);
};

// Emit an event to all participants in a conversation.
const emitToParticipants = (conversation, event, payload) => {
  try {
    const io = getIO();

    conversation.participants.forEach((participantId) => {
      io.to(`user:${participantId.toString()}`).emit(event, payload);
    });
  } catch (error) {
    console.error(`Socket event ${event} error:`, error.message);
  }
};

// Get all conversations belonging to the logged-in user.
export const getConversations = async (req, res) => {
  try {
    const currentUserId = req.user._id;

    const conversations = await Conversation.find({
      participants: currentUserId,
    })
      .populate("participants", "username fullName avatar")
      .populate({
        path: "lastMessage",
        populate: {
          path: "sender",
          select: "username fullName avatar",
        },
      })
      .sort({ lastMessageAt: -1, updatedAt: -1 });

    // Hide conversations where either participant has blocked the other.
    const accessibleConversations = [];

    for (const conversation of conversations) {
      const otherParticipantId = getOtherParticipantId(
        conversation,
        currentUserId,
      );

      if (!otherParticipantId) continue;

      const canInteract = await canUsersInteract(
        currentUserId,
        otherParticipantId,
      );

      if (canInteract) {
        accessibleConversations.push(conversation);
      }
    }

    // A message deleted for me should not appear in my conversation preview.
    await Promise.all(
      accessibleConversations.map(async (conversation) => {
        const lastMessage = conversation.lastMessage;

        if (
          lastMessage &&
          (lastMessage.isDeletedForEveryone ||
            lastMessage.deletedFor?.some(
              (id) => id.toString() === currentUserId.toString(),
            ))
        ) {
          const latestVisibleMessage = await Message.findOne({
            conversation: conversation._id,
            isDeletedForEveryone: false,
            deletedFor: { $ne: currentUserId },
          })
            .sort({ createdAt: -1 })
            .populate("sender", "username fullName avatar");

          conversation.lastMessage = latestVisibleMessage || null;
        }
      }),
    );

    return res.status(200).json({
      success: true,
      count: accessibleConversations.length,
      conversations: accessibleConversations,
    });
  } catch (error) {
    console.error("Get Conversations Error:", error.message);

    return res.status(500).json({
      success: false,
      message: "Server error while fetching conversations.",
    });
  }
};

// Start a new conversation or retrieve an existing one.
export const createOrGetConversation = async (req, res) => {
  try {
    const { userId } = req.params;
    const currentUserId = req.user._id;

    if (!mongoose.Types.ObjectId.isValid(userId)) {
      return res.status(400).json({
        success: false,
        message: "Invalid user ID.",
      });
    }

    if (userId === currentUserId.toString()) {
      return res.status(400).json({
        success: false,
        message: "You cannot start a conversation with yourself.",
      });
    }

    const targetUser = await User.findById(userId);

    if (!targetUser) {
      return res.status(404).json({
        success: false,
        message: "User not found.",
      });
    }

    // Block messaging if either user has blocked the other.
    const canInteract = await canUsersInteract(currentUserId, targetUser._id);

    if (!canInteract) {
      return res.status(403).json({
        success: false,
        message: "You cannot message this user because a block is active.",
      });
    }

    let conversation = await Conversation.findOne({
      participants: { $all: [currentUserId, targetUser._id] },
      $expr: { $eq: [{ $size: "$participants" }, 2] },
    });

    if (!conversation) {
      const hasFollowRelationship = await User.exists({
        $or: [
          { _id: currentUserId, following: targetUser._id },
          { _id: targetUser._id, following: currentUserId },
        ],
      });

      if (!hasFollowRelationship) {
        return res.status(403).json({
          success: false,
          message: "You can only message users you follow or who follow you.",
        });
      }

      const participantKey = [currentUserId, targetUser._id]
        .map(String)
        .sort()
        .join("_");

      try {
        conversation = await Conversation.create({
          participants: [currentUserId, targetUser._id],
          participantKey,
        });
      } catch (error) {
        if (error.code !== 11000) throw error;

        conversation = await Conversation.findOne({
          participantKey,
        });
      }
    }

    const populatedConversation = await Conversation.findById(conversation._id)
      .populate("participants", "username fullName avatar")
      .populate("lastMessage");

    return res.status(200).json({
      success: true,
      message: "Conversation retrieved successfully!",
      conversation: populatedConversation,
    });
  } catch (error) {
    console.error("Create Conversation Error:", error.message);

    return res.status(500).json({
      success: false,
      message: "Server error while creating conversation.",
    });
  }
};

// Get messages from a conversation.
export const getMessages = async (req, res) => {
  try {
    const { conversationId } = req.params;
    const currentUserId = req.user._id;

    if (!mongoose.Types.ObjectId.isValid(conversationId)) {
      return res.status(400).json({
        success: false,
        message: "Invalid conversation ID.",
      });
    }

    const conversation = await Conversation.findById(conversationId);

    if (!conversation) {
      return res.status(404).json({
        success: false,
        message: "Conversation not found.",
      });
    }

    if (!isConversationParticipant(conversation, currentUserId)) {
      return res.status(403).json({
        success: false,
        message: "You are not allowed to access this conversation.",
      });
    }

    if (!(await canAccessConversation(conversation, currentUserId))) {
      return res.status(403).json({
        success: false,
        message: "This conversation is unavailable because a block is active.",
      });
    }

    const page = Math.max(1, Number.parseInt(req.query.page, 10) || 1);
    const limit = Math.min(
      50,
      Math.max(1, Number.parseInt(req.query.limit, 10) || 30),
    );

    const messageFilter = {
      conversation: conversationId,
      deletedFor: { $ne: currentUserId },
    };

    const totalMessages = await Message.countDocuments(messageFilter);

    const messages = await Message.find(messageFilter)
      .populate("sender", "username fullName avatar")
      .sort({ createdAt: -1 })
      .skip((page - 1) * limit)
      .limit(limit);

    messages.reverse();

    return res.status(200).json({
      success: true,
      count: messages.length,
      messages,
      pagination: {
        currentPage: page,
        totalPages: Math.ceil(totalMessages / limit),
        totalMessages,
        hasNextPage: page * limit < totalMessages,
      },
    });
  } catch (error) {
    console.error("Get Messages Error:", error.message);

    return res.status(500).json({
      success: false,
      message: "Server error while fetching messages.",
    });
  }
};

// Send a message containing text, attachments, or both.
export const sendMessage = async (req, res) => {
  const uploadedAttachments = [];

  try {
    const { conversationId } = req.params;
    const currentUserId = req.user._id;

    const content =
      typeof req.body.content === "string" ? req.body.content.trim() : "";

    const files = req.files || [];

    if (content.length > 5000) {
      return res.status(400).json({
        success: false,
        message: "Message cannot exceed 5000 characters.",
      });
    }

    if (!content && files.length === 0) {
      return res.status(400).json({
        success: false,
        message: "A message must contain text or an attachment.",
      });
    }

    if (!mongoose.Types.ObjectId.isValid(conversationId)) {
      return res.status(400).json({
        success: false,
        message: "Invalid conversation ID.",
      });
    }

    const conversation = await Conversation.findById(conversationId);

    if (!conversation) {
      return res.status(404).json({
        success: false,
        message: "Conversation not found.",
      });
    }

    if (!isConversationParticipant(conversation, currentUserId)) {
      return res.status(403).json({
        success: false,
        message: "You are not allowed to send messages here.",
      });
    }

    // Check the block relationship before uploading any attachments.
    if (!(await canAccessConversation(conversation, currentUserId))) {
      return res.status(403).json({
        success: false,
        message: "You cannot send messages because a block is active.",
      });
    }

    // Upload attachments to Cloudinary.
    for (const file of files) {
      const isImage = file.mimetype.startsWith("image/");
      const resourceType = isImage ? "image" : "raw";

      const extension = file.originalname.includes(".")
        ? file.originalname.split(".").pop().toLowerCase()
        : "";

      const safeFileName = `chat_${Date.now()}_${Math.random()
        .toString(36)
        .slice(2)}${extension ? `.${extension}` : ""}`;

      const uploadedFile = await uploadToCloudinary(
        file.buffer,
        "connectly/messages",
        {
          resourceType,
          publicId: resourceType === "raw" ? safeFileName : undefined,
        },
      );

      uploadedAttachments.push({
        type: isImage ? "image" : "file",
        url: uploadedFile.url,
        publicId: uploadedFile.publicId,
        originalName: file.originalname,
        mimeType: file.mimetype,
        size: uploadedFile.bytes || file.size,
        format: uploadedFile.format,
      });
    }

    const message = await Message.create({
      conversation: conversationId,
      sender: currentUserId,
      content,
      attachments: uploadedAttachments,
    });

    conversation.lastMessage = message._id;
    conversation.lastMessageAt = message.createdAt;

    await conversation.save();

    const populatedMessage = await Message.findById(message._id).populate(
      "sender",
      "username fullName avatar",
    );

    emitToParticipants(conversation, "message:new", populatedMessage);

    return res.status(201).json({
      success: true,
      message: "Message sent successfully!",
      data: populatedMessage,
    });
  } catch (error) {
    console.error("Send Message Error:", error);

    if (error.name === "ValidationError") {
      return res.status(400).json({
        success: false,
        message: error.message,
      });
    }

    return res.status(500).json({
      success: false,
      message: "Server error while sending message.",
    });
  }
};

// Edit a message. Only its original sender can edit it.
export const editMessage = async (req, res) => {
  try {
    const { messageId } = req.params;
    const currentUserId = req.user._id;

    const content =
      typeof req.body.content === "string" ? req.body.content.trim() : null;

    if (!mongoose.Types.ObjectId.isValid(messageId)) {
      return res.status(400).json({
        success: false,
        message: "Invalid message ID.",
      });
    }

    if (content === null) {
      return res.status(400).json({
        success: false,
        message: "Message content is required.",
      });
    }

    if (content.length > 5000) {
      return res.status(400).json({
        success: false,
        message: "Message cannot exceed 5000 characters.",
      });
    }

    const message = await Message.findById(messageId);

    if (!message) {
      return res.status(404).json({
        success: false,
        message: "Message not found.",
      });
    }

    if (message.sender.toString() !== currentUserId.toString()) {
      return res.status(403).json({
        success: false,
        message: "You can only edit your own messages.",
      });
    }

    if (message.isDeletedForEveryone) {
      return res.status(400).json({
        success: false,
        message: "This message has already been deleted.",
      });
    }

    if (!content && message.attachments.length === 0) {
      return res.status(400).json({
        success: false,
        message: "Message content cannot be empty.",
      });
    }

    const conversation = await Conversation.findById(message.conversation);

    if (!conversation) {
      return res.status(404).json({
        success: false,
        message: "Conversation not found.",
      });
    }

    if (!isConversationParticipant(conversation, currentUserId)) {
      return res.status(403).json({
        success: false,
        message: "You are not allowed to edit this message.",
      });
    }

    if (!(await canAccessConversation(conversation, currentUserId))) {
      return res.status(403).json({
        success: false,
        message: "You cannot edit messages because a block is active.",
      });
    }

    message.content = content;
    message.editedAt = new Date();

    await message.save();

    const populatedMessage = await Message.findById(message._id).populate(
      "sender",
      "username fullName avatar",
    );

    emitToParticipants(conversation, "message:updated", populatedMessage);

    return res.status(200).json({
      success: true,
      message: "Message updated successfully!",
      data: populatedMessage,
    });
  } catch (error) {
    console.error("Edit Message Error:", error);

    if (error.name === "ValidationError") {
      return res.status(400).json({
        success: false,
        message: error.message,
      });
    }

    return res.status(500).json({
      success: false,
      message: "Server error while editing message.",
    });
  }
};

// Delete a message only for the logged-in user.
export const deleteMessageForMe = async (req, res) => {
  try {
    const { messageId } = req.params;
    const currentUserId = req.user._id;

    if (!mongoose.Types.ObjectId.isValid(messageId)) {
      return res.status(400).json({
        success: false,
        message: "Invalid message ID.",
      });
    }

    const message = await Message.findById(messageId);

    if (!message) {
      return res.status(404).json({
        success: false,
        message: "Message not found.",
      });
    }

    const conversation = await Conversation.findById(message.conversation);

    if (!conversation) {
      return res.status(404).json({
        success: false,
        message: "Conversation not found.",
      });
    }

    if (!isConversationParticipant(conversation, currentUserId)) {
      return res.status(403).json({
        success: false,
        message: "You are not allowed to delete this message.",
      });
    }

    await Message.updateOne(
      { _id: messageId },
      { $addToSet: { deletedFor: currentUserId } },
    );

    try {
      getIO()
        .to(`user:${currentUserId.toString()}`)
        .emit("message:deleted-for-me", {
          messageId: messageId.toString(),
          conversationId: conversation._id.toString(),
        });
    } catch (socketError) {
      console.error("Delete-for-me socket error:", socketError.message);
    }

    return res.status(200).json({
      success: true,
      message: "Message deleted from your conversation.",
      messageId,
      conversationId: conversation._id,
    });
  } catch (error) {
    console.error("Delete Message For Me Error:", error.message);

    return res.status(500).json({
      success: false,
      message: "Server error while deleting this message.",
    });
  }
};

// Delete a message for both participants.
// Only the original sender can perform this action.
export const deleteMessageForEveryone = async (req, res) => {
  try {
    const { messageId } = req.params;
    const currentUserId = req.user._id;

    if (!mongoose.Types.ObjectId.isValid(messageId)) {
      return res.status(400).json({
        success: false,
        message: "Invalid message ID.",
      });
    }

    const message = await Message.findById(messageId);

    if (!message) {
      return res.status(404).json({
        success: false,
        message: "Message not found.",
      });
    }

    if (message.sender.toString() !== currentUserId.toString()) {
      return res.status(403).json({
        success: false,
        message: "You can only delete your own messages for everyone.",
      });
    }

    if (message.isDeletedForEveryone) {
      return res.status(400).json({
        success: false,
        message: "This message has already been deleted.",
      });
    }

    const conversation = await Conversation.findById(message.conversation);

    if (!conversation) {
      return res.status(404).json({
        success: false,
        message: "Conversation not found.",
      });
    }

    if (!isConversationParticipant(conversation, currentUserId)) {
      return res.status(403).json({
        success: false,
        message: "You are not allowed to delete this message.",
      });
    }

    message.isDeletedForEveryone = true;
    message.content = "";
    message.attachments = [];
    message.editedAt = null;

    await message.save();

    emitToParticipants(conversation, "message:updated", {
      ...message.toObject(),
      conversation: conversation._id,
    });

    return res.status(200).json({
      success: true,
      message: "Message deleted for everyone.",
      data: message,
    });
  } catch (error) {
    console.error("Delete Message For Everyone Error:");
    console.error("Name:", error.name);
    console.error("Message:", error.message);
    console.error("Stack:", error.stack);

    return res.status(500).json({
      success: false,
      message: "Server error while deleting message for everyone.",
      error: error.message,
    });
  }
};

// Mark messages from the other participant as read.
export const markMessagesAsRead = async (req, res) => {
  try {
    const { conversationId } = req.params;
    const currentUserId = req.user._id;

    if (!mongoose.Types.ObjectId.isValid(conversationId)) {
      return res.status(400).json({
        success: false,
        message: "Invalid conversation ID.",
      });
    }

    const conversation = await Conversation.findById(conversationId);

    if (!conversation) {
      return res.status(404).json({
        success: false,
        message: "Conversation not found.",
      });
    }

    if (!isConversationParticipant(conversation, currentUserId)) {
      return res.status(403).json({
        success: false,
        message: "You are not allowed to access this conversation.",
      });
    }

    if (!(await canAccessConversation(conversation, currentUserId))) {
      return res.status(403).json({
        success: false,
        message: "This conversation is unavailable because a block is active.",
      });
    }

    const result = await Message.updateMany(
      {
        conversation: conversationId,
        sender: { $ne: currentUserId },
        isRead: false,
      },
      {
        $set: {
          isRead: true,
          readAt: new Date(),
        },
      },
    );

    return res.status(200).json({
      success: true,
      message: "Messages marked as read.",
      modifiedCount: result.modifiedCount,
    });
  } catch (error) {
    console.error("Mark Messages Read Error:", error.message);

    return res.status(500).json({
      success: false,
      message: "Server error while updating message status.",
    });
  }
};
