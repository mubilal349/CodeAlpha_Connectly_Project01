import mongoose from "mongoose";
import User from "../models/User.js";
import Post from "../models/Post.js";
import uploadToCloudinary from "../services/cloudinaryService.js";
import cloudinary from "../config/cloudinary.js";
import { canViewUserContent } from "../utils/privacyUtils.js";

// Get logged-in user's profile
export const getCurrentUser = async (req, res) => {
  try {
    const user = {
      _id: req.user._id,
      username: req.user.username,
      fullName: req.user.fullName,
      email: req.user.email,
      avatar: req.user.avatar,
      bio: req.user.bio,
      isPrivate: req.user.isPrivate,
      followers: req.user.followers,
      following: req.user.following,
      createdAt: req.user.createdAt,
    };

    return res.status(200).json({
      success: true,
      message: "User profile retrieved successfully!",
      user,
    });
  } catch (error) {
    console.error("Get Current User Error:", error.message);

    return res.status(500).json({
      success: false,
      message: "Server error while retrieving user profile.",
    });
  }
};

// Get user profile by ID
export const getUserProfile = async (req, res) => {
  try {
    const { userId } = req.params;

    if (!mongoose.Types.ObjectId.isValid(userId)) {
      return res.status(400).json({
        success: false,
        message: "Invalid user ID.",
      });
    }

    const user = await User.findById(userId).select(
      "username fullName avatar bio isPrivate createdAt followers following",
    );

    if (!user) {
      return res.status(404).json({
        success: false,
        message: "User not found.",
      });
    }

    const viewerId = req.user?._id || null;

    const access = await canViewUserContent(viewerId, user._id);

    let posts = [];

    if (access.allowed) {
      posts = await Post.find({ author: userId })
        .populate("author", "username fullName avatar")
        .populate("likes", "username fullName avatar")
        .sort({ createdAt: -1, _id: -1 });
    }

    const isOwner = viewerId?.toString() === user._id.toString();

    const isFollowing = Boolean(
      viewerId &&
      user.followers.some(
        (followerId) => followerId.toString() === viewerId.toString(),
      ),
    );

    const profile = {
      _id: user._id,
      username: user.username,
      fullName: user.fullName,
      avatar: user.avatar,
      bio: user.bio,
      isPrivate: user.isPrivate,
      createdAt: user.createdAt,
      followersCount: user.followers.length,
      followingCount: user.following.length,
      isOwner,
      isFollowing,
      canViewPosts: access.allowed,
      postsCount: access.allowed ? posts.length : 0,
      posts,
    };

    return res.status(200).json({
      success: true,
      message: "User profile retrieved successfully!",
      user: profile,
    });
  } catch (error) {
    console.error("Get User Profile Error:", error.message);

    return res.status(500).json({
      success: false,
      message: "Server error while fetching user profile.",
    });
  }
};

// Update logged-in user's profile
export const updateUserProfile = async (req, res) => {
  try {
    const { fullName, username, bio } = req.body;

    const updates = {};

    if (fullName !== undefined) {
      if (typeof fullName !== "string" || !fullName.trim()) {
        return res.status(400).json({
          success: false,
          message: "Full name cannot be empty.",
        });
      }

      if (fullName.trim().length > 50) {
        return res.status(400).json({
          success: false,
          message: "Full name cannot exceed 50 characters.",
        });
      }

      updates.fullName = fullName.trim();
    }

    if (username !== undefined) {
      if (typeof username !== "string" || !username.trim()) {
        return res.status(400).json({
          success: false,
          message: "Username cannot be empty.",
        });
      }

      const normalizedUsername = username.trim().toLowerCase();

      if (!/^[a-z0-9_]{3,20}$/.test(normalizedUsername)) {
        return res.status(400).json({
          success: false,
          message:
            "Username must be 3–20 characters and contain only letters, numbers, or underscores.",
        });
      }

      const existingUser = await User.findOne({
        username: normalizedUsername,
        _id: { $ne: req.user._id },
      });

      if (existingUser) {
        return res.status(409).json({
          success: false,
          message: "Username is already taken.",
        });
      }

      updates.username = normalizedUsername;
    }

    if (bio !== undefined) {
      if (typeof bio !== "string" || bio.length > 160) {
        return res.status(400).json({
          success: false,
          message: "Bio must be text and cannot exceed 160 characters.",
        });
      }

      updates.bio = bio.trim();
    }

    if (Object.keys(updates).length === 0) {
      return res.status(400).json({
        success: false,
        message: "Please provide at least one field to update.",
      });
    }

    const updatedUser = await User.findByIdAndUpdate(
      req.user._id,
      { $set: updates },
      {
        new: true,
        runValidators: true,
        select: "username fullName email avatar bio isPrivate createdAt",
      },
    );

    return res.status(200).json({
      success: true,
      message: "Profile updated successfully!",
      user: updatedUser,
    });
  } catch (error) {
    console.error("Update User Profile Error:", error.message);

    if (error.code === 11000) {
      return res.status(409).json({
        success: false,
        message: "Username is already taken.",
      });
    }

    return res.status(500).json({
      success: false,
      message: "Server error while updating profile.",
    });
  }
};

