import { useCallback, useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  Compass,
  Search,
  Users,
  Sparkles,
  TrendingUp,
  LoaderCircle,
  AlertCircle,
  ChevronLeft,
  ChevronRight,
  X,
  UserRound,
  UserPlus,
  UserCheck,
} from "lucide-react";

import { searchUsers } from "../services/userService";
import { followUser, unfollowUser } from "../services/followService";
import { useAuth } from "../context/AuthContext";

function ExplorePage() {
  const navigate = useNavigate();
  const { user: currentUser, refreshUser } = useAuth();

  const [searchQuery, setSearchQuery] = useState("");
  const [users, setUsers] = useState([]);
  const [pagination, setPagination] = useState(null);
  const [currentPage, setCurrentPage] = useState(1);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState("");
  const [actionError, setActionError] = useState("");
  const [loadingUserId, setLoadingUserId] = useState(null);

  const fetchUsers = useCallback(async (query, page = 1) => {
    if (query.trim().length < 2) {
      setUsers([]);
      setPagination(null);
      setError("");
      return;
    }

    try {
      setIsLoading(true);
      setError("");

      const response = await searchUsers(query, page, 10);

      setUsers(response.users || []);
      setPagination(response.pagination || null);
    } catch (err) {
      setUsers([]);
      setPagination(null);
      setError(
        err.response?.data?.message || err.message || "Unable to search users.",
      );
    } finally {
      setIsLoading(false);
    }
  }, []);

  // Debounced search
  useEffect(() => {
    const query = searchQuery.trim();

    if (query.length < 2) {
      setUsers([]);
      setPagination(null);
      setCurrentPage(1);
      setError("");
      return;
    }

    const timeoutId = setTimeout(() => {
      fetchUsers(query, currentPage);
    }, 400);

    return () => clearTimeout(timeoutId);
  }, [searchQuery, currentPage, fetchUsers]);

  const handleSearchChange = (event) => {
    setSearchQuery(event.target.value);
    setCurrentPage(1);
    setActionError("");
  };

  const clearSearch = () => {
    setSearchQuery("");
    setCurrentPage(1);
    setUsers([]);
    setPagination(null);
    setError("");
    setActionError("");
  };

  const handlePageChange = (page) => {
    if (page < 1 || page > (pagination?.totalPages || 1)) return;
    setCurrentPage(page);
  };

  // Check whether the current user follows another user
  const isFollowing = (userId) => {
    return (
      currentUser?.following?.some(
        (followedUser) =>
          String(
            typeof followedUser === "object" ? followedUser._id : followedUser,
          ) === String(userId),
      ) || false
    );
  };

  // Follow / Unfollow
  const handleFollowToggle = async (person) => {
    if (!person?._id || loadingUserId) return;

    const alreadyFollowing = isFollowing(person._id);

    try {
      setLoadingUserId(person._id);
      setActionError("");

      if (alreadyFollowing) {
        await unfollowUser(person._id);
      } else {
        await followUser(person._id);
      }

      await refreshUser();
    } catch (err) {
      setActionError(
        err.response?.data?.message ||
          err.message ||
          "Unable to update follow status.",
      );
    } finally {
      setLoadingUserId(null);
    }
  };

  const handleViewProfile = (userId) => {
    navigate(`/profile/${userId}`);
  };

  return (
    <div className="mx-auto w-full max-w-5xl space-y-7 pb-10">
      {/* Page Header */}
      <section>
        <div className="flex items-center gap-2 text-sm font-semibold text-blue-600 dark:text-blue-400">
          <Compass size={17} />
          Discover Connectly
        </div>

        <h1 className="mt-2 text-3xl font-bold tracking-tight text-slate-900 dark:text-white">
          Explore People
        </h1>

        <p className="mt-2 max-w-2xl text-sm leading-6 text-slate-500 dark:text-slate-400">
          Find interesting people, discover new connections, and grow your
          community.
        </p>
      </section>

      {/* Search Section */}
      <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900 sm:p-7">
        <div className="flex items-center gap-2">
          <Sparkles size={19} className="text-blue-600 dark:text-blue-400" />
          <h2 className="text-lg font-bold text-slate-900 dark:text-white">
            Find your community
          </h2>
        </div>

        <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
          Search for people by their name or username.
        </p>

        <div className="relative mt-5">
          <Search
            size={19}
            className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400"
          />

          <input
            type="text"
            value={searchQuery}
            onChange={handleSearchChange}
            placeholder="Search people by name or username..."
            className="w-full rounded-xl border border-slate-200 bg-slate-50 py-3.5 pl-12 pr-12 text-sm text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-blue-500 focus:bg-white focus:ring-4 focus:ring-blue-500/10 dark:border-slate-700 dark:bg-slate-800 dark:text-white dark:focus:bg-slate-800"
          />

          {searchQuery && (
            <button
              type="button"
              onClick={clearSearch}
              aria-label="Clear search"
              className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-400 transition hover:text-slate-700 dark:hover:text-white"
            >
              <X size={18} />
            </button>
          )}
        </div>

        <p className="mt-3 text-xs text-slate-400">
          Enter at least 2 characters to search.
        </p>
      </section>

      {/* Results Section */}
      <section>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <div className="flex items-center gap-2">
              <Users size={19} className="text-blue-600 dark:text-blue-400" />
              <h2 className="text-lg font-bold text-slate-900 dark:text-white">
                {searchQuery.trim().length >= 2
                  ? "Search Results"
                  : "Discover People"}
              </h2>
            </div>

            <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
              {pagination
                ? `${pagination.totalUsers} people found`
                : "Find people to connect with on Connectly."}
            </p>
          </div>

          <div className="flex items-center gap-1.5 rounded-full bg-blue-50 px-3 py-1.5 text-xs font-semibold text-blue-700 dark:bg-blue-500/10 dark:text-blue-400">
            <TrendingUp size={14} />
            Build your network
          </div>
        </div>

        {/* Follow Action Error */}
        {actionError && (
          <div className="mt-4 flex items-center gap-3 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-600 dark:border-red-500/20 dark:bg-red-500/10 dark:text-red-400">
            <AlertCircle size={19} />
            <span>{actionError}</span>
          </div>
        )}

        {/* Loading */}
        {isLoading && (
          <div className="mt-5 flex flex-col items-center justify-center rounded-2xl border border-slate-200 bg-white py-14 dark:border-slate-800 dark:bg-slate-900">
            <LoaderCircle size={32} className="animate-spin text-blue-600" />
            <p className="mt-3 text-sm text-slate-500 dark:text-slate-400">
              Searching people...
            </p>
          </div>
        )}

        {/* Search Error */}
        {!isLoading && error && (
          <div className="mt-5 flex items-center gap-3 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-600 dark:border-red-500/20 dark:bg-red-500/10 dark:text-red-400">
            <AlertCircle size={19} />
            {error}
          </div>
        )}

        {/* Empty Search */}
        {!isLoading && !error && searchQuery.trim().length < 2 && (
          <div className="mt-5 flex flex-col items-center justify-center rounded-2xl border border-dashed border-slate-300 bg-white px-5 py-14 text-center dark:border-slate-700 dark:bg-slate-900">
            <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-blue-50 text-blue-600 dark:bg-blue-500/10 dark:text-blue-400">
              <Users size={30} />
            </div>

            <h3 className="mt-5 text-lg font-bold text-slate-900 dark:text-white">
              Your next connection starts here
            </h3>

            <p className="mt-2 max-w-sm text-sm leading-6 text-slate-500 dark:text-slate-400">
              Enter a name or username above to discover people in your
              community.
            </p>
          </div>
        )}

        {/* No Results */}
        {!isLoading &&
          !error &&
          searchQuery.trim().length >= 2 &&
          users.length === 0 && (
            <div className="mt-5 rounded-2xl border border-dashed border-slate-300 bg-white px-5 py-14 text-center dark:border-slate-700 dark:bg-slate-900">
              <Search
                size={32}
                className="mx-auto text-slate-300 dark:text-slate-600"
              />

              <h3 className="mt-4 text-lg font-bold text-slate-900 dark:text-white">
                No people found
              </h3>

              <p className="mt-2 text-sm text-slate-500 dark:text-slate-400">
                Try searching with another name or username.
              </p>
            </div>
          )}

        {/* Search Results */}
        {!isLoading && !error && users.length > 0 && (
          <div className="mt-5 grid gap-4 sm:grid-cols-2">
            {users.map((person) => {
              const following = isFollowing(person._id);
              const isThisUserLoading = loadingUserId === person._id;

              return (
                <article
                  key={person._id}
                  className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition hover:-translate-y-0.5 hover:border-blue-200 hover:shadow-md dark:border-slate-800 dark:bg-slate-900 dark:hover:border-blue-500/30"
                >
                  <div className="flex items-start gap-4">
                    {person.avatar ? (
                      <img
                        src={person.avatar}
                        alt={person.fullName || person.username}
                        className="h-14 w-14 shrink-0 rounded-2xl border border-slate-100 object-cover dark:border-slate-700"
                      />
                    ) : (
                      <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-blue-500 to-indigo-600 text-lg font-bold text-white">
                        {(person.fullName || person.username || "U")
                          .charAt(0)
                          .toUpperCase()}
                      </div>
                    )}

                    <div className="min-w-0 flex-1">
                      <h3 className="truncate font-bold text-slate-900 dark:text-white">
                        {person.fullName || "Connectly User"}
                      </h3>

                      <p className="mt-0.5 truncate text-sm font-medium text-blue-600 dark:text-blue-400">
                        @{person.username}
                      </p>

                      <p className="mt-2 line-clamp-2 text-sm leading-5 text-slate-500 dark:text-slate-400">
                        {person.bio || "Connect with me on Connectly!"}
                      </p>
                    </div>
                  </div>

                  {/* User Actions */}
                  <div className="mt-5 flex gap-2 border-t border-slate-100 pt-4 dark:border-slate-800">
                    <button
                      type="button"
                      onClick={() => handleFollowToggle(person)}
                      disabled={Boolean(loadingUserId)}
                      className={`flex flex-1 items-center justify-center gap-2 rounded-xl px-3 py-2.5 text-sm font-semibold transition disabled:cursor-not-allowed disabled:opacity-60 ${
                        following
                          ? "border border-slate-200 bg-slate-50 text-slate-700 hover:border-red-200 hover:bg-red-50 hover:text-red-600 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:border-red-500/30 dark:hover:bg-red-500/10 dark:hover:text-red-400"
                          : "bg-blue-600 text-white shadow-sm shadow-blue-600/20 hover:bg-blue-700"
                      }`}
                    >
                      {isThisUserLoading ? (
                        <LoaderCircle size={16} className="animate-spin" />
                      ) : following ? (
                        <UserCheck size={16} />
                      ) : (
                        <UserPlus size={16} />
                      )}

                      {isThisUserLoading
                        ? "Please wait..."
                        : following
                          ? "Following"
                          : "Follow"}
                    </button>

                    <button
                      type="button"
                      onClick={() => handleViewProfile(person._id)}
                      className="flex flex-1 items-center justify-center gap-2 rounded-xl border border-slate-200 px-3 py-2.5 text-sm font-semibold text-slate-700 transition hover:border-blue-200 hover:bg-blue-50 hover:text-blue-700 dark:border-slate-700 dark:text-slate-200 dark:hover:border-blue-500/30 dark:hover:bg-blue-500/10 dark:hover:text-blue-400"
                    >
                      <UserRound size={16} />
                      View Profile
                    </button>
                  </div>
                </article>
              );
            })}
          </div>
        )}

        {/* Pagination */}
        {!isLoading && users.length > 0 && pagination?.totalPages > 1 && (
          <div className="mt-6 flex items-center justify-between rounded-xl border border-slate-200 bg-white p-3 dark:border-slate-800 dark:bg-slate-900">
            <button
              type="button"
              onClick={() => handlePageChange(currentPage - 1)}
              disabled={!pagination.hasPreviousPage}
              className="flex items-center gap-1 rounded-lg px-3 py-2 text-sm font-semibold text-slate-600 transition hover:bg-slate-100 disabled:cursor-not-allowed disabled:opacity-40 dark:text-slate-300 dark:hover:bg-slate-800"
            >
              <ChevronLeft size={17} />
              Previous
            </button>

            <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">
              Page {pagination.currentPage} of {pagination.totalPages}
            </span>

            <button
              type="button"
              onClick={() => handlePageChange(currentPage + 1)}
              disabled={!pagination.hasNextPage}
              className="flex items-center gap-1 rounded-lg px-3 py-2 text-sm font-semibold text-slate-600 transition hover:bg-slate-100 disabled:cursor-not-allowed disabled:opacity-40 dark:text-slate-300 dark:hover:bg-slate-800"
            >
              Next
              <ChevronRight size={17} />
            </button>
          </div>
        )}
      </section>
    </div>
  );
}

export default ExplorePage;
