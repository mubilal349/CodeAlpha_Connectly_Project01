import mongoose from "mongoose";

import User from "../models/User.js";
import Notification from "../models/Notification.js";
import FollowRequest from "../models/FollowRequest.js";
import { canUsersInteract } from "../utils/blockUtils.js";

// Follow a user or send a follow request for a private account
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

    // Prevent following users when either account has blocked the other
    const canInteract = await canUsersInteract(currentUserId, targetUser._id);

    if (!canInteract) {
      return res.status(403).json({
        success: false,
        message: "You cannot follow this user.",
      });
    }

    const alreadyFollowing = await User.exists({
      _id: currentUserId,
      following: targetUser._id,
    });

    if (alreadyFollowing) {
      return res.status(400).json({
        success: false,
        message: "You are already following this user.",
      });
    }

    // Private account: create a follow request
    if (targetUser.isPrivate) {
      const existingRequest = await FollowRequest.findOne({
        sender: currentUserId,
        recipient: targetUser._id,
        status: "pending",
      });

      if (existingRequest) {
        return res.status(400).json({
          success: false,
          message: "You have already requested to follow this user.",
          request: existingRequest,
        });
      }

      const followRequest = await FollowRequest.create({
        sender: currentUserId,
        recipient: targetUser._id,
      });

      try {
        await Notification.create({
          recipient: targetUser._id,
          sender: currentUserId,
          type: "follow_request",
        });
      } catch (notificationError) {
        console.error(
          "Follow Request Notification Error:",
          notificationError.message,
        );
      }

      return res.status(201).json({
        success: true,
        message: `Follow request sent to ${targetUser.username}.`,
        status: "pending",
        request: followRequest,
      });
    }

    // Public account: follow immediately
    await Promise.all([
      User.findByIdAndUpdate(currentUserId, {
        $addToSet: { following: targetUser._id },
      }),
      User.findByIdAndUpdate(targetUser._id, {
        $addToSet: { followers: currentUserId },
      }),
    ]);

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
      status: "following",
    });
  } catch (error) {
    console.error("Follow User Error:", error.message);

    if (error.code === 11000) {
      return res.status(400).json({
        success: false,
        message: "You have already requested to follow this user.",
      });
    }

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
      following: targetUser._id,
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

// Get follow requests received by the logged-in user
export const getReceivedFollowRequests = async (req, res) => {
  try {
    const allRequests = await FollowRequest.find({
      recipient: req.user._id,
      status: "pending",
    })
      .populate("sender", "username fullName avatar")
      .sort({ createdAt: -1 });

    const requests = (
      await Promise.all(
        allRequests.map(async (request) => {
          if (!request.sender) return null;

          const canInteract = await canUsersInteract(
            req.user._id,
            request.sender._id,
          );

          return canInteract ? request : null;
        }),
      )
    ).filter(Boolean);

    return res.status(200).json({
      success: true,
      count: requests.length,
      requests,
    });
  } catch (error) {
    console.error("Get Received Follow Requests Error:", error.message);

    return res.status(500).json({
      success: false,
      message: "Server error while fetching received follow requests.",
    });
  }
};

// Get follow requests sent by the logged-in user
export const getSentFollowRequests = async (req, res) => {
  try {
    const allRequests = await FollowRequest.find({
      sender: req.user._id,
      status: "pending",
    })
      .populate("recipient", "username fullName avatar")
      .sort({ createdAt: -1 });

    const requests = (
      await Promise.all(
        allRequests.map(async (request) => {
          if (!request.recipient) return null;

          const canInteract = await canUsersInteract(
            req.user._id,
            request.recipient._id,
          );

          return canInteract ? request : null;
        }),
      )
    ).filter(Boolean);

    return res.status(200).json({
      success: true,
      count: requests.length,
      requests,
    });
  } catch (error) {
    console.error("Get Sent Follow Requests Error:", error.message);

    return res.status(500).json({
      success: false,
      message: "Server error while fetching sent follow requests.",
    });
  }
};

// Accept a received follow request
export const acceptFollowRequest = async (req, res) => {
  try {
    const { requestId } = req.params;

    if (!mongoose.Types.ObjectId.isValid(requestId)) {
      return res.status(400).json({
        success: false,
        message: "Invalid follow request ID.",
      });
    }

    const followRequest = await FollowRequest.findOne({
      _id: requestId,
      recipient: req.user._id,
      status: "pending",
    });

    if (!followRequest) {
      return res.status(404).json({
        success: false,
        message: "Pending follow request not found.",
      });
    }

    const [sender, recipient] = await Promise.all([
      User.findById(followRequest.sender),
      User.findById(followRequest.recipient),
    ]);

    if (!sender || !recipient) {
      return res.status(404).json({
        success: false,
        message: "One of the users no longer exists.",
      });
    }

    // Prevent accepting requests between blocked users
    const canInteract = await canUsersInteract(sender._id, recipient._id);

    if (!canInteract) {
      return res.status(403).json({
        success: false,
        message:
          "This follow request cannot be accepted because one of the users has blocked the other.",
      });
    }

    // Update the request and establish the follow relationship
    followRequest.status = "accepted";
    await followRequest.save();

    await Promise.all([
      User.findByIdAndUpdate(sender._id, {
        $addToSet: { following: recipient._id },
      }),
      User.findByIdAndUpdate(recipient._id, {
        $addToSet: { followers: sender._id },
      }),
    ]);

    try {
      await Notification.create({
        recipient: sender._id,
        sender: recipient._id,
        type: "follow_request_accepted",
      });
    } catch (notificationError) {
      console.error(
        "Follow Request Accepted Notification Error:",
        notificationError.message,
      );
    }

    return res.status(200).json({
      success: true,
      message: `You accepted ${sender.username}'s follow request.`,
      request: followRequest,
    });
  } catch (error) {
    console.error("Accept Follow Request Error:", error.message);

    return res.status(500).json({
      success: false,
      message: "Server error while accepting follow request.",
    });
  }
};

// Reject a received follow request
export const rejectFollowRequest = async (req, res) => {
  try {
    const { requestId } = req.params;

    if (!mongoose.Types.ObjectId.isValid(requestId)) {
      return res.status(400).json({
        success: false,
        message: "Invalid follow request ID.",
      });
    }

    const followRequest = await FollowRequest.findOne({
      _id: requestId,
      recipient: req.user._id,
      status: "pending",
    });

    if (!followRequest) {
      return res.status(404).json({
        success: false,
        message: "Pending follow request not found.",
      });
    }

    followRequest.status = "rejected";
    await followRequest.save();

    return res.status(200).json({
      success: true,
      message: "Follow request rejected.",
    });
  } catch (error) {
    console.error("Reject Follow Request Error:", error.message);

    return res.status(500).json({
      success: false,
      message: "Server error while rejecting follow request.",
    });
  }
};

// Cancel a follow request sent by the logged-in user
export const cancelFollowRequest = async (req, res) => {
  try {
    const { requestId } = req.params;

    if (!mongoose.Types.ObjectId.isValid(requestId)) {
      return res.status(400).json({
        success: false,
        message: "Invalid follow request ID.",
      });
    }

    const followRequest = await FollowRequest.findOneAndDelete({
      _id: requestId,
      sender: req.user._id,
      status: "pending",
    });

    if (!followRequest) {
      return res.status(404).json({
        success: false,
        message: "Pending follow request not found.",
      });
    }

    return res.status(200).json({
      success: true,
      message: "Follow request cancelled.",
    });
  } catch (error) {
    console.error("Cancel Follow Request Error:", error.message);

    return res.status(500).json({
      success: false,
      message: "Server error while cancelling follow request.",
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
