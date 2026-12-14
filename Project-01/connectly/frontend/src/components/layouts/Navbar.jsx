import { useCallback, useEffect, useState } from "react";
import { Link, NavLink, useNavigate } from "react-router-dom";
import { useTheme } from "../../context/ThemeContext";
import { useAuth } from "../../context/AuthContext";

import {
  Bell,
  Home,
  Menu,
  Search,
  UserRound,
  X,
  Sun,
  Moon,
  LogOut,
  Users,
  ChevronDown,
  Compass,
  Bookmark,
  Settings,
  MessageCircle,
  LoaderCircle,
  AlertCircle,
} from "lucide-react";

import { getUnreadNotificationCount } from "../../services/notificationService";
import { searchUsers } from "../../services/userService";

const mobileMenuItems = [
  { name: "Home", path: "/feed", icon: Home, end: true },
  { name: "Explore People", path: "/explore", icon: Compass },
  { name: "My Profile", path: "/profile", icon: UserRound },
  { name: "Friends", path: "/friends", icon: Users },
  { name: "Messages", path: "/messages", icon: MessageCircle },
  { name: "Saved Posts", path: "/saved", icon: Bookmark },
  { name: "Settings", path: "/settings", icon: Settings },
];

function Navbar({ onOpenNotifications }) {
  const { theme, toggleTheme } = useTheme();
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [isProfileOpen, setIsProfileOpen] = useState(false);
  const [unreadCount, setUnreadCount] = useState(0);

  // Navbar search states
  const [searchQuery, setSearchQuery] = useState("");
  const [searchResults, setSearchResults] = useState([]);
  const [isSearching, setIsSearching] = useState(false);
  const [searchError, setSearchError] = useState("");
  const [isSearchOpen, setIsSearchOpen] = useState(false);

  const fetchUnreadCount = useCallback(async () => {
    if (!user) {
      setUnreadCount(0);
      return;
    }

    try {
      const response = await getUnreadNotificationCount();
      setUnreadCount(response.unreadCount || 0);
    } catch (error) {
      console.error("Unable to fetch unread notifications:", error);
    }
  }, [user]);

  useEffect(() => {
    fetchUnreadCount();

    if (!user) return;

    const handleFocus = () => fetchUnreadCount();

    window.addEventListener("focus", handleFocus);
    window.addEventListener("connectly:notifications-updated", handleFocus);

    const interval = window.setInterval(fetchUnreadCount, 60000);

    return () => {
      window.removeEventListener("focus", handleFocus);
      window.removeEventListener(
        "connectly:notifications-updated",
        handleFocus,
      );
      window.clearInterval(interval);
    };
  }, [fetchUnreadCount, user]);

  // Debounced Navbar Search
  useEffect(() => {
    const query = searchQuery.trim();

    if (query.length < 2) {
      setSearchResults([]);
      setIsSearching(false);
      setSearchError("");
      return;
    }

    let isActive = true;

    const timeoutId = window.setTimeout(async () => {
      try {
        setIsSearching(true);
        setSearchError("");

        const response = await searchUsers(query, 1, 5);

        if (!isActive) return;

        setSearchResults(response.users || []);
      } catch (error) {
        if (!isActive) return;

        setSearchResults([]);
        setSearchError(
          error.response?.data?.message ||
            error.message ||
            "Unable to search people.",
        );
      } finally {
        if (isActive) {
          setIsSearching(false);
        }
      }
    }, 400);

    return () => {
      isActive = false;
      window.clearTimeout(timeoutId);
    };
  }, [searchQuery]);

  const handleSearchChange = (event) => {
    setSearchQuery(event.target.value);
    setIsSearchOpen(true);
  };

  const clearSearch = () => {
    setSearchQuery("");
    setSearchResults([]);
    setSearchError("");
    setIsSearching(false);
    setIsSearchOpen(false);
  };

  const handleSearchResultClick = (person) => {
    if (!person?._id) return;

    clearSearch();
    closeMobileMenu();
    navigate(`/profile/${person._id}`);
  };

  const handleSearchFocus = () => {
    setIsSearchOpen(true);
  };

  const navLinkClass = ({ isActive }) =>
    `flex items-center gap-3 rounded-xl px-4 py-3 text-sm font-semibold transition-all duration-200 ${
      isActive
        ? "bg-blue-50 text-blue-600 dark:bg-blue-500/10 dark:text-blue-400"
        : "text-slate-500 hover:bg-slate-100 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-white"
    }`;

  const closeMobileMenu = () => setIsMobileMenuOpen(false);

  const handleLogout = () => {
    logout();
    setIsProfileOpen(false);
    closeMobileMenu();
    clearSearch();
    setUnreadCount(0);
    navigate("/login");
  };

  const openNotifications = () => {
    setIsProfileOpen(false);
    closeMobileMenu();
    clearSearch();
    onOpenNotifications?.();
  };

  const displayName = user?.fullName || user?.username || "User";

  return (
    <header className="sticky top-0 z-50 border-b border-slate-200/80 bg-white/90 backdrop-blur-xl dark:border-slate-800 dark:bg-[#0b1120]/90">
      <div className="mx-auto flex min-h-[100px] max-w-[1440px] items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
        {/* Brand */}
        <Link
          to="/feed"
          onClick={closeMobileMenu}
          className="flex shrink-0 flex-col items-center justify-center gap-1"
        >
          <img
            src="/images/connectly-logo-universal.png"
            alt="Connectly"
            className="h-8 w-auto object-contain"
          />
        </Link>

        {/* Desktop Search */}
        <div className="relative hidden max-w-[440px] flex-1 lg:block">
          <div
            className={`group flex items-center gap-3 rounded-2xl border border-transparent bg-slate-100 px-4 py-3 transition-all focus-within:border-blue-300 focus-within:bg-white focus-within:ring-4 focus-within:ring-blue-500/10 dark:bg-slate-900 dark:focus-within:border-blue-500/50 dark:focus-within:bg-slate-900 ${
              isSearchOpen
                ? "border-blue-300 bg-white ring-4 ring-blue-500/10 dark:border-blue-500/50 dark:bg-slate-900"
                : ""
            }`}
          >
            <Search
              size={19}
              className="shrink-0 text-slate-400 transition-colors group-focus-within:text-blue-500"
            />

            <input
              type="text"
              value={searchQuery}
              onChange={handleSearchChange}
              onFocus={handleSearchFocus}
              onKeyDown={(event) => {
                if (event.key === "Escape") {
                  clearSearch();
                }
              }}
              placeholder="Search people..."
              autoComplete="off"
              aria-label="Search people"
              aria-expanded={isSearchOpen}
              className="w-full bg-transparent text-sm font-medium text-slate-700 outline-none placeholder:text-slate-400 dark:text-slate-200"
            />

            {isSearching ? (
              <LoaderCircle
                size={17}
                className="shrink-0 animate-spin text-blue-500"
              />
            ) : searchQuery ? (
              <button
                type="button"
                onClick={clearSearch}
                aria-label="Clear search"
                className="shrink-0 text-slate-400 transition hover:text-slate-700 dark:hover:text-white"
              >
                <X size={17} />
              </button>
            ) : (
              <span className="hidden rounded-lg border border-slate-200 bg-white px-2 py-1 text-[10px] font-semibold text-slate-400 dark:border-slate-700 dark:bg-slate-800 lg:block">
                Search
              </span>
            )}
          </div>

          {/* Search Results Dropdown */}
          {isSearchOpen && searchQuery.trim().length >= 2 && (
            <>
              <button
                type="button"
                aria-label="Close search results"
                className="fixed inset-0 z-40 cursor-default"
                onClick={() => setIsSearchOpen(false)}
              />

              <div className="absolute left-0 right-0 top-full z-50 mt-3 overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xl shadow-slate-900/10 dark:border-slate-800 dark:bg-slate-900">
                <div className="flex items-center justify-between border-b border-slate-100 px-4 py-3 dark:border-slate-800">
                  <div className="flex items-center gap-2">
                    <Users size={16} className="text-blue-500" />
                    <span className="text-xs font-bold text-slate-700 dark:text-slate-200">
                      People
                    </span>
                  </div>

                  <span className="text-[11px] text-slate-400">
                    {searchResults.length > 0
                      ? `${searchResults.length} results`
                      : "Search Connectly"}
                  </span>
                </div>

                {isSearching ? (
                  <div className="flex items-center justify-center gap-3 px-4 py-8">
                    <LoaderCircle
                      size={20}
                      className="animate-spin text-blue-600"
                    />
                    <span className="text-sm text-slate-500 dark:text-slate-400">
                      Finding people...
                    </span>
                  </div>
                ) : searchError ? (
                  <div className="flex items-center gap-3 px-4 py-6 text-sm text-red-500">
                    <AlertCircle size={19} />
                    <span>{searchError}</span>
                  </div>
                ) : searchResults.length > 0 ? (
                  <div className="max-h-[350px] overflow-y-auto p-2">
                    {searchResults.map((person) => (
                      <button
                        key={person._id}
                        type="button"
                        onClick={() => handleSearchResultClick(person)}
                        className="flex w-full items-center gap-3 rounded-xl p-3 text-left transition hover:bg-slate-50 dark:hover:bg-slate-800"
                      >
                        {person.avatar ? (
                          <img
                            src={person.avatar}
                            alt={person.fullName || person.username}
                            className="h-11 w-11 shrink-0 rounded-xl object-cover"
                          />
                        ) : (
                          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-blue-100 text-sm font-bold text-blue-600 dark:bg-blue-500/10 dark:text-blue-400">
                            {(person.fullName || person.username || "U")
                              .charAt(0)
                              .toUpperCase()}
                          </div>
                        )}

                        <div className="min-w-0 flex-1">
                          <p className="truncate text-sm font-bold text-slate-800 dark:text-white">
                            {person.fullName || "Connectly User"}
                          </p>

                          <p className="mt-0.5 truncate text-xs text-blue-600 dark:text-blue-400">
                            @{person.username}
                          </p>
                        </div>

                        <UserRound
                          size={17}
                          className="shrink-0 text-slate-400"
                        />
                      </button>
                    ))}
                  </div>
                ) : (
                  <div className="px-4 py-8 text-center">
                    <Search
                      size={25}
                      className="mx-auto text-slate-300 dark:text-slate-600"
                    />

                    <p className="mt-3 text-sm font-semibold text-slate-700 dark:text-slate-200">
                      No people found
                    </p>

                    <p className="mt-1 text-xs text-slate-400">
                      Try another name or username.
                    </p>
                  </div>
                )}
              </div>
            </>
          )}
        </div>

        {/* Desktop Navigation */}
        <nav className="hidden items-center gap-1 md:flex">
          <NavLink to="/feed" className={navLinkClass}>
            <Home size={18} />
            <span>Home</span>
          </NavLink>

          <button
            type="button"
            onClick={toggleTheme}
            aria-label="Toggle theme"
            title="Toggle theme"
            className="rounded-xl p-3 text-slate-500 transition-all hover:bg-slate-100 hover:text-blue-600 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-blue-400"
          >
            {theme === "light" ? <Moon size={20} /> : <Sun size={20} />}
          </button>

          {user && (
            <button
              type="button"
              onClick={openNotifications}
              aria-label="Open notifications"
              className="relative rounded-xl p-3 text-slate-500 transition-all hover:bg-slate-100 hover:text-blue-600 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-blue-400"
            >
              <Bell size={20} />

              {unreadCount > 0 && (
                <span className="absolute right-1 top-1 flex h-[18px] min-w-[18px] items-center justify-center rounded-full border-2 border-white bg-red-500 px-1 text-[9px] font-extrabold leading-none text-white dark:border-[#0b1120]">
                  {unreadCount > 99 ? "99+" : unreadCount}
                </span>
              )}
            </button>
          )}

          {user ? (
            <div className="relative ml-2">
              <button
                type="button"
                onClick={() => setIsProfileOpen((prev) => !prev)}
                aria-expanded={isProfileOpen}
                className="flex items-center gap-2 rounded-2xl border border-slate-200 px-2.5 py-2 transition-all hover:border-blue-200 hover:bg-blue-50/50 dark:border-slate-800 dark:hover:border-slate-700 dark:hover:bg-slate-900"
              >
                {user.avatar ? (
                  <img
                    src={user.avatar}
                    alt={displayName}
                    className="h-9 w-9 rounded-xl object-cover"
                  />
                ) : (
                  <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-blue-100 text-sm font-bold text-blue-600 dark:bg-blue-500/10 dark:text-blue-400">
                    {displayName.charAt(0).toUpperCase()}
                  </div>
                )}

                <div className="hidden text-left xl:block">
                  <p className="max-w-28 truncate text-sm font-bold text-slate-800 dark:text-white">
                    {displayName}
                  </p>
                  <p className="text-[11px] text-slate-400">My account</p>
                </div>

                <ChevronDown size={16} className="text-slate-400" />
              </button>

              {isProfileOpen && (
                <>
                  <button
                    type="button"
                    aria-label="Close profile menu"
                    className="fixed inset-0 z-40 cursor-default"
                    onClick={() => setIsProfileOpen(false)}
                  />

                  <div className="absolute right-0 top-14 z-50 w-64 overflow-hidden rounded-2xl border border-slate-200 bg-white p-2 shadow-xl shadow-slate-900/10 dark:border-slate-800 dark:bg-slate-900">
                    <div className="border-b border-slate-100 px-3 py-3 dark:border-slate-800">
                      <p className="truncate text-sm font-bold text-slate-900 dark:text-white">
                        {displayName}
                      </p>
                      <p className="truncate text-xs text-slate-400">
                        {user.email}
                      </p>
                    </div>

                    <Link
                      to="/profile"
                      onClick={() => setIsProfileOpen(false)}
                      className="mt-2 flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium text-slate-600 transition-colors hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800"
                    >
                      <UserRound size={18} />
                      My Profile
                    </Link>

                    <button
                      type="button"
                      onClick={handleLogout}
                      className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-semibold text-red-600 transition-colors hover:bg-red-50 dark:text-red-400 dark:hover:bg-red-500/10"
                    >
                      <LogOut size={18} />
                      Logout
                    </button>
                  </div>
                </>
              )}
            </div>
          ) : (
            <Link
              to="/login"
              className="rounded-xl bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white shadow-lg shadow-blue-600/20 transition-all hover:bg-blue-700"
            >
              Login
            </Link>
          )}
        </nav>

        {/* Mobile Controls */}
        <div className="flex items-center gap-2 md:hidden">
          {user && (
            <button
              type="button"
              onClick={openNotifications}
              aria-label="Open notifications"
              title="Notifications"
              className="relative rounded-xl p-2.5 text-slate-600 transition hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800"
            >
              <Bell size={20} />

              {unreadCount > 0 && (
                <span className="absolute right-0.5 top-0.5 flex h-[17px] min-w-[17px] items-center justify-center rounded-full border-2 border-white bg-red-500 px-1 text-[9px] font-extrabold text-white dark:border-[#0b1120]">
                  {unreadCount > 99 ? "99+" : unreadCount}
                </span>
              )}
            </button>
          )}

          <button
            type="button"
            onClick={toggleTheme}
            aria-label="Toggle theme"
            className="rounded-xl p-2.5 text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800"
          >
            {theme === "light" ? <Moon size={20} /> : <Sun size={20} />}
          </button>

          <button
            type="button"
            aria-label={isMobileMenuOpen ? "Close menu" : "Open menu"}
            aria-expanded={isMobileMenuOpen}
            onClick={() => setIsMobileMenuOpen((prev) => !prev)}
            className="rounded-xl p-2.5 text-slate-700 hover:bg-slate-100 dark:text-white dark:hover:bg-slate-800"
          >
            {isMobileMenuOpen ? <X size={22} /> : <Menu size={22} />}
          </button>
        </div>
      </div>

      {/* Mobile Navigation */}
      {isMobileMenuOpen && (
        <div className="max-h-[calc(100dvh-100px)] overflow-y-auto overscroll-contain border-t border-slate-200 bg-white px-4 py-5 dark:border-slate-800 dark:bg-[#0b1120] md:hidden">
          {/* Mobile Search */}
          <div className="mb-5">
            <div className="flex items-center gap-3 rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 dark:border-slate-700 dark:bg-slate-900">
              <Search size={19} className="text-slate-400" />

              <input
                type="text"
                value={searchQuery}
                onChange={handleSearchChange}
                onFocus={handleSearchFocus}
                placeholder="Search people..."
                autoComplete="off"
                className="w-full bg-transparent text-sm text-slate-800 outline-none placeholder:text-slate-400 dark:text-white"
              />

              {isSearching ? (
                <LoaderCircle
                  size={17}
                  className="animate-spin text-blue-500"
                />
              ) : searchQuery ? (
                <button
                  type="button"
                  onClick={clearSearch}
                  aria-label="Clear search"
                  className="text-slate-400"
                >
                  <X size={17} />
                </button>
              ) : null}
            </div>

            {isSearchOpen && searchQuery.trim().length >= 2 && (
              <div className="mt-2 overflow-hidden rounded-xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900">
                {isSearching ? (
                  <p className="p-4 text-center text-sm text-slate-500">
                    Searching people...
                  </p>
                ) : searchError ? (
                  <p className="p-4 text-center text-sm text-red-500">
                    {searchError}
                  </p>
                ) : searchResults.length > 0 ? (
                  searchResults.map((person) => (
                    <button
                      key={person._id}
                      type="button"
                      onClick={() => handleSearchResultClick(person)}
                      className="flex w-full items-center gap-3 border-b border-slate-100 p-3 text-left last:border-0 dark:border-slate-800"
                    >
                      {person.avatar ? (
                        <img
                          src={person.avatar}
                          alt={person.fullName || person.username}
                          className="h-10 w-10 rounded-xl object-cover"
                        />
                      ) : (
                        <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-blue-100 font-bold text-blue-600 dark:bg-blue-500/10 dark:text-blue-400">
                          {(person.fullName || person.username || "U")
                            .charAt(0)
                            .toUpperCase()}
                        </div>
                      )}

                      <div className="min-w-0">
                        <p className="truncate text-sm font-bold text-slate-800 dark:text-white">
                          {person.fullName || "Connectly User"}
                        </p>
                        <p className="truncate text-xs text-blue-500">
                          @{person.username}
                        </p>
                      </div>
                    </button>
                  ))
                ) : (
                  <p className="p-4 text-center text-sm text-slate-500">
                    No people found.
                  </p>
                )}
              </div>
            )}
          </div>

          {user && (
            <div className="mb-4 flex items-center gap-3 rounded-2xl border border-slate-200 p-3 dark:border-slate-800">
              {user.avatar ? (
                <img
                  src={user.avatar}
                  alt={displayName}
                  className="h-11 w-11 rounded-xl object-cover"
                />
              ) : (
                <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-blue-100 font-bold text-blue-600 dark:bg-blue-500/10 dark:text-blue-400">
                  {displayName.charAt(0).toUpperCase()}
                </div>
              )}

              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-bold text-slate-900 dark:text-white">
                  {displayName}
                </p>
                <p className="truncate text-xs text-slate-400">{user.email}</p>
              </div>
            </div>
          )}

          <nav className="flex flex-col gap-1.5">
            {mobileMenuItems.map((item) => {
              const Icon = item.icon;

              return (
                <NavLink
                  key={item.path}
                  to={item.path}
                  end={item.end}
                  onClick={closeMobileMenu}
                  className={navLinkClass}
                >
                  <Icon size={19} />
                  <span>{item.name}</span>
                </NavLink>
              );
            })}

            {user && (
              <button
                type="button"
                onClick={openNotifications}
                className="flex items-center justify-between rounded-xl px-4 py-3 text-left text-sm font-semibold text-slate-500 transition hover:bg-slate-100 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-white"
              >
                <span className="flex items-center gap-3">
                  <Bell size={19} />
                  Notifications
                </span>

                {unreadCount > 0 && (
                  <span className="rounded-full bg-red-500 px-2 py-0.5 text-[10px] font-bold text-white">
                    {unreadCount > 99 ? "99+" : unreadCount}
                  </span>
                )}
              </button>
            )}

            {user ? (
              <button
                type="button"
                onClick={handleLogout}
                className="mt-2 flex items-center gap-3 rounded-xl px-4 py-3 text-left text-sm font-semibold text-red-600 transition-colors hover:bg-red-50 dark:text-red-400 dark:hover:bg-red-500/10"
              >
                <LogOut size={19} />
                Logout
              </button>
            ) : (
              <Link
                to="/login"
                onClick={closeMobileMenu}
                className="mt-2 rounded-xl bg-blue-600 px-4 py-3 text-center text-sm font-semibold text-white"
              >
                Login
              </Link>
            )}
          </nav>

          <p className="mt-5 border-t border-slate-200 pt-4 text-center text-xs text-slate-400 dark:border-slate-800">
            © 2026 Connectly · Connect. Share. Grow.
          </p>
        </div>
      )}
    </header>
  );
}

export default Navbar;
