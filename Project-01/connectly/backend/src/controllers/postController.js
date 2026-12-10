import Post from "../models/Post.js";

// Create a new post
export const createPost = async (req, res) => {
  try {
    const { content, image } = req.body;

    if ((!content || !content.trim()) && (!image || !image.trim())) {
      return res.status(400).json({
        success: false,
        message: "A post must contain text or an image.",
      });
    }

    const post = await Post.create({
      content: content?.trim() || "",
      image: image?.trim() || "",
      author: req.user._id,
    });

    const populatedPost = await Post.findById(post._id).populate(
      "author",
      "username fullName avatar",
    );

    return res.status(201).json({
      success: true,
      message: "Post created successfully!",
      post: populatedPost,
    });
  } catch (error) {
    console.error("Create Post Error:", error.message);

    if (error.name === "ValidationError") {
      return res.status(400).json({
        success: false,
        message: error.message,
      });
    }

    return res.status(500).json({
      success: false,
      message: "Server error while creating post.",
    });
  }
};

// Fetch all posts
export const getAllPosts = async (req, res) => {
  try {
    const posts = await Post.find()
      .populate("author", "username fullName avatar")
      .populate("likes", "username fullName avatar")
      .sort({ createdAt: -1 });

    return res.status(200).json({
      success: true,
      count: posts.length,
      posts,
    });
  } catch (error) {
    console.error("Get All Posts Error:", error.message);

    return res.status(500).json({
      success: false,
      message: "Server error while fetching posts.",
    });
  }
};

import mongoose from "mongoose";

// Fetch a single post by ID
export const getPostById = async (req, res) => {
  try {
    const { id } = req.params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid post ID.",
      });
    }

    const post = await Post.findById(id)
      .populate("author", "username fullName avatar")
      .populate("likes", "username fullName avatar");

    if (!post) {
      return res.status(404).json({
        success: false,
        message: "Post not found.",
      });
    }

    return res.status(200).json({
      success: true,
      post,
    });
  } catch (error) {
    console.error("Get Post By ID Error:", error.message);

    return res.status(500).json({
      success: false,
      message: "Server error while fetching post.",
    });
  }
};
