import uploadToCloudinary from "../services/cloudinaryService.js";
import cloudinary from "../config/cloudinary.js";

export const getCurrentUser = async (req, res) => {
  try {
    return res.status(200).json({
      success: true,
      message: "User profile retrieved successfully!",
      user: req.user,
    });
  } catch (error) {
    console.error("Get Current User Error:", error.message);

    return res.status(500).json({
      success: false,
      message: "Server error while retrieving user profile.",
    });
  }
};

import mongoose from "mongoose";
import User from "../models/User.js";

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
      "username fullName avatar bio createdAt",
    );

    if (!user) {
      return res.status(404).json({
        success: false,
        message: "User not found.",
      });
    }

    return res.status(200).json({
      success: true,
      user,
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
    const { fullName, username, bio, avatar } = req.body;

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

    if (avatar !== undefined) {
      if (typeof avatar !== "string") {
        return res.status(400).json({
          success: false,
          message: "Avatar must be a valid URL string.",
        });
      }

      updates.avatar = avatar.trim();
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
        select: "username fullName email avatar bio createdAt",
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

    // Upload new avatar to Cloudinary
    const uploadedImage = await uploadToCloudinary(req.file.buffer);

    // Delete old avatar from Cloudinary, if available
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
