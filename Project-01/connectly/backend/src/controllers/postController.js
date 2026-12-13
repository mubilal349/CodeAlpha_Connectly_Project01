import mongoose from "mongoose";
import Post from "../models/Post.js";
import User from "../models/User.js";
import Notification from "../models/Notification.js";
import uploadToCloudinary from "../services/cloudinaryService.js";
import { canViewUserContent } from "../utils/privacyUtils.js";

const validatePostInput = ({ content, image }) => {
  if (content !== undefined && typeof content !== "string") {
    return "Post content must be text.";
  }

  if (image !== undefined && typeof image !== "string") {
    return "Post image must be a valid URL string.";
  }

  const cleanContent = content?.trim() || "";
  const cleanImage = image?.trim() || "";

  if (cleanContent.length > 2000) {
    return "Post content cannot exceed 2000 characters.";
  }

  if (cleanImage) {
    try {
      const url = new URL(cleanImage);

      if (!["http:", "https:"].includes(url.protocol)) {
        return "Please provide a valid image URL.";
      }
    } catch {
      return "Please provide a valid image URL.";
    }
  }

  return null;
};

// Create a new post

export const createPost = async (req, res) => {
  try {
    const { content, image } = req.body;

    // Validate text and any existing image URL.
    const validationError = validatePostInput({
      content,
      image: req.file ? "" : image,
    });

    if (validationError) {
      return res.status(400).json({
        success: false,
        message: validationError,
      });
    }

    // Require text or an uploaded image.
    if (!content?.trim() && !req.file && !image?.trim()) {
      return res.status(400).json({
        success: false,
        message: "A post must contain text or an image.",
      });
    }

    let imageUrl = image?.trim() || "";

    // Upload image to Cloudinary when a file is provided.
    if (req.file) {
      const uploadedImage = await uploadToCloudinary(
        req.file.buffer,
        "connectly/posts",
      );

      imageUrl = uploadedImage.url;
    }

    // Create post in MongoDB.
    const post = await Post.create({
      content: content?.trim() || "",
      image: imageUrl,
      author: req.user._id,
    });

    // Populate author information.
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
    console.error("Create Post Error:", error);
    console.error("Cloudinary HTTP Code:", error.http_code);
    console.error("Cloudinary Details:", error.error);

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

// Get all posts that the current viewer is allowed to access
export const getAllPosts = async (req, res) => {
  try {
    const visibilityConditions = [{ isPrivate: { $ne: true } }];

    // Authenticated users can also see their own posts
    // and posts from private accounts that follow them.
    if (req.user?._id) {
      visibilityConditions.push(
        { _id: req.user._id },
        { followers: req.user._id },
      );
    }

    const allowedUsers = await User.find({
      $or: visibilityConditions,
    })
      .select("_id")
      .lean();

    const allowedAuthorIds = allowedUsers.map((user) => user._id);

    const posts = await Post.find({
      author: { $in: allowedAuthorIds },
    })
      .populate("author", "username fullName avatar")
      .populate("likes", "username fullName avatar")
      .sort({ createdAt: -1 });

    return res.status(200).json({
      success: true,
      message: "Posts retrieved successfully!",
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

// Get a single post by ID with privacy enforcement
export const getPostById = async (req, res) => {
  try {
    const { id } = req.params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid post ID.",
      });
    }

    const post = await Post.findById(id);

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

    await post.populate([
      {
        path: "author",
        select: "username fullName avatar",
      },
      {
        path: "likes",
        select: "username fullName avatar",
      },
    ]);

    return res.status(200).json({
      success: true,
      message: "Post retrieved successfully!",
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

// Update a post
export const updatePost = async (req, res) => {
  try {
    const { id } = req.params;
    const { content, image, removeImage } = req.body;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid post ID.",
      });
    }

    if (
      content === undefined &&
      image === undefined &&
      !req.file &&
      removeImage !== true &&
      removeImage !== "true"
    ) {
      return res.status(400).json({
        success: false,
        message: "Provide content or an image to update.",
      });
    }

    const post = await Post.findById(id);

    if (!post) {
      return res.status(404).json({
        success: false,
        message: "Post not found.",
      });
    }

    if (post.author.toString() !== req.user._id.toString()) {
      return res.status(403).json({
        success: false,
        message: "You are not authorized to update this post.",
      });
    }

    // Validate text content
    if (content !== undefined) {
      if (typeof content !== "string") {
        return res.status(400).json({
          success: false,
          message: "Post content must be text.",
        });
      }

      if (content.length > 2000) {
        return res.status(400).json({
          success: false,
          message: "Post content cannot exceed 2000 characters.",
        });
      }

      post.content = content.trim();
    }

    // Remove existing image
    if (removeImage === true || removeImage === "true") {
      post.image = "";
    }

    // Upload replacement image to Cloudinary
    if (req.file) {
      const uploadedImage = await uploadToCloudinary(
        req.file.buffer,
        "connectly/posts",
      );

      post.image = uploadedImage.url;
    } else if (
      image !== undefined &&
      removeImage !== true &&
      removeImage !== "true"
    ) {
      if (typeof image !== "string") {
        return res.status(400).json({
          success: false,
          message: "Image must be a valid URL string.",
        });
      }

      post.image = image.trim();
    }

    if (!post.content?.trim() && !post.image) {
      return res.status(400).json({
        success: false,
        message: "A post must contain text or an image.",
      });
    }

    await post.save();

    const updatedPost = await Post.findById(post._id)
      .populate("author", "username fullName avatar")
      .populate("likes", "username fullName avatar");

    return res.status(200).json({
      success: true,
      message: "Post updated successfully!",
      post: updatedPost,
    });
  } catch (error) {
    console.error("Update Post Error:", error);

    if (error.name === "ValidationError") {
      return res.status(400).json({
        success: false,
        message: error.message,
      });
    }

    return res.status(500).json({
      success: false,
      message: "Server error while updating post.",
    });
  }
};

// Delete a post
export const deletePost = async (req, res) => {
  try {
    const { id } = req.params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid post ID.",
      });
    }

    const post = await Post.findById(id);

    if (!post) {
      return res.status(404).json({
        success: false,
        message: "Post not found.",
      });
    }

    if (post.author.toString() !== req.user._id.toString()) {
      return res.status(403).json({
        success: false,
        message: "You are not authorized to delete this post.",
      });
    }

    await post.deleteOne();

    return res.status(200).json({
      success: true,
      message: "Post deleted successfully!",
    });
  } catch (error) {
    console.error("Delete Post Error:", error.message);

    return res.status(500).json({
      success: false,
      message: "Server error while deleting post.",
    });
  }
};

// Like a post

export const likePost = async (req, res) => {
  try {
    const { id } = req.params;
    const userId = req.user._id;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid post ID.",
      });
    }

    // Find the post before attempting to like it.
    const existingPost = await Post.findById(id);

    if (!existingPost) {
      return res.status(404).json({
        success: false,
        message: "Post not found.",
      });
    }

    // Check whether the authenticated user can access this post.
    const access = await canViewUserContent(userId, existingPost.author);

    if (!access.allowed) {
      return res.status(403).json({
        success: false,
        message: access.reason,
      });
    }

    const post = await Post.findOneAndUpdate(
      {
        _id: id,
        likes: { $ne: userId },
      },
      {
        $addToSet: { likes: userId },
      },
      { new: true },
    );

    if (!post) {
      return res.status(200).json({
        success: true,
        message: "You have already liked this post.",
        post: await Post.findById(id)
          .populate("author", "username fullName avatar")
          .populate("likes", "username fullName avatar"),
      });
    }

    if (post.author.toString() !== userId.toString()) {
      try {
        await Notification.create({
          recipient: post.author,
          sender: userId,
          type: "like",
          post: post._id,
        });
      } catch (notificationError) {
        console.error("Like Notification Error:", notificationError.message);
      }
    }

    const populatedPost = await Post.findById(post._id)
      .populate("author", "username fullName avatar")
      .populate("likes", "username fullName avatar");

    return res.status(200).json({
      success: true,
      message: "Post liked successfully!",
      post: populatedPost,
    });
  } catch (error) {
    console.error("Like Post Error:", error.message);

    return res.status(500).json({
      success: false,
      message: "Server error while liking post.",
    });
  }
};

