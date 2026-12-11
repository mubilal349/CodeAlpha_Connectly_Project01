import mongoose from "mongoose";
import User from "../models/User.js";
import Notification from "../models/Notification.js";

// Follow a user
export const followUser = async (req, res) => {
  try {
    const { id } = req.params;
    const currentUserId = req.user._id;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid user ID.",
      });
    }

    if (id === currentUserId.toString()) {
      return res.status(400).json({
        success: false,
        message: "You cannot follow yourself.",
      });
    }

    const targetUser = await User.findById(id);

    if (!targetUser) {
      return res.status(404).json({
        success: false,
        message: "User not found.",
      });
    }

    const alreadyFollowing = await User.exists({
      _id: currentUserId,
      following: id,
    });

    if (alreadyFollowing) {
      return res.status(400).json({
        success: false,
        message: "You are already following this user.",
      });
    }

    await Promise.all([
      User.findByIdAndUpdate(currentUserId, {
        $addToSet: { following: targetUser._id },
      }),
      User.findByIdAndUpdate(targetUser._id, {
        $addToSet: { followers: currentUserId },
      }),
    ]);

    // Create follow notification without affecting the follow operation
    try {
      await Notification.create({
        recipient: targetUser._id,
        sender: currentUserId,
        type: "follow",
      });
    } catch (notificationError) {
      console.error("Follow Notification Error:", notificationError.message);
    }

    return res.status(200).json({
      success: true,
      message: `You are now following ${targetUser.username}.`,
    });
  } catch (error) {
    console.error("Follow User Error:", error.message);

    return res.status(500).json({
      success: false,
      message: "Server error while following user.",
    });
  }
};

// Unfollow a user
export const unfollowUser = async (req, res) => {
  try {
    const { id } = req.params;
    const currentUserId = req.user._id;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid user ID.",
      });
    }

    if (id === currentUserId.toString()) {
      return res.status(400).json({
        success: false,
        message: "You cannot unfollow yourself.",
      });
    }

    const targetUser = await User.findById(id);

    if (!targetUser) {
      return res.status(404).json({
        success: false,
        message: "User not found.",
      });
    }

    const isFollowing = await User.exists({
      _id: currentUserId,
      following: id,
    });

    if (!isFollowing) {
      return res.status(400).json({
        success: false,
        message: "You are not following this user.",
      });
    }

    await Promise.all([
      User.findByIdAndUpdate(currentUserId, {
        $pull: { following: targetUser._id },
      }),
      User.findByIdAndUpdate(targetUser._id, {
        $pull: { followers: currentUserId },
      }),
    ]);

    return res.status(200).json({
      success: true,
      message: `You unfollowed ${targetUser.username}.`,
    });
  } catch (error) {
    console.error("Unfollow User Error:", error.message);

    return res.status(500).json({
      success: false,
      message: "Server error while unfollowing user.",
    });
  }
};

// Get a user's followers
export const getFollowers = async (req, res) => {
  try {
    const { id } = req.params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid user ID.",
      });
    }

    const user = await User.findById(id)
      .select("followers")
      .populate("followers", "username fullName avatar bio");

    if (!user) {
      return res.status(404).json({
        success: false,
        message: "User not found.",
      });
    }

    return res.status(200).json({
      success: true,
      count: user.followers.length,
      followers: user.followers,
    });
  } catch (error) {
    console.error("Get Followers Error:", error.message);

    return res.status(500).json({
      success: false,
      message: "Server error while fetching followers.",
    });
  }
};

// Get accounts a user follows
export const getFollowing = async (req, res) => {
  try {
    const { id } = req.params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid user ID.",
      });
    }

    const user = await User.findById(id)
      .select("following")
      .populate("following", "username fullName avatar bio");

    if (!user) {
      return res.status(404).json({
        success: false,
        message: "User not found.",
      });
    }

    return res.status(200).json({
      success: true,
      count: user.following.length,
      following: user.following,
    });
  } catch (error) {
    console.error("Get Following Error:", error.message);

    return res.status(500).json({
      success: false,
      message: "Server error while fetching following list.",
    });
  }
};
