"use client";

import { useRouter } from "next/navigation";
import Link from "next/link";
import { useAuth } from "@/lib/AuthContext";
import Logo from "@/components/Logo";

export default function Header() {
  const { user, loading, signOut } = useAuth();
  const router = useRouter();

  const handleLogout = () => {
    signOut();
    router.push("/login");
  };

  const displayName = user?.email?.charAt(0).toUpperCase() ?? "U";

  return (
    <header className="sticky top-0 z-10 border-b border-border bg-card px-8 py-3">
      <div className="mx-auto flex max-w-5xl items-center justify-between">
        {/* Brand */}
        <Link href="/" className="flex items-center gap-2">
          <Logo className="w-7 h-7" />
          <span className="text-base font-bold text-accent-light">ThyroBalance</span>
        </Link>

        {/* Right side */}
        <div className="flex items-center gap-4">
          {loading ? null : user ? (
            <>
              <Link
                href="/patients"
                className="text-sm font-medium text-text-secondary transition-colors hover:text-text-primary"
              >
                Patients
              </Link>
              <Link
                href="/calculator"
                className="text-sm font-medium text-text-secondary transition-colors hover:text-text-primary"
              >
                Calculator
              </Link>
              <div className="flex items-center gap-3">
                <button
                  onClick={handleLogout}
                  className="flex items-center gap-2.5 rounded-full border border-border px-3 py-1 transition-all hover:border-accent hover:bg-[rgba(139,92,246,0.08)]"
                >
                  <span className="text-sm text-text-secondary">{user.email}</span>
                  <div className="flex h-[34px] w-[34px] items-center justify-center rounded-full bg-accent text-sm font-semibold text-white">
                    {displayName}
                  </div>
                </button>
              </div>
            </>
          ) : null}
        </div>
      </div>
    </header>
  );
}
