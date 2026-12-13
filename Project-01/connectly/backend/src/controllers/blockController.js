import mongoose from "mongoose";

import User from "../models/User.js";
import FollowRequest from "../models/FollowRequest.js";
import { emitToUser } from "../config/socket.js";

// Block a user
export const blockUser = async (req, res) => {
  try {
    const { userId } = req.params;
    const currentUserId = req.user._id;

    if (!mongoose.Types.ObjectId.isValid(userId)) {
      return res.status(400).json({
        success: false,
        message: "Invalid user ID.",
      });
    }

    if (currentUserId.toString() === userId.toString()) {
      return res.status(400).json({
        success: false,
        message: "You cannot block your own account.",
      });
    }

    const targetUser = await User.findById(userId);

    if (!targetUser) {
      return res.status(404).json({
        success: false,
        message: "User not found.",
      });
    }

    const alreadyBlocked = await User.exists({
      _id: currentUserId,
      blockedUsers: targetUser._id,
    });

    if (alreadyBlocked) {
      return res.status(409).json({
        success: false,
        message: "You have already blocked this user.",
      });
    }

    // Add target user to current user's blocked list
    await User.updateOne(
      { _id: currentUserId },
      {
        $addToSet: {
          blockedUsers: targetUser._id,
        },
      },
    );

    // Remove follower relationships and pending requests
    await Promise.all([
      User.updateOne(
        { _id: currentUserId },
        {
          $pull: {
            followers: targetUser._id,
            following: targetUser._id,
          },
        },
      ),

      User.updateOne(
        { _id: targetUser._id },
        {
          $pull: {
            followers: currentUserId,
            following: currentUserId,
          },
        },
      ),

      FollowRequest.deleteMany({
        status: "pending",
        $or: [
          {
            sender: currentUserId,
            recipient: targetUser._id,
          },
          {
            sender: targetUser._id,
            recipient: currentUserId,
          },
        ],
      }),
    ]);

    // Notify both users in real time
    emitToUser(currentUserId, "chat:blocked", {
      userId: targetUser._id.toString(),
    });

    emitToUser(targetUser._id, "chat:blocked", {
      userId: currentUserId.toString(),
    });

    return res.status(200).json({
      success: true,
      message: "User blocked successfully.",
      blockedUserId: targetUser._id,
    });
  } catch (error) {
    console.error("Block User Error:", error.message);

    return res.status(500).json({
      success: false,
      message: "Server error while blocking user.",
    });
  }
};

// Unblock a user
export const unblockUser = async (req, res) => {
  try {
    const { userId } = req.params;
    const currentUserId = req.user._id;

    if (!mongoose.Types.ObjectId.isValid(userId)) {
      return res.status(400).json({
        success: false,
        message: "Invalid user ID.",
      });
    }

    const result = await User.updateOne(
      {
        _id: currentUserId,
        blockedUsers: userId,
      },
      {
        $pull: {
          blockedUsers: userId,
        },
      },
    );

    if (result.modifiedCount === 0) {
      return res.status(404).json({
        success: false,
        message: "This user is not in your blocked accounts.",
      });
    }

    // Notify both users in real time
    emitToUser(currentUserId, "chat:unblocked", {
      userId: userId.toString(),
    });

    emitToUser(userId, "chat:unblocked", {
      userId: currentUserId.toString(),
    });

    return res.status(200).json({
      success: true,
      message: "User unblocked successfully.",
      unblockedUserId: userId,
    });
  } catch (error) {
    console.error("Unblock User Error:", error.message);

    return res.status(500).json({
      success: false,
      message: "Server error while unblocking user.",
    });
  }
};

// Get all accounts blocked by the logged-in user
export const getBlockedUsers = async (req, res) => {
  try {
    const user = await User.findById(req.user._id)
      .select("blockedUsers")
      .populate("blockedUsers", "username fullName avatar");

    if (!user) {
      return res.status(404).json({
        success: false,
        message: "User not found.",
      });
    }

    return res.status(200).json({
      success: true,
      count: user.blockedUsers.length,
      blockedUsers: user.blockedUsers,
    });
  } catch (error) {
    console.error("Get Blocked Users Error:", error.message);

    return res.status(500).json({
      success: false,
      message: "Server error while retrieving blocked users.",
    });
  }
};
