import { Link } from 'react-router-dom';

/** Shown for any URL that doesn't match a route (Step 90). */
function NotFoundPage() {
  return (
    <div className="py-16 text-center">
      <p className="text-sm font-semibold text-indigo-600">404</p>
      <h1 className="mt-2 text-2xl font-bold">Page not found</h1>
      <p className="mt-2 text-slate-600">The page you are looking for doesn&apos;t exist.</p>
      <Link to="/" className="mt-6 inline-block text-sm font-semibold text-indigo-600 hover:underline">
        Go to the dashboard
      </Link>
    </div>
  );
}

export default NotFoundPage;
