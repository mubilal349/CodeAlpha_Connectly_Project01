import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { io } from "socket.io-client";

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
} from "lucide-react";

import { useAuth } from "../../context/AuthContext";

import { getToken } from "../../utils/auth";

import {
  getConversations,
  createOrGetConversation,
  getMessages,
  sendMessage,
  markMessagesAsRead,
} from "../../services/messageService";

import { getFollowers, getFollowing } from "../../services/followService";

const SOCKET_URL = "http://127.0.0.1:5001";

function getInitials(name = "Connectly User") {
  return name
    .trim()
    .split(/\s+/)
    .map((word) => word[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();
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

function MessagesPage() {
  const { user } = useAuth();

  const [conversations, setConversations] = useState([]);
  const [followers, setFollowers] = useState([]);
  const [following, setFollowing] = useState([]);

  const [selectedConversation, setSelectedConversation] = useState(null);

  const [messages, setMessages] = useState([]);
  const [messageInput, setMessageInput] = useState("");

  const [searchQuery, setSearchQuery] = useState("");
  const [activeTab, setActiveTab] = useState("all");
  const [showPeople, setShowPeople] = useState(false);
  const [mobileChatOpen, setMobileChatOpen] = useState(false);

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
  const socketRef = useRef(null);

  const currentUserId = user?._id?.toString();

  // Keep the current conversation available to the socket listener.
  const selectedConversationRef = useRef(null);
  selectedConversationRef.current = selectedConversation;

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

  // Initial conversations
  useEffect(() => {
    fetchConversations();
  }, [fetchConversations]);

  // Real-time Socket.IO connection
  useEffect(() => {
    if (!currentUserId) return;

    const token = getToken();

    if (!token) return;

    const socket = io(SOCKET_URL, {
      auth: {
        token,
      },
      transports: ["websocket", "polling"],
    });

    socketRef.current = socket;

    socket.on("connect", () => {
      console.log("Connectly real-time messaging connected.");
    });

    socket.on("connect_error", (err) => {
      console.error("Socket connection error:", err.message);
    });

    // Receive new messages in real time.
    socket.on("message:new", (newMessage) => {
      if (!newMessage?._id) return;

      const conversationId =
        typeof newMessage.conversation === "object"
          ? newMessage.conversation?._id?.toString()
          : newMessage.conversation?.toString();

      if (!conversationId) return;

      // Update the conversation preview and ordering.
      setConversations((previousConversations) => {
        const updatedConversations = previousConversations.map(
          (conversation) => {
            if (conversation._id.toString() !== conversationId) {
              return conversation;
            }

            return {
              ...conversation,
              lastMessage: newMessage,
              lastMessageAt: newMessage.createdAt,
            };
          },
        );

        return updatedConversations.sort(
          (a, b) =>
            new Date(b.lastMessageAt || b.updatedAt).getTime() -
            new Date(a.lastMessageAt || a.updatedAt).getTime(),
        );
      });

      // Update the selected chat if this conversation is open.
      const activeConversation = selectedConversationRef.current;

      if (activeConversation?._id?.toString() === conversationId) {
        setMessages((previousMessages) => {
          const alreadyExists = previousMessages.some(
            (message) => message._id === newMessage._id,
          );

          if (alreadyExists) return previousMessages;

          return [...previousMessages, newMessage];
        });

        const senderId =
          typeof newMessage.sender === "object"
            ? newMessage.sender?._id?.toString()
            : newMessage.sender?.toString();

        // Automatically mark incoming messages as read
        // when their conversation is currently open.
        if (senderId !== currentUserId) {
          markMessagesAsRead(conversationId).catch((err) => {
            console.error("Unable to mark incoming message as read:", err);
          });
        }
      }
    });

    return () => {
      socket.off("message:new");
      socket.disconnect();

      if (socketRef.current === socket) {
        socketRef.current = null;
      }
    };
  }, [currentUserId]);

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

    if (activeTab === "followers") {
      people = followers;
    } else if (activeTab === "following") {
      people = following;
    }

    const query = searchQuery.trim().toLowerCase();

    if (!query) return people;

    return people.filter((person) => {
      return (
        (person.fullName || "").toLowerCase().includes(query) ||
        (person.username || "").toLowerCase().includes(query)
      );
    });
  }, [allPeople, followers, following, activeTab, searchQuery]);

  const scrollToBottom = useCallback(() => {
    messagesEndRef.current?.scrollIntoView({
      behavior: "smooth",
    });
  }, []);

  const openConversation = useCallback(
    async (conversation) => {
      if (!conversation?._id) return;

      setSelectedConversation(conversation);
      setShowPeople(false);
      setMobileChatOpen(true);
      setMessages([]);
      setChatError("");
      setMessageInput("");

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
        setChatError(err.message || "Unable to load messages.");
      } finally {
        setMessagesLoading(false);
      }
    },
    [fetchConversations],
  );

  useEffect(() => {
    scrollToBottom();
  }, [messages, scrollToBottom]);

  const handleOpenPeople = () => {
    setShowPeople(true);
    setMobileChatOpen(false);
    setSelectedConversation(null);
    setSearchQuery("");
    setActionError("");
    setChatError("");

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

  const handleSendMessage = async (event) => {
    event.preventDefault();

    const content = messageInput.trim();

    if (!content || !selectedConversation || sending) return;

    try {
      setSending(true);
      setChatError("");
      setMessageInput("");

      const response = await sendMessage(selectedConversation._id, content);

      // The backend returns the actual message in response.data.
      const sentMessage = response.data;

      if (!sentMessage?._id) {
        throw new Error("The server did not return the sent message.");
      }

      // Prevent duplicates if the socket event arrived first.
      setMessages((previousMessages) => {
        const alreadyExists = previousMessages.some(
          (message) => message._id === sentMessage._id,
        );

        if (alreadyExists) return previousMessages;

        return [...previousMessages, sentMessage];
      });

      // Update the conversation preview immediately.
      setConversations((previousConversations) =>
        previousConversations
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
    } catch (err) {
      setMessageInput(content);
      setChatError(err.message || "Unable to send message.");
    } finally {
      setSending(false);
      inputRef.current?.focus();
    }
  };

  const selectedOtherUser = selectedConversation?.participants?.find(
    (participant) => participant._id?.toString() !== currentUserId,
  );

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
      <div className="grid h-[calc(100dvh-230px)] min-h-[540px] overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm dark:border-slate-800 dark:bg-slate-900 lg:grid-cols-[340px_minmax(0,1fr)]">
        {/* Sidebar */}
        <aside
          className={`min-w-0 flex-col border-slate-200 dark:border-slate-800 lg:flex lg:border-r ${
            mobileChatOpen ? "hidden" : "flex"
          }`}
        >
          <div className="border-b border-slate-200 p-5 dark:border-slate-800">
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

          {/* People */}
          {showPeople && (
            <div className="min-h-0 flex-1 overflow-y-auto">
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

          {/* Conversations */}
          {!showPeople && (
            <div className="min-h-0 flex-1 overflow-y-auto">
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
                          {conversation.lastMessage?.content ||
                            "Start a conversation"}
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
          className={`min-w-0 flex-col ${
            mobileChatOpen ? "flex" : "hidden lg:flex"
          }`}
        >
          {selectedConversation && selectedOtherUser ? (
            <>
              {/* Chat Header */}
              <div className="flex items-center gap-3 border-b border-slate-200 px-4 py-4 dark:border-slate-800">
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

              {/* Messages */}
              <div className="flex min-h-0 flex-1 flex-col overflow-y-auto bg-slate-50/70 px-4 py-5 dark:bg-slate-950/30 sm:px-6">
                {messagesLoading && (
                  <div className="flex flex-1 items-center justify-center">
                    <LoaderCircle
                      size={30}
                      className="animate-spin text-blue-600"
                    />
                  </div>
                )}

                {!messagesLoading && chatError && (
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

                {!messagesLoading && !chatError && messages.length === 0 && (
                  <div className="m-auto text-center">
                    <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-2xl bg-blue-100 text-blue-600 dark:bg-blue-500/15 dark:text-blue-400">
                      <MessageCircle size={30} />
                    </div>

                    <h3 className="font-bold text-slate-800 dark:text-white">
                      Say hello!
                    </h3>

                    <p className="mt-2 text-sm text-slate-500 dark:text-slate-400">
                      Send your first message to{" "}
                      {selectedOtherUser.fullName || selectedOtherUser.username}
                      .
                    </p>
                  </div>
                )}

                {!messagesLoading &&
                  !chatError &&
                  messages.map((message) => {
                    const isOwnMessage =
                      message.sender?._id?.toString() === currentUserId ||
                      message.sender?.toString() === currentUserId;

                    return (
                      <div
                        key={message._id}
                        className={`mb-4 flex ${
                          isOwnMessage ? "justify-end" : "justify-start"
                        }`}
                      >
                        <div
                          className={`max-w-[85%] rounded-2xl px-4 py-3 shadow-sm sm:max-w-[70%] ${
                            isOwnMessage
                              ? "rounded-br-md bg-blue-600 text-white"
                              : "rounded-bl-md border border-slate-200 bg-white text-slate-800 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
                          }`}
                        >
                          <p className="whitespace-pre-wrap break-words text-sm leading-6">
                            {message.content}
                          </p>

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
              <form
                onSubmit={handleSendMessage}
                className="border-t border-slate-200 bg-white p-3 dark:border-slate-800 dark:bg-slate-900 sm:p-4"
              >
                <div className="flex items-end gap-2">
                  <textarea
                    ref={inputRef}
                    value={messageInput}
                    onChange={(event) => setMessageInput(event.target.value)}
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
                    disabled={!messageInput.trim() || sending}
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

                <p className="mt-2 px-1 text-[11px] text-slate-400">
                  Press Enter to send · Shift + Enter for a new line
                </p>
              </form>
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