// Unlike a post

export const unlikePost = async (req, res) => {
  try {
    const { id } = req.params;
    const userId = req.user._id;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid post ID.",
      });
    }

    const post = await Post.findById(id);

    if (!post) {
      return res.status(404).json({
        success: false,
        message: "Post not found.",
      });
    }

    // Allow users to remove their like even after losing access.
    await Post.updateOne({ _id: id }, { $pull: { likes: userId } });

    const access = await canViewUserContent(userId, post.author);

    if (!access.allowed) {
      return res.status(200).json({
        success: true,
        message: "Post unliked successfully!",
      });
    }

    const updatedPost = await Post.findById(id)
      .populate("author", "username fullName avatar")
      .populate("likes", "username fullName avatar");

    return res.status(200).json({
      success: true,
      message: "Post unliked successfully!",
      post: updatedPost,
    });
  } catch (error) {
    console.error("Unlike Post Error:", error.message);

    return res.status(500).json({
      success: false,
      message: "Server error while unliking post.",
    });
  }
};

// Save a post

export const savePost = async (req, res) => {
  try {
    const { id } = req.params;
    const userId = req.user._id;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid post ID.",
      });
    }

    const post = await Post.findById(id);

    if (!post) {
      return res.status(404).json({
        success: false,
        message: "Post not found.",
      });
    }

    // Check whether the user can access this post.
    const access = await canViewUserContent(userId, post.author);

    if (!access.allowed) {
      return res.status(403).json({
        success: false,
        message: access.reason,
      });
    }

    await User.findByIdAndUpdate(userId, {
      $addToSet: { savedPosts: post._id },
    });

    return res.status(200).json({
      success: true,
      message: "Post saved successfully!",
      saved: true,
      postId: post._id,
    });
  } catch (error) {
    console.error("Save Post Error:", error.message);

    return res.status(500).json({
      success: false,
      message: "Server error while saving post.",
    });
  }
};

