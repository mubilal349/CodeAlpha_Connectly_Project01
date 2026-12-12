import { FileText, Sparkles } from "lucide-react";

import PostCard from "../feed/PostCard";

function ProfilePostList({
  posts = [],
  isLoading = false,
  error = "",
  onPostDeleted,
}) {
  if (isLoading) {
    return (
      <div className="flex flex-col items-center justify-center rounded-2xl border border-slate-200 bg-white px-5 py-16 shadow-sm dark:border-slate-800 dark:bg-slate-900">
        <div className="h-10 w-10 animate-spin rounded-full border-4 border-blue-100 border-t-blue-600 dark:border-slate-700 dark:border-t-blue-400" />

        <p className="mt-4 text-sm font-semibold text-slate-600 dark:text-slate-300">
          Loading posts...
        </p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="rounded-2xl border border-red-200 bg-red-50 px-5 py-10 text-center dark:border-red-500/20 dark:bg-red-500/10">
        <p className="text-sm font-semibold text-red-600 dark:text-red-400">
          {error}
        </p>
      </div>
    );
  }

  if (!posts.length) {
    return (
      <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-slate-300 bg-white px-5 py-16 text-center dark:border-slate-700 dark:bg-slate-900">
        <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-blue-50 text-blue-600 dark:bg-blue-500/10 dark:text-blue-400">
          <FileText size={28} />
        </div>

        <h3 className="mt-5 text-lg font-bold text-slate-900 dark:text-white">
          No posts yet
        </h3>

        <p className="mt-2 max-w-sm text-sm leading-6 text-slate-500 dark:text-slate-400">
          This user hasn't shared anything yet. When they publish posts, they'll
          appear here.
        </p>

        <div className="mt-5 flex items-center gap-2 text-xs font-semibold text-blue-600 dark:text-blue-400">
          <Sparkles size={15} />
          Your Connectly story starts here
        </div>
      </div>
    );
  }

  return (
    <section className="space-y-5">
      {posts.map((post) => (
        <PostCard key={post._id} post={post} onPostDeleted={onPostDeleted} />
      ))}
    </section>
  );
}

export default ProfilePostList;
