import mongoose from "mongoose";

import User from "../models/User.js";
import Conversation from "../models/Conversation.js";
import Message from "../models/Message.js";
import { getIO } from "../config/socket.js";
import uploadToCloudinary from "../services/cloudinaryService.js";

// Get all conversations belonging to the logged-in user
export const getConversations = async (req, res) => {
  try {
    const conversations = await Conversation.find({
      participants: req.user._id,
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

    return res.status(200).json({
      success: true,
      count: conversations.length,
      conversations,
    });
  } catch (error) {
    console.error("Get Conversations Error:", error.message);

    return res.status(500).json({
      success: false,
      message: "Server error while fetching conversations.",
    });
  }
};

// Start a new conversation or retrieve an existing one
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

// Get messages from a conversation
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

    const isParticipant = conversation.participants.some(
      (participant) => participant.toString() === currentUserId.toString(),
    );

    if (!isParticipant) {
      return res.status(403).json({
        success: false,
        message: "You are not allowed to access this conversation.",
      });
    }

    const page = Math.max(1, Number.parseInt(req.query.page, 10) || 1);
    const limit = Math.min(
      50,
      Math.max(1, Number.parseInt(req.query.limit, 10) || 30),
    );

    const totalMessages = await Message.countDocuments({
      conversation: conversationId,
    });

    const messages = await Message.find({
      conversation: conversationId,
    })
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

// Send a message containing text, attachments, or both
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

    const isParticipant = conversation.participants.some(
      (participant) => participant.toString() === currentUserId.toString(),
    );

    if (!isParticipant) {
      return res.status(403).json({
        success: false,
        message: "You are not allowed to send messages here.",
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

      const attachment = {
        type: isImage ? "image" : "file",
        url: uploadedFile.url,
        publicId: uploadedFile.publicId,
        originalName: file.originalname,
        mimeType: file.mimetype,
        size: uploadedFile.bytes || file.size,
        format: uploadedFile.format,
      };

      uploadedAttachments.push(attachment);
    }

    // Save message in MongoDB.
    const message = await Message.create({
      conversation: conversationId,
      sender: currentUserId,
      content,
      attachments: uploadedAttachments,
    });

    // Update conversation preview.
    conversation.lastMessage = message._id;
    conversation.lastMessageAt = message.createdAt;

    await conversation.save();

    // Populate sender information for the frontend.
    const populatedMessage = await Message.findById(message._id).populate(
      "sender",
      "username fullName avatar",
    );

    // Deliver the persisted message to both participants.
    try {
      const io = getIO();

      conversation.participants.forEach((participantId) => {
        io.to(`user:${participantId.toString()}`).emit(
          "message:new",
          populatedMessage,
        );
      });
    } catch (socketError) {
      console.error("Real-time message delivery error:", socketError.message);
    }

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

// Mark messages from the other participant as read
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

    const isParticipant = conversation.participants.some(
      (participant) => participant.toString() === currentUserId.toString(),
    );

    if (!isParticipant) {
      return res.status(403).json({
        success: false,
        message: "You are not allowed to access this conversation.",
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

// Delete a message sent by the logged-in user
export const deleteMessage = async (req, res) => {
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
        message: "You are not allowed to delete this message.",
      });
    }

    const conversationId = message.conversation;

    await message.deleteOne();

    const latestMessage = await Message.findOne({
      conversation: conversationId,
    }).sort({ createdAt: -1 });

    await Conversation.findByIdAndUpdate(conversationId, {
      lastMessage: latestMessage?._id || null,
      lastMessageAt: latestMessage?.createdAt || null,
    });

    return res.status(200).json({
      success: true,
      message: "Message deleted successfully!",
    });
  } catch (error) {
    console.error("Delete Message Error:", error.message);

    return res.status(500).json({
      success: false,
      message: "Server error while deleting message.",
    });
  }
};
