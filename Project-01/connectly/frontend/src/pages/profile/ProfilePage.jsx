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
} from "../../services/followService";

import ProfileHeader from "../../components/profile/ProfileHeader";
import ProfileStats from "../../components/profile/ProfileStats";
import ProfileTabs from "../../components/profile/ProfileTabs";
import ProfilePostList from "../../components/profile/ProfilePostList";
import EditProfileModal from "../../components/profile/EditProfileModal";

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
  const [isFollowingLoading, setIsFollowingLoading] = useState(false);

  const [successMessage, setSuccessMessage] = useState("");

  // Followers and following list
  const [listType, setListType] = useState(null);
  const [people, setPeople] = useState([]);
  const [isListLoading, setIsListLoading] = useState(false);

  const isOwnProfile = !userId || String(userId) === String(currentUser?._id);

  // Fetch profile information and posts
  const fetchProfile = useCallback(async () => {
    const targetId = userId || currentUser?._id;

    if (!targetId) {
      setError("Unable to identify this user.");
      setIsLoading(false);
      return;
    }

    try {
      setIsLoading(true);
      setError("");

      const response = await getUserProfile(targetId);

      if (!response?.user) {
        throw new Error("Unable to retrieve this profile.");
      }

      const profileData = response.user;

      // The public profile endpoint does not return email.
      // Preserve it from the authenticated user on their own profile.
      setProfile({
        ...profileData,
        email: isOwnProfile
          ? currentUser?.email || ""
          : profileData.email || "",
        posts: profileData.posts || [],
      });
    } catch (err) {
      setError(
        err.response?.data?.message || err.message || "Unable to load profile.",
      );
      setProfile(null);
    } finally {
      setIsLoading(false);
    }
  }, [userId, currentUser?._id, currentUser?.email, isOwnProfile]);

  useEffect(() => {
    fetchProfile();
  }, [fetchProfile]);

  // Determine whether the current user follows this profile
  useEffect(() => {
    if (!profile || isOwnProfile) {
      setIsFollowing(false);
      return;
    }

    const followingList = currentUser?.following || [];

    const follows = followingList.some(
      (item) => String(item?._id || item) === String(profile._id),
    );

    setIsFollowing(follows);
  }, [profile, currentUser?.following, isOwnProfile]);

  // Update profile information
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

  // Upload or replace profile avatar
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

  // Follow or unfollow another user
  const handleFollowToggle = async () => {
    if (!profile?._id || isFollowingLoading) return;

    try {
      setIsFollowingLoading(true);
      setError("");
      setSuccessMessage("");

      if (isFollowing) {
        await unfollowUser(profile._id);
        setIsFollowing(false);
      } else {
        await followUser(profile._id);
        setIsFollowing(true);
      }

      await refreshUser();
      await fetchProfile();

      setSuccessMessage(
        isFollowing
          ? "You unfollowed this user."
          : "You are now following this user.",
      );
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

  // Fetch followers or following
  const handleOpenUserList = async (type) => {
    try {
      setListType(type);
      setPeople([]);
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
      setError(
        err.response?.data?.message || err.message || `Unable to load ${type}.`,
      );
      setListType(null);
    } finally {
      setIsListLoading(false);
    }
  };

  // Remove a deleted post from the profile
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

  // Loading state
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

  // Error state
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

  return (
    <div className="mx-auto w-full max-w-4xl space-y-6 pb-10">
      {/* Page Heading */}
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

      {/* Success Message */}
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

      {/* Error Message */}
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

      {/* Profile Header */}
      <ProfileHeader
        user={profile}
        isOwnProfile={isOwnProfile}
        isFollowing={isFollowing}
        onEdit={() => setIsEditModalOpen(true)}
        onFollowToggle={handleFollowToggle}
        onAvatarChange={handleAvatarChange}
        isFollowingLoading={isFollowingLoading}
        isAvatarUploading={isAvatarUploading}
      />

      {/* Profile Statistics */}
      <ProfileStats
        postsCount={profile.postsCount || profile.posts?.length || 0}
        followersCount={profile.followersCount || 0}
        followingCount={profile.followingCount || 0}
        onFollowersClick={() => handleOpenUserList("followers")}
        onFollowingClick={() => handleOpenUserList("following")}
      />

      {/* Profile Tabs */}
      <ProfileTabs activeTab={activeTab} onTabChange={setActiveTab} />

      {/* Posts Tab */}
      {activeTab === "posts" && (
        <ProfilePostList
          posts={profile.posts || []}
          isLoading={false}
          onPostDeleted={handlePostDeleted}
        />
      )}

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

              <p className="mt-2 whitespace-pre-wrap text-sm leading-7 text-slate-600 dark:text-slate-300">
                {profile.bio || "No bio added yet."}
              </p>
            </div>
          </div>
        </div>
      )}

      {/* Edit Profile Modal */}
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
            className="flex max-h-[80vh] w-full max-w-md flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl dark:border-slate-700 dark:bg-slate-900"
          >
            <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4 dark:border-slate-800">
              <h2 className="text-lg font-bold capitalize text-slate-900 dark:text-white">
                {listType}
              </h2>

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
              {isListLoading ? (
                <div className="flex justify-center py-10">
                  <LoaderCircle
                    size={28}
                    className="animate-spin text-blue-600"
                  />
                </div>
              ) : people.length > 0 ? (
                <div className="space-y-2">
                  {people.map((person) => (
                    <button
                      key={person._id}
                      type="button"
                      onClick={() => handleOpenPersonProfile(person._id)}
                      className="flex w-full items-center gap-3 rounded-xl p-3 text-left transition hover:bg-slate-50 dark:hover:bg-slate-800"
                    >
                      {person.avatar ? (
                        <img
                          src={person.avatar}
                          alt={person.username}
                          className="h-11 w-11 rounded-full object-cover"
                        />
                      ) : (
                        <div className="flex h-11 w-11 items-center justify-center rounded-full bg-blue-100 font-bold text-blue-600 dark:bg-blue-500/10 dark:text-blue-400">
                          {(person.fullName || person.username || "U")
                            .charAt(0)
                            .toUpperCase()}
                        </div>
                      )}

                      <div className="min-w-0">
                        <p className="truncate text-sm font-semibold text-slate-900 dark:text-white">
                          {person.fullName}
                        </p>

                        <p className="truncate text-xs text-slate-500 dark:text-slate-400">
                          @{person.username}
                        </p>
                      </div>
                    </button>
                  ))}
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
