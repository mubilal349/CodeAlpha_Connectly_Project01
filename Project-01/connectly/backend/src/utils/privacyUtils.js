import User from "../models/User.js";
import { getBlockStatus } from "./blockUtils.js";

/**
 * Check whether a viewer can access another user's content.
 *
 * Access is granted when:
 * - Neither user has blocked the other.
 * - The account is public.
 * - The viewer owns the account.
 * - The viewer is an approved follower.
 *
 * Pending follow requests do not grant access.
 */
export const canViewUserContent = async (viewerId, targetUserId) => {
  try {
    const targetUser = await User.findById(targetUserId)
      .select("_id isPrivate followers")
      .lean();

    if (!targetUser) {
      return {
        allowed: false,
        reason: "User not found.",
        user: null,
      };
    }

    const isOwner =
      viewerId && viewerId.toString() === targetUser._id.toString();

    // Check whether either user has blocked the other.
    if (viewerId && !isOwner) {
      const blockStatus = await getBlockStatus(viewerId, targetUser._id);

      if (blockStatus.isBlocked) {
        return {
          allowed: false,
          reason: "You cannot access this content because a block is active.",
          user: targetUser,
        };
      }
    }

    const isPublic = !targetUser.isPrivate;

    const isFollower =
      viewerId &&
      targetUser.followers.some(
        (followerId) => followerId.toString() === viewerId.toString(),
      );

    const allowed = Boolean(isPublic || isOwner || isFollower);

    return {
      allowed,
      reason: allowed
        ? null
        : "This account is private. Follow the account to view its content.",
      user: targetUser,
    };
  } catch (error) {
    console.error("Privacy Access Check Error:", error.message);
    throw error;
  }
};
