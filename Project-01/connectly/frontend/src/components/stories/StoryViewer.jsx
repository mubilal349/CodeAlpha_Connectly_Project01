import { useCallback, useEffect, useRef, useState } from "react";
import {
  X,
  ChevronLeft,
  ChevronRight,
  Trash2,
  Eye,
  LoaderCircle,
  AlertCircle,
} from "lucide-react";

import {
  getStoryById,
  viewStory,
  deleteStory,
} from "../../services/storyService";

import { getStoredUser } from "../../utils/auth";

const STORY_DURATION = 5000;

function StoryViewer({ isOpen, storyGroup, onClose, onStoryDeleted }) {
  const [progress, setProgress] = useState(0);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [viewers, setViewers] = useState([]);
  const [viewersCount, setViewersCount] = useState(0);
  const [loading, setLoading] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [error, setError] = useState("");

  const timerRef = useRef(null);
  const nextRef = useRef(null);

  const currentUser = getStoredUser();
  const currentUserId = currentUser?._id || currentUser?.id;

  const stories = storyGroup?.stories || [];
  const currentStory = stories[currentIndex];
  const author = storyGroup?.author;

  const isOwnStory = String(author?._id) === String(currentUserId);

  const handleNext = useCallback(() => {
    if (currentIndex < stories.length - 1) {
      setCurrentIndex((previous) => previous + 1);
    } else {
      onClose?.();
    }
  }, [currentIndex, stories.length, onClose]);

  const handlePrevious = useCallback(() => {
    if (currentIndex > 0) {
      setCurrentIndex((previous) => previous - 1);
    }
  }, [currentIndex]);

  // Reset viewer when a different story group opens.
  useEffect(() => {
    if (isOpen) {
      setCurrentIndex(0);
      setProgress(0);
      setError("");
      setViewers([]);
      setViewersCount(0);
    }
  }, [isOpen, author?._id]);

  // Record the view and retrieve story details.
  useEffect(() => {
    if (!isOpen || !currentStory?._id) return;

    let cancelled = false;

    const loadStoryDetails = async () => {
      try {
        setLoading(true);
        setError("");

        await viewStory(currentStory._id);

        const response = await getStoryById(currentStory._id);

        if (cancelled) return;

        if (response.success) {
          const story = response.story;

          setViewers(story?.viewers || []);
          setViewersCount(response.viewersCount ?? story?.viewers?.length ?? 0);
        }
      } catch (err) {
        if (!cancelled) {
          console.error("Story Viewer Error:", err);
          setError(
            err.response?.data?.message || "Unable to load story details.",
          );
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    };

    loadStoryDetails();

    return () => {
      cancelled = true;
    };
  }, [isOpen, currentStory?._id]);

  // Keep keyboard navigation available.
  useEffect(() => {
    if (!isOpen) return;

    const handleKeyDown = (event) => {
      if (event.key === "Escape") onClose?.();
      if (event.key === "ArrowRight") nextRef.current?.();
      if (event.key === "ArrowLeft") handlePrevious();
    };

    window.addEventListener("keydown", handleKeyDown);

    return () => {
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [isOpen, onClose, handlePrevious]);

  // Automatic story timer.
  useEffect(() => {
    if (!isOpen || !currentStory?._id) {
      setProgress(0);
      return;
    }

    setProgress(0);

    const startTime = Date.now();

    timerRef.current = setInterval(() => {
      const elapsed = Date.now() - startTime;
      const percentage = Math.min((elapsed / STORY_DURATION) * 100, 100);

      setProgress(percentage);

      if (elapsed >= STORY_DURATION) {
        clearInterval(timerRef.current);
        nextRef.current?.();
      }
    }, 50);

    return () => {
      clearInterval(timerRef.current);
    };
  }, [isOpen, currentStory?._id]);

  // Keep the latest next handler available to the timer.
  useEffect(() => {
    nextRef.current = handleNext;
  }, [handleNext]);

  const handleDelete = async () => {
    const confirmed = window.confirm(
      "Are you sure you want to delete this story?",
    );

    if (!confirmed) return;

    try {
      setDeleting(true);
      setError("");

      await deleteStory(currentStory._id);

      onStoryDeleted?.(currentStory._id);

      if (stories.length === 1) {
        onClose?.();
      } else if (currentIndex >= stories.length - 1) {
        setCurrentIndex((previous) => previous - 1);
      }
    } catch (err) {
      console.error("Delete Story Error:", err);
      setError(err.response?.data?.message || "Unable to delete this story.");
    } finally {
      setDeleting(false);
    }
  };

  const formatTime = (date) => {
    if (!date) return "";

    const elapsed = Math.max(0, Date.now() - new Date(date).getTime());

    const minutes = Math.floor(elapsed / 60000);
    const hours = Math.floor(minutes / 60);

    if (hours > 0) return `${hours}h ago`;
    if (minutes > 0) return `${minutes}m ago`;

    return "Just now";
  };

  // All hooks must execute before this conditional return.
  if (!isOpen || !currentStory) return null;

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/95 p-2 backdrop-blur-md sm:p-5">
      <div className="relative flex h-[min(90dvh,850px)] w-full max-w-[480px] flex-col overflow-hidden rounded-2xl bg-slate-950 shadow-2xl">
        {/* Progress indicators */}
        <div className="absolute left-3 right-3 top-3 z-20 flex gap-1.5">
          {stories.map((story, index) => (
            <div
              key={story._id}
              className="h-1 flex-1 overflow-hidden rounded-full bg-white/30"
            >
              <div
                className="h-full rounded-full bg-white"
                style={{
                  width:
                    index < currentIndex
                      ? "100%"
                      : index === currentIndex
                        ? `${progress}%`
                        : "0%",
                }}
              />
            </div>
          ))}
        </div>

        {/* Header */}
        <div className="absolute left-0 right-0 top-6 z-20 flex items-center justify-between p-4">
          <div className="flex min-w-0 items-center gap-3">
            <img
              src={author?.avatar || "https://ui-avatars.com/api/?name=User"}
              alt={author?.username || "User"}
              className="h-10 w-10 rounded-full border border-white/40 object-cover"
            />

            <div className="min-w-0">
              <p className="truncate text-sm font-bold text-white">
                {author?.username || author?.fullName || "User"}
              </p>

              <p className="text-xs text-white/70">
                {formatTime(currentStory.createdAt)}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {isOwnStory && (
              <button
                type="button"
                onClick={handleDelete}
                disabled={deleting}
                aria-label="Delete story"
                className="flex h-9 w-9 items-center justify-center rounded-full bg-black/40 text-white transition hover:bg-red-600 disabled:opacity-50"
              >
                {deleting ? (
                  <LoaderCircle size={18} className="animate-spin" />
                ) : (
                  <Trash2 size={18} />
                )}
              </button>
            )}

            <button
              type="button"
              onClick={onClose}
              aria-label="Close story"
              className="flex h-9 w-9 items-center justify-center rounded-full bg-slate-900/70 text-white transition-colors duration-200 hover:bg-red-500/80 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/70"
            >
              <X size={21} />
            </button>
          </div>
        </div>

        {/* Story image */}
        <div className="relative flex min-h-0 flex-1 items-center justify-center bg-black">
          <img
            src={currentStory.image}
            alt="Story"
            className="h-full w-full object-contain"
          />

          <button
            type="button"
            onClick={handlePrevious}
            disabled={currentIndex === 0}
            aria-label="Previous story"
            className="absolute bottom-0 left-0 top-0 z-10 w-1/3 cursor-pointer disabled:cursor-default"
          />

          <button
            type="button"
            onClick={handleNext}
            aria-label="Next story"
            className="absolute bottom-0 right-0 top-0 z-10 w-2/3 cursor-pointer"
          />

          {error && (
            <div className="absolute bottom-20 left-4 right-4 z-20 flex items-center gap-2 rounded-xl bg-red-950/90 p-3 text-sm text-white">
              <AlertCircle size={17} />
              <span>{error}</span>
            </div>
          )}

          {loading && (
            <div className="absolute bottom-20 right-4 z-20 rounded-full bg-black/50 p-2 text-white">
              <LoaderCircle size={18} className="animate-spin" />
            </div>
          )}

          {currentStory.caption && (
            <div className="pointer-events-none absolute bottom-5 left-4 right-4 z-10 rounded-xl bg-black/45 px-4 py-3 text-center text-sm font-medium text-white backdrop-blur-sm">
              {currentStory.caption}
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="flex items-center justify-between border-t border-white/10 bg-slate-950 px-4 py-3">
          {isOwnStory ? (
            <div className="flex items-center gap-2 text-sm text-white/80">
              <Eye size={17} />
              <span>{viewersCount} views</span>
            </div>
          ) : (
            <span className="text-xs text-white/50">
              {currentIndex + 1} of {stories.length}
            </span>
          )}

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handlePrevious}
              disabled={currentIndex === 0}
              aria-label="Previous story"
              className="rounded-full p-2 text-white transition hover:bg-white/10 disabled:opacity-30"
            >
              <ChevronLeft size={20} />
            </button>

            <button
              type="button"
              onClick={handleNext}
              aria-label="Next story"
              className="rounded-full p-2 text-white transition hover:bg-white/10"
            >
              <ChevronRight size={20} />
            </button>
          </div>
        </div>

        {/* Owner's viewer list */}
        {isOwnStory && viewers.length > 0 && (
          <div className="max-h-28 overflow-y-auto border-t border-white/10 bg-slate-900 px-4 py-2">
            <p className="mb-2 text-xs font-semibold text-white/70">
              Viewed by
            </p>

            <div className="flex flex-wrap gap-3">
              {viewers.map((viewer) => {
                const viewerId =
                  typeof viewer === "string" ? viewer : viewer._id;

                const viewerName =
                  typeof viewer === "string"
                    ? "Viewer"
                    : viewer.username || viewer.fullName || "Viewer";

                return (
                  <span key={viewerId} className="text-xs text-white/80">
                    {viewerName}
                  </span>
                );
              })}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

export default StoryViewer;
