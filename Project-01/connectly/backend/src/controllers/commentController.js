import mongoose from "mongoose";
import Comment from "../models/Comment.js";
import Post from "../models/Post.js";
import { canViewUserContent } from "../utils/privacyUtils.js";
import Notification from "../models/Notification.js";

// Create a new comment
export const createComment = async (req, res) => {
  try {
    const { postId } = req.params;
    const { content } = req.body;

    if (!mongoose.Types.ObjectId.isValid(postId)) {
      return res.status(400).json({
        success: false,
        message: "Invalid post ID.",
      });
    }

    if (!content || typeof content !== "string" || !content.trim()) {
      return res.status(400).json({
        success: false,
        message: "Comment content is required.",
      });
    }

    const trimmedContent = content.trim();

    if (trimmedContent.length > 1000) {
      return res.status(400).json({
        success: false,
        message: "Comment cannot exceed 1000 characters.",
      });
    }

    const post = await Post.findById(postId);

    if (!post) {
      return res.status(404).json({
        success: false,
        message: "Post not found.",
      });
    }

    const access = await canViewUserContent(req.user._id, post.author);

    if (!access.allowed) {
      return res.status(403).json({
        success: false,
        message: access.reason,
      });
    }

    const comment = await Comment.create({
      content: trimmedContent,
      author: req.user._id,
      post: postId,
    });

    // Notify the post owner when another user comments.
    if (post.author.toString() !== req.user._id.toString()) {
      try {
        await Notification.create({
          recipient: post.author,
          sender: req.user._id,
          type: "comment",
          post: post._id,
          comment: comment._id,
        });
      } catch (notificationError) {
        console.error("Comment Notification Error:", notificationError.message);
      }
    }

    const populatedComment = await Comment.findById(comment._id)
      .populate("author", "username fullName avatar")
      .populate("post", "_id content");

    return res.status(201).json({
      success: true,
      message: "Comment added successfully!",
      comment: populatedComment,
    });
  } catch (error) {
    console.error("Create Comment Error:", error.message);

    if (error.name === "ValidationError") {
      return res.status(400).json({
        success: false,
        message: error.message,
      });
    }

    return res.status(500).json({
      success: false,
      message: "Server error while creating comment.",
    });
  }
};

// Get all comments for a post
export const getCommentsByPost = async (req, res) => {
  try {
    const { postId } = req.params;

    if (!mongoose.Types.ObjectId.isValid(postId)) {
      return res.status(400).json({
        success: false,
        message: "Invalid post ID.",
      });
    }

    const post = await Post.findById(postId);

    if (!post) {
      return res.status(404).json({
        success: false,
        message: "Post not found.",
      });
    }

    const access = await canViewUserContent(req.user?._id || null, post.author);

    if (!access.allowed) {
      return res.status(403).json({
        success: false,
        message: access.reason,
      });
    }

    const comments = await Comment.find({ post: postId })
      .populate("author", "username fullName avatar")
      .sort({ createdAt: -1 });

    return res.status(200).json({
      success: true,
      count: comments.length,
      comments,
    });
  } catch (error) {
    console.error("Fetch Comments Error:", error.message);

    return res.status(500).json({
      success: false,
      message: "Server error while fetching comments.",
    });
  }
};

// Update an existing comment
export const updateComment = async (req, res) => {
  try {
    const { commentId } = req.params;
    const { content } = req.body;

    if (!mongoose.Types.ObjectId.isValid(commentId)) {
      return res.status(400).json({
        success: false,
        message: "Invalid comment ID.",
      });
    }

    if (!content || typeof content !== "string" || !content.trim()) {
      return res.status(400).json({
        success: false,
        message: "Comment content is required.",
      });
    }

    const trimmedContent = content.trim();

    if (trimmedContent.length > 1000) {
      return res.status(400).json({
        success: false,
        message: "Comment cannot exceed 1000 characters.",
      });
    }

    const comment = await Comment.findById(commentId);

    if (!comment) {
      return res.status(404).json({
        success: false,
        message: "Comment not found.",
      });
    }

    const post = await Post.findById(comment.post);

    if (!post) {
      return res.status(404).json({
        success: false,
        message: "Post not found.",
      });
    }

    const access = await canViewUserContent(req.user._id, post.author);

    if (!access.allowed) {
      return res.status(403).json({
        success: false,
        message: access.reason,
      });
    }

    if (comment.author.toString() !== req.user._id.toString()) {
      return res.status(403).json({
        success: false,
        message: "You are not allowed to update this comment.",
      });
    }

    comment.content = trimmedContent;
    await comment.save();

    const updatedComment = await Comment.findById(commentId)
      .populate("author", "username fullName avatar")
      .populate("post", "_id content");

    return res.status(200).json({
      success: true,
      message: "Comment updated successfully!",
      comment: updatedComment,
    });
  } catch (error) {
    console.error("Update Comment Error:", error.message);

    if (error.name === "ValidationError") {
      return res.status(400).json({
        success: false,
        message: error.message,
      });
    }

    if (error.name === "CastError") {
      return res.status(400).json({
        success: false,
        message: "Invalid comment data.",
      });
    }

    return res.status(500).json({
      success: false,
      message: "Server error while updating comment.",
    });
  }
};

// Delete an existing comment
export const deleteComment = async (req, res) => {
  try {
    const { commentId } = req.params;

    if (!mongoose.Types.ObjectId.isValid(commentId)) {
      return res.status(400).json({
        success: false,
        message: "Invalid comment ID.",
      });
    }

    const comment = await Comment.findById(commentId);

    if (!comment) {
      return res.status(404).json({
        success: false,
        message: "Comment not found.",
      });
    }

    if (comment.author.toString() !== req.user._id.toString()) {
      return res.status(403).json({
        success: false,
        message: "You are not allowed to delete this comment.",
      });
    }

    await comment.deleteOne();

    return res.status(200).json({
      success: true,
      message: "Comment deleted successfully!",
    });
  } catch (error) {
    console.error("Delete Comment Error:", error.message);

    return res.status(500).json({
      success: false,
      message: "Server error while deleting comment.",
    });
  }
};
