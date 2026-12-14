import { useCallback, useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  Bell,
  Heart,
  UserPlus,
  MessageCircle,
  CheckCheck,
  LoaderCircle,
  AlertCircle,
  ChevronLeft,
  ChevronRight,
  Inbox,
  X,
  ExternalLink,
} from "lucide-react";

import {
  getNotifications,
  markNotificationAsRead,
  markAllNotificationsAsRead,
} from "../../services/notificationService";

function NotificationsModal({ onClose, onUnreadCountChange }) {
  const navigate = useNavigate();

  const [notifications, setNotifications] = useState([]);
  const [pagination, setPagination] = useState(null);
  const [currentPage, setCurrentPage] = useState(1);
  const [isLoading, setIsLoading] = useState(true);
  const [loadingId, setLoadingId] = useState(null);
  const [isMarkingAll, setIsMarkingAll] = useState(false);
  const [error, setError] = useState("");

  const fetchNotifications = useCallback(async (page = 1) => {
    try {
      setIsLoading(true);
      setError("");

      const response = await getNotifications(page, 10);

      setNotifications(response.notifications || []);
      setPagination(response.pagination || null);
    } catch (err) {
      setError(
        err.response?.data?.message ||
          err.message ||
          "Unable to load notifications.",
      );
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    const handleNewNotification = (event) => {
      const notification = event.detail;

      if (!notification?._id) return;

      setNotifications((previous) => {
        const alreadyExists = previous.some(
          (item) => item._id === notification._id,
        );

        if (alreadyExists) return previous;

        return [notification, ...previous];
      });

      if (!notification.isRead) {
        onUnreadCountChange?.();
      }
    };

    window.addEventListener(
      "connectly:notification:new",
      handleNewNotification,
    );

    return () => {
      window.removeEventListener(
        "connectly:notification:new",
        handleNewNotification,
      );
    };
  }, [onUnreadCountChange]);

  useEffect(() => {
    fetchNotifications(currentPage);
  }, [currentPage, fetchNotifications]);

  const unreadCount = notifications.filter(
    (notification) => !notification.isRead,
  ).length;

  const notifyCountChange = () => {
    onUnreadCountChange?.();
  };

  const handleMarkAsRead = async (id) => {
    try {
      setLoadingId(id);
      setError("");

      await markNotificationAsRead(id);

      setNotifications((previous) =>
        previous.map((item) =>
          item._id === id ? { ...item, isRead: true } : item,
        ),
      );

      notifyCountChange();
      return true;
    } catch (err) {
      setError(
        err.response?.data?.message ||
          err.message ||
          "Unable to update notification.",
      );
      return false;
    } finally {
      setLoadingId(null);
    }
  };

  const handleMarkAllAsRead = async () => {
    try {
      setIsMarkingAll(true);
      setError("");

      await markAllNotificationsAsRead();

      setNotifications((previous) =>
        previous.map((item) => ({ ...item, isRead: true })),
      );

      notifyCountChange();
    } catch (err) {
      setError(
        err.response?.data?.message ||
          err.message ||
          "Unable to mark notifications as read.",
      );
    } finally {
      setIsMarkingAll(false);
    }
  };

  const handleNotificationClick = async (notification) => {
    if (!notification.isRead) {
      const updated = await handleMarkAsRead(notification._id);
      if (!updated) return;
    }

    onClose();

    if (notification.type === "follow") {
      navigate(`/profile/${notification.sender._id}`);
    } else if (notification.type === "story_like") {
      if (!notification.story?._id) return;

      navigate("/feed", {
        state: {
          openStoryId: notification.story._id,
        },
      });
    } else if (notification.post) {
      navigate(`/posts/${notification.post._id}`);
    }

    if (notification.post?._id) {
      navigate(`/posts/${notification.post._id}`);
    }
  };

  const getDetails = (type) => {
    switch (type) {
      case "follow":
        return {
          Icon: UserPlus,
          label: "New follower",
          message: "started following you",
          color:
            "bg-blue-50 text-blue-600 dark:bg-blue-500/10 dark:text-blue-400",
        };
      case "like":
        return {
          Icon: Heart,
          label: "Post liked",
          message: "liked your post",
          color:
            "bg-rose-50 text-rose-600 dark:bg-rose-500/10 dark:text-rose-400",
        };
      case "comment":
        return {
          Icon: MessageCircle,
          label: "New comment",
          message: "commented on your post",
          color:
            "bg-violet-50 text-violet-600 dark:bg-violet-500/10 dark:text-violet-400",
        };
      default:
        return {
          Icon: Bell,
          label: "Activity",
          message: "interacted with you",
          color:
            "bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300",
        };
    }
  };

  const formatTime = (date) => {
    if (!date) return "";

    const value = new Date(date);
    if (Number.isNaN(value.getTime())) return "";

    const diff = Math.max(0, Date.now() - value.getTime());
    const minutes = Math.floor(diff / 60000);
    const hours = Math.floor(diff / 3600000);
    const days = Math.floor(diff / 86400000);

    if (minutes < 1) return "Just now";
    if (minutes < 60) return `${minutes}m ago`;
    if (hours < 24) return `${hours}h ago`;
    if (days < 7) return `${days}d ago`;

    return value.toLocaleDateString(undefined, {
      month: "short",
      day: "numeric",
    });
  };

  const handleKeyDown = (event) => {
    if (event.key === "Escape") onClose();
  };

  return (
    <div
      className="fixed inset-0 z-[100] flex items-center justify-center bg-slate-950/50 p-3 backdrop-blur-md sm:p-6"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
      onKeyDown={handleKeyDown}
    >
      <section
        role="dialog"
        aria-modal="true"
        aria-labelledby="notifications-modal-title"
        className="flex max-h-[min(760px,90vh)] w-full max-w-2xl flex-col overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-2xl shadow-slate-950/20 dark:border-slate-700 dark:bg-slate-900 dark:shadow-black/40"
      >
        {/* Modal header */}
        <header className="flex items-center justify-between border-b border-slate-100 bg-white px-5 py-4 dark:border-slate-800 dark:bg-slate-900 sm:px-6">
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-blue-50 text-blue-600 dark:bg-blue-500/10 dark:text-blue-400">
              <Bell size={21} />
            </div>

            <div>
              <h2
                id="notifications-modal-title"
                className="text-lg font-extrabold text-slate-900 dark:text-white"
              >
                Notifications
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Stay updated with your community
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close notifications"
            className="flex h-10 w-10 items-center justify-center rounded-xl text-slate-500 transition hover:bg-slate-100 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-white"
          >
            <X size={21} />
          </button>
        </header>

        {/* Summary bar */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 bg-slate-50/80 px-5 py-3 dark:border-slate-800 dark:bg-slate-950/40 sm:px-6">
          <div>
            <p className="text-sm font-bold text-slate-800 dark:text-slate-200">
              Recent activity
            </p>
            <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
              {pagination?.totalNotifications ?? 0} total · {unreadCount} unread
              on this page
            </p>
          </div>

          <button
            type="button"
            onClick={handleMarkAllAsRead}
            disabled={isMarkingAll || unreadCount === 0}
            className="inline-flex items-center gap-2 rounded-xl px-3 py-2 text-xs font-bold text-blue-600 transition hover:bg-blue-50 disabled:cursor-not-allowed disabled:opacity-40 dark:text-blue-400 dark:hover:bg-blue-500/10"
          >
            {isMarkingAll ? (
              <LoaderCircle size={15} className="animate-spin" />
            ) : (
              <CheckCheck size={15} />
            )}
            Mark all as read
          </button>
        </div>

        {/* Error */}
        {error && (
          <div className="mx-5 mt-3 flex items-center gap-2 rounded-xl border border-red-200 bg-red-50 p-3 text-xs text-red-700 dark:border-red-500/20 dark:bg-red-500/10 dark:text-red-400 sm:mx-6">
            <AlertCircle size={16} className="shrink-0" />
            <span className="flex-1">{error}</span>
            <button
              type="button"
              onClick={() => fetchNotifications(currentPage)}
              className="font-bold underline"
            >
              Retry
            </button>
          </div>
        )}

        {/* Notification list */}
        <div className="min-h-0 flex-1 overflow-y-auto">
          {isLoading ? (
            <div className="flex flex-col items-center justify-center py-20">
              <LoaderCircle
                size={32}
                className="animate-spin text-blue-600 dark:text-blue-400"
              />
              <p className="mt-3 text-sm text-slate-500 dark:text-slate-400">
                Loading notifications...
              </p>
            </div>
          ) : notifications.length === 0 ? (
            <div className="flex flex-col items-center justify-center px-6 py-20 text-center">
              <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-slate-100 text-slate-400 dark:bg-slate-800 dark:text-slate-500">
                <Inbox size={30} />
              </div>
              <h3 className="mt-4 text-lg font-bold text-slate-900 dark:text-white">
                You're all caught up!
              </h3>
              <p className="mt-2 max-w-xs text-sm leading-6 text-slate-500 dark:text-slate-400">
                New followers, likes, and comments will appear here.
              </p>
            </div>
          ) : (
            <div className="divide-y divide-slate-100 dark:divide-slate-800">
              {notifications.map((notification) => {
                const details = getDetails(notification.type);
                const Icon = details.Icon;
                const sender = notification.sender;
                const isBusy = loadingId === notification._id;

                return (
                  <article
                    key={notification._id}
                    className={`relative flex gap-3 px-5 py-4 transition-colors sm:px-6 ${
                      notification.isRead
                        ? "bg-white hover:bg-slate-50 dark:bg-slate-900 dark:hover:bg-slate-800/60"
                        : "bg-blue-50/70 hover:bg-blue-50 dark:bg-blue-500/[0.06] dark:hover:bg-blue-500/10"
                    }`}
                  >
                    {!notification.isRead && (
                      <span className="absolute bottom-0 left-0 top-0 w-1 bg-blue-600 dark:bg-blue-400" />
                    )}

                    <button
                      type="button"
                      onClick={() => {
                        if (sender?._id) {
                          onClose();
                          navigate(`/profile/${sender._id}`);
                        }
                      }}
                      aria-label="View sender profile"
                      className="h-11 w-11 shrink-0 overflow-hidden rounded-xl bg-slate-100 ring-1 ring-slate-200 dark:bg-slate-800 dark:ring-slate-700"
                    >
                      {sender?.avatar ? (
                        <img
                          src={sender.avatar}
                          alt={sender.fullName || sender.username || "User"}
                          className="h-full w-full object-cover"
                        />
                      ) : (
                        <span className="flex h-full w-full items-center justify-center font-bold text-blue-600 dark:text-blue-400">
                          {(sender?.fullName || sender?.username || "U")
                            .charAt(0)
                            .toUpperCase()}
                        </span>
                      )}
                    </button>

                    <div className="min-w-0 flex-1">
                      <button
                        type="button"
                        onClick={() => handleNotificationClick(notification)}
                        className="block w-full text-left"
                      >
                        <p className="text-sm leading-6 text-slate-600 dark:text-slate-300">
                          <span className="font-bold text-slate-900 dark:text-white">
                            {sender?.fullName ||
                              sender?.username ||
                              "A Connectly user"}
                          </span>{" "}
                          {details.message}
                        </p>

                        {notification.post?.content && (
                          <p className="mt-1 line-clamp-2 text-xs leading-5 text-slate-500 dark:text-slate-400">
                            "{notification.post.content}"
                          </p>
                        )}

                        <p className="mt-1.5 text-[11px] font-medium text-slate-400 dark:text-slate-500">
                          {formatTime(notification.createdAt)}
                        </p>
                      </button>

                      <div className="mt-2 flex flex-wrap items-center gap-2">
                        <span
                          className={`inline-flex items-center gap-1 rounded-lg px-2 py-1 text-[10px] font-bold ${details.color}`}
                        >
                          <Icon size={12} />
                          {details.label}
                        </span>

                        {!notification.isRead && (
                          <button
                            type="button"
                            onClick={() => handleMarkAsRead(notification._id)}
                            disabled={isBusy}
                            className="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-[10px] font-bold text-blue-600 transition hover:bg-blue-100 disabled:opacity-50 dark:text-blue-400 dark:hover:bg-blue-500/10"
                          >
                            {isBusy ? (
                              <LoaderCircle
                                size={12}
                                className="animate-spin"
                              />
                            ) : (
                              <CheckCheck size={12} />
                            )}
                            Mark read
                          </button>
                        )}

                        {notification.type === "follow" && sender?._id && (
                          <button
                            type="button"
                            onClick={() => {
                              onClose();
                              navigate(`/profile/${sender._id}`);
                            }}
                            className="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-[10px] font-bold text-slate-500 hover:bg-slate-100 dark:text-slate-400 dark:hover:bg-slate-800"
                          >
                            Profile
                            <ExternalLink size={11} />
                          </button>
                        )}
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </div>

        {/* Footer pagination */}
        {!isLoading && pagination?.totalPages > 1 && (
          <footer className="flex items-center justify-between border-t border-slate-100 bg-white px-5 py-3 dark:border-slate-800 dark:bg-slate-900 sm:px-6">
            <button
              type="button"
              onClick={() => setCurrentPage((page) => Math.max(1, page - 1))}
              disabled={currentPage === 1}
              className="inline-flex items-center gap-1 rounded-lg px-2 py-2 text-xs font-bold text-slate-600 hover:bg-slate-100 disabled:opacity-40 dark:text-slate-300 dark:hover:bg-slate-800"
            >
              <ChevronLeft size={16} />
              Previous
            </button>

            <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">
              Page {pagination.currentPage} of {pagination.totalPages}
            </span>

            <button
              type="button"
              onClick={() =>
                setCurrentPage((page) =>
                  Math.min(pagination.totalPages, page + 1),
                )
              }
              disabled={!pagination.hasNextPage}
              className="inline-flex items-center gap-1 rounded-lg px-2 py-2 text-xs font-bold text-slate-600 hover:bg-slate-100 disabled:opacity-40 dark:text-slate-300 dark:hover:bg-slate-800"
            >
              Next
              <ChevronRight size={16} />
            </button>
          </footer>
        )}
      </section>
    </div>
  );
}

export default NotificationsModal;
