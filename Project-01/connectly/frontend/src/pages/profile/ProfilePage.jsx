import { useCallback, useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";

import {
  Users,
  UserRound,
  Mail,
  CalendarDays,
  X,
  LoaderCircle,
  AlertCircle,
  UserPlus,
  UserCheck,
  LockKeyhole,
  Clock,
} from "lucide-react";

import { useAuth } from "../../context/AuthContext";

import {
  getUserProfile,
  updateUserProfile,
  uploadUserAvatar,
} from "../../services/userService";

import {
  followUser,
  unfollowUser,
  getFollowers,
  getFollowing,
  getSentFollowRequests,
  cancelFollowRequest,
} from "../../services/followService";

import {
  blockUser,
  unblockUser,
  getBlockedUsers,
} from "../../services/blockService";

import ProfileHeader from "../../components/profile/ProfileHeader";
import ProfileStats from "../../components/profile/ProfileStats";
import ProfileTabs from "../../components/profile/ProfileTabs";
import ProfilePostList from "../../components/profile/ProfilePostList";
import EditProfileModal from "../../components/profile/EditProfileModal";

const getId = (value) => {
  if (!value) return null;
  return String(value?._id || value?.id || value);
};

const getRequestList = (response) => {
  return response?.requests || response?.followRequests || [];
};

const getRequestRecipientId = (request) => {
  return getId(request?.recipient || request?.receiver || request?.targetUser);
};

function ProfilePage() {
  const { userId } = useParams();
  const navigate = useNavigate();

  const { user: currentUser, refreshUser } = useAuth();

  const [profile, setProfile] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState("");

  const [activeTab, setActiveTab] = useState("posts");

  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [isAvatarUploading, setIsAvatarUploading] = useState(false);

  const [isFollowing, setIsFollowing] = useState(false);
  const [isFollowRequested, setIsFollowRequested] = useState(false);
  const [pendingRequestId, setPendingRequestId] = useState(null);
  const [isFollowingLoading, setIsFollowingLoading] = useState(false);

  // Block / Unblock state
  const [isBlocked, setIsBlocked] = useState(false);
  const [isBlockingLoading, setIsBlockingLoading] = useState(false);

  const [successMessage, setSuccessMessage] = useState("");

  const [listType, setListType] = useState(null);
  const [people, setPeople] = useState([]);
  const [isListLoading, setIsListLoading] = useState(false);
  const [listError, setListError] = useState("");
  const [loadingPersonId, setLoadingPersonId] = useState(null);

  const isOwnProfile = !userId || String(userId) === String(currentUser?._id);

  const fetchProfile = useCallback(async () => {
    const targetId = userId || currentUser?._id;

    if (!targetId) {
      setError("Unable to identify this user.");
      setIsLoading(false);
      return null;
    }

    try {
      setIsLoading(true);
      setError("");

      const response = await getUserProfile(targetId);

      if (!response?.user) {
        throw new Error("Unable to retrieve this profile.");
      }

      const profileData = response.user;

      setProfile({
        ...profileData,
        email: isOwnProfile
          ? currentUser?.email || ""
          : profileData.email || "",
        posts: profileData.posts || [],
      });

      return profileData;
    } catch (err) {
      setError(
        err.response?.data?.message || err.message || "Unable to load profile.",
      );

      setProfile(null);
      return null;
    } finally {
      setIsLoading(false);
    }
  }, [userId, currentUser?._id, currentUser?.email, isOwnProfile]);

  // Load the profile.
  useEffect(() => {
    fetchProfile();
  }, [fetchProfile]);

  // Load the current user's blocked accounts and check this profile.
  useEffect(() => {
    let isActive = true;

    const checkBlockedStatus = async () => {
      if (!profile?._id || isOwnProfile) {
        setIsBlocked(false);
        return;
      }

      try {
        const response = await getBlockedUsers();
        const blockedUsers = response?.blockedUsers || [];

        const blocked = blockedUsers.some(
          (person) => getId(person) === String(profile._id),
        );

        if (isActive) {
          setIsBlocked(blocked);
        }
      } catch (err) {
        console.error("Unable to check blocked status:", err);
      }
    };

    checkBlockedStatus();

    return () => {
      isActive = false;
    };
  }, [profile?._id, isOwnProfile]);

  // Derive the approved following relationship.
  useEffect(() => {
    if (!profile || isOwnProfile) {
      setIsFollowing(false);
      setIsFollowRequested(false);
      setPendingRequestId(null);
      return;
    }

    const followingList = currentUser?.following || [];

    const following = Boolean(
      profile.isFollowing ||
      followingList.some((item) => getId(item) === String(profile._id)),
    );

    setIsFollowing(following);

    if (following) {
      setIsFollowRequested(false);
      setPendingRequestId(null);
    }
  }, [profile, currentUser?.following, isOwnProfile]);

  // Detect an outgoing pending request for this profile.
  useEffect(() => {
    let isActive = true;

    const loadPendingRequest = async () => {
      if (!profile?._id || isOwnProfile || isFollowing || isBlocked) {
        setIsFollowRequested(false);
        setPendingRequestId(null);
        return;
      }

      try {
        const response = await getSentFollowRequests();
        const requests = getRequestList(response);

        const pendingRequest = requests.find((request) => {
          const recipientId = getRequestRecipientId(request);

          return (
            recipientId === String(profile._id) &&
            (!request.status || request.status === "pending")
          );
        });

        if (!isActive) return;

        setIsFollowRequested(Boolean(pendingRequest));
        setPendingRequestId(pendingRequest?._id || pendingRequest?.id || null);
      } catch (err) {
        console.error("Unable to load outgoing follow requests:", err);
      }
    };

    loadPendingRequest();

    return () => {
      isActive = false;
    };
  }, [profile?._id, isOwnProfile, isFollowing, isBlocked]);

  const handleSaveProfile = async (formData) => {
    try {
      setIsSaving(true);
      setError("");

      const response = await updateUserProfile(formData);

      if (!response?.user) {
        throw new Error("Profile update failed.");
      }

      setProfile((previous) => ({
        ...previous,
        ...response.user,
      }));

      await refreshUser();

      setIsEditModalOpen(false);
      setSuccessMessage("Your profile was updated successfully.");

      await fetchProfile();
    } catch (err) {
      throw new Error(
        err.response?.data?.message ||
          err.message ||
          "Unable to update profile.",
      );
    } finally {
      setIsSaving(false);
    }
  };

  const handleAvatarChange = async (file) => {
    try {
      setIsAvatarUploading(true);
      setError("");
      setSuccessMessage("");

      const response = await uploadUserAvatar(file);

      if (!response?.success) {
        throw new Error("Avatar upload failed.");
      }

      await refreshUser();
      await fetchProfile();

      setSuccessMessage("Profile picture updated successfully.");
    } catch (err) {
      setError(
        err.response?.data?.message ||
          err.message ||
          "Unable to upload profile picture.",
      );
    } finally {
      setIsAvatarUploading(false);
    }
  };

  const handleFollowToggle = async () => {
    if (!profile?._id || isFollowingLoading || isBlocked) return;

    try {
      setIsFollowingLoading(true);
      setError("");
      setSuccessMessage("");

      if (isFollowing) {
        await unfollowUser(profile._id);

        setIsFollowing(false);
        setIsFollowRequested(false);
        setPendingRequestId(null);

        await refreshUser();
        await fetchProfile();

        setSuccessMessage("You unfollowed this user.");
        return;
      }

      if (isFollowRequested) {
        if (!pendingRequestId) {
          const response = await getSentFollowRequests();
          const requests = getRequestList(response);

          const pendingRequest = requests.find(
            (request) =>
              getRequestRecipientId(request) === String(profile._id) &&
              (!request.status || request.status === "pending"),
          );

          const requestId = pendingRequest?._id || pendingRequest?.id;

          if (!requestId) {
            throw new Error(
              "Unable to find your pending request. Please refresh the page.",
            );
          }

          await cancelFollowRequest(requestId);
        } else {
          await cancelFollowRequest(pendingRequestId);
        }

        setIsFollowRequested(false);
        setPendingRequestId(null);

        setSuccessMessage("Follow request cancelled.");
        return;
      }

      await followUser(profile._id);

      await refreshUser();

      const updatedProfile = await fetchProfile();

      const nowFollowing = Boolean(updatedProfile?.isFollowing);

      setIsFollowing(nowFollowing);

      if (nowFollowing) {
        setIsFollowRequested(false);
        setPendingRequestId(null);
        setSuccessMessage("You are now following this user.");
      } else {
        const response = await getSentFollowRequests();
        const requests = getRequestList(response);

        const pendingRequest = requests.find(
          (request) =>
            getRequestRecipientId(request) === String(profile._id) &&
            (!request.status || request.status === "pending"),
        );

        setIsFollowRequested(Boolean(pendingRequest));
        setPendingRequestId(pendingRequest?._id || pendingRequest?.id || null);

        setSuccessMessage(
          pendingRequest
            ? "Your follow request has been sent."
            : "Your follow action was completed.",
        );
      }
    } catch (err) {
      setError(
        err.response?.data?.message ||
          err.message ||
          "Unable to update follow status.",
      );
    } finally {
      setIsFollowingLoading(false);
    }
  };

  // Block or unblock the profile currently being viewed.
  const handleBlockToggle = async () => {
    if (!profile?._id || isOwnProfile || isBlockingLoading) return;

    try {
      setIsBlockingLoading(true);
      setError("");
      setSuccessMessage("");

      if (isBlocked) {
        await unblockUser(profile._id);

        setIsBlocked(false);

        await refreshUser();
        await fetchProfile();

        setSuccessMessage(
          `${profile.fullName || "User"} has been unblocked successfully.`,
        );
      } else {
        await blockUser(profile._id);

        setIsBlocked(true);
        setIsFollowing(false);
        setIsFollowRequested(false);
        setPendingRequestId(null);

        await refreshUser();
        await fetchProfile();

        setSuccessMessage(
          `${profile.fullName || "User"} has been blocked successfully.`,
        );
      }
    } catch (err) {
      setError(
        err.response?.data?.message ||
          err.message ||
          `Unable to ${isBlocked ? "unblock" : "block"} this user.`,
      );
    } finally {
      setIsBlockingLoading(false);
    }
  };

  const handleOpenUserList = async (type) => {
    if (!profile?._id) return;

    try {
      setListType(type);
      setPeople([]);
      setListError("");
      setIsListLoading(true);

      const response =
        type === "followers"
          ? await getFollowers(profile._id)
          : await getFollowing(profile._id);

      setPeople(
        type === "followers"
          ? response.followers || []
          : response.following || [],
      );
    } catch (err) {
      setListError(
        err.response?.data?.message || err.message || `Unable to load ${type}.`,
      );
    } finally {
      setIsListLoading(false);
    }
  };

  const handleListFollowToggle = async (person) => {
    if (!person?._id || loadingPersonId) return;

    const personId = String(person._id);

    const isAlreadyFollowing = (currentUser?.following || []).some(
      (item) => getId(item) === personId,
    );

    try {
      setLoadingPersonId(personId);
      setListError("");

      if (isAlreadyFollowing) {
        await unfollowUser(personId);
      } else {
        await followUser(personId);
      }

      await refreshUser();

      if (!isAlreadyFollowing) {
        const refreshedUser = await getUserProfile(currentUser?._id);

        const followingList = refreshedUser?.user?.following || [];

        const isNowFollowing = followingList.some(
          (item) => getId(item) === personId,
        );

        setPeople((previous) =>
          previous.map((item) =>
            String(item._id) === personId
              ? {
                  ...item,
                  _connectlyFollowed: isNowFollowing,
                }
              : item,
          ),
        );
      } else {
        setPeople((previous) =>
          previous.map((item) =>
            String(item._id) === personId
              ? {
                  ...item,
                  _connectlyFollowed: false,
                }
              : item,
          ),
        );
      }

      if (isOwnProfile) {
        setProfile((previous) => {
          if (!previous) return previous;

          const field =
            listType === "followers" ? "followingCount" : "followersCount";

          return {
            ...previous,
            [field]: Math.max(
              0,
              (previous[field] || 0) + (isAlreadyFollowing ? -1 : 1),
            ),
          };
        });
      }
    } catch (err) {
      setListError(
        err.response?.data?.message ||
          err.message ||
          "Unable to update follow status.",
      );
    } finally {
      setLoadingPersonId(null);
    }
  };

  const handlePostDeleted = (deletedPostId) => {
    setProfile((previous) => {
      if (!previous) return previous;

      return {
        ...previous,
        posts: previous.posts.filter(
          (post) => String(post._id) !== String(deletedPostId),
        ),
        postsCount: Math.max(0, (previous.postsCount || 0) - 1),
      };
    });
  };

  const handleOpenPersonProfile = (personId) => {
    setListType(null);
    navigate(`/profile/${personId}`);
  };

  if (isLoading) {
    return (
      <div className="flex min-h-[60vh] flex-col items-center justify-center">
        <LoaderCircle size={38} className="animate-spin text-blue-600" />

        <p className="mt-4 text-sm font-medium text-slate-500 dark:text-slate-400">
          Loading profile...
        </p>
      </div>
    );
  }

  if (!profile) {
    return (
      <div className="flex min-h-[50vh] flex-col items-center justify-center rounded-2xl border border-slate-200 bg-white p-8 text-center dark:border-slate-800 dark:bg-slate-900">
        <AlertCircle size={40} className="text-red-500" />

        <h2 className="mt-4 text-xl font-bold text-slate-900 dark:text-white">
          Profile unavailable
        </h2>

        <p className="mt-2 text-sm text-slate-500 dark:text-slate-400">
          {error || "This profile could not be found."}
        </p>

        <button
          type="button"
          onClick={() => navigate("/feed")}
          className="mt-5 rounded-xl bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-blue-700"
        >
          Back to Feed
        </button>
      </div>
    );
  }

  const canViewPosts = isOwnProfile || profile.canViewPosts !== false;

  return (
    <div className="mx-auto w-full max-w-4xl space-y-6 pb-10">
      <div>
        <p className="text-sm font-medium text-blue-600 dark:text-blue-400">
          Connectly Community
        </p>

        <h1 className="mt-1 text-2xl font-bold text-slate-900 dark:text-white sm:text-3xl">
          {isOwnProfile ? "My Profile" : "User Profile"}
        </h1>

        <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
          {isOwnProfile
            ? "Manage your identity and see what you've shared."
            : "Discover this user's activity and connect with them."}
        </p>
      </div>

      {successMessage && (
        <div className="flex items-center justify-between gap-3 rounded-xl border border-green-200 bg-green-50 px-4 py-3 text-sm font-medium text-green-700 dark:border-green-500/20 dark:bg-green-500/10 dark:text-green-400">
          <span>{successMessage}</span>

          <button
            type="button"
            onClick={() => setSuccessMessage("")}
            aria-label="Dismiss message"
          >
            <X size={17} />
          </button>
        </div>
      )}

      {error && (
        <div className="flex items-center justify-between gap-3 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-600 dark:border-red-500/20 dark:bg-red-500/10 dark:text-red-400">
          <span>{error}</span>

          <button
            type="button"
            onClick={() => setError("")}
            aria-label="Dismiss error"
          >
            <X size={17} />
          </button>
        </div>
      )}

      <ProfileHeader
        user={profile}
        isOwnProfile={isOwnProfile}
        isFollowing={isFollowing}
        isFollowRequested={isFollowRequested}
        isBlocked={isBlocked}
        onEdit={() => setIsEditModalOpen(true)}
        onFollowToggle={handleFollowToggle}
        onBlockToggle={handleBlockToggle}
        onAvatarChange={handleAvatarChange}
        isFollowingLoading={isFollowingLoading}
        isBlockingLoading={isBlockingLoading}
        isAvatarUploading={isAvatarUploading}
      />

      <ProfileStats
        postsCount={profile.postsCount || profile.posts?.length || 0}
        followersCount={profile.followersCount || 0}
        followingCount={profile.followingCount || 0}
        onFollowersClick={() => handleOpenUserList("followers")}
        onFollowingClick={() => handleOpenUserList("following")}
      />

      <ProfileTabs activeTab={activeTab} onTabChange={setActiveTab} />

      {/* Posts Tab */}
      {activeTab === "posts" &&
        (canViewPosts ? (
          <ProfilePostList
            posts={profile.posts || []}
            isLoading={false}
            onPostDeleted={handlePostDeleted}
          />
        ) : (
          <div className="flex flex-col items-center rounded-2xl border border-slate-200 bg-white px-6 py-12 text-center shadow-sm dark:border-slate-800 dark:bg-slate-900 sm:py-16">
            <div className="flex h-20 w-20 items-center justify-center rounded-full bg-slate-100 text-slate-500 dark:bg-slate-800 dark:text-slate-300">
              <LockKeyhole size={34} />
            </div>

            <h2 className="mt-5 text-xl font-bold text-slate-900 dark:text-white">
              This Account is Private
            </h2>

            <p className="mt-2 max-w-md text-sm leading-6 text-slate-500 dark:text-slate-400">
              Follow this account to see their photos, posts, and updates. Once
              your follow request is approved, their posts will become visible
              here.
            </p>

            <div className="mt-6 flex items-center gap-2 rounded-xl border border-slate-200 bg-slate-50 px-4 py-2.5 text-sm font-semibold text-slate-600 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300">
              {isFollowRequested ? (
                <>
                  <Clock size={17} />
                  Follow request pending
                </>
              ) : (
                <>
                  <UserPlus size={17} />
                  Follow to see posts
                </>
              )}
            </div>
          </div>
        ))}

      {/* About Tab */}
      {activeTab === "about" && (
        <div className="space-y-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900 sm:p-6">
          <div>
            <h2 className="text-lg font-bold text-slate-900 dark:text-white">
              About {isOwnProfile ? "Me" : profile.fullName}
            </h2>

            <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
              Personal information and account details.
            </p>
          </div>

          <div className="space-y-4 border-t border-slate-100 pt-4 dark:border-slate-800">
            <div className="flex items-start gap-3">
              <UserRound
                size={19}
                className="mt-0.5 text-blue-600 dark:text-blue-400"
              />

              <div>
                <p className="text-xs font-medium text-slate-400">Full Name</p>

                <p className="mt-1 text-sm font-semibold text-slate-800 dark:text-slate-200">
                  {profile.fullName || "Not provided"}
                </p>
              </div>
            </div>

            <div className="flex items-start gap-3">
              <Users
                size={19}
                className="mt-0.5 text-blue-600 dark:text-blue-400"
              />

              <div>
                <p className="text-xs font-medium text-slate-400">Username</p>

                <p className="mt-1 text-sm font-semibold text-slate-800 dark:text-slate-200">
                  @{profile.username}
                </p>
              </div>
            </div>

            {isOwnProfile && profile.email && (
              <div className="flex items-start gap-3">
                <Mail
                  size={19}
                  className="mt-0.5 text-blue-600 dark:text-blue-400"
                />

                <div>
                  <p className="text-xs font-medium text-slate-400">
                    Email Address
                  </p>

                  <p className="mt-1 break-all text-sm font-semibold text-slate-800 dark:text-slate-200">
                    {profile.email}
                  </p>
                </div>
              </div>
            )}

            <div className="flex items-start gap-3">
              <CalendarDays
                size={19}
                className="mt-0.5 text-blue-600 dark:text-blue-400"
              />

              <div>
                <p className="text-xs font-medium text-slate-400">
                  Joined Connectly
                </p>

                <p className="mt-1 text-sm font-semibold text-slate-800 dark:text-slate-200">
                  {profile.createdAt
                    ? new Date(profile.createdAt).toLocaleDateString(
                        undefined,
                        {
                          year: "numeric",
                          month: "long",
                          day: "numeric",
                        },
                      )
                    : "Not available"}
                </p>
              </div>
            </div>

            <div>
              <p className="text-xs font-medium text-slate-400">Bio</p>

              {canViewPosts ? (
                <p className="mt-2 whitespace-pre-wrap text-sm leading-7 text-slate-600 dark:text-slate-300">
                  {profile.bio || "No bio added yet."}
                </p>
              ) : (
                <div className="mt-2 flex items-center gap-2">
                  <span className="text-sm tracking-widest text-slate-400 dark:text-slate-500">
                    ____________________
                  </span>
                  <LockKeyhole size={14} className="text-slate-400" />
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      <EditProfileModal
        isOpen={isEditModalOpen}
        user={profile}
        onClose={() => setIsEditModalOpen(false)}
        onSave={handleSaveProfile}
        isSaving={isSaving}
      />

      {/* Followers / Following Modal */}
      {listType && (
        <div
          className="fixed inset-0 z-[60] flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-sm"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) {
              setListType(null);
            }
          }}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="connections-modal-title"
            className="flex max-h-[80vh] w-full max-w-md flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl dark:border-slate-700 dark:bg-slate-900"
          >
            <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4 dark:border-slate-800">
              <div>
                <h2
                  id="connections-modal-title"
                  className="text-lg font-bold capitalize text-slate-900 dark:text-white"
                >
                  {listType}
                </h2>

                <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                  {people.length} {people.length === 1 ? "account" : "accounts"}
                </p>
              </div>

              <button
                type="button"
                onClick={() => setListType(null)}
                aria-label="Close list"
                className="rounded-lg p-2 text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                <X size={19} />
              </button>
            </div>

            <div className="overflow-y-auto p-4">
              {listError && (
                <p className="mb-3 rounded-xl bg-red-50 px-3 py-2 text-xs text-red-600 dark:bg-red-500/10 dark:text-red-400">
                  {listError}
                </p>
              )}

              {isListLoading ? (
                <div className="flex justify-center py-10">
                  <LoaderCircle
                    size={28}
                    className="animate-spin text-blue-600"
                  />
                </div>
              ) : people.length > 0 ? (
                <div className="space-y-2">
                  {people.map((person) => {
                    const personId = String(person._id);
                    const isSelf = personId === String(currentUser?._id);

                    const isPersonFollowing =
                      typeof person._connectlyFollowed === "boolean"
                        ? person._connectlyFollowed
                        : (currentUser?.following || []).some(
                            (item) => getId(item) === personId,
                          );

                    const isButtonLoading = loadingPersonId === personId;

                    return (
                      <div
                        key={personId}
                        className="flex items-center gap-3 rounded-xl p-3 transition hover:bg-slate-50 dark:hover:bg-slate-800/70"
                      >
                        <button
                          type="button"
                          onClick={() => handleOpenPersonProfile(person._id)}
                          className="flex min-w-0 flex-1 items-center gap-3 text-left"
                        >
                          {person.avatar ? (
                            <img
                              src={person.avatar}
                              alt={person.username}
                              className="h-11 w-11 shrink-0 rounded-full object-cover"
                            />
                          ) : (
                            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-blue-100 font-bold text-blue-600 dark:bg-blue-500/10 dark:text-blue-400">
                              {(person.fullName || person.username || "U")
                                .charAt(0)
                                .toUpperCase()}
                            </div>
                          )}

                          <div className="min-w-0">
                            <p className="truncate text-sm font-semibold text-slate-900 dark:text-white">
                              {person.fullName || person.username}
                            </p>

                            <p className="truncate text-xs text-slate-500 dark:text-slate-400">
                              @{person.username}
                            </p>
                          </div>
                        </button>

                        {!isSelf && (
                          <button
                            type="button"
                            disabled={
                              isButtonLoading || Boolean(loadingPersonId)
                            }
                            onClick={() => handleListFollowToggle(person)}
                            className={`flex shrink-0 items-center justify-center gap-1.5 rounded-xl px-3 py-2 text-xs font-bold transition disabled:cursor-not-allowed disabled:opacity-60 ${
                              isPersonFollowing
                                ? "border border-slate-200 bg-white text-slate-700 hover:border-red-200 hover:bg-red-50 hover:text-red-600 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300 dark:hover:border-red-500/30 dark:hover:bg-red-500/10 dark:hover:text-red-400"
                                : "bg-blue-600 text-white hover:bg-blue-700"
                            }`}
                          >
                            {isButtonLoading ? (
                              <LoaderCircle
                                size={14}
                                className="animate-spin"
                              />
                            ) : isPersonFollowing ? (
                              <UserCheck size={14} />
                            ) : (
                              <UserPlus size={14} />
                            )}

                            <span>
                              {isButtonLoading
                                ? "Please wait"
                                : isPersonFollowing
                                  ? "Following"
                                  : "Follow"}
                            </span>
                          </button>
                        )}
                      </div>
                    );
                  })}
                </div>
              ) : (
                <div className="py-10 text-center">
                  <Users
                    size={32}
                    className="mx-auto text-slate-300 dark:text-slate-600"
                  />

                  <p className="mt-3 text-sm font-medium text-slate-500 dark:text-slate-400">
                    No {listType} found.
                  </p>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default ProfilePage;
