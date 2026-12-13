import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { io } from "socket.io-client";
import EmojiPicker from "emoji-picker-react";

import {
  MessageCircle,
  Search,
  Users,
  LoaderCircle,
  AlertCircle,
  RefreshCw,
  MessageSquare,
  Plus,
  ArrowLeft,
  Send,
  Smile,
  Paperclip,
  X,
  FileText,
  Download,
  MoreVertical,
  Pencil,
  Trash2,
  Check,
} from "lucide-react";

import { useAuth } from "../../context/AuthContext";
import { getToken } from "../../utils/auth";

import {
  getConversations,
  createOrGetConversation,
  getMessages,
  sendMessage,
  markMessagesAsRead,
  editMessage,
  deleteMessageForMe,
  deleteMessageForEveryone,
} from "../../services/messageService";

import { getFollowers, getFollowing } from "../../services/followService";

const SOCKET_URL = "http://127.0.0.1:5001";

const MAX_FILES = 5;
const MAX_FILE_SIZE = 5 * 1024 * 1024;

const ALLOWED_FILE_TYPES = [
  "image/jpeg",
  "image/png",
  "image/webp",
  "application/pdf",
  "application/msword",
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  "text/plain",
];

function getInitials(name = "Connectly User") {
  return name
    .trim()
    .split(/\s+/)
    .map((word) => word[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();
}

function getId(value) {
  if (!value) return "";

  return typeof value === "object"
    ? value._id?.toString() || ""
    : value.toString();
}

function getResponseMessage(response) {
  return response?.message || response?.data || response;
}

function formatMessageTime(date) {
  if (!date) return "";

  const messageDate = new Date(date);
  if (Number.isNaN(messageDate.getTime())) return "";

  return messageDate.toLocaleTimeString([], {
    hour: "2-digit",
    minute: "2-digit",
  });
}

function formatConversationTime(date) {
  if (!date) return "";

  const messageDate = new Date(date);
  if (Number.isNaN(messageDate.getTime())) return "";

  const now = new Date();

  if (messageDate.toDateString() === now.toDateString()) {
    return formatMessageTime(date);
  }

  return messageDate.toLocaleDateString([], {
    day: "numeric",
    month: "short",
  });
}

function formatFileSize(bytes = 0) {
  if (bytes < 1024) return `${bytes} B`;

  if (bytes < 1024 * 1024) {
    return `${(bytes / 1024).toFixed(1)} KB`;
  }

  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

function UserAvatar({ user, size = "h-12 w-12" }) {
  const displayName = user?.fullName || user?.username || "Connectly User";

  return user?.avatar ? (
    <img
      src={user.avatar}
      alt={displayName}
      className={`${size} shrink-0 rounded-full object-cover`}
    />
  ) : (
    <div
      className={`${size} flex shrink-0 items-center justify-center rounded-full bg-blue-100 text-sm font-bold text-blue-600 dark:bg-blue-500/15 dark:text-blue-400`}
    >
      {getInitials(displayName)}
    </div>
  );
}

function MessageAttachments({ attachments = [], isOwnMessage }) {
  if (!attachments.length) return null;

  return (
    <div className="mb-2 space-y-2">
      {attachments.map((attachment, index) => {
        const isImage =
          attachment.type === "image" ||
          attachment.mimeType?.startsWith("image/");

        if (isImage) {
          return (
            <a
              key={`${attachment.publicId || attachment.url}-${index}`}
              href={attachment.url}
              target="_blank"
              rel="noopener noreferrer"
              className="block max-w-full overflow-hidden rounded-xl"
            >
              <img
                src={attachment.url}
                alt={attachment.originalName || "Shared image"}
                loading="lazy"
                className="max-h-72 w-full max-w-[280px] rounded-xl object-cover transition hover:opacity-90"
              />
            </a>
          );
        }

        return (
          <a
            key={`${attachment.publicId || attachment.url}-${index}`}
            href={attachment.url}
            target="_blank"
            rel="noopener noreferrer"
            download={attachment.originalName || true}
            className={`flex max-w-[280px] items-center gap-3 rounded-xl border p-3 transition ${
              isOwnMessage
                ? "border-blue-400/40 bg-blue-700/50 text-white hover:bg-blue-700"
                : "border-slate-200 bg-slate-50 text-slate-800 hover:bg-slate-100 dark:border-slate-600 dark:bg-slate-700 dark:text-white dark:hover:bg-slate-600"
            }`}
          >
            <div
              className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-lg ${
                isOwnMessage
                  ? "bg-white/15 text-white"
                  : "bg-blue-100 text-blue-600 dark:bg-blue-500/15 dark:text-blue-400"
              }`}
            >
              <FileText size={21} />
            </div>

            <div className="min-w-0 flex-1">
              <p className="truncate text-xs font-semibold">
                {attachment.originalName || "Shared document"}
              </p>

              <p
                className={`mt-1 text-[10px] ${
                  isOwnMessage ? "text-blue-100" : "text-slate-400"
                }`}
              >
                {formatFileSize(attachment.size)}
              </p>
            </div>

            <Download size={17} className="shrink-0" />
          </a>
        );
      })}
    </div>
  );
}

function MessagesPage() {
  const { user } = useAuth();

  const [conversations, setConversations] = useState([]);
  const [followers, setFollowers] = useState([]);
  const [following, setFollowing] = useState([]);

  const [selectedConversation, setSelectedConversation] = useState(null);
  const [isChatBlocked, setIsChatBlocked] = useState(false);

  const [messages, setMessages] = useState([]);
  const [messageInput, setMessageInput] = useState("");
  const [selectedAttachments, setSelectedAttachments] = useState([]);

  const [searchQuery, setSearchQuery] = useState("");
  const [activeTab, setActiveTab] = useState("all");
  const [showPeople, setShowPeople] = useState(false);
  const [mobileChatOpen, setMobileChatOpen] = useState(false);
  const [showEmojiPicker, setShowEmojiPicker] = useState(false);

  const [editingMessageId, setEditingMessageId] = useState(null);
  const [editingContent, setEditingContent] = useState("");
  const [openMessageMenuId, setOpenMessageMenuId] = useState(null);
  const [messageActionLoading, setMessageActionLoading] = useState(false);

  const [loading, setLoading] = useState(true);
  const [messagesLoading, setMessagesLoading] = useState(false);
  const [peopleLoading, setPeopleLoading] = useState(false);
  const [sending, setSending] = useState(false);
  const [startingConversation, setStartingConversation] = useState("");

  const [error, setError] = useState("");
  const [peopleError, setPeopleError] = useState("");
  const [chatError, setChatError] = useState("");
  const [actionError, setActionError] = useState("");

  const messagesEndRef = useRef(null);
  const inputRef = useRef(null);
  const fileInputRef = useRef(null);
  const socketRef = useRef(null);
  const emojiPickerRef = useRef(null);
  const previewUrlsRef = useRef(new Set());

  const cursorPositionRef = useRef({ start: 0, end: 0 });

  const currentUserId = user?._id?.toString();

  const selectedConversationRef = useRef(null);
  selectedConversationRef.current = selectedConversation;

  useEffect(() => {
    return () => {
      previewUrlsRef.current.forEach((url) => URL.revokeObjectURL(url));
      previewUrlsRef.current.clear();
    };
  }, []);

  const fetchConversations = useCallback(async () => {
    try {
      setLoading(true);
      setError("");

      const response = await getConversations();
      setConversations(response.conversations || []);
    } catch (err) {
      setError(err.message || "Unable to load conversations.");
    } finally {
      setLoading(false);
    }
  }, []);

  const fetchPeople = useCallback(async () => {
    if (!user?._id) return;

    try {
      setPeopleLoading(true);
      setPeopleError("");

      const [followersResponse, followingResponse] = await Promise.all([
        getFollowers(user._id),
        getFollowing(user._id),
      ]);

      setFollowers(followersResponse.followers || []);
      setFollowing(followingResponse.following || []);
    } catch (err) {
      setPeopleError(err.message || "Unable to load your connections.");
    } finally {
      setPeopleLoading(false);
    }
  }, [user?._id]);

  useEffect(() => {
    fetchConversations();
  }, [fetchConversations]);

  // Real-time messaging, edits, deletions, and block events.
  useEffect(() => {
    if (!currentUserId) return;

    const token = getToken();
    if (!token) return;

    const socket = io(SOCKET_URL, {
      auth: { token },
      transports: ["websocket", "polling"],
    });

    socketRef.current = socket;

    socket.on("connect", () => {
      console.log("Connectly real-time messaging connected.");
    });

    socket.on("connect_error", (err) => {
      console.error("Socket connection error:", err.message);
    });

    socket.on("message:new", (newMessage) => {
      if (!newMessage?._id) return;

      const conversationId = getId(newMessage.conversation);
      if (!conversationId) return;

      setConversations((previous) =>
        previous
          .map((conversation) =>
            conversation._id.toString() === conversationId
              ? {
                  ...conversation,
                  lastMessage: newMessage,
                  lastMessageAt: newMessage.createdAt,
                }
              : conversation,
          )
          .sort(
            (a, b) =>
              new Date(b.lastMessageAt || b.updatedAt).getTime() -
              new Date(a.lastMessageAt || a.updatedAt).getTime(),
          ),
      );

      const activeConversation = selectedConversationRef.current;

      if (activeConversation?._id?.toString() === conversationId) {
        setMessages((previous) => {
          if (previous.some((message) => message._id === newMessage._id)) {
            return previous;
          }

          return [...previous, newMessage];
        });

        if (getId(newMessage.sender) !== currentUserId) {
          markMessagesAsRead(conversationId).catch((err) => {
            console.error("Unable to mark incoming message as read:", err);
          });
        }
      }
    });

    socket.on("message:updated", (updatedMessage) => {
      if (!updatedMessage?._id) return;

      const updatedMessageId = String(updatedMessage._id);
      const conversationId = getId(updatedMessage.conversation);

      setMessages((previous) =>
        previous.map((message) =>
          String(message._id) === updatedMessageId
            ? { ...message, ...updatedMessage }
            : message,
        ),
      );

      if (conversationId) {
        setConversations((previous) =>
          previous.map((conversation) =>
            String(conversation._id) === conversationId &&
            String(conversation.lastMessage?._id) === updatedMessageId
              ? { ...conversation, lastMessage: updatedMessage }
              : conversation,
          ),
        );
      }
    });

    socket.on("message:deleted-for-me", (payload) => {
      if (!payload?.messageId) return;

      const conversationId = getId(payload.conversationId);

      setMessages((previous) =>
        previous.filter((message) => message._id !== payload.messageId),
      );

      if (conversationId) {
        fetchConversations();
      }
    });

    // A participant has blocked the other user.
    socket.on("chat:blocked", (payload) => {
      if (!payload?.userId) return;

      const activeConversation = selectedConversationRef.current;

      const otherUser = activeConversation?.participants?.find(
        (participant) => participant._id?.toString() !== currentUserId,
      );

      if (getId(otherUser) !== payload.userId.toString()) return;

      setIsChatBlocked(true);
      setMessageInput("");
      setShowEmojiPicker(false);
      setEditingMessageId(null);
      setEditingContent("");
      setOpenMessageMenuId(null);
      setChatError("");

      // Revoke any temporary attachment preview URLs.
      setSelectedAttachments((previous) => {
        previous.forEach((attachment) => {
          if (attachment.previewUrl) {
            URL.revokeObjectURL(attachment.previewUrl);
            previewUrlsRef.current.delete(attachment.previewUrl);
          }
        });

        return [];
      });

      if (fileInputRef.current) {
        fileInputRef.current.value = "";
      }

      setConversations((previous) =>
        previous.filter((conversation) => {
          const otherParticipant = conversation.participants?.find(
            (participant) => participant._id?.toString() !== currentUserId,
          );

          return getId(otherParticipant) !== payload.userId.toString();
        }),
      );
    });

    // An unblock event does not automatically guarantee access:
    // the other participant may have independently blocked this user.
    socket.on("chat:unblocked", async (payload) => {
      if (!payload?.userId) return;

      const activeConversation = selectedConversationRef.current;

      const otherUser = activeConversation?.participants?.find(
        (participant) => participant._id?.toString() !== currentUserId,
      );

      if (getId(otherUser) !== payload.userId.toString()) return;

      try {
        const response = await getMessages(activeConversation._id, 1, 30);

        // Make sure the same conversation is still selected.
        if (
          selectedConversationRef.current?._id?.toString() !==
          activeConversation._id.toString()
        ) {
          return;
        }

        setMessages(response.messages || []);
        setIsChatBlocked(false);
        setChatError("");

        await fetchConversations();
      } catch (err) {
        setIsChatBlocked(true);
        setChatError(
          "This conversation is still unavailable because one of you has blocked the other.",
        );
      }
    });

    return () => {
      socket.off("message:new");
      socket.off("message:updated");
      socket.off("message:deleted-for-me");
      socket.off("chat:blocked");
      socket.off("chat:unblocked");

      socket.disconnect();

      if (socketRef.current === socket) {
        socketRef.current = null;
      }
    };
  }, [currentUserId, fetchConversations]);

  const allPeople = useMemo(() => {
    const peopleMap = new Map();

    [...followers, ...following].forEach((person) => {
      if (person?._id) {
        peopleMap.set(person._id.toString(), person);
      }
    });

    return Array.from(peopleMap.values());
  }, [followers, following]);

  const filteredConversations = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();
    if (!query) return conversations;

    return conversations.filter((conversation) => {
      const otherUser = conversation.participants?.find(
        (participant) => participant._id?.toString() !== currentUserId,
      );

      const name = otherUser?.fullName || otherUser?.username || "";
      const lastMessage = conversation.lastMessage?.content || "";

      return (
        name.toLowerCase().includes(query) ||
        lastMessage.toLowerCase().includes(query)
      );
    });
  }, [conversations, searchQuery, currentUserId]);

  const filteredPeople = useMemo(() => {
    let people = allPeople;

    if (activeTab === "followers") people = followers;
    if (activeTab === "following") people = following;

    const query = searchQuery.trim().toLowerCase();
    if (!query) return people;

    return people.filter(
      (person) =>
        (person.fullName || "").toLowerCase().includes(query) ||
        (person.username || "").toLowerCase().includes(query),
    );
  }, [allPeople, followers, following, activeTab, searchQuery]);

  const scrollToBottom = useCallback(() => {
    messagesEndRef.current?.scrollIntoView({
      behavior: "smooth",
      block: "end",
    });
  }, []);

  useEffect(() => {
    scrollToBottom();
  }, [messages, scrollToBottom]);

  const clearSelectedAttachments = useCallback(() => {
    setSelectedAttachments((previous) => {
      previous.forEach((attachment) => {
        URL.revokeObjectURL(attachment.previewUrl);
        previewUrlsRef.current.delete(attachment.previewUrl);
      });

      return [];
    });

    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }
  }, []);

  const openConversation = useCallback(
    async (conversation) => {
      if (!conversation?._id) return;

      clearSelectedAttachments();

      setSelectedConversation(conversation);
      setIsChatBlocked(false);
      setShowPeople(false);
      setMobileChatOpen(true);
      setMessages([]);
      setChatError("");
      setMessageInput("");
      setShowEmojiPicker(false);
      setEditingMessageId(null);
      setOpenMessageMenuId(null);

      cursorPositionRef.current = { start: 0, end: 0 };

      try {
        setMessagesLoading(true);

        const response = await getMessages(conversation._id, 1, 30);

        setMessages(response.messages || []);

        try {
          await markMessagesAsRead(conversation._id);
        } catch (readError) {
          console.error("Unable to mark messages as read:", readError);
        }

        await fetchConversations();
      } catch (err) {
        if (err.response?.status === 403) {
          setIsChatBlocked(true);
          setChatError(
            "This conversation is unavailable because one of you has blocked the other.",
          );
        } else {
          setChatError(err.message || "Unable to load messages.");
        }
      } finally {
        setMessagesLoading(false);
      }
    },
    [fetchConversations, clearSelectedAttachments],
  );

  const handleOpenPeople = () => {
    clearSelectedAttachments();

    setShowPeople(true);
    setMobileChatOpen(false);
    setSelectedConversation(null);
    setIsChatBlocked(false);
    setSearchQuery("");
    setActionError("");
    setChatError("");
    setShowEmojiPicker(false);
    setMessageInput("");
    setEditingMessageId(null);
    setOpenMessageMenuId(null);

    fetchPeople();
  };

  const handleStartConversation = async (person) => {
    try {
      setStartingConversation(person._id);
      setActionError("");

      const response = await createOrGetConversation(person._id);
      const conversation = response.conversation;

      if (!conversation?._id) {
        throw new Error("Conversation was not returned by the server.");
      }

      await fetchConversations();
      setShowPeople(false);
      setSearchQuery("");

      await openConversation(conversation);
    } catch (err) {
      setActionError(err.message || "Unable to start this conversation.");
    } finally {
      setStartingConversation("");
    }
  };

  const handleMessageSelection = (event) => {
    cursorPositionRef.current = {
      start: event.target.selectionStart,
      end: event.target.selectionEnd,
    };
  };

  const handleEmojiSelect = (emojiData) => {
    if (isChatBlocked) return;

    const emoji = emojiData.emoji;
    const textarea = inputRef.current;

    if (!textarea) {
      setMessageInput((previous) => previous + emoji);
      setShowEmojiPicker(false);
      return;
    }

    const start = Math.min(
      cursorPositionRef.current.start ?? textarea.selectionStart,
      messageInput.length,
    );

    const end = Math.min(
      cursorPositionRef.current.end ?? textarea.selectionEnd,
      messageInput.length,
    );

    const updatedMessage =
      messageInput.slice(0, start) + emoji + messageInput.slice(end);

    setMessageInput(updatedMessage);

    const newCursorPosition = start + emoji.length;

    cursorPositionRef.current = {
      start: newCursorPosition,
      end: newCursorPosition,
    };

    setShowEmojiPicker(false);

    requestAnimationFrame(() => {
      textarea.focus();
      textarea.setSelectionRange(newCursorPosition, newCursorPosition);
    });
  };

  useEffect(() => {
    if (!showEmojiPicker) return;

    const handleOutsideClick = (event) => {
      if (
        emojiPickerRef.current &&
        !emojiPickerRef.current.contains(event.target)
      ) {
        setShowEmojiPicker(false);
      }
    };

    document.addEventListener("mousedown", handleOutsideClick);
    document.addEventListener("touchstart", handleOutsideClick);

    return () => {
      document.removeEventListener("mousedown", handleOutsideClick);
      document.removeEventListener("touchstart", handleOutsideClick);
    };
  }, [showEmojiPicker]);

  const handleAttachmentSelection = (event) => {
    if (isChatBlocked) {
      event.target.value = "";
      return;
    }

    const files = Array.from(event.target.files || []);
    if (!files.length) return;

    setChatError("");

    const remainingSlots = MAX_FILES - selectedAttachments.length;

    if (remainingSlots <= 0) {
      setChatError("You can attach a maximum of 5 files per message.");
      event.target.value = "";
      return;
    }

    const acceptedFiles = [];

    for (const file of files) {
      if (acceptedFiles.length >= remainingSlots) {
        setChatError("You can attach a maximum of 5 files per message.");
        break;
      }

      if (!ALLOWED_FILE_TYPES.includes(file.type)) {
        setChatError(
          `${file.name} has an unsupported format. Use JPG, PNG, WEBP, PDF, DOC, DOCX, or TXT.`,
        );
        continue;
      }

      if (file.size > MAX_FILE_SIZE) {
        setChatError(`${file.name} exceeds the 5 MB file size limit.`);
        continue;
      }

      acceptedFiles.push(file);
    }

    const newAttachments = acceptedFiles.map((file) => {
      const previewUrl = file.type.startsWith("image/")
        ? URL.createObjectURL(file)
        : "";

      if (previewUrl) previewUrlsRef.current.add(previewUrl);

      return {
        id: `${Date.now()}-${Math.random()}`,
        file,
        previewUrl,
      };
    });

    if (newAttachments.length) {
      setSelectedAttachments((previous) => [...previous, ...newAttachments]);
    }

    event.target.value = "";
  };

  const handleRemoveAttachment = (attachmentId) => {
    setSelectedAttachments((previous) => {
      const attachment = previous.find((item) => item.id === attachmentId);

      if (attachment?.previewUrl) {
        URL.revokeObjectURL(attachment.previewUrl);
        previewUrlsRef.current.delete(attachment.previewUrl);
      }

      return previous.filter((item) => item.id !== attachmentId);
    });
  };

  const handleSendMessage = async (event) => {
    event.preventDefault();

    const content = messageInput.trim();
    const files = selectedAttachments.map((attachment) => attachment.file);

    if (
      (!content && files.length === 0) ||
      !selectedConversation ||
      sending ||
      isChatBlocked
    ) {
      return;
    }

    try {
      setSending(true);
      setChatError("");
      setShowEmojiPicker(false);

      const response = await sendMessage(
        selectedConversation._id,
        content,
        files,
      );

      const sentMessage = getResponseMessage(response);

      if (!sentMessage?._id) {
        throw new Error("The server did not return the sent message.");
      }

      setMessages((previous) => {
        if (previous.some((message) => message._id === sentMessage._id)) {
          return previous;
        }

        return [...previous, sentMessage];
      });

      setConversations((previous) =>
        previous
          .map((conversation) =>
            conversation._id === selectedConversation._id
              ? {
                  ...conversation,
                  lastMessage: sentMessage,
                  lastMessageAt: sentMessage.createdAt,
                }
              : conversation,
          )
          .sort(
            (a, b) =>
              new Date(b.lastMessageAt || b.updatedAt).getTime() -
              new Date(a.lastMessageAt || a.updatedAt).getTime(),
          ),
      );

      setMessageInput("");
      clearSelectedAttachments();

      cursorPositionRef.current = { start: 0, end: 0 };
    } catch (err) {
      if (err.response?.status === 403) {
        setIsChatBlocked(true);
        setChatError(
          "This conversation is unavailable because one of you has blocked the other.",
        );
      } else {
        setChatError(err.message || "Unable to send message.");
      }
    } finally {
      setSending(false);
      inputRef.current?.focus();
    }
  };

  // Start editing one of your own messages.
  const handleStartEdit = (message) => {
    if (
      isChatBlocked ||
      getId(message.sender) !== currentUserId ||
      message.isDeletedForEveryone
    ) {
      return;
    }

    setEditingMessageId(message._id);
    setEditingContent(message.content || "");
    setOpenMessageMenuId(null);
    setChatError("");
  };

  const handleCancelEdit = () => {
    setEditingMessageId(null);
    setEditingContent("");
  };

  // Save an edited message.
  const handleSaveEdit = async (messageId) => {
    if (isChatBlocked) return;

    const content = editingContent.trim();

    if (!content) {
      setChatError("Message content cannot be empty.");
      return;
    }

    if (content.length > 5000) {
      setChatError("Messages cannot exceed 5000 characters.");
      return;
    }

    try {
      setMessageActionLoading(true);
      setChatError("");

      const response = await editMessage(messageId, content);

      const updatedMessage = response?.data?._id
        ? response.data
        : response?.data?.data?._id
          ? response.data.data
          : response?._id
            ? response
            : null;

      if (!updatedMessage?._id) {
        console.error("Unexpected edit response:", response);
        throw new Error("The server did not return the updated message.");
      }

      const updatedMessageId = String(updatedMessage._id);

      setMessages((previous) =>
        previous.map((message) =>
          String(message._id) === updatedMessageId
            ? { ...message, ...updatedMessage }
            : message,
        ),
      );

      setConversations((previous) =>
        previous.map((conversation) =>
          String(conversation.lastMessage?._id) === updatedMessageId
            ? { ...conversation, lastMessage: updatedMessage }
            : conversation,
        ),
      );

      setEditingMessageId(null);
      setEditingContent("");
    } catch (err) {
      if (err.response?.status === 403) {
        setIsChatBlocked(true);
        setChatError("This conversation is no longer available.");
      } else {
        setChatError(err.message || "Unable to edit message.");
      }
    } finally {
      setMessageActionLoading(false);
    }
  };

  // Hide a message only from the current user's chat.
  const handleDeleteForMe = async (message) => {
    if (isChatBlocked) return;

    const confirmed = window.confirm(
      "Delete this message from your chat? The other participant will still be able to see it.",
    );

    if (!confirmed) return;

    try {
      setMessageActionLoading(true);
      setChatError("");
      setOpenMessageMenuId(null);

      await deleteMessageForMe(message._id);

      setMessages((previous) =>
        previous.filter((item) => item._id !== message._id),
      );

      await fetchConversations();
    } catch (err) {
      setChatError(err.message || "Unable to delete message.");
    } finally {
      setMessageActionLoading(false);
    }
  };

  // Remove a message for both participants.
  const handleDeleteForEveryone = async (message) => {
    if (isChatBlocked || getId(message.sender) !== currentUserId) return;

    const confirmed = window.confirm(
      "Delete this message for everyone? Both participants will see that the message was deleted.",
    );

    if (!confirmed) return;

    try {
      setMessageActionLoading(true);
      setChatError("");
      setOpenMessageMenuId(null);

      await deleteMessageForEveryone(message._id);

      setMessages((previous) =>
        previous.map((item) =>
          item._id === message._id
            ? {
                ...item,
                content: "",
                attachments: [],
                isDeletedForEveryone: true,
              }
            : item,
        ),
      );

      await fetchConversations();
    } catch (err) {
      setChatError(err.message || "Unable to delete message for everyone.");
    } finally {
      setMessageActionLoading(false);
    }
  };

  const selectedOtherUser = selectedConversation?.participants?.find(
    (participant) => participant._id?.toString() !== currentUserId,
  );

  const isDarkMode =
    typeof document !== "undefined" &&
    document.documentElement.classList.contains("dark");

  return (
    <section className="space-y-6">
      {/* Page Header */}
      <div className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-blue-100 text-blue-600 dark:bg-blue-500/15 dark:text-blue-400">
            <MessageCircle size={25} />
          </div>

          <div>
            <h1 className="text-2xl font-bold text-slate-900 dark:text-white">
              Messages
            </h1>
            <p className="text-sm text-slate-500 dark:text-slate-400">
              Stay connected with your community.
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={handleOpenPeople}
            className="flex items-center gap-2 rounded-xl bg-blue-600 px-3 py-2.5 text-sm font-semibold text-white transition hover:bg-blue-700"
          >
            <Plus size={17} />
            <span className="hidden sm:inline">New Message</span>
            <span className="sm:hidden">New</span>
          </button>

          <button
            type="button"
            onClick={fetchConversations}
            disabled={loading}
            aria-label="Refresh conversations"
            className="flex h-10 w-10 items-center justify-center rounded-xl border border-slate-200 text-slate-500 transition hover:bg-slate-100 disabled:opacity-50 dark:border-slate-700 dark:text-slate-400 dark:hover:bg-slate-800"
          >
            <RefreshCw size={17} className={loading ? "animate-spin" : ""} />
          </button>
        </div>
      </div>

      {actionError && (
        <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-600 dark:border-red-900 dark:bg-red-500/10 dark:text-red-400">
          {actionError}
        </div>
      )}

      {/* Main Messaging Layout */}
      <div className="grid h-[calc(100dvh-230px)] min-h-[540px] min-w-0 grid-cols-1 overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm dark:border-slate-800 dark:bg-slate-900 lg:grid-cols-[340px_minmax(0,1fr)]">
        {/* Sidebar */}
        <aside
          className={`min-h-0 min-w-0 flex-col overflow-hidden border-slate-200 dark:border-slate-800 lg:flex lg:border-r ${
            mobileChatOpen ? "hidden" : "flex"
          }`}
        >
          <div className="shrink-0 border-b border-slate-200 p-5 dark:border-slate-800">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-bold text-slate-900 dark:text-white">
                {showPeople ? "New Message" : "Conversations"}
              </h2>

              {showPeople ? (
                <button
                  type="button"
                  onClick={() => {
                    setShowPeople(false);
                    setSearchQuery("");
                  }}
                  className="flex items-center gap-1 text-xs font-semibold text-blue-600 dark:text-blue-400"
                >
                  <ArrowLeft size={15} />
                  Back
                </button>
              ) : (
                <span className="rounded-full bg-blue-50 px-2.5 py-1 text-xs font-bold text-blue-600 dark:bg-blue-500/10 dark:text-blue-400">
                  {conversations.length}
                </span>
              )}
            </div>

            <div className="relative mt-4">
              <Search
                size={18}
                className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
              />

              <input
                type="text"
                value={searchQuery}
                onChange={(event) => setSearchQuery(event.target.value)}
                placeholder={
                  showPeople ? "Search people..." : "Search conversations..."
                }
                className="w-full rounded-xl border border-slate-200 bg-slate-50 py-3 pl-10 pr-4 text-sm text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-blue-500 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
              />
            </div>

            {showPeople && (
              <div className="mt-4 grid grid-cols-3 gap-2">
                {[
                  { value: "all", label: "All" },
                  { value: "followers", label: "Followers" },
                  { value: "following", label: "Following" },
                ].map((tab) => (
                  <button
                    key={tab.value}
                    type="button"
                    onClick={() => setActiveTab(tab.value)}
                    className={`rounded-lg px-2 py-2 text-xs font-semibold transition ${
                      activeTab === tab.value
                        ? "bg-blue-600 text-white"
                        : "bg-slate-100 text-slate-500 dark:bg-slate-800 dark:text-slate-400"
                    }`}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* People List */}
          {showPeople && (
            <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain">
              {peopleLoading && (
                <div className="flex flex-col items-center gap-3 py-16">
                  <LoaderCircle
                    className="animate-spin text-blue-600"
                    size={30}
                  />
                  <p className="text-sm text-slate-500 dark:text-slate-400">
                    Loading connections...
                  </p>
                </div>
              )}

              {!peopleLoading && peopleError && (
                <div className="px-5 py-12 text-center">
                  <p className="text-sm text-red-500">{peopleError}</p>
                  <button
                    type="button"
                    onClick={fetchPeople}
                    className="mt-4 rounded-lg bg-blue-600 px-4 py-2 text-sm font-semibold text-white"
                  >
                    Try Again
                  </button>
                </div>
              )}

              {!peopleLoading &&
                !peopleError &&
                filteredPeople.length === 0 && (
                  <div className="px-5 py-14 text-center">
                    <Users
                      size={36}
                      className="mx-auto mb-3 text-slate-300 dark:text-slate-600"
                    />
                    <p className="font-semibold text-slate-800 dark:text-white">
                      No people found
                    </p>
                    <p className="mt-2 text-sm text-slate-500 dark:text-slate-400">
                      Connect with someone to start messaging.
                    </p>
                  </div>
                )}

              {!peopleLoading &&
                !peopleError &&
                filteredPeople.map((person) => (
                  <div
                    key={person._id}
                    className="flex items-center gap-3 border-b border-slate-100 px-4 py-4 dark:border-slate-800"
                  >
                    <UserAvatar user={person} />

                    <div className="min-w-0 flex-1">
                      <h3 className="truncate text-sm font-bold text-slate-900 dark:text-white">
                        {person.fullName || person.username}
                      </h3>
                      <p className="mt-1 truncate text-xs text-slate-500 dark:text-slate-400">
                        @{person.username}
                      </p>
                    </div>

                    <button
                      type="button"
                      disabled={Boolean(startingConversation)}
                      onClick={() => handleStartConversation(person)}
                      className="rounded-lg bg-blue-600 px-3 py-2 text-xs font-semibold text-white hover:bg-blue-700 disabled:opacity-50"
                    >
                      {startingConversation === person._id ? (
                        <LoaderCircle size={15} className="animate-spin" />
                      ) : (
                        "Message"
                      )}
                    </button>
                  </div>
                ))}
            </div>
          )}

          {/* Conversations List */}
          {!showPeople && (
            <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain">
              {loading && (
                <div className="flex justify-center py-16">
                  <LoaderCircle
                    className="animate-spin text-blue-600"
                    size={30}
                  />
                </div>
              )}

              {!loading && error && (
                <div className="px-5 py-12 text-center">
                  <p className="text-sm text-red-500">{error}</p>
                  <button
                    type="button"
                    onClick={fetchConversations}
                    className="mt-4 rounded-lg bg-blue-600 px-4 py-2 text-sm font-semibold text-white"
                  >
                    Try Again
                  </button>
                </div>
              )}

              {!loading && !error && filteredConversations.length === 0 && (
                <div className="px-5 py-14 text-center">
                  <MessageSquare
                    size={36}
                    className="mx-auto mb-3 text-slate-300 dark:text-slate-600"
                  />
                  <p className="font-semibold text-slate-800 dark:text-white">
                    No conversations yet
                  </p>
                  <p className="mt-2 text-sm text-slate-500 dark:text-slate-400">
                    Select New Message to connect with someone.
                  </p>
                </div>
              )}

              {!loading &&
                !error &&
                filteredConversations.map((conversation) => {
                  const otherUser = conversation.participants?.find(
                    (participant) =>
                      participant._id?.toString() !== currentUserId,
                  );

                  if (!otherUser) return null;

                  const active = selectedConversation?._id === conversation._id;

                  const lastMessage = conversation.lastMessage;

                  const lastMessageText = lastMessage?.isDeletedForEveryone
                    ? "This message was deleted"
                    : lastMessage?.content ||
                      (lastMessage?.attachments?.length
                        ? lastMessage.attachments[0].type === "image"
                          ? "📷 Photo"
                          : "📎 Attachment"
                        : "Start a conversation");

                  return (
                    <button
                      key={conversation._id}
                      type="button"
                      onClick={() => openConversation(conversation)}
                      className={`flex w-full items-center gap-3 border-b border-slate-100 px-4 py-4 text-left transition dark:border-slate-800 ${
                        active
                          ? "bg-blue-50 dark:bg-blue-500/10"
                          : "hover:bg-slate-50 dark:hover:bg-slate-800/60"
                      }`}
                    >
                      <UserAvatar user={otherUser} />

                      <div className="min-w-0 flex-1">
                        <div className="flex items-center justify-between gap-2">
                          <h3 className="truncate text-sm font-bold text-slate-900 dark:text-white">
                            {otherUser.fullName || otherUser.username}
                          </h3>

                          <span className="shrink-0 text-[11px] text-slate-400">
                            {formatConversationTime(
                              conversation.lastMessageAt ||
                                conversation.updatedAt,
                            )}
                          </span>
                        </div>

                        <p className="mt-1 truncate text-xs text-slate-500 dark:text-slate-400">
                          {lastMessageText}
                        </p>
                      </div>
                    </button>
                  );
                })}
            </div>
          )}
        </aside>

        {/* Chat Window */}
        <div
          className={`min-h-0 min-w-0 flex-col overflow-hidden ${
            mobileChatOpen ? "flex" : "hidden lg:flex"
          }`}
        >
          {selectedConversation && selectedOtherUser ? (
            <>
              {/* Chat Header */}
              <div className="flex shrink-0 items-center gap-3 border-b border-slate-200 px-4 py-4 dark:border-slate-800">
                <button
                  type="button"
                  onClick={() => setMobileChatOpen(false)}
                  className="rounded-lg p-2 text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 lg:hidden"
                  aria-label="Back to conversations"
                >
                  <ArrowLeft size={20} />
                </button>

                <UserAvatar user={selectedOtherUser} size="h-10 w-10" />

                <div className="min-w-0">
                  <h2 className="truncate font-bold text-slate-900 dark:text-white">
                    {selectedOtherUser.fullName || selectedOtherUser.username}
                  </h2>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    @{selectedOtherUser.username}
                  </p>
                </div>
              </div>

              {/* Independently Scrollable Messages */}
              <div className="flex min-h-0 flex-1 flex-col overflow-y-auto overscroll-contain bg-slate-50/70 px-4 py-5 dark:bg-slate-950/30 sm:px-6">
                {isChatBlocked && (
                  <div className="mb-5 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-center dark:border-red-900/50 dark:bg-red-500/10">
                    <AlertCircle
                      size={22}
                      className="mx-auto mb-2 text-red-500"
                    />
                    <p className="font-semibold text-red-700 dark:text-red-400">
                      Messaging is unavailable
                    </p>
                    <p className="mt-1 text-xs text-red-600/80 dark:text-red-400/80">
                      You cannot exchange messages because one of you has
                      blocked the other.
                    </p>
                  </div>
                )}

                {messagesLoading && (
                  <div className="flex flex-1 items-center justify-center">
                    <LoaderCircle
                      size={30}
                      className="animate-spin text-blue-600"
                    />
                  </div>
                )}

                {!messagesLoading && chatError && !isChatBlocked && (
                  <div className="m-auto text-center">
                    <AlertCircle
                      size={30}
                      className="mx-auto mb-3 text-red-500"
                    />
                    <p className="text-sm text-red-500">{chatError}</p>
                    <button
                      type="button"
                      onClick={() => openConversation(selectedConversation)}
                      className="mt-3 text-sm font-semibold text-blue-600"
                    >
                      Try Again
                    </button>
                  </div>
                )}

                {!messagesLoading &&
                  !chatError &&
                  messages.length === 0 &&
                  !isChatBlocked && (
                    <div className="m-auto text-center">
                      <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-2xl bg-blue-100 text-blue-600 dark:bg-blue-500/15 dark:text-blue-400">
                        <MessageCircle size={30} />
                      </div>
                      <h3 className="font-bold text-slate-800 dark:text-white">
                        Say hello!
                      </h3>
                      <p className="mt-2 text-sm text-slate-500 dark:text-slate-400">
                        Send your first message to{" "}
                        {selectedOtherUser.fullName ||
                          selectedOtherUser.username}
                        .
                      </p>
                    </div>
                  )}

                {!messagesLoading &&
                  messages.map((message) => {
                    const isOwnMessage =
                      getId(message.sender) === currentUserId;

                    const isDeleted = message.isDeletedForEveryone;
                    const isEditing = editingMessageId === message._id;
                    const menuOpen = openMessageMenuId === message._id;

                    return (
                      <div
                        key={message._id}
                        className={`mb-4 flex ${
                          isOwnMessage ? "justify-end" : "justify-start"
                        }`}
                      >
                        <div
                          className={`relative max-w-[85%] min-w-0 rounded-2xl px-4 py-3 shadow-sm sm:max-w-[70%] ${
                            isOwnMessage
                              ? "rounded-br-md bg-blue-600 text-white"
                              : "rounded-bl-md border border-slate-200 bg-white text-slate-800 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
                          }`}
                        >
                          {/* Message Actions */}
                          {!isDeleted && !isEditing && !isChatBlocked && (
                            <div className="mb-1 flex justify-end">
                              <button
                                type="button"
                                onClick={() =>
                                  setOpenMessageMenuId((previous) =>
                                    previous === message._id
                                      ? null
                                      : message._id,
                                  )
                                }
                                aria-label="Message options"
                                className={`rounded-lg p-1 transition ${
                                  isOwnMessage
                                    ? "text-blue-100 hover:bg-blue-500"
                                    : "text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-700"
                                }`}
                              >
                                <MoreVertical size={17} />
                              </button>
                            </div>
                          )}

                          {menuOpen && !isDeleted && !isChatBlocked && (
                            <div
                              className={`absolute top-9 z-30 min-w-44 overflow-hidden rounded-xl border border-slate-200 bg-white py-1 shadow-xl dark:border-slate-700 dark:bg-slate-900 ${
                                isOwnMessage ? "right-3" : "left-3"
                              }`}
                            >
                              {isOwnMessage && (
                                <button
                                  type="button"
                                  onClick={() => handleStartEdit(message)}
                                  className="flex w-full items-center gap-3 px-4 py-2.5 text-left text-sm text-slate-700 transition hover:bg-slate-100 dark:text-slate-200 dark:hover:bg-slate-800"
                                >
                                  <Pencil size={15} />
                                  Edit message
                                </button>
                              )}

                              <button
                                type="button"
                                disabled={messageActionLoading}
                                onClick={() => handleDeleteForMe(message)}
                                className="flex w-full items-center gap-3 px-4 py-2.5 text-left text-sm text-slate-700 transition hover:bg-slate-100 disabled:opacity-50 dark:text-slate-200 dark:hover:bg-slate-800"
                              >
                                <Trash2 size={15} />
                                Delete for me
                              </button>

                              {isOwnMessage && (
                                <button
                                  type="button"
                                  disabled={messageActionLoading}
                                  onClick={() =>
                                    handleDeleteForEveryone(message)
                                  }
                                  className="flex w-full items-center gap-3 px-4 py-2.5 text-left text-sm text-red-600 transition hover:bg-red-50 disabled:opacity-50 dark:text-red-400 dark:hover:bg-red-500/10"
                                >
                                  <Trash2 size={15} />
                                  Delete for everyone
                                </button>
                              )}
                            </div>
                          )}

                          {/* Deleted Message Placeholder */}
                          {isDeleted ? (
                            <p className="py-1 text-sm italic text-slate-300">
                              This message was deleted.
                            </p>
                          ) : isEditing && !isChatBlocked ? (
                            <div className="min-w-[220px] space-y-2">
                              <textarea
                                autoFocus
                                value={editingContent}
                                onChange={(event) =>
                                  setEditingContent(event.target.value)
                                }
                                maxLength={5000}
                                rows={Math.min(
                                  5,
                                  Math.max(
                                    2,
                                    editingContent.split("\n").length,
                                  ),
                                )}
                                className="w-full resize-y rounded-lg border border-blue-300 bg-white px-3 py-2 text-sm text-slate-900 outline-none focus:border-blue-500"
                              />

                              <div className="flex items-center justify-end gap-2">
                                <button
                                  type="button"
                                  onClick={handleCancelEdit}
                                  disabled={messageActionLoading}
                                  className="rounded-lg px-3 py-1.5 text-xs font-semibold text-blue-100 transition hover:bg-blue-500 disabled:opacity-50"
                                >
                                  Cancel
                                </button>

                                <button
                                  type="button"
                                  onClick={() => handleSaveEdit(message._id)}
                                  disabled={
                                    messageActionLoading ||
                                    !editingContent.trim()
                                  }
                                  className="flex items-center gap-1.5 rounded-lg bg-white px-3 py-1.5 text-xs font-bold text-blue-600 transition hover:bg-blue-50 disabled:opacity-50"
                                >
                                  {messageActionLoading ? (
                                    <LoaderCircle
                                      size={13}
                                      className="animate-spin"
                                    />
                                  ) : (
                                    <Check size={13} />
                                  )}
                                  Save
                                </button>
                              </div>
                            </div>
                          ) : (
                            <>
                              <MessageAttachments
                                attachments={message.attachments || []}
                                isOwnMessage={isOwnMessage}
                              />

                              {message.content && (
                                <p className="whitespace-pre-wrap break-words text-sm leading-6">
                                  {message.content}
                                </p>
                              )}

                              {message.editedAt && (
                                <span
                                  className={`mt-1 block text-[10px] italic ${
                                    isOwnMessage
                                      ? "text-blue-100"
                                      : "text-slate-400"
                                  }`}
                                >
                                  Edited
                                </span>
                              )}
                            </>
                          )}

                          <div
                            className={`mt-1 text-right text-[10px] ${
                              isOwnMessage ? "text-blue-100" : "text-slate-400"
                            }`}
                          >
                            {formatMessageTime(message.createdAt)}
                            {isOwnMessage && message.isRead && " · Read"}
                          </div>
                        </div>
                      </div>
                    );
                  })}

                <div ref={messagesEndRef} />
              </div>

              {/* Message Composer */}
              {isChatBlocked ? (
                <div className="shrink-0 border-t border-red-200 bg-red-50 px-5 py-6 text-center dark:border-red-900/50 dark:bg-red-500/10">
                  <div className="mx-auto mb-2 flex h-10 w-10 items-center justify-center rounded-full bg-red-100 text-red-600 dark:bg-red-500/15 dark:text-red-400">
                    <AlertCircle size={21} />
                  </div>

                  <p className="font-semibold text-red-700 dark:text-red-400">
                    Messaging is unavailable
                  </p>

                  <p className="mt-1 text-xs text-red-600/80 dark:text-red-400/80">
                    You cannot send messages in this conversation.
                  </p>
                </div>
              ) : (
                <form
                  onSubmit={handleSendMessage}
                  className="relative z-10 shrink-0 border-t border-slate-200 bg-white p-3 dark:border-slate-800 dark:bg-slate-900 sm:p-4"
                >
                  {showEmojiPicker && (
                    <div
                      ref={emojiPickerRef}
                      className="absolute bottom-full left-3 z-50 mb-3 max-w-[calc(100vw-32px)]"
                    >
                      <EmojiPicker
                        onEmojiClick={handleEmojiSelect}
                        width="min(320px, calc(100vw - 32px))"
                        height={400}
                        searchDisabled={false}
                        skinTonesDisabled={false}
                        lazyLoadEmojis
                        previewConfig={{ showPreview: false }}
                        theme={isDarkMode ? "dark" : "light"}
                      />
                    </div>
                  )}

                  {/* Attachment Previews */}
                  {selectedAttachments.length > 0 && (
                    <div className="mb-3 rounded-xl border border-slate-200 bg-slate-50 p-3 dark:border-slate-700 dark:bg-slate-800/70">
                      <div className="mb-2 flex items-center justify-between">
                        <p className="text-xs font-semibold text-slate-700 dark:text-slate-200">
                          Attachments ({selectedAttachments.length}/{MAX_FILES})
                        </p>

                        <button
                          type="button"
                          onClick={clearSelectedAttachments}
                          disabled={sending}
                          className="text-xs font-semibold text-red-500 hover:text-red-600 disabled:opacity-50"
                        >
                          Remove all
                        </button>
                      </div>

                      <div className="flex flex-wrap gap-3">
                        {selectedAttachments.map((attachment) => {
                          const isImage =
                            attachment.file.type.startsWith("image/");

                          return (
                            <div
                              key={attachment.id}
                              className="relative w-24 overflow-hidden rounded-xl border border-slate-200 bg-white dark:border-slate-700 dark:bg-slate-900"
                            >
                              {isImage ? (
                                <img
                                  src={attachment.previewUrl}
                                  alt={attachment.file.name}
                                  className="h-20 w-full object-cover"
                                />
                              ) : (
                                <div className="flex h-20 flex-col items-center justify-center gap-1 text-blue-600 dark:text-blue-400">
                                  <FileText size={27} />
                                  <span className="text-[10px] font-semibold">
                                    {attachment.file.name
                                      .split(".")
                                      .pop()
                                      .toUpperCase()}
                                  </span>
                                </div>
                              )}

                              <div className="px-1.5 py-1">
                                <p className="truncate text-[10px] font-medium text-slate-700 dark:text-slate-200">
                                  {attachment.file.name}
                                </p>
                                <p className="text-[9px] text-slate-400">
                                  {formatFileSize(attachment.file.size)}
                                </p>
                              </div>

                              <button
                                type="button"
                                disabled={sending}
                                onClick={() =>
                                  handleRemoveAttachment(attachment.id)
                                }
                                aria-label={`Remove ${attachment.file.name}`}
                                className="absolute right-1 top-1 flex h-6 w-6 items-center justify-center rounded-full bg-slate-900/75 text-white transition hover:bg-red-600 disabled:opacity-50"
                              >
                                <X size={13} />
                              </button>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  )}

                  <div className="flex items-end gap-2">
                    <input
                      ref={fileInputRef}
                      type="file"
                      multiple
                      accept=".jpg,.jpeg,.png,.webp,.pdf,.doc,.docx,.txt"
                      onChange={handleAttachmentSelection}
                      className="hidden"
                    />

                    <button
                      type="button"
                      onClick={() => fileInputRef.current?.click()}
                      disabled={
                        sending || selectedAttachments.length >= MAX_FILES
                      }
                      aria-label="Attach images or files"
                      title="Attach images or documents"
                      className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl border border-slate-200 text-slate-500 transition hover:bg-slate-100 hover:text-blue-600 disabled:cursor-not-allowed disabled:opacity-40 dark:border-slate-700 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-blue-400"
                    >
                      <Paperclip size={20} />
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        const textarea = inputRef.current;

                        if (textarea) {
                          cursorPositionRef.current = {
                            start: textarea.selectionStart,
                            end: textarea.selectionEnd,
                          };
                        }

                        setShowEmojiPicker((previous) => !previous);
                      }}
                      aria-label="Choose emoji"
                      aria-expanded={showEmojiPicker}
                      className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-xl transition ${
                        showEmojiPicker
                          ? "bg-blue-100 text-blue-600 dark:bg-blue-500/20 dark:text-blue-400"
                          : "border border-slate-200 text-slate-500 hover:bg-slate-100 dark:border-slate-700 dark:text-slate-400 dark:hover:bg-slate-800"
                      }`}
                    >
                      <Smile size={21} />
                    </button>

                    <textarea
                      ref={inputRef}
                      value={messageInput}
                      onChange={(event) => {
                        setMessageInput(event.target.value);
                        cursorPositionRef.current = {
                          start: event.target.selectionStart,
                          end: event.target.selectionEnd,
                        };
                      }}
                      onSelect={handleMessageSelection}
                      onKeyDown={(event) => {
                        if (
                          event.key === "Enter" &&
                          !event.shiftKey &&
                          !event.nativeEvent.isComposing
                        ) {
                          event.preventDefault();
                          event.currentTarget.form?.requestSubmit();
                        }
                      }}
                      rows={1}
                      maxLength={5000}
                      placeholder="Write a message..."
                      className="max-h-32 min-h-12 flex-1 resize-y rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-blue-500 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                    />

                    <button
                      type="submit"
                      disabled={
                        (!messageInput.trim() &&
                          selectedAttachments.length === 0) ||
                        sending
                      }
                      aria-label="Send message"
                      className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-blue-600 text-white transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50"
                    >
                      {sending ? (
                        <LoaderCircle size={19} className="animate-spin" />
                      ) : (
                        <Send size={19} />
                      )}
                    </button>
                  </div>

                  <div className="mt-2 flex flex-wrap items-center justify-between gap-2 px-1 text-[11px] text-slate-400">
                    <span>Enter to send · Shift + Enter for a new line</span>
                    <span>JPG, PNG, WEBP, PDF, DOC, DOCX, TXT · 5 MB each</span>
                  </div>

                  {chatError && (
                    <p className="mt-2 text-xs text-red-500">{chatError}</p>
                  )}
                </form>
              )}
            </>
          ) : (
            <div className="hidden flex-1 flex-col items-center justify-center p-8 text-center lg:flex">
              <div className="mb-5 flex h-20 w-20 items-center justify-center rounded-3xl bg-blue-100 text-blue-600 dark:bg-blue-500/15 dark:text-blue-400">
                <MessageSquare size={38} />
              </div>

              <h2 className="text-xl font-bold text-slate-900 dark:text-white">
                Your messages, your connections.
              </h2>

              <p className="mt-2 max-w-sm text-sm leading-6 text-slate-500 dark:text-slate-400">
                Select a conversation or start a new one to begin chatting.
              </p>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}

export default MessagesPage;
