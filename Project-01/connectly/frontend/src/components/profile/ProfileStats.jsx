import { FileText, Users, UserRoundCheck } from "lucide-react";

function ProfileStats({
  postsCount = 0,
  followersCount = 0,
  followingCount = 0,
  onFollowersClick,
  onFollowingClick,
}) {
  const stats = [
    {
      label: "Posts",
      value: postsCount,
      icon: FileText,
      iconStyle:
        "bg-blue-50 text-blue-600 dark:bg-blue-500/10 dark:text-blue-400",
    },
    {
      label: "Followers",
      value: followersCount,
      icon: Users,
      iconStyle:
        "bg-violet-50 text-violet-600 dark:bg-violet-500/10 dark:text-violet-400",
      onClick: onFollowersClick,
    },
    {
      label: "Following",
      value: followingCount,
      icon: UserRoundCheck,
      iconStyle:
        "bg-emerald-50 text-emerald-600 dark:bg-emerald-500/10 dark:text-emerald-400",
      onClick: onFollowingClick,
    },
  ];

  return (
    <section className="grid grid-cols-3 gap-3 sm:gap-4">
      {stats.map((stat) => {
        const Icon = stat.icon;

        return (
          <button
            key={stat.label}
            type="button"
            onClick={stat.onClick}
            disabled={!stat.onClick}
            className={`group rounded-2xl border border-slate-200 bg-white p-3 text-left shadow-sm transition duration-200 dark:border-slate-800 dark:bg-slate-900 sm:p-5 ${
              stat.onClick
                ? "cursor-pointer hover:-translate-y-0.5 hover:border-blue-200 hover:shadow-md dark:hover:border-slate-700"
                : "cursor-default"
            }`}
          >
            <div className="flex items-center justify-between gap-2">
              <span className="text-[11px] font-semibold text-slate-500 dark:text-slate-400 sm:text-sm">
                {stat.label}
              </span>

              <span
                className={`hidden h-9 w-9 items-center justify-center rounded-xl sm:flex ${stat.iconStyle}`}
              >
                <Icon size={18} />
              </span>
            </div>

            <div className="mt-2 flex items-center gap-2">
              <span className="text-xl font-bold tracking-tight text-slate-900 dark:text-white sm:text-2xl">
                {(Number(stat.value) || 0).toLocaleString()}
              </span>

              <Icon size={15} className="text-slate-400 sm:hidden" />
            </div>
          </button>
        );
      })}
    </section>
  );
}

export default ProfileStats;
