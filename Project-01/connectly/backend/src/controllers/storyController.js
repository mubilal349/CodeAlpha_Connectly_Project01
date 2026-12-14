import mongoose from "mongoose";

import Story from "../models/Story.js";
import Notification from "../models/Notification.js";
import uploadToCloudinary from "../services/cloudinaryService.js";
import { canViewUserContent } from "../utils/privacyUtils.js";
import { emitToUser } from "../config/socket.js";

// Create a new story
export const createStory = async (req, res) => {
  try {
    const caption = req.body?.caption || "";

    if (caption !== undefined && typeof caption !== "string") {
      return res.status(400).json({
        success: false,
        message: "Story caption must be text.",
      });
    }

    const cleanCaption = caption?.trim() || "";

    if (cleanCaption.length > 500) {
      return res.status(400).json({
        success: false,
        message: "Story caption cannot exceed 500 characters.",
      });
    }

    if (!req.file) {
      return res.status(400).json({
        success: false,
        message: "Please upload an image for your story.",
      });
    }

    const uploadedImage = await uploadToCloudinary(
      req.file.buffer,
      "connectly/stories",
    );

    const story = await Story.create({
      image: uploadedImage.url,
      caption: cleanCaption,
      author: req.user._id,
    });

    const populatedStory = await Story.findById(story._id).populate(
      "author",
      "username fullName avatar",
    );

    return res.status(201).json({
      success: true,
      message: "Story created successfully!",
      story: populatedStory,
    });
  } catch (error) {
    console.error("Create Story Error:", error);

    if (error.name === "ValidationError") {
      return res.status(400).json({
        success: false,
        message: error.message,
      });
    }

    return res.status(500).json({
      success: false,
      message: "Server error while creating story.",
    });
  }
};

// Get all active stories the current viewer is allowed to access
export const getStories = async (req, res) => {
  try {
    const viewerId = req.user?._id || null;

    const stories = await Story.find({
      expiresAt: { $gt: new Date() },
    })
      .populate("author", "username fullName avatar")
      .sort({ createdAt: -1 });

    const accessResults = await Promise.all(
      stories.map((story) => {
        if (!story.author?._id) {
          return Promise.resolve({ allowed: false });
        }

        return canViewUserContent(viewerId, story.author._id);
      }),
    );

    const accessibleStories = stories.filter(
      (story, index) => accessResults[index].allowed,
    );

    return res.status(200).json({
      success: true,
      message: "Stories retrieved successfully!",
      count: accessibleStories.length,
      stories: accessibleStories,
    });
  } catch (error) {
    console.error("Get Stories Error:", error);

    return res.status(500).json({
      success: false,
      message: "Server error while fetching stories.",
    });
  }
};

// Get a single active story
export const getStoryById = async (req, res) => {
  try {
    const { id } = req.params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid story ID.",
      });
    }

    const story = await Story.findOne({
      _id: id,
      expiresAt: { $gt: new Date() },
    }).populate("author", "username fullName avatar");

    if (!story || !story.author) {
      return res.status(404).json({
        success: false,
        message: "Story not found or has expired.",
      });
    }

    const viewerId = req.user._id;

    const access = await canViewUserContent(viewerId, story.author._id);

    if (!access.allowed) {
      return res.status(403).json({
        success: false,
        message: access.reason,
      });
    }

    const isOwner = story.author._id.toString() === viewerId.toString();

    if (isOwner) {
      await story.populate([
        {
          path: "viewers",
          select: "username fullName avatar",
        },
        {
          path: "likes",
          select: "username fullName avatar",
        },
      ]);
    }

    const likes = story.likes || [];

    const hasLiked = likes.some((user) => {
      const userId = user?._id || user;
      return userId.toString() === viewerId.toString();
    });

    return res.status(200).json({
      success: true,
      message: "Story retrieved successfully!",
      story,
      viewersCount: story.viewers.length,
      likesCount: likes.length,
      hasLiked,
    });
  } catch (error) {
    console.error("Get Story By ID Error:", error);

    return res.status(500).json({
      success: false,
      message: "Server error while fetching story.",
    });
  }
};

// Record a story view
export const viewStory = async (req, res) => {
  try {
    const { id } = req.params;
    const viewerId = req.user._id;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid story ID.",
      });
    }

    const story = await Story.findOne({
      _id: id,
      expiresAt: { $gt: new Date() },
    });

    if (!story) {
      return res.status(404).json({
        success: false,
        message: "Story not found or has expired.",
      });
    }

    const access = await canViewUserContent(viewerId, story.author);

    if (!access.allowed) {
      return res.status(403).json({
        success: false,
        message: access.reason,
      });
    }

    const isOwner = story.author.toString() === viewerId.toString();

    if (!isOwner) {
      await Story.updateOne(
        { _id: story._id },
        { $addToSet: { viewers: viewerId } },
      );
    }

    const updatedStory = await Story.findById(story._id);

    return res.status(200).json({
      success: true,
      message: isOwner
        ? "Your own story was opened."
        : "Story view recorded successfully!",
      hasViewed: !isOwner,
      viewersCount: updatedStory.viewers.length,
    });
  } catch (error) {
    console.error("View Story Error:", error);

    return res.status(500).json({
      success: false,
      message: "Server error while recording story view.",
    });
  }
};

