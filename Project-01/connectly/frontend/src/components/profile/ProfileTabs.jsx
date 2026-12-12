import { FileText, UserRound } from "lucide-react";

function ProfileTabs({ activeTab = "posts", onTabChange }) {
  const tabs = [
    {
      id: "posts",
      label: "Posts",
      icon: FileText,
    },
    {
      id: "about",
      label: "About",
      icon: UserRound,
    },
  ];

  return (
    <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm dark:border-slate-800 dark:bg-slate-900">
      <div className="flex items-center gap-2 border-b border-slate-100 px-3 dark:border-slate-800 sm:px-5">
        {tabs.map((tab) => {
          const Icon = tab.icon;
          const isActive = activeTab === tab.id;

          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => onTabChange?.(tab.id)}
              className={`relative flex items-center gap-2 px-4 py-4 text-sm font-semibold transition sm:px-6 ${
                isActive
                  ? "text-blue-600 dark:text-blue-400"
                  : "text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white"
              }`}
            >
              <Icon size={17} />
              {tab.label}

              {isActive && (
                <span className="absolute inset-x-3 bottom-0 h-0.5 rounded-full bg-blue-600 dark:bg-blue-400 sm:inset-x-5" />
              )}
            </button>
          );
        })}
      </div>
    </div>
  );
}

export default ProfileTabs;
