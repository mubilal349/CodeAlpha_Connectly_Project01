import { useCallback, useEffect, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import {
  Users,
  RefreshCw,
  Sparkles,
  TrendingUp,
  MessageCircle,
  AlertCircle,
  Newspaper,
} from "lucide-react";

import CreatePost from "../components/feed/CreatePost";
import PostCard from "../components/feed/PostCard";
import StoriesBar from "../components/stories/StoriesBar";
import CreateStoryModal from "../components/stories/CreateStoryModal";
import StoryViewer from "../components/stories/StoryViewer";

import { getAllPosts } from "../services/postService";
import { getSavedPosts } from "../services/savedPostService";
import { getStories } from "../services/storyService";

function FeedPage() {
  const location = useLocation();
  const navigate = useNavigate();
  const [posts, setPosts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  // Stories state
  const [isCreateStoryOpen, setIsCreateStoryOpen] = useState(false);
  const [storiesRefreshKey, setStoriesRefreshKey] = useState(0);

  // Story Viewers state
  const [isStoryViewerOpen, setIsStoryViewerOpen] = useState(false);
  const [selectedStoryGroup, setSelectedStoryGroup] = useState(null);

  const fetchPosts = useCallback(async () => {
    try {
      setLoading(true);
      setError("");

      const response = await getAllPosts();

      if (response.success) {
        let savedPostIds = new Set();

        try {
          const savedResponse = await getSavedPosts();

          if (savedResponse.success) {
            savedPostIds = new Set(
              (savedResponse.posts || []).map((post) => String(post._id)),
            );
          }
        } catch (savedError) {
          console.error("Unable to fetch saved post status:", savedError);
        }

        const postsWithSavedStatus = (response.posts || []).map((post) => ({
          ...post,
          isSaved: savedPostIds.has(String(post._id)),
        }));

        setPosts(postsWithSavedStatus);
      } else {
        setError(response.message || "Unable to load posts.");
      }
    } catch (err) {
      console.error("Fetch Posts Error:", err);

      setError(
        err.response?.data?.message ||
          err.message ||
          "Unable to connect to the server. Please try again.",
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const openStoryId = location.state?.openStoryId;

    if (!openStoryId) return;

    let isMounted = true;

    const openRequestedStory = async () => {
      try {
        const response = await getStories();
        const stories = response?.stories || [];

        const targetStory = stories.find((story) => story._id === openStoryId);

        if (!isMounted) return;

        if (!targetStory) {
          console.warn("This story is no longer available.");
          return;
        }

        setSelectedStoryGroup({
          author: targetStory.author,
          stories: [targetStory],
        });

        setIsStoryViewerOpen(true);
      } catch (error) {
        console.error("Failed to open the requested story:", error);
      } finally {
        if (isMounted) {
          navigate(location.pathname, {
            replace: true,
            state: null,
          });
        }
      }
    };

    openRequestedStory();

    return () => {
      isMounted = false;
    };
  }, [location.state, location.pathname, navigate]);

  useEffect(() => {
    fetchPosts();
  }, [fetchPosts]);

  // Called after a story is successfully created.
  const handleStoryCreated = () => {
    setStoriesRefreshKey((currentKey) => currentKey + 1);
  };

  // Story viwers handler
  const handleOpenStory = (group) => {
    setSelectedStoryGroup(group);
    setIsStoryViewerOpen(true);
  };

  const handleCloseStory = () => {
    setIsStoryViewerOpen(false);
    setSelectedStoryGroup(null);
  };

  const handleStoryDeleted = (storyId) => {
    setStoriesRefreshKey((previous) => previous + 1);

    setSelectedStoryGroup((previous) => {
      if (!previous) return null;

      const remainingStories = previous.stories.filter(
        (story) => story._id !== storyId,
      );

      return remainingStories.length
        ? { ...previous, stories: remainingStories }
        : null;
    });
  };

  return (
    <div className="mx-auto w-full max-w-3xl space-y-6">
      {/* Feed Welcome Header */}
      <section className="relative overflow-hidden rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900 sm:p-6">
        <div className="absolute -right-10 -top-12 h-40 w-40 rounded-full bg-blue-500/10 blur-3xl" />

        <div className="relative flex items-start justify-between gap-4">
          <div>
            <div className="mb-3 inline-flex items-center gap-2 rounded-full bg-blue-50 px-3 py-1.5 text-xs font-bold text-blue-600 dark:bg-blue-500/10 dark:text-blue-400">
              <Sparkles size={14} />
              YOUR COMMUNITY
            </div>

            <h1 className="text-2xl font-extrabold tracking-tight text-slate-900 dark:text-white sm:text-3xl">
              Your Feed
            </h1>

            <p className="mt-2 max-w-md text-sm leading-relaxed text-slate-500 dark:text-slate-400">
              Discover conversations, share your thoughts, and stay connected
              with your community.
            </p>
          </div>

          <div className="hidden h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-blue-500 to-indigo-600 text-white shadow-lg shadow-blue-600/20 sm:flex">
            <Users size={26} />
          </div>
        </div>
      </section>

      {/* Feed Highlights */}
      <section className="grid grid-cols-2 gap-3">
        <div className="flex items-center gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-800 dark:bg-slate-900">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-blue-50 text-blue-600 dark:bg-blue-500/10 dark:text-blue-400">
            <Newspaper size={20} />
          </div>

          <div className="min-w-0">
            <p className="text-lg font-extrabold text-slate-900 dark:text-white">
              {posts.length}
            </p>
            <p className="truncate text-xs font-medium text-slate-500 dark:text-slate-400">
              Community Posts
            </p>
          </div>
        </div>

        <div className="flex items-center gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-800 dark:bg-slate-900">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600 dark:bg-indigo-500/10 dark:text-indigo-400">
            <TrendingUp size={20} />
          </div>

          <div className="min-w-0">
            <p className="text-lg font-extrabold text-slate-900 dark:text-white">
              Connect
            </p>
            <p className="truncate text-xs font-medium text-slate-500 dark:text-slate-400">
              Share your ideas
            </p>
          </div>
        </div>
      </section>

      {/* Stories */}
      <StoriesBar
        onAddStory={() => setIsCreateStoryOpen(true)}
        onOpenStory={handleOpenStory}
        refreshKey={storiesRefreshKey}
      />
      {/* Create Story Modal */}
      <CreateStoryModal
        isOpen={isCreateStoryOpen}
        onClose={() => setIsCreateStoryOpen(false)}
        onStoryCreated={handleStoryCreated}
      />

      {/* Create Post */}
      <section>
        <div className="mb-3 flex items-center gap-2">
          <MessageCircle
            size={18}
            className="text-blue-600 dark:text-blue-400"
          />

          <h2 className="text-base font-bold text-slate-900 dark:text-white">
            What's on your mind?
          </h2>
        </div>

        <CreatePost onPostCreated={fetchPosts} />
      </section>

      {/* Posts Section Header */}
      <div className="flex items-center justify-between border-b border-slate-200 pb-3 dark:border-slate-800">
        <div>
          <h2 className="text-lg font-extrabold text-slate-900 dark:text-white">
            Latest Posts
          </h2>

          <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
            Stay updated with your community.
          </p>
        </div>

        <button
          type="button"
          onClick={fetchPosts}
          disabled={loading}
          aria-label="Refresh feed"
          className="flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-bold text-slate-600 transition-all hover:border-blue-200 hover:bg-blue-50 hover:text-blue-600 disabled:cursor-not-allowed disabled:opacity-50 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300 dark:hover:border-blue-500/30 dark:hover:bg-blue-500/10 dark:hover:text-blue-400"
        >
          <RefreshCw size={15} className={loading ? "animate-spin" : ""} />
          <span className="hidden sm:inline">Refresh</span>
        </button>
      </div>

      {/* Loading State */}
      {loading && (
        <div className="rounded-2xl border border-slate-200 bg-white px-5 py-14 text-center shadow-sm dark:border-slate-800 dark:bg-slate-900">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-blue-50 dark:bg-blue-500/10">
            <RefreshCw
              size={25}
              className="animate-spin text-blue-600 dark:text-blue-400"
            />
          </div>

          <h3 className="mt-4 font-bold text-slate-900 dark:text-white">
            Loading your feed
          </h3>

          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            Getting the latest posts for you...
          </p>
        </div>
      )}

      {/* Error State */}
      {!loading && error && (
        <div className="rounded-2xl border border-red-200 bg-red-50 p-6 text-center dark:border-red-900/50 dark:bg-red-950/20">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl bg-red-100 text-red-600 dark:bg-red-500/10 dark:text-red-400">
            <AlertCircle size={24} />
          </div>

          <h3 className="mt-3 font-bold text-red-700 dark:text-red-400">
            Something went wrong
          </h3>

          <p className="mt-2 text-sm text-red-600 dark:text-red-400">{error}</p>

          <button
            type="button"
            onClick={fetchPosts}
            className="mt-5 rounded-xl bg-blue-600 px-5 py-2.5 text-sm font-bold text-white transition hover:bg-blue-700"
          >
            Try Again
          </button>
        </div>
      )}

      {/* Posts */}
      {!loading && !error && (
        <div className="space-y-5">
          {posts.length > 0 ? (
            posts.map((post) => (
              <PostCard
                key={post._id}
                post={post}
                onPostDeleted={(deletedPostId) => {
                  setPosts((currentPosts) =>
                    currentPosts.filter((item) => item._id !== deletedPostId),
                  );
                }}
              />
            ))
          ) : (
            <div className="rounded-2xl border border-dashed border-slate-300 bg-white px-5 py-14 text-center dark:border-slate-700 dark:bg-slate-900">
              <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-blue-50 text-blue-600 dark:bg-blue-500/10 dark:text-blue-400">
                <Users size={30} />
              </div>

              <h3 className="mt-5 text-lg font-extrabold text-slate-900 dark:text-white">
                Your feed is waiting for you!
              </h3>

              <p className="mx-auto mt-2 max-w-sm text-sm leading-relaxed text-slate-500 dark:text-slate-400">
                Be the first to share something interesting. Create your first
                post and start a conversation with your community.
              </p>
            </div>
          )}
        </div>
      )}

      {/* Stories Viewers */}

      <StoryViewer
        isOpen={isStoryViewerOpen}
        storyGroup={selectedStoryGroup}
        onClose={handleCloseStory}
        onStoryDeleted={handleStoryDeleted}
      />
    </div>
  );
}

export default FeedPage;
