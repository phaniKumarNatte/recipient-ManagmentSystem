import type { ReactNode } from 'react';

interface AuthLayoutProps {
  children: ReactNode;
}

/** Centered card layout used by public pages such as Login (Step 16). */
function AuthLayout({ children }: AuthLayoutProps) {
  return (
    <main className="flex min-h-full items-center justify-center px-4 py-12">
      <div className="w-full max-w-md">
        <p className="mb-6 text-center text-sm font-semibold tracking-wide text-indigo-600 uppercase">
          Recipient Manager
        </p>
        <div className="rounded-xl border border-slate-200 bg-white p-8 shadow-sm">{children}</div>
      </div>
    </main>
  );
}

export default AuthLayout;
