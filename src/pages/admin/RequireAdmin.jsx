import { Link, Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '../../lib/AuthContext';

export default function RequireAdmin({ children }) {
  const { user, isAdmin, loading, signOut } = useAuth();
  const location = useLocation();

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-50 dark:bg-[#0b0f17]">
        <p className="text-sm text-slate-600 dark:text-slate-400">
          Checking session...
        </p>
      </div>
    );
  }

  if (!user) {
    return <Navigate to="/admin/login" state={{ from: location }} replace />;
  }

  if (!isAdmin) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-50 px-4 dark:bg-[#0b0f17]">
        <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-8 text-center dark:border-slate-800 dark:bg-[#121826]">
          <h1 className="font-display text-2xl font-bold text-slate-900 dark:text-white">
            Admin access required
          </h1>
          <p className="mt-2 text-sm text-slate-600 dark:text-slate-400">
            Your account ({user.email}) is signed in, but is not marked as an administrator in <code className="font-mono">profiles.is_admin</code>.
          </p>
          <div className="mt-6 flex flex-wrap justify-center gap-3">
            <button
              type="button"
              onClick={() => signOut()}
              className="h-10 rounded-lg border border-slate-200 px-4 text-sm font-medium text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
            >
              Sign out
            </button>
            <Link
              to="/"
              className="inline-flex h-10 items-center rounded-lg bg-pink-600 px-4 text-sm font-medium text-white hover:bg-pink-700"
            >
              Back to blog
            </Link>
          </div>
        </div>
      </div>
    );
  }

  return children;
}