// Update logged-in user's account privacy
export const updateAccountPrivacy = async (req, res) => {
  try {
    const { isPrivate } = req.body;

    if (typeof isPrivate !== "boolean") {
      return res.status(400).json({
        success: false,
        message: "isPrivate must be a boolean value.",
      });
    }

    const updatedUser = await User.findByIdAndUpdate(
      req.user._id,
      { $set: { isPrivate } },
      {
        new: true,
        runValidators: true,
        select: "username fullName email avatar bio isPrivate",
      },
    );

    if (!updatedUser) {
      return res.status(404).json({
        success: false,
        message: "User not found.",
      });
    }

    return res.status(200).json({
      success: true,
      message: `Account is now ${isPrivate ? "private" : "public"}.`,
      user: updatedUser,
    });
  } catch (error) {
    console.error("Update Account Privacy Error:", error.message);

    return res.status(500).json({
      success: false,
      message: "Server error while updating account privacy.",
    });
  }
};

// Upload or replace profile avatar
export const uploadAvatar = async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({
        success: false,
        message: "Please select an image to upload.",
      });
    }

    const user = await User.findById(req.user._id);

    if (!user) {
      return res.status(404).json({
        success: false,
        message: "User not found.",
      });
    }

    const uploadedImage = await uploadToCloudinary(req.file.buffer);

    if (user.avatarPublicId) {
      try {
        await cloudinary.uploader.destroy(user.avatarPublicId);
      } catch (deleteError) {
        console.error("Old Avatar Deletion Error:", deleteError.message);
      }
    }

    user.avatar = uploadedImage.url;
    user.avatarPublicId = uploadedImage.publicId;

    await user.save();

    return res.status(200).json({
      success: true,
      message: "Profile avatar uploaded successfully!",
      avatar: user.avatar,
      user,
    });
  } catch (error) {
    console.error("Avatar Upload Error:", error.message);

    return res.status(500).json({
      success: false,
      message: "Server error while uploading avatar.",
    });
  }
};

// Search and discover users
export const searchUsers = async (req, res) => {
  try {
    const rawQuery = req.query.q;

    if (typeof rawQuery !== "string") {
      return res.status(400).json({
        success: false,
        message: "Search query must be a valid string.",
      });
    }

    const query = rawQuery.trim();

    if (query.length < 2 || query.length > 50) {
      return res.status(400).json({
        success: false,
        message: "Search query must be between 2 and 50 characters.",
      });
    }

    const escapedQuery = query.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    const page = Math.max(1, Number.parseInt(req.query.page, 10) || 1);

    const limit = Math.min(
      50,
      Math.max(1, Number.parseInt(req.query.limit, 10) || 10),
    );

    const skip = (page - 1) * limit;

    const searchFilter = {
      _id: { $ne: req.user._id },
      $or: [
        { username: { $regex: escapedQuery, $options: "i" } },
        { fullName: { $regex: escapedQuery, $options: "i" } },
      ],
    };

    const [users, totalUsers] = await Promise.all([
      User.find(searchFilter)
        .select("username fullName avatar bio")
        .sort({ username: 1 })
        .skip(skip)
        .limit(limit),

      User.countDocuments(searchFilter),
    ]);

    return res.status(200).json({
      success: true,
      message: "Users found successfully!",
      pagination: {
        currentPage: page,
        totalPages: Math.ceil(totalUsers / limit),
        totalUsers,
        limit,
        hasNextPage: skip + users.length < totalUsers,
        hasPreviousPage: page > 1,
      },
      users,
    });
  } catch (error) {
    console.error("Search Users Error:", error.message);

    return res.status(500).json({
      success: false,
      message: "Server error while searching users.",
    });
  }
};
