import User from "../models/User.js";

/**
 * Check the blocking relationship between two users.
 *
 * blockedByViewer:
 *   true when the first user has blocked the second user.
 *
 * blockedViewer:
 *   true when the second user has blocked the first user.
 */
export const getBlockStatus = async (userAId, userBId) => {
  if (!userAId || !userBId) {
    return {
      isBlocked: false,
      blockedByViewer: false,
      blockedViewer: false,
    };
  }

  if (userAId.toString() === userBId.toString()) {
    return {
      isBlocked: false,
      blockedByViewer: false,
      blockedViewer: false,
    };
  }

  const [blockedByViewer, blockedViewer] = await Promise.all([
    User.exists({
      _id: userAId,
      blockedUsers: userBId,
    }),

    User.exists({
      _id: userBId,
      blockedUsers: userAId,
    }),
  ]);

  return {
    isBlocked: Boolean(blockedByViewer || blockedViewer),
    blockedByViewer: Boolean(blockedByViewer),
    blockedViewer: Boolean(blockedViewer),
  };
};

/**
 * Check whether two users can interact.
 * Interactions are denied if either user has blocked the other.
 */
export const canUsersInteract = async (userAId, userBId) => {
  const status = await getBlockStatus(userAId, userBId);

  return !status.isBlocked;
};
