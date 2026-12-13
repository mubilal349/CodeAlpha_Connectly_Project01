import User from "../models/User.js";

/**
 * Check whether a viewer can access another user's private content.
 *
 * Access is granted when:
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

    const isPublic = !targetUser.isPrivate;

    const isFollower =
      viewerId &&
      targetUser.followers.some(
        (followerId) => followerId.toString() === viewerId.toString(),
      );

    const allowed = isPublic || isOwner || isFollower;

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
