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
  Check,
  X,
  Clock,
  Send,
} from "lucide-react";

import { useAuth } from "../context/AuthContext";

import {
  getFollowers,
  getFollowing,
  followUser,
  unfollowUser,
  getReceivedFollowRequests,
  getSentFollowRequests,
  acceptFollowRequest,
  rejectFollowRequest,
  cancelFollowRequest,
} from "../services/followService";

function FriendsPage() {
  const navigate = useNavigate();
  const { user, refreshUser } = useAuth();

  const [activeTab, setActiveTab] = useState("followers");

  const [followers, setFollowers] = useState([]);
  const [following, setFollowing] = useState([]);
  const [receivedRequests, setReceivedRequests] = useState([]);
  const [sentRequests, setSentRequests] = useState([]);

  const [followingIds, setFollowingIds] = useState(
    () =>
      new Set((user?.following || []).map((item) => String(item._id || item))),
  );

  const [searchQuery, setSearchQuery] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [processingId, setProcessingId] = useState(null);

  // Sync following relationships with authenticated user.
  useEffect(() => {
    setFollowingIds(
      new Set((user?.following || []).map((item) => String(item._id || item))),
    );
  }, [user?.following]);

  // Fetch friends and follow requests.
  const fetchFriends = useCallback(async () => {
    if (!user?._id) return;

    try {
      setLoading(true);
      setError("");

      const [
        followersResponse,
        followingResponse,
        receivedResponse,
        sentResponse,
      ] = await Promise.all([
        getFollowers(user._id),
        getFollowing(user._id),
        getReceivedFollowRequests(),
        getSentFollowRequests(),
      ]);

      if (
        !followersResponse.success ||
        !followingResponse.success ||
        !receivedResponse.success ||
        !sentResponse.success
      ) {
        throw new Error("Unable to fetch your connections.");
      }

      setFollowers(followersResponse.followers || []);
      setFollowing(followingResponse.following || []);
      setReceivedRequests(receivedResponse.requests || []);
      setSentRequests(sentResponse.requests || []);
    } catch (err) {
      console.error("Fetch Friends Error:", err);

      setError(
        err.response?.data?.message ||
          err.message ||
          "Unable to load your connections. Please try again.",
      );
    } finally {
      setLoading(false);
    }
  }, [user?._id]);

  useEffect(() => {
    fetchFriends();
  }, [fetchFriends]);

  // Search the selected list.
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

  // Search received and sent requests.
  const filterRequests = (requests, personKey) => {
    const query = searchQuery.trim().toLowerCase();

    if (!query) return requests;

    return requests.filter((request) => {
      const person = request[personKey];

      if (!person) return false;

      return (
        (person.fullName || "").toLowerCase().includes(query) ||
        (person.username || "").toLowerCase().includes(query) ||
        (person.bio || "").toLowerCase().includes(query)
      );
    });
  };

  const filteredReceivedRequests = useMemo(
    () => filterRequests(receivedRequests, "sender"),
    [receivedRequests, searchQuery],
  );

  const filteredSentRequests = useMemo(
    () => filterRequests(sentRequests, "recipient"),
    [sentRequests, searchQuery],
  );

  // Refresh data after an action.
  const refreshConnections = async () => {
    await refreshUser?.();
    await fetchFriends();
  };

  // Follow, unfollow, or cancel a pending request.
  const handleFollowToggle = async (person) => {
    const personId = String(person._id);

    if (processingId) return;

    const isAlreadyFollowing = followingIds.has(personId);

    const pendingRequest = sentRequests.find(
      (request) => String(request.recipient?._id) === personId,
    );

    try {
      setProcessingId(personId);
      setError("");

      if (pendingRequest) {
        await cancelFollowRequest(pendingRequest._id);
      } else if (isAlreadyFollowing) {
        await unfollowUser(personId);
      } else {
        await followUser(personId);
      }

      await refreshConnections();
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

  // Accept an incoming request.
  const handleAcceptRequest = async (requestId) => {
    if (processingId) return;

    try {
      setProcessingId(`accept-${requestId}`);
      setError("");

      await acceptFollowRequest(requestId);

      await refreshConnections();
    } catch (err) {
      console.error("Accept Follow Request Error:", err);

      setError(
        err.response?.data?.message || "Unable to accept this follow request.",
      );
    } finally {
      setProcessingId(null);
    }
  };

  // Reject an incoming request.
  const handleRejectRequest = async (requestId) => {
    if (processingId) return;

    try {
      setProcessingId(`reject-${requestId}`);
      setError("");

      await rejectFollowRequest(requestId);

      await refreshConnections();
    } catch (err) {
      console.error("Reject Follow Request Error:", err);

      setError(
        err.response?.data?.message || "Unable to reject this follow request.",
      );
    } finally {
      setProcessingId(null);
    }
  };

  // Cancel an outgoing request.
  const handleCancelRequest = async (requestId) => {
    if (processingId) return;

    try {
      setProcessingId(`cancel-${requestId}`);
      setError("");

      await cancelFollowRequest(requestId);

      await refreshConnections();
    } catch (err) {
      console.error("Cancel Follow Request Error:", err);

      setError(
        err.response?.data?.message || "Unable to cancel this follow request.",
      );
    } finally {
      setProcessingId(null);
    }
  };

  // Generate avatar initials.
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

  // Navigate to a user's profile.
  const renderAvatar = (person) => (
    <button
      type="button"
      onClick={() => navigate(`/profile/${person._id}`)}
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
  );

  // Render user information.
  const renderUserInfo = (person) => (
    <button
      type="button"
      onClick={() => navigate(`/profile/${person._id}`)}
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
  );

  // Render follower/following cards.
  const renderPerson = (person) => {
    const personId = String(person._id);
    const isFollowing = followingIds.has(personId);

    const pendingRequest = sentRequests.find(
      (request) => String(request.recipient?._id) === personId,
    );

    const isProcessing = processingId === personId;

    return (
      <div
        key={personId}
        className="flex items-center gap-3 rounded-2xl border border-slate-200 bg-white p-4 transition-colors hover:border-blue-200 dark:border-slate-800 dark:bg-slate-900 dark:hover:border-blue-500/30"
      >
        {renderAvatar(person)}

        {renderUserInfo(person)}

        <button
          type="button"
          onClick={() => handleFollowToggle(person)}
          disabled={isProcessing || Boolean(processingId)}
          className={`flex shrink-0 items-center justify-center gap-2 rounded-xl px-3 py-2.5 text-xs font-bold transition-all disabled:cursor-not-allowed disabled:opacity-50 ${
            isFollowing
              ? "border border-slate-200 bg-white text-slate-600 hover:border-red-200 hover:bg-red-50 hover:text-red-600 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300 dark:hover:border-red-500/30 dark:hover:bg-red-500/10 dark:hover:text-red-400"
              : pendingRequest
                ? "border border-amber-200 bg-amber-50 text-amber-700 hover:bg-amber-100 dark:border-amber-500/20 dark:bg-amber-500/10 dark:text-amber-400"
                : "bg-blue-600 text-white shadow-sm shadow-blue-600/20 hover:bg-blue-700"
          }`}
        >
          {isProcessing ? (
            <LoaderCircle size={15} className="animate-spin" />
          ) : isFollowing ? (
            <UserCheck size={15} />
          ) : pendingRequest ? (
            <Clock size={15} />
          ) : (
            <UserPlus size={15} />
          )}

          <span className="hidden sm:inline">
            {isFollowing
              ? "Following"
              : pendingRequest
                ? "Requested"
                : "Follow"}
          </span>
        </button>
      </div>
    );
  };

  // Render incoming follow request.
  const renderReceivedRequest = (request) => {
    const person = request.sender;

    if (!person) return null;

    const isAccepting = processingId === `accept-${request._id}`;
    const isRejecting = processingId === `reject-${request._id}`;
    const isProcessing = isAccepting || isRejecting;

    return (
      <div
        key={request._id}
        className="flex flex-col gap-4 rounded-2xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900 sm:flex-row sm:items-center"
      >
        <div className="flex min-w-0 flex-1 items-center gap-3">
          {renderAvatar(person)}
          {renderUserInfo(person)}
        </div>

        <div className="flex shrink-0 items-center gap-2">
          <button
            type="button"
            onClick={() => handleAcceptRequest(request._id)}
            disabled={Boolean(processingId)}
            className="flex flex-1 items-center justify-center gap-2 rounded-xl bg-blue-600 px-4 py-2.5 text-xs font-bold text-white transition hover:bg-blue-700 disabled:opacity-50 sm:flex-none"
          >
            {isAccepting ? (
              <LoaderCircle size={15} className="animate-spin" />
            ) : (
              <Check size={15} />
            )}
            Accept
          </button>

          <button
            type="button"
            onClick={() => handleRejectRequest(request._id)}
            disabled={Boolean(processingId)}
            className="flex flex-1 items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-xs font-bold text-slate-600 transition hover:border-red-200 hover:bg-red-50 hover:text-red-600 disabled:opacity-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300 dark:hover:border-red-500/30 dark:hover:bg-red-500/10 dark:hover:text-red-400 sm:flex-none"
          >
            {isRejecting ? (
              <LoaderCircle size={15} className="animate-spin" />
            ) : (
              <X size={15} />
            )}
            Reject
          </button>
        </div>
      </div>
    );
  };

  // Render outgoing follow request.
  const renderSentRequest = (request) => {
    const person = request.recipient;

    if (!person) return null;

    const isProcessing = processingId === `cancel-${request._id}`;

    return (
      <div
        key={request._id}
        className="flex items-center gap-3 rounded-2xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900"
      >
        {renderAvatar(person)}

        {renderUserInfo(person)}

        <button
          type="button"
          onClick={() => handleCancelRequest(request._id)}
          disabled={Boolean(processingId)}
          className="flex shrink-0 items-center justify-center gap-2 rounded-xl border border-amber-200 bg-amber-50 px-3 py-2.5 text-xs font-bold text-amber-700 transition hover:border-red-200 hover:bg-red-50 hover:text-red-600 disabled:opacity-50 dark:border-amber-500/20 dark:bg-amber-500/10 dark:text-amber-400 dark:hover:border-red-500/30 dark:hover:bg-red-500/10 dark:hover:text-red-400"
        >
          {isProcessing ? (
            <LoaderCircle size={15} className="animate-spin" />
          ) : (
            <X size={15} />
          )}
          <span>Cancel</span>
        </button>
      </div>
    );
  };

  // Empty-state component.
  const renderEmptyState = (icon, heading, description) => (
    <div className="rounded-2xl border border-dashed border-slate-300 bg-white px-5 py-14 text-center dark:border-slate-700 dark:bg-slate-900">
      <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-blue-50 text-blue-600 dark:bg-blue-500/10 dark:text-blue-400">
        {icon}
      </div>

      <h3 className="mt-4 font-extrabold text-slate-900 dark:text-white">
        {heading}
      </h3>

      <p className="mx-auto mt-2 max-w-sm text-sm text-slate-500 dark:text-slate-400">
        {description}
      </p>
    </div>
  );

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
              Manage your connections and follow requests.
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
      <div className="grid grid-cols-3 gap-1 rounded-2xl border border-slate-200 bg-white p-2 dark:border-slate-800 dark:bg-slate-900">
        <button
          type="button"
          onClick={() => {
            setActiveTab("followers");
            setSearchQuery("");
          }}
          className={`flex items-center justify-center gap-2 rounded-xl px-2 py-3 text-xs font-bold transition-all sm:text-sm ${
            activeTab === "followers"
              ? "bg-blue-600 text-white shadow-md shadow-blue-600/20"
              : "text-slate-500 hover:bg-slate-100 dark:text-slate-400 dark:hover:bg-slate-800"
          }`}
        >
          <Users size={16} />
          <span>Followers</span>
          <span className="text-xs opacity-75">{followers.length}</span>
        </button>

        <button
          type="button"
          onClick={() => {
            setActiveTab("following");
            setSearchQuery("");
          }}
          className={`flex items-center justify-center gap-2 rounded-xl px-2 py-3 text-xs font-bold transition-all sm:text-sm ${
            activeTab === "following"
              ? "bg-blue-600 text-white shadow-md shadow-blue-600/20"
              : "text-slate-500 hover:bg-slate-100 dark:text-slate-400 dark:hover:bg-slate-800"
          }`}
        >
          <UserCheck size={16} />
          <span>Following</span>
          <span className="text-xs opacity-75">{following.length}</span>
        </button>

        <button
          type="button"
          onClick={() => {
            setActiveTab("requests");
            setSearchQuery("");
          }}
          className={`relative flex items-center justify-center gap-2 rounded-xl px-2 py-3 text-xs font-bold transition-all sm:text-sm ${
            activeTab === "requests"
              ? "bg-blue-600 text-white shadow-md shadow-blue-600/20"
              : "text-slate-500 hover:bg-slate-100 dark:text-slate-400 dark:hover:bg-slate-800"
          }`}
        >
          <UserPlus size={16} />
          <span>Requests</span>
          {receivedRequests.length > 0 && (
            <span className="flex h-5 min-w-5 items-center justify-center rounded-full bg-red-500 px-1 text-[10px] font-extrabold text-white">
              {receivedRequests.length}
            </span>
          )}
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
            placeholder={
              activeTab === "requests"
                ? "Search follow requests..."
                : `Search ${activeTab}...`
            }
            className="w-full rounded-xl border border-slate-200 bg-white py-3 pl-11 pr-4 text-sm text-slate-900 outline-none transition focus:border-blue-500 focus:ring-4 focus:ring-blue-500/10 dark:border-slate-800 dark:bg-slate-900 dark:text-white"
          />
        </div>

        <button
          type="button"
          onClick={fetchFriends}
          disabled={loading}
          aria-label="Refresh friends and requests"
          className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-500 transition hover:bg-slate-100 disabled:opacity-50 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300 dark:hover:bg-slate-800"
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
        <section className="space-y-5">
          {/* Followers */}
          {activeTab === "followers" && (
            <>
              <div className="flex items-center justify-between">
                <h2 className="text-base font-extrabold text-slate-900 dark:text-white">
                  People following you
                </h2>

                <span className="text-xs font-medium text-slate-400">
                  {filteredUsers.length} found
                </span>
              </div>

              {filteredUsers.length > 0 ? (
                <div className="space-y-3">
                  {filteredUsers.map(renderPerson)}
                </div>
              ) : (
                renderEmptyState(
                  searchQuery ? <Search size={25} /> : <UserRound size={25} />,
                  searchQuery ? "No matching people" : "No followers yet",
                  searchQuery
                    ? "Try searching with another name or username."
                    : "When people follow you, they will appear here.",
                )
              )}
            </>
          )}

          {/* Following */}
          {activeTab === "following" && (
            <>
              <div className="flex items-center justify-between">
                <h2 className="text-base font-extrabold text-slate-900 dark:text-white">
                  People you follow
                </h2>

                <span className="text-xs font-medium text-slate-400">
                  {filteredUsers.length} found
                </span>
              </div>

              {filteredUsers.length > 0 ? (
                <div className="space-y-3">
                  {filteredUsers.map(renderPerson)}
                </div>
              ) : (
                renderEmptyState(
                  searchQuery ? <Search size={25} /> : <UserRound size={25} />,
                  searchQuery
                    ? "No matching people"
                    : "Not following anyone yet",
                  searchQuery
                    ? "Try searching with another name or username."
                    : "Explore Connectly and follow people to build your community.",
                )
              )}
            </>
          )}

          {/* Follow Requests */}
          {activeTab === "requests" && (
            <>
              {/* Incoming Requests */}
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <Users
                      size={18}
                      className="text-blue-600 dark:text-blue-400"
                    />
                    <h2 className="text-base font-extrabold text-slate-900 dark:text-white">
                      Received Requests
                    </h2>
                  </div>

                  <span className="rounded-full bg-blue-50 px-2.5 py-1 text-xs font-bold text-blue-600 dark:bg-blue-500/10 dark:text-blue-400">
                    {receivedRequests.length}
                  </span>
                </div>

                {filteredReceivedRequests.length > 0 ? (
                  <div className="space-y-3">
                    {filteredReceivedRequests.map(renderReceivedRequest)}
                  </div>
                ) : (
                  renderEmptyState(
                    <UserRound size={25} />,
                    searchQuery
                      ? "No matching requests"
                      : "No incoming requests",
                    searchQuery
                      ? "Try searching with another name or username."
                      : "When someone requests to follow you, they will appear here.",
                  )
                )}
              </div>

              {/* Outgoing Requests */}
              <div className="space-y-3 pt-3">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <Send
                      size={18}
                      className="text-indigo-600 dark:text-indigo-400"
                    />
                    <h2 className="text-base font-extrabold text-slate-900 dark:text-white">
                      Sent Requests
                    </h2>
                  </div>

                  <span className="rounded-full bg-indigo-50 px-2.5 py-1 text-xs font-bold text-indigo-600 dark:bg-indigo-500/10 dark:text-indigo-400">
                    {sentRequests.length}
                  </span>
                </div>

                {filteredSentRequests.length > 0 ? (
                  <div className="space-y-3">
                    {filteredSentRequests.map(renderSentRequest)}
                  </div>
                ) : (
                  renderEmptyState(
                    <Clock size={25} />,
                    searchQuery ? "No matching requests" : "No sent requests",
                    searchQuery
                      ? "Try searching with another name or username."
                      : "Your pending follow requests will appear here.",
                  )
                )}
              </div>
            </>
          )}
        </section>
      )}
    </div>
  );
}

export default FriendsPage;
