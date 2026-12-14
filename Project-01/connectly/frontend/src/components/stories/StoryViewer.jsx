import { useCallback, useEffect, useRef, useState } from "react";
import {
  X,
  ChevronLeft,
  ChevronRight,
  Trash2,
  Eye,
  LoaderCircle,
  AlertCircle,
  Pause,
  Play,
  ImageOff,
  Heart,
} from "lucide-react";

import {
  getStoryById,
  viewStory,
  deleteStory,
  likeStory,
  unlikeStory,
} from "../../services/storyService";

import { getStoredUser } from "../../utils/auth";

const STORY_DURATION = 5000;
const HOLD_DELAY = 200;
const TAP_MOVE_LIMIT = 10;
const SWIPE_DISTANCE = 60;
const CLOSE_DISTANCE = 120;

function StoryViewer({ isOpen, storyGroup, onClose, onStoryDeleted }) {
  const [progress, setProgress] = useState(0);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [viewers, setViewers] = useState([]);
  const [viewersCount, setViewersCount] = useState(0);
  const [likers, setLikers] = useState([]);
  const [likesCount, setLikesCount] = useState(0);
  const [hasLiked, setHasLiked] = useState(false);
  const [liking, setLiking] = useState(false);
  const [loading, setLoading] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [error, setError] = useState("");

  // Interaction state
  const [holding, setHolding] = useState(false);
  const [manualPaused, setManualPaused] = useState(false);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [viewersOpen, setViewersOpen] = useState(false);
  const [likesOpen, setLikesOpen] = useState(false);
  const [imageLoaded, setImageLoaded] = useState(false);
  const [imageFailed, setImageFailed] = useState(false);
  const [dragY, setDragY] = useState(0);
  const [dragging, setDragging] = useState(false);

  const nextRef = useRef(null);
  const elapsedRef = useRef(0);
  const imageRef = useRef(null);

  const pointerRef = useRef({
    active: false,
    startX: 0,
    startY: 0,
    held: false,
    moved: false,
    holdTimer: null,
  });

  const currentUser = getStoredUser();
  const currentUserId = currentUser?._id || currentUser?.id;

  const stories = storyGroup?.stories || [];
  const currentStory = stories[currentIndex];
  const author = storyGroup?.author;

  const isOwnStory = String(author?._id) === String(currentUserId);

  const isPaused =
    holding ||
    manualPaused ||
    confirmOpen ||
    viewersOpen ||
    likesOpen ||
    deleting ||
    liking ||
    dragging ||
    !imageLoaded;

  const showPausedBadge = manualPaused || (holding && imageLoaded);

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
    } else {
      elapsedRef.current = 0;
      setProgress(0);
    }
  }, [currentIndex]);

  const goToIndex = (index) => {
    if (index === currentIndex) {
      elapsedRef.current = 0;
      setProgress(0);
      return;
    }

    setCurrentIndex(index);
  };

  // Reset viewer when a different story group opens.
  useEffect(() => {
    if (isOpen) {
      setCurrentIndex(0);
      setProgress(0);
      setError("");
      setViewers([]);
      setViewersCount(0);
      setLikers([]);
      setLikesCount(0);
      setHasLiked(false);
      setManualPaused(false);
      setConfirmOpen(false);
      setViewersOpen(false);
      setLikesOpen(false);
      setHolding(false);
      setDragY(0);
      setDragging(false);
    }
  }, [isOpen, author?._id]);

  // Reset per-story state when the story changes.
  useEffect(() => {
    elapsedRef.current = 0;
    setProgress(0);
    setImageLoaded(false);
    setImageFailed(false);
    setViewersOpen(false);
    setLikesOpen(false);
    setLikers([]);
    setLikesCount(0);
    setHasLiked(false);
    setLiking(false);
  }, [currentStory?._id]);

  // Handle images that finished loading before React attached onLoad.
  useEffect(() => {
    const img = imageRef.current;

    if (img && img.complete && img.naturalWidth > 0) {
      setImageLoaded(true);
    }
  }, [currentStory?._id, isOpen]);

  // Preload the next image.
  useEffect(() => {
    if (!isOpen) return;

    const nextImage = stories[currentIndex + 1]?.image;

    if (nextImage) {
      const preload = new Image();
      preload.src = nextImage;
    }
  }, [isOpen, currentIndex, stories]);

  // Record the view and retrieve story details, including reactions.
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

          setHasLiked(Boolean(response.hasLiked));
          setLikesCount(response.likesCount ?? story?.likes?.length ?? 0);

          // The backend populates the likes list for the story owner.
          if (isOwnStory) {
            setLikers(story?.likes || []);
          }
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
  }, [isOpen, currentStory?._id, isOwnStory]);

  // Like or unlike the current story.
  const handleLikeToggle = async () => {
    if (!currentStory?._id || isOwnStory || liking) return;

    try {
      setLiking(true);
      setError("");

      const response = hasLiked
        ? await unlikeStory(currentStory._id)
        : await likeStory(currentStory._id);

      if (response.success) {
        setHasLiked(response.hasLiked);
        setLikesCount(response.likesCount);
      }
    } catch (err) {
      console.error("Story Reaction Error:", err);

      setError(
        err.response?.data?.message || "Unable to update your story reaction.",
      );
    } finally {
      setLiking(false);
    }
  };

  // Keyboard navigation.
  useEffect(() => {
    if (!isOpen) return;

    const handleKeyDown = (event) => {
      if (event.key === "Escape") {
        if (confirmOpen) setConfirmOpen(false);
        else if (viewersOpen) setViewersOpen(false);
        else if (likesOpen) setLikesOpen(false);
        else onClose?.();

        return;
      }

      if (confirmOpen || likesOpen || viewersOpen) return;

      if (event.key === "ArrowRight") nextRef.current?.();
      if (event.key === "ArrowLeft") handlePrevious();

      if (event.key === " " || event.code === "Space") {
        event.preventDefault();
        setManualPaused((previous) => !previous);
      }
    };

    window.addEventListener("keydown", handleKeyDown);

    return () => {
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [isOpen, onClose, handlePrevious, confirmOpen, viewersOpen, likesOpen]);

  // Automatic story timer.
  useEffect(() => {
    if (!isOpen || !currentStory?._id || isPaused) return;

    let frameId;
    let last = performance.now();

    const tick = (now) => {
      elapsedRef.current += now - last;
      last = now;

      const percentage = Math.min(
        (elapsedRef.current / STORY_DURATION) * 100,
        100,
      );

      setProgress(percentage);

      if (elapsedRef.current >= STORY_DURATION) {
        elapsedRef.current = 0;
        nextRef.current?.();
        return;
      }

      frameId = requestAnimationFrame(tick);
    };

    frameId = requestAnimationFrame(tick);

    return () => cancelAnimationFrame(frameId);
  }, [isOpen, currentStory?._id, isPaused]);

  // Keep the latest next handler available to the timer.
  useEffect(() => {
    nextRef.current = handleNext;
  }, [handleNext]);

  // Clean up pending hold timer.
  useEffect(() => {
    const pointer = pointerRef.current;

    return () => clearTimeout(pointer.holdTimer);
  }, []);

  const handleDelete = async () => {
    try {
      setDeleting(true);
      setError("");

      await deleteStory(currentStory._id);

      setConfirmOpen(false);
      onStoryDeleted?.(currentStory._id);

      if (stories.length === 1) {
        onClose?.();
      } else if (currentIndex >= stories.length - 1) {
        setCurrentIndex((previous) => previous - 1);
      }
    } catch (err) {
      console.error("Delete Story Error:", err);

      setConfirmOpen(false);

      setError(err.response?.data?.message || "Unable to delete this story.");
    } finally {
      setDeleting(false);
    }
  };

  // Pointer gestures: tap, hold, swipe.
  const handlePointerDown = (event) => {
    const pointer = pointerRef.current;

    pointer.active = true;
    pointer.startX = event.clientX;
    pointer.startY = event.clientY;
    pointer.held = false;
    pointer.moved = false;

    event.currentTarget.setPointerCapture?.(event.pointerId);

    clearTimeout(pointer.holdTimer);

    pointer.holdTimer = setTimeout(() => {
      pointer.held = true;
      setHolding(true);
    }, HOLD_DELAY);
  };

  const handlePointerMove = (event) => {
    const pointer = pointerRef.current;

    if (!pointer.active) return;

    const dx = event.clientX - pointer.startX;
    const dy = event.clientY - pointer.startY;

    if (Math.abs(dx) > TAP_MOVE_LIMIT || Math.abs(dy) > TAP_MOVE_LIMIT) {
      pointer.moved = true;
    }

    if (dy > 0 && Math.abs(dy) > Math.abs(dx) && pointer.moved) {
      clearTimeout(pointer.holdTimer);
      setHolding(true);
      setDragging(true);
      setDragY(dy);
    }
  };

  const finishPointer = (event, cancelled = false) => {
    const pointer = pointerRef.current;

    if (!pointer.active) return;

    pointer.active = false;

    clearTimeout(pointer.holdTimer);
    setHolding(false);

    const dx = event.clientX - pointer.startX;
    const dy = event.clientY - pointer.startY;

    if (dragging) {
      setDragging(false);

      if (!cancelled && dy > CLOSE_DISTANCE) {
        setDragY(0);
        onClose?.();
      } else {
        setDragY(0);
      }

      return;
    }

    if (cancelled || pointer.held) return;

    if (Math.abs(dx) > SWIPE_DISTANCE && Math.abs(dx) > Math.abs(dy)) {
      if (dx < 0) handleNext();
      else handlePrevious();

      return;
    }

    if (!pointer.moved) {
      const rect = event.currentTarget.getBoundingClientRect();
      const x = event.clientX - rect.left;

      if (x < rect.width / 3) handlePrevious();
      else handleNext();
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

  const dragProgress = Math.min(dragY / 300, 1);

  return (
    <div
      className="fixed inset-0 z-[100] flex items-center justify-center bg-black/95 p-2 backdrop-blur-md sm:p-5"
      style={{
        opacity: 1 - dragProgress * 0.6,
        transition: dragging ? "none" : "opacity 200ms ease",
      }}
      onClick={(event) => {
        if (event.target === event.currentTarget) onClose?.();
      }}
    >
      <div
        className="relative flex h-[min(90dvh,850px)] w-full max-w-[480px] select-none flex-col overflow-hidden rounded-2xl bg-slate-950 shadow-2xl"
        style={{
          transform: `translateY(${dragY}px) scale(${1 - dragProgress * 0.08})`,
          transition: dragging ? "none" : "transform 250ms ease",
        }}
      >
        {/* Progress indicators */}
        <div className="absolute left-3 right-3 top-1 z-30 flex gap-1.5">
          {stories.map((story, index) => (
            <button
              key={story._id}
              type="button"
              onClick={() => goToIndex(index)}
              aria-label={`Go to story ${index + 1}`}
              className="group flex h-4 flex-1 items-center focus-visible:outline-none"
            >
              <div className="h-1 w-full overflow-hidden rounded-full bg-white/30 transition-all group-hover:h-1.5 group-focus-visible:ring-2 group-focus-visible:ring-white/70">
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
            </button>
          ))}
        </div>

        {/* Header */}
        <div className="pointer-events-none absolute left-0 right-0 top-6 z-30 flex items-center justify-between p-4">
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

          <div className="pointer-events-auto flex items-center gap-2">
            <button
              type="button"
              onClick={() => setManualPaused((previous) => !previous)}
              aria-label={manualPaused ? "Play story" : "Pause story"}
              aria-pressed={manualPaused}
              className="flex h-9 w-9 items-center justify-center rounded-full bg-black/40 text-white transition hover:bg-white/20 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/70"
            >
              {manualPaused ? <Play size={17} /> : <Pause size={17} />}
            </button>

            {isOwnStory && (
              <button
                type="button"
                onClick={() => setConfirmOpen(true)}
                disabled={deleting}
                aria-label="Delete story"
                className="flex h-9 w-9 items-center justify-center rounded-full bg-black/40 text-white transition hover:bg-red-600 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/70 disabled:opacity-50"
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
          {!imageFailed && (
            <img
              key={currentStory._id}
              ref={imageRef}
              src={currentStory.image}
              alt="Story"
              draggable={false}
              onLoad={() => setImageLoaded(true)}
              onError={() => {
                setImageFailed(true);
                setImageLoaded(true);
              }}
              className={`h-full w-full object-contain transition-opacity duration-300 ${
                imageLoaded ? "opacity-100" : "opacity-0"
              }`}
            />
          )}

          {!imageLoaded && !imageFailed && (
            <div className="absolute inset-0 flex items-center justify-center bg-slate-900">
              <LoaderCircle size={32} className="animate-spin text-white/60" />
            </div>
          )}

          {imageFailed && (
            <div className="flex flex-col items-center gap-2 text-white/60">
              <ImageOff size={36} />
              <span className="text-sm">This image could not be loaded.</span>
            </div>
          )}

          {/* Gesture layer */}
          <div
            role="presentation"
            onPointerDown={handlePointerDown}
            onPointerMove={handlePointerMove}
            onPointerUp={(event) => finishPointer(event)}
            onPointerCancel={(event) => finishPointer(event, true)}
            onContextMenu={(event) => event.preventDefault()}
            className="absolute inset-0 z-10 cursor-pointer touch-none"
          />

          {/* Paused indicator */}
          <div
            className={`pointer-events-none absolute left-1/2 top-1/2 z-20 flex h-16 w-16 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full bg-black/50 text-white backdrop-blur-sm transition-all duration-200 ${
              showPausedBadge ? "scale-100 opacity-100" : "scale-75 opacity-0"
            }`}
          >
            <Pause size={26} />
          </div>

          {error && (
            <div className="absolute bottom-20 left-4 right-4 z-20 flex items-center gap-2 rounded-xl bg-red-950/90 p-3 text-sm text-white">
              <AlertCircle size={17} className="shrink-0" />
              <span className="flex-1">{error}</span>

              <button
                type="button"
                onClick={() => setError("")}
                aria-label="Dismiss error"
                className="rounded-full p-1 transition hover:bg-white/10"
              >
                <X size={15} />
              </button>
            </div>
          )}

          {loading && (
            <div className="pointer-events-none absolute bottom-20 right-4 z-20 rounded-full bg-black/50 p-2 text-white">
              <LoaderCircle size={18} className="animate-spin" />
            </div>
          )}

          {currentStory.caption && (
            <div
              className={`pointer-events-none absolute bottom-5 left-4 right-4 z-10 rounded-xl bg-black/45 px-4 py-3 text-center text-sm font-medium text-white backdrop-blur-sm transition-opacity duration-200 ${
                holding && imageLoaded ? "opacity-0" : "opacity-100"
              }`}
            >
              {currentStory.caption}
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="flex items-center justify-between gap-2 border-t border-white/10 bg-slate-950 px-3 py-3 sm:px-4">
          <div className="flex min-w-0 flex-1 items-center gap-2">
            {isOwnStory ? (
              <button
                type="button"
                onClick={() => {
                  setViewersOpen((previous) => !previous);
                  setLikesOpen(false);
                }}
                disabled={viewers.length === 0}
                aria-expanded={viewersOpen}
                aria-label="Show who viewed this story"
                className="flex items-center gap-1.5 rounded-full px-2 py-2 text-xs text-white/80 transition hover:bg-white/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/70 disabled:cursor-default disabled:opacity-40"
              >
                <Eye size={17} />
                <span>{viewersCount} views</span>
              </button>
            ) : (
              <span className="px-2 text-xs text-white/50">
                {currentIndex + 1} of {stories.length}
              </span>
            )}

            {/* Like reaction */}
            <button
              type="button"
              onClick={
                isOwnStory
                  ? () => {
                      setLikesOpen((previous) => !previous);
                      setViewersOpen(false);
                    }
                  : handleLikeToggle
              }
              disabled={!isOwnStory && (liking || loading)}
              aria-label={
                isOwnStory
                  ? `Show ${likesCount} story likes`
                  : hasLiked
                    ? "Unlike story"
                    : "Like story"
              }
              aria-pressed={!isOwnStory ? hasLiked : likesOpen}
              className={`group flex shrink-0 items-center gap-1.5 rounded-full px-3 py-2 text-xs font-semibold transition-all duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-400 disabled:cursor-wait disabled:opacity-60 ${
                hasLiked
                  ? "bg-rose-500/15 text-rose-400 hover:bg-rose-500/25 hover:text-rose-300"
                  : "bg-white/5 text-white/80 hover:bg-rose-500/15 hover:text-rose-400"
              }`}
            >
              {liking ? (
                <LoaderCircle size={19} className="animate-spin" />
              ) : (
                <Heart
                  size={19}
                  className={`transition-all duration-200 ${
                    hasLiked
                      ? "scale-110 fill-rose-500 text-rose-500"
                      : "fill-transparent group-hover:scale-110 group-hover:fill-rose-500/20"
                  }`}
                />
              )}

              <span>{likesCount}</span>
            </button>
          </div>

          {/* Story navigation */}
          <div className="flex shrink-0 items-center gap-1">
            <button
              type="button"
              onClick={handlePrevious}
              disabled={currentIndex === 0}
              aria-label="Previous story"
              className="flex h-9 w-9 items-center justify-center rounded-full text-white transition hover:bg-white/10 active:scale-90 disabled:opacity-30"
            >
              <ChevronLeft size={20} />
            </button>

            <button
              type="button"
              onClick={handleNext}
              aria-label="Next story"
              className="flex h-9 w-9 items-center justify-center rounded-full text-white transition hover:bg-white/10 active:scale-90"
            >
              <ChevronRight size={20} />
            </button>
          </div>
        </div>

        {/* Owner's viewer list */}
        {isOwnStory && viewers.length > 0 && (
          <div
            className={`overflow-hidden bg-slate-900 transition-all duration-300 ${
              viewersOpen
                ? "max-h-28 border-t border-white/10 opacity-100"
                : "max-h-0 opacity-0"
            }`}
          >
            <div className="max-h-28 overflow-y-auto px-4 py-2">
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
                    <span
                      key={viewerId}
                      className="flex items-center gap-1.5 text-xs text-white/80"
                    >
                      <span className="flex h-5 w-5 items-center justify-center rounded-full bg-white/15 text-[10px] font-bold uppercase">
                        {viewerName.charAt(0)}
                      </span>
                      {viewerName}
                    </span>
                  );
                })}
              </div>
            </div>
          </div>
        )}

        {/* Owner's story likes list */}
        {isOwnStory && likers.length > 0 && (
          <div
            className={`overflow-hidden bg-slate-900 transition-all duration-300 ${
              likesOpen
                ? "max-h-36 border-t border-white/10 opacity-100"
                : "max-h-0 opacity-0"
            }`}
          >
            <div className="max-h-36 overflow-y-auto px-4 py-3">
              <p className="mb-3 flex items-center gap-2 text-xs font-semibold text-white/80">
                <Heart size={14} className="fill-rose-500 text-rose-500" />
                Liked by
              </p>

              <div className="flex flex-wrap gap-x-4 gap-y-3">
                {likers.map((liker) => {
                  const likerId = typeof liker === "string" ? liker : liker._id;

                  const likerName =
                    typeof liker === "string"
                      ? "User"
                      : liker.username || liker.fullName || "User";

                  const likerAvatar =
                    typeof liker === "string" ? null : liker.avatar;

                  return (
                    <span
                      key={likerId}
                      className="flex items-center gap-2 text-xs text-white/80"
                    >
                      {likerAvatar ? (
                        <img
                          src={likerAvatar}
                          alt={likerName}
                          className="h-7 w-7 rounded-full object-cover"
                        />
                      ) : (
                        <span className="flex h-7 w-7 items-center justify-center rounded-full bg-rose-500/20 font-bold uppercase text-rose-300">
                          {likerName.charAt(0)}
                        </span>
                      )}

                      {likerName}
                    </span>
                  );
                })}
              </div>
            </div>
          </div>
        )}

        {/* In-app delete confirmation */}
        <div
          className={`absolute inset-0 z-40 flex items-center justify-center bg-black/70 p-6 backdrop-blur-sm transition-opacity duration-200 ${
            confirmOpen ? "opacity-100" : "pointer-events-none opacity-0"
          }`}
          onClick={() => !deleting && setConfirmOpen(false)}
        >
          <div
            role="alertdialog"
            aria-modal="true"
            aria-label="Delete story"
            onClick={(event) => event.stopPropagation()}
            className={`w-full max-w-xs rounded-2xl bg-slate-900 p-5 text-center shadow-2xl transition-transform duration-200 ${
              confirmOpen ? "scale-100" : "scale-90"
            }`}
          >
            <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-full bg-red-500/15 text-red-400">
              <Trash2 size={22} />
            </div>

            <p className="text-sm font-bold text-white">Delete this story?</p>

            <p className="mt-1 text-xs text-white/60">This can't be undone.</p>

            <div className="mt-5 flex gap-2">
              <button
                type="button"
                onClick={() => setConfirmOpen(false)}
                disabled={deleting}
                className="flex-1 rounded-full bg-white/10 px-4 py-2 text-sm font-medium text-white transition hover:bg-white/20 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/70 disabled:opacity-50"
              >
                Cancel
              </button>

              <button
                type="button"
                onClick={handleDelete}
                disabled={deleting}
                className="flex flex-1 items-center justify-center gap-2 rounded-full bg-red-600 px-4 py-2 text-sm font-medium text-white transition hover:bg-red-500 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/70 disabled:opacity-60"
              >
                {deleting && (
                  <LoaderCircle size={15} className="animate-spin" />
                )}
                Delete
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export default StoryViewer;