// Unsave a post
export const unsavePost = async (req, res) => {
  try {
    const { id } = req.params;
    const userId = req.user._id;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid post ID.",
      });
    }

    const result = await User.findByIdAndUpdate(
      userId,
      {
        $pull: { savedPosts: id },
      },
      { new: true },
    );

    if (!result) {
      return res.status(404).json({
        success: false,
        message: "User not found.",
      });
    }

    return res.status(200).json({
      success: true,
      message: "Post removed from saved posts.",
      saved: false,
      postId: id,
    });
  } catch (error) {
    console.error("Unsave Post Error:", error.message);

    return res.status(500).json({
      success: false,
      message: "Server error while removing saved post.",
    });
  }
};

// Get saved posts

export const getSavedPosts = async (req, res) => {
  try {
    const user = await User.findById(req.user._id)
      .select("savedPosts")
      .populate({
        path: "savedPosts",
        populate: [
          {
            path: "author",
            select: "username fullName avatar",
          },
          {
            path: "likes",
            select: "username fullName avatar",
          },
        ],
      });

    if (!user) {
      return res.status(404).json({
        success: false,
        message: "User not found.",
      });
    }

    // Remove deleted posts and show recently saved posts first.
    const savedPosts = user.savedPosts.filter(Boolean).reverse();

    // Keep only posts the current user is still allowed to access.
    const accessResults = await Promise.all(
      savedPosts.map((post) =>
        canViewUserContent(req.user._id, post.author._id),
      ),
    );

    const posts = savedPosts.filter(
      (post, index) => accessResults[index].allowed,
    );

    return res.status(200).json({
      success: true,
      count: posts.length,
      posts,
    });
  } catch (error) {
    console.error("Get Saved Posts Error:", error.message);

    return res.status(500).json({
      success: false,
      message: "Server error while fetching saved posts.",
    });
  }
};