// Like a story and notify its owner
export const likeStory = async (req, res) => {
  try {
    const { id } = req.params;
    const userId = req.user._id;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid story ID.",
      });
    }

    const story = await Story.findOne({
      _id: id,
      expiresAt: { $gt: new Date() },
    });

    if (!story) {
      return res.status(404).json({
        success: false,
        message: "Story not found or has expired.",
      });
    }

    const access = await canViewUserContent(userId, story.author);

    if (!access.allowed) {
      return res.status(403).json({
        success: false,
        message: access.reason,
      });
    }

    if (story.author.toString() === userId.toString()) {
      return res.status(400).json({
        success: false,
        message: "You cannot like your own story.",
      });
    }

    // Atomically add the like only if it does not already exist.
    const updatedStory = await Story.findOneAndUpdate(
      {
        _id: story._id,
        expiresAt: { $gt: new Date() },
        likes: { $ne: userId },
      },
      {
        $addToSet: { likes: userId },
      },
      {
        new: true,
      },
    ).select("author likes");

    if (!updatedStory) {
      // Check whether the story still exists and is active.
      const activeStory = await Story.findOne({
        _id: id,
        expiresAt: { $gt: new Date() },
      }).select("likes");

      if (!activeStory) {
        return res.status(404).json({
          success: false,
          message: "Story not found or has expired.",
        });
      }

      return res.status(200).json({
        success: true,
        message: "You have already liked this story.",
        hasLiked: true,
        likesCount: activeStory.likes.length,
      });
    }

    // Create a notification only after a genuinely new like.
    try {
      const notification = await Notification.create({
        recipient: updatedStory.author,
        sender: userId,
        type: "story_like",
        story: updatedStory._id,
      });

      // Send the notification to the story owner's private room.
      try {
        const populatedNotification = await Notification.findById(
          notification._id,
        )
          .populate("sender", "username fullName avatar")
          .populate("story", "image caption expiresAt");

        emitToUser(updatedStory.author, "notification:new", {
          notification: populatedNotification,
        });
      } catch (socketError) {
        console.error(
          "Story Like Socket Notification Error:",
          socketError.message,
        );
      }
    } catch (notificationError) {
      console.error(
        "Story Like Notification Error:",
        notificationError.message,
      );
    }

    return res.status(200).json({
      success: true,
      message: "Story liked successfully!",
      hasLiked: true,
      likesCount: updatedStory.likes.length,
    });
  } catch (error) {
    console.error("Like Story Error:", error);

    return res.status(500).json({
      success: false,
      message: "Server error while liking story.",
    });
  }
};

// Unlike a story
export const unlikeStory = async (req, res) => {
  try {
    const { id } = req.params;
    const userId = req.user._id;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid story ID.",
      });
    }

    const story = await Story.findOne({
      _id: id,
      expiresAt: { $gt: new Date() },
    });

    if (!story) {
      return res.status(404).json({
        success: false,
        message: "Story not found or has expired.",
      });
    }

    const access = await canViewUserContent(userId, story.author);

    if (!access.allowed) {
      return res.status(403).json({
        success: false,
        message: access.reason,
      });
    }

    await Story.updateOne(
      {
        _id: story._id,
        expiresAt: { $gt: new Date() },
      },
      {
        $pull: { likes: userId },
      },
    );

    const updatedStory = await Story.findById(story._id).select("likes");

    return res.status(200).json({
      success: true,
      message: "Story unliked successfully!",
      hasLiked: false,
      likesCount: updatedStory.likes.length,
    });
  } catch (error) {
    console.error("Unlike Story Error:", error);

    return res.status(500).json({
      success: false,
      message: "Server error while unliking story.",
    });
  }
};

// Delete a story
export const deleteStory = async (req, res) => {
  try {
    const { id } = req.params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid story ID.",
      });
    }

    const story = await Story.findById(id);

    if (!story) {
      return res.status(404).json({
        success: false,
        message: "Story not found.",
      });
    }

    if (story.author.toString() !== req.user._id.toString()) {
      return res.status(403).json({
        success: false,
        message: "You are not authorized to delete this story.",
      });
    }

    await story.deleteOne();

    return res.status(200).json({
      success: true,
      message: "Story deleted successfully!",
    });
  } catch (error) {
    console.error("Delete Story Error:", error);

    return res.status(500).json({
      success: false,
      message: "Server error while deleting story.",
    });
  }
};
