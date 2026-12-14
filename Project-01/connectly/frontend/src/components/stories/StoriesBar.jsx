import { useCallback, useEffect, useMemo, useState } from "react";
import { Plus, RefreshCw, AlertCircle } from "lucide-react";

import { getStories } from "../../services/storyService";
import { getStoredUser } from "../../utils/auth";

function StoriesBar({ onAddStory, onOpenStory, refreshKey }) {
  const [stories, setStories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const currentUser = getStoredUser();
  const currentUserId = currentUser?._id || currentUser?.id;

  const fetchStories = useCallback(async () => {
    try {
      setLoading(true);
      setError("");

      const response = await getStories();

      if (response.success) {
        setStories(response.stories || []);
      } else {
        setError(response.message || "Unable to load stories.");
      }
    } catch (err) {
      console.error("Fetch Stories Error:", err);
      setError(err.response?.data?.message || "Unable to load stories.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchStories();
  }, [fetchStories, refreshKey]);

  // Group stories by their author's ID.
  const groupedStories = useMemo(() => {
    const groups = new Map();

    stories.forEach((story) => {
      const authorId = story.author?._id;

      if (!authorId) return;

      const key = String(authorId);

      if (!groups.has(key)) {
        groups.set(key, {
          author: story.author,
          stories: [],
        });
      }

      groups.get(key).stories.push(story);
    });

    return Array.from(groups.values());
  }, [stories]);

  const ownStoryGroup = groupedStories.find(
    (group) => String(group.author?._id) === String(currentUserId),
  );

  const otherStoryGroups = groupedStories.filter(
    (group) => String(group.author?._id) !== String(currentUserId),
  );

  const avatarFallback =
    "https://ui-avatars.com/api/?name=User&background=2563eb&color=fff";

  const getAvatar = (user) => user?.avatar || avatarFallback;

  const handleOpenStory = (group) => {
    if (!group?.stories?.length || !onOpenStory) return;

    onOpenStory(group);
  };

  const renderStoryAvatar = (group, isOwnStory = false) => (
    <button
      key={group.author._id}
      type="button"
      onClick={() => handleOpenStory(group)}
      aria-label={`View ${isOwnStory ? "your" : `${group.author?.username || "user"}'s`} stories`}
      className="flex w-16 shrink-0 flex-col items-center gap-2 rounded-xl text-center outline-none transition hover:scale-105 focus-visible:ring-2 focus-visible:ring-blue-500"
    >
      <div className="rounded-full bg-gradient-to-tr from-pink-500 via-purple-500 to-orange-400 p-[2.5px]">
        <div className="rounded-full bg-white p-[2px] dark:bg-slate-900">
          <img
            src={getAvatar(group.author)}
            alt={isOwnStory ? "Your story" : group.author?.username || "User"}
            className="h-14 w-14 rounded-full object-cover"
            loading="lazy"
          />
        </div>
      </div>

      <span className="w-full truncate text-center text-xs font-semibold text-slate-700 dark:text-slate-300">
        {isOwnStory
          ? "Your stories"
          : group.author?.username || group.author?.fullName || "User"}
      </span>
    </button>
  );

  return (
    <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-800 dark:bg-slate-900 sm:p-5">
      <div className="mb-4 flex items-center justify-between gap-3">
        <div>
          <h2 className="text-base font-extrabold text-slate-900 dark:text-white">
            Stories
          </h2>
          <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
            Moments from your community
          </p>
        </div>

        <button
          type="button"
          onClick={fetchStories}
          disabled={loading}
          aria-label="Refresh stories"
          className="flex h-9 w-9 items-center justify-center rounded-xl border border-slate-200 text-slate-500 transition hover:bg-slate-100 disabled:opacity-50 dark:border-slate-700 dark:text-slate-400 dark:hover:bg-slate-800"
        >
          <RefreshCw size={15} className={loading ? "animate-spin" : ""} />
        </button>
      </div>

      {error && (
        <div className="mb-3 flex items-center gap-2 rounded-xl bg-red-50 p-3 text-sm text-red-600 dark:bg-red-950/20 dark:text-red-400">
          <AlertCircle size={16} />
          <span>{error}</span>
        </div>
      )}

      {loading && stories.length === 0 ? (
        <div className="flex gap-4 overflow-hidden">
          {[1, 2, 3, 4, 5].map((item) => (
            <div
              key={item}
              className="flex shrink-0 flex-col items-center gap-2"
            >
              <div className="h-16 w-16 animate-pulse rounded-full bg-slate-200 dark:bg-slate-700" />
              <div className="h-3 w-12 animate-pulse rounded bg-slate-200 dark:bg-slate-700" />
            </div>
          ))}
        </div>
      ) : (
        <div className="flex gap-4 overflow-x-auto pb-2 scrollbar-thin scrollbar-thumb-slate-300 dark:scrollbar-thumb-slate-700">
          {/* Add Your Story */}
          <button
            type="button"
            onClick={onAddStory}
            className="flex w-16 shrink-0 flex-col items-center gap-2 rounded-xl text-center outline-none transition hover:opacity-80 focus-visible:ring-2 focus-visible:ring-blue-500"
          >
            <div className="relative rounded-full border-2 border-dashed border-blue-500 p-1">
              <img
                src={getAvatar(currentUser)}
                alt="Your profile"
                className="h-14 w-14 rounded-full object-cover"
              />

              <span className="absolute -bottom-0.5 -right-0.5 flex h-6 w-6 items-center justify-center rounded-full border-2 border-white bg-blue-600 text-white dark:border-slate-900">
                <Plus size={15} />
              </span>
            </div>

            <span className="w-full truncate text-xs font-semibold text-slate-700 dark:text-slate-300">
              Your Story
            </span>
          </button>

          {/* Your Existing Stories */}
          {ownStoryGroup && renderStoryAvatar(ownStoryGroup, true)}

          {/* Other Users' Stories */}
          {otherStoryGroups.map((group) => renderStoryAvatar(group))}

          {!loading && stories.length === 0 && !error && (
            <p className="self-center py-3 text-sm text-slate-500 dark:text-slate-400">
              No stories yet. Be the first to share a moment!
            </p>
          )}
        </div>
      )}
    </section>
  );
}

export default StoriesBar;
