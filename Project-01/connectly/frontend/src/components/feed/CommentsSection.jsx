import { useEffect, useState } from "react";
import {
  Send,
  Pencil,
  Trash2,
  X,
  Check,
  UserRound,
  LoaderCircle,
} from "lucide-react";

import { useAuth } from "../../context/AuthContext";

import {
  getCommentsByPost,
  createComment,
  updateComment,
  deleteComment,
} from "../../services/commentService";

function CommentsSection({ postId, isOpen, onCommentsCountChange }) {
  const { user } = useAuth();

  const [comments, setComments] = useState([]);
  const [content, setContent] = useState("");
  const [loading, setLoading] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [editingCommentId, setEditingCommentId] = useState(null);
  const [editingContent, setEditingContent] = useState("");
  const [processingCommentId, setProcessingCommentId] = useState(null);

  // Fetch comments when the section is opened.
  useEffect(() => {
    if (!isOpen) return;

    let isMounted = true;

    const fetchComments = async () => {
      setLoading(true);
      setError("");

      try {
        const response = await getCommentsByPost(postId);

        if (!isMounted) return;

        const fetchedComments = response.comments || [];

        setComments(fetchedComments);
        onCommentsCountChange?.(fetchedComments.length);
      } catch (err) {
        if (isMounted) {
          setError(err.message || "Unable to load comments.");
        }
      } finally {
        if (isMounted) {
          setLoading(false);
        }
      }
    };

    fetchComments();

    return () => {
      isMounted = false;
    };
  }, [postId, isOpen, onCommentsCountChange]);

  // Add a new comment.
  const handleSubmit = async (event) => {
    event.preventDefault();

    const trimmedContent = content.trim();

    if (!trimmedContent || submitting) return;

    setSubmitting(true);
    setError("");

    try {
      const response = await createComment(postId, trimmedContent);

      if (response.comment) {
        setComments((current) => [response.comment, ...current]);

        onCommentsCountChange?.(comments.length + 1);
      }

      setContent("");
    } catch (err) {
      setError(err.message || "Unable to add comment.");
    } finally {
      setSubmitting(false);
    }
  };

  // Save an edited comment.
  const handleUpdate = async (commentId) => {
    const trimmedContent = editingContent.trim();

    if (!trimmedContent || processingCommentId) return;

    setProcessingCommentId(commentId);
    setError("");

    try {
      const response = await updateComment(commentId, trimmedContent);

      setComments((current) =>
        current.map((comment) =>
          comment._id === commentId ? response.comment : comment,
        ),
      );

      setEditingCommentId(null);
      setEditingContent("");
    } catch (err) {
      setError(err.message || "Unable to update comment.");
    } finally {
      setProcessingCommentId(null);
    }
  };

  // Delete a comment.
  const handleDelete = async (commentId) => {
    const confirmed = window.confirm(
      "Are you sure you want to delete this comment?",
    );

    if (!confirmed || processingCommentId) return;

    setProcessingCommentId(commentId);
    setError("");

    try {
      await deleteComment(commentId);

      setComments((current) => {
        const updatedComments = current.filter(
          (comment) => comment._id !== commentId,
        );

        onCommentsCountChange?.(updatedComments.length);

        return updatedComments;
      });

      if (editingCommentId === commentId) {
        setEditingCommentId(null);
        setEditingContent("");
      }
    } catch (err) {
      setError(err.message || "Unable to delete comment.");
    } finally {
      setProcessingCommentId(null);
    }
  };

  const startEditing = (comment) => {
    setEditingCommentId(comment._id);
    setEditingContent(comment.content);
    setError("");
  };

  if (!isOpen) return null;

  return (
    <section className="border-t border-slate-100 bg-slate-50/70 px-4 py-4 dark:border-slate-800 dark:bg-slate-950/40 sm:px-5">
      {/* Add Comment */}
      <form onSubmit={handleSubmit} className="mb-5 flex items-start gap-3">
        {user?.avatar ? (
          <img
            src={user.avatar}
            alt="Your avatar"
            className="h-9 w-9 shrink-0 rounded-full object-cover"
          />
        ) : (
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-blue-100 text-blue-600 dark:bg-blue-500/10 dark:text-blue-400">
            <UserRound size={18} />
          </div>
        )}

        <div className="min-w-0 flex-1">
          <textarea
            value={content}
            onChange={(event) => setContent(event.target.value)}
            placeholder="Write a comment..."
            maxLength={1000}
            rows={2}
            className="w-full resize-none rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm text-slate-800 outline-none transition placeholder:text-slate-400 focus:border-blue-500 focus:ring-2 focus:ring-blue-500/10 dark:border-slate-700 dark:bg-slate-900 dark:text-white"
          />

          <div className="mt-2 flex items-center justify-between">
            <span className="text-xs text-slate-400">
              {content.length}/1000
            </span>

            <button
              type="submit"
              disabled={!content.trim() || submitting}
              className="inline-flex items-center gap-2 rounded-lg bg-blue-600 px-4 py-2 text-xs font-semibold text-white transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {submitting ? (
                <LoaderCircle size={15} className="animate-spin" />
              ) : (
                <Send size={14} />
              )}
              Comment
            </button>
          </div>
        </div>
      </form>

      {/* Error Message */}
      {error && (
        <p className="mb-4 rounded-lg bg-red-50 px-3 py-2 text-xs text-red-600 dark:bg-red-500/10 dark:text-red-400">
          {error}
        </p>
      )}

      {/* Comments List */}
      <div className="space-y-4">
        {loading ? (
          <div className="flex items-center justify-center gap-2 py-6 text-sm text-slate-500">
            <LoaderCircle size={18} className="animate-spin" />
            Loading comments...
          </div>
        ) : comments.length === 0 ? (
          <p className="py-5 text-center text-sm text-slate-500 dark:text-slate-400">
            No comments yet. Be the first to comment!
          </p>
        ) : (
          comments.map((comment) => {
            const author = comment.author || {};
            const isOwner = String(author._id) === String(user?._id);

            const isEditing = editingCommentId === comment._id;

            const isProcessing = processingCommentId === comment._id;

            return (
              <div key={comment._id} className="flex gap-3">
                {author.avatar ? (
                  <img
                    src={author.avatar}
                    alt={author.fullName || "User"}
                    className="h-9 w-9 shrink-0 rounded-full object-cover"
                  />
                ) : (
                  <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-slate-200 text-slate-600 dark:bg-slate-800 dark:text-slate-300">
                    <UserRound size={17} />
                  </div>
                )}

                <div className="min-w-0 flex-1 rounded-xl bg-white px-3 py-3 dark:bg-slate-900">
                  <div className="mb-1 flex flex-wrap items-center justify-between gap-2">
                    <div className="min-w-0">
                      <p className="truncate text-xs font-semibold text-slate-900 dark:text-white">
                        {author.fullName || "Connectly User"}
                      </p>

                      <p className="text-[11px] text-slate-400">
                        @{author.username || "connectly_user"} ·{" "}
                        {comment.createdAt
                          ? new Date(comment.createdAt).toLocaleDateString(
                              "en-US",
                              {
                                month: "short",
                                day: "numeric",
                              },
                            )
                          : "Recently"}
                      </p>
                    </div>

                    {isOwner && !isEditing && (
                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => startEditing(comment)}
                          disabled={Boolean(processingCommentId)}
                          aria-label="Edit comment"
                          className="rounded-lg p-1.5 text-slate-400 transition hover:bg-blue-50 hover:text-blue-600 dark:hover:bg-blue-500/10"
                        >
                          <Pencil size={14} />
                        </button>

                        <button
                          type="button"
                          onClick={() => handleDelete(comment._id)}
                          disabled={Boolean(processingCommentId)}
                          aria-label="Delete comment"
                          className="rounded-lg p-1.5 text-slate-400 transition hover:bg-red-50 hover:text-red-600 dark:hover:bg-red-500/10"
                        >
                          <Trash2 size={14} />
                        </button>
                      </div>
                    )}
                  </div>

                  {isEditing ? (
                    <div className="mt-2">
                      <textarea
                        value={editingContent}
                        onChange={(event) =>
                          setEditingContent(event.target.value)
                        }
                        maxLength={1000}
                        rows={2}
                        className="w-full resize-none rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-800 outline-none focus:border-blue-500 dark:border-slate-700 dark:bg-slate-950 dark:text-white"
                      />

                      <div className="mt-2 flex justify-end gap-2">
                        <button
                          type="button"
                          onClick={() => {
                            setEditingCommentId(null);
                            setEditingContent("");
                          }}
                          className="rounded-lg p-2 text-slate-500 transition hover:bg-slate-100 dark:hover:bg-slate-800"
                        >
                          <X size={16} />
                        </button>

                        <button
                          type="button"
                          onClick={() => handleUpdate(comment._id)}
                          disabled={!editingContent.trim() || isProcessing}
                          className="rounded-lg bg-blue-600 p-2 text-white transition hover:bg-blue-700 disabled:opacity-50"
                        >
                          {isProcessing ? (
                            <LoaderCircle size={16} className="animate-spin" />
                          ) : (
                            <Check size={16} />
                          )}
                        </button>
                      </div>
                    </div>
                  ) : (
                    <p className="whitespace-pre-wrap break-words text-sm leading-6 text-slate-700 dark:text-slate-300">
                      {comment.content}
                    </p>
                  )}
                </div>
              </div>
            );
          })
        )}
      </div>
    </section>
  );
}

export default CommentsSection;
