import { useCallback, useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";

import {
  Users,
  UserPlus,
  UserCheck,
  Search,
  LoaderCircle,
  AlertCircle,
  RefreshCw,
  UserRound,
} from "lucide-react";

import { useAuth } from "../context/AuthContext";

import {
  getFollowers,
  getFollowing,
  followUser,
  unfollowUser,
} from "../services/followService";

function FriendsPage() {
  const navigate = useNavigate();
  const { user, refreshUser } = useAuth();

  const [activeTab, setActiveTab] = useState("followers");
  const [followers, setFollowers] = useState([]);
  const [following, setFollowing] = useState([]);
  const [followingIds, setFollowingIds] = useState(
    () =>
      new Set((user?.following || []).map((item) => String(item._id || item))),
  );

  const [searchQuery, setSearchQuery] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [processingId, setProcessingId] = useState(null);

  // Sync following relationships with the authenticated user.
  useEffect(() => {
    setFollowingIds(
      new Set((user?.following || []).map((item) => String(item._id || item))),
    );
  }, [user?.following]);

  // Fetch followers and following lists.
  const fetchFriends = useCallback(async () => {
    if (!user?._id) return;

    try {
      setLoading(true);
      setError("");

      const [followersResponse, followingResponse] = await Promise.all([
        getFollowers(user._id),
        getFollowing(user._id),
      ]);

      if (!followersResponse.success || !followingResponse.success) {
        throw new Error("Unable to fetch your friends lists.");
      }

      setFollowers(followersResponse.followers || []);
      setFollowing(followingResponse.following || []);
    } catch (err) {
      console.error("Fetch Friends Error:", err);

      setError(
        err.response?.data?.message ||
          err.message ||
          "Unable to load your friends. Please try again.",
      );
    } finally {
      setLoading(false);
    }
  }, [user?._id]);

  useEffect(() => {
    fetchFriends();
  }, [fetchFriends]);

  // Search the currently selected list.
  const currentList = activeTab === "followers" ? followers : following;

  const filteredUsers = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();

    if (!query) return currentList;

    return currentList.filter((person) => {
      const name = person.fullName || "";
      const username = person.username || "";
      const bio = person.bio || "";

      return (
        name.toLowerCase().includes(query) ||
        username.toLowerCase().includes(query) ||
        bio.toLowerCase().includes(query)
      );
    });
  }, [currentList, searchQuery]);

  // Follow or unfollow a person.
  const handleFollowToggle = async (person) => {
    const personId = String(person._id);

    if (processingId) return;

    const isAlreadyFollowing = followingIds.has(personId);

    try {
      setProcessingId(personId);

      if (isAlreadyFollowing) {
        await unfollowUser(personId);

        setFollowingIds((current) => {
          const updated = new Set(current);
          updated.delete(personId);
          return updated;
        });

        setFollowing((current) =>
          current.filter((item) => String(item._id) !== personId),
        );
      } else {
        await followUser(personId);

        setFollowingIds((current) => {
          const updated = new Set(current);
          updated.add(personId);
          return updated;
        });

        setFollowing((current) => {
          const exists = current.some((item) => String(item._id) === personId);

          return exists ? current : [...current, person];
        });
      }

      await refreshUser?.();
    } catch (err) {
      console.error("Friend Action Error:", err);

      setError(
        err.response?.data?.message ||
          "Unable to update this connection. Please try again.",
      );
    } finally {
      setProcessingId(null);
    }
  };

  const getInitials = (person) => {
    const name = person.fullName || person.username || "User";

    return name
      .trim()
      .split(/\s+/)
      .map((word) => word[0])
      .join("")
      .slice(0, 2)
      .toUpperCase();
  };

  const renderPerson = (person) => {
    const personId = String(person._id);
    const isFollowing = followingIds.has(personId);
    const isProcessing = processingId === personId;

    return (
      <div
        key={personId}
        className="flex items-center gap-3 rounded-2xl border border-slate-200 bg-white p-4 transition-colors hover:border-blue-200 dark:border-slate-800 dark:bg-slate-900 dark:hover:border-blue-500/30"
      >
        {/* Avatar */}
        <button
          type="button"
          onClick={() => navigate(`/profile/${personId}`)}
          className="shrink-0"
          aria-label={`View ${person.username}'s profile`}
        >
          {person.avatar ? (
            <img
              src={person.avatar}
              alt={person.fullName || person.username}
              className="h-12 w-12 rounded-2xl object-cover"
            />
          ) : (
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-blue-100 text-sm font-extrabold text-blue-600 dark:bg-blue-500/10 dark:text-blue-400">
              {getInitials(person)}
            </div>
          )}
        </button>

        {/* User Information */}
        <button
          type="button"
          onClick={() => navigate(`/profile/${personId}`)}
          className="min-w-0 flex-1 text-left"
        >
          <h3 className="truncate text-sm font-bold text-slate-900 hover:text-blue-600 dark:text-white dark:hover:text-blue-400">
            {person.fullName || person.username}
          </h3>

          <p className="truncate text-xs text-slate-500 dark:text-slate-400">
            @{person.username}
          </p>

          {person.bio && (
            <p className="mt-1 line-clamp-1 text-xs text-slate-400 dark:text-slate-500">
              {person.bio}
            </p>
          )}
        </button>

        {/* Follow / Unfollow */}
        <button
          type="button"
          onClick={() => handleFollowToggle(person)}
          disabled={isProcessing || Boolean(processingId)}
          className={`flex shrink-0 items-center justify-center gap-2 rounded-xl px-3 py-2.5 text-xs font-bold transition-all disabled:cursor-not-allowed disabled:opacity-50 ${
            isFollowing
              ? "border border-slate-200 bg-white text-slate-600 hover:border-red-200 hover:bg-red-50 hover:text-red-600 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300 dark:hover:border-red-500/30 dark:hover:bg-red-500/10 dark:hover:text-red-400"
              : "bg-blue-600 text-white shadow-sm shadow-blue-600/20 hover:bg-blue-700"
          }`}
        >
          {isProcessing ? (
            <LoaderCircle size={15} className="animate-spin" />
          ) : isFollowing ? (
            <UserCheck size={15} />
          ) : (
            <UserPlus size={15} />
          )}

          <span className="hidden sm:inline">
            {isFollowing ? "Following" : "Follow Back"}
          </span>
        </button>
      </div>
    );
  };

  return (
    <div className="mx-auto w-full max-w-3xl space-y-6">
      {/* Page Header */}
      <section className="relative overflow-hidden rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900 sm:p-6">
        <div className="absolute -right-10 -top-12 h-40 w-40 rounded-full bg-blue-500/10 blur-3xl" />

        <div className="relative flex items-center gap-4">
          <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-blue-500 to-indigo-600 text-white shadow-lg shadow-blue-600/20">
            <Users size={27} />
          </div>

          <div>
            <p className="mb-1 text-[11px] font-extrabold uppercase tracking-[0.15em] text-blue-600 dark:text-blue-400">
              YOUR COMMUNITY
            </p>

            <h1 className="text-2xl font-extrabold tracking-tight text-slate-900 dark:text-white sm:text-3xl">
              Friends
            </h1>

            <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
              Manage your connections and discover your community.
            </p>
          </div>
        </div>
      </section>

      {/* Statistics */}
      <div className="grid grid-cols-2 gap-3">
        <div className="rounded-2xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
          <p className="text-2xl font-extrabold text-slate-900 dark:text-white">
            {followers.length}
          </p>
          <p className="mt-1 text-xs font-medium text-slate-500 dark:text-slate-400">
            Followers
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
          <p className="text-2xl font-extrabold text-slate-900 dark:text-white">
            {following.length}
          </p>
          <p className="mt-1 text-xs font-medium text-slate-500 dark:text-slate-400">
            Following
          </p>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex gap-2 rounded-2xl border border-slate-200 bg-white p-2 dark:border-slate-800 dark:bg-slate-900">
        <button
          type="button"
          onClick={() => {
            setActiveTab("followers");
            setSearchQuery("");
          }}
          className={`flex flex-1 items-center justify-center gap-2 rounded-xl px-3 py-3 text-sm font-bold transition-all ${
            activeTab === "followers"
              ? "bg-blue-600 text-white shadow-md shadow-blue-600/20"
              : "text-slate-500 hover:bg-slate-100 dark:text-slate-400 dark:hover:bg-slate-800"
          }`}
        >
          <Users size={17} />
          Followers
          <span className="text-xs opacity-75">{followers.length}</span>
        </button>

        <button
          type="button"
          onClick={() => {
            setActiveTab("following");
            setSearchQuery("");
          }}
          className={`flex flex-1 items-center justify-center gap-2 rounded-xl px-3 py-3 text-sm font-bold transition-all ${
            activeTab === "following"
              ? "bg-blue-600 text-white shadow-md shadow-blue-600/20"
              : "text-slate-500 hover:bg-slate-100 dark:text-slate-400 dark:hover:bg-slate-800"
          }`}
        >
          <UserCheck size={17} />
          Following
          <span className="text-xs opacity-75">{following.length}</span>
        </button>
      </div>

      {/* Search and Refresh */}
      <div className="flex gap-3">
        <div className="relative flex-1">
          <Search
            size={18}
            className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400"
          />

          <input
            type="text"
            value={searchQuery}
            onChange={(event) => setSearchQuery(event.target.value)}
            placeholder={`Search ${activeTab}...`}
            className="w-full rounded-xl border border-slate-200 bg-white py-3 pl-11 pr-4 text-sm text-slate-900 outline-none transition focus:border-blue-500 focus:ring-4 focus:ring-blue-500/10 dark:border-slate-800 dark:bg-slate-900 dark:text-white"
          />
        </div>

        <button
          type="button"
          onClick={fetchFriends}
          disabled={loading}
          aria-label="Refresh friends"
          className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-500 transition hover:bg-slate-100 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300 dark:hover:bg-slate-800"
        >
          <RefreshCw size={17} className={loading ? "animate-spin" : ""} />
        </button>
      </div>

      {/* Error */}
      {error && (
        <div className="flex items-start gap-3 rounded-xl border border-red-200 bg-red-50 p-4 dark:border-red-900/50 dark:bg-red-950/20">
          <AlertCircle
            size={19}
            className="mt-0.5 shrink-0 text-red-600 dark:text-red-400"
          />

          <div className="flex-1">
            <p className="text-sm font-semibold text-red-700 dark:text-red-400">
              {error}
            </p>
          </div>

          <button
            type="button"
            onClick={() => setError("")}
            className="text-red-500 hover:text-red-700"
            aria-label="Dismiss error"
          >
            ×
          </button>
        </div>
      )}

      {/* Loading */}
      {loading ? (
        <div className="rounded-2xl border border-slate-200 bg-white px-5 py-14 text-center dark:border-slate-800 dark:bg-slate-900">
          <LoaderCircle
            size={30}
            className="mx-auto animate-spin text-blue-600 dark:text-blue-400"
          />

          <p className="mt-4 text-sm font-semibold text-slate-600 dark:text-slate-300">
            Loading your connections...
          </p>
        </div>
      ) : (
        /* People List */
        <section className="space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-extrabold text-slate-900 dark:text-white">
              {activeTab === "followers"
                ? "People following you"
                : "People you follow"}
            </h2>

            <span className="text-xs font-medium text-slate-400">
              {filteredUsers.length} found
            </span>
          </div>

          {filteredUsers.length > 0 ? (
            <div className="space-y-3">{filteredUsers.map(renderPerson)}</div>
          ) : (
            <div className="rounded-2xl border border-dashed border-slate-300 bg-white px-5 py-14 text-center dark:border-slate-700 dark:bg-slate-900">
              <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-blue-50 text-blue-600 dark:bg-blue-500/10 dark:text-blue-400">
                {searchQuery ? <Search size={25} /> : <UserRound size={25} />}
              </div>

              <h3 className="mt-4 font-extrabold text-slate-900 dark:text-white">
                {searchQuery
                  ? "No matching people"
                  : activeTab === "followers"
                    ? "No followers yet"
                    : "Not following anyone yet"}
              </h3>

              <p className="mx-auto mt-2 max-w-sm text-sm text-slate-500 dark:text-slate-400">
                {searchQuery
                  ? "Try searching with another name or username."
                  : activeTab === "followers"
                    ? "When people follow you, they will appear here."
                    : "Explore Connectly and follow people to build your community."}
              </p>
            </div>
          )}
        </section>
      )}
    </div>
  );
}

export default FriendsPage;
