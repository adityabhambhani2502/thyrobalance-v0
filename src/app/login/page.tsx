"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/lib/AuthContext";
import Link from "next/link";
import Logo from "@/components/Logo";

export default function AuthPage() {
  const router = useRouter();
  const { signIn, signUp } = useAuth();
  const [activeTab, setActiveTab] = useState<"login" | "signup">("login");

  // Login state
  const [loginEmail, setLoginEmail] = useState("");
  const [loginPassword, setLoginPassword] = useState("");
  const [loginError, setLoginError] = useState("");
  const [loginLoading, setLoginLoading] = useState(false);

  // Signup state
  const [signupEmail, setSignupEmail] = useState("");
  const [signupPassword, setSignupPassword] = useState("");
  const [signupError, setSignupError] = useState("");
  const [signupSuccess, setSignupSuccess] = useState("");
  const [signupLoading, setSignupLoading] = useState(false);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoginError("");
    setLoginLoading(true);

    const { error } = await signIn(loginEmail, loginPassword);

    if (error) {
      setLoginError(error);
      setLoginLoading(false);
    } else {
      router.push("/calculator");
    }
  };

  const handleSignup = async (e: React.FormEvent) => {
    e.preventDefault();
    setSignupError("");
    setSignupSuccess("");
    setSignupLoading(true);

    const { error, success } = await signUp(signupEmail, signupPassword);

    if (error) {
      setSignupError(error);
    } else {
      setSignupSuccess(success || "Account created successfully!");
    }

    setSignupLoading(false);
  };

  return (
    <div className="flex flex-1 items-center justify-center px-4 min-h-screen"
      style={{ background: "linear-gradient(135deg, #0f0418 0%, #2e1065 100%)" }}
    >
      <div className="w-full max-w-[420px] rounded-2xl bg-card p-10 shadow-[0_4px_24px_rgba(0,0,0,0.4)] animate-slide-up relative">
        {/* Back to home */}
        <Link
          href="/"
          className="absolute top-4 left-4 flex items-center gap-1 rounded-md px-2.5 py-1.5 text-sm text-text-muted transition-colors hover:bg-[rgba(139,92,246,0.08)] hover:text-accent-light"
        >
          &#8592; Back
        </Link>

        {/* Mini logo */}
        <div className="mt-3 mb-6 flex items-center justify-center gap-2">
          <Logo className="w-12 h-12" />
          <span className="text-xl font-bold text-accent-light">ThyroBalance</span>
        </div>

        {/* Tab switcher */}
        <div className="mb-6 flex border-b-2 border-border">
          <button
            type="button"
            onClick={() => setActiveTab("login")}
            className={`flex-1 pb-3 text-[0.95rem] font-semibold transition-colors border-b-[3px] -mb-[2px] ${
              activeTab === "login"
                ? "text-accent-light border-accent-light"
                : "text-text-muted border-transparent"
            }`}
          >
            Sign In
          </button>
          <button
            type="button"
            onClick={() => {
              setActiveTab("signup");
              setLoginError("");
              setSignupError("");
              setSignupSuccess("");
            }}
            className={`flex-1 pb-3 text-[0.95rem] font-semibold transition-colors border-b-[3px] -mb-[2px] ${
              activeTab === "signup"
                ? "text-accent-light border-accent-light"
                : "text-text-muted border-transparent"
            }`}
          >
            Sign Up
          </button>
        </div>

        {/* Login form */}
        {activeTab === "login" && (
          <form onSubmit={handleLogin}>
            <div className="mb-5">
              <label htmlFor="loginEmail" className="mb-1 block text-[0.85rem] font-medium text-text-secondary">
                Email
              </label>
              <input
                id="loginEmail"
                type="email"
                required
                placeholder="doctor@hospital.com"
                value={loginEmail}
                onChange={(e) => setLoginEmail(e.target.value)}
                className="w-full rounded-lg border-[1.5px] border-border bg-input-bg px-3.5 py-[0.7rem] text-[0.95rem] text-text-primary placeholder:text-text-dim transition-[border-color,box-shadow] focus:border-accent focus:outline-none focus:shadow-[0_0_0_3px_rgba(139,92,246,0.2)]"
              />
            </div>

            <div className="mb-5">
              <label htmlFor="loginPassword" className="mb-1 block text-[0.85rem] font-medium text-text-secondary">
                Password
              </label>
              <input
                id="loginPassword"
                type="password"
                required
                placeholder="&bull;&bull;&bull;&bull;&bull;&bull;&bull;&bull;"
                value={loginPassword}
                onChange={(e) => setLoginPassword(e.target.value)}
                className="w-full rounded-lg border-[1.5px] border-border bg-input-bg px-3.5 py-[0.7rem] text-[0.95rem] text-text-primary placeholder:text-text-dim transition-[border-color,box-shadow] focus:border-accent focus:outline-none focus:shadow-[0_0_0_3px_rgba(139,92,246,0.2)]"
              />
            </div>

            {loginError && (
              <p className="mb-3 text-center text-[0.85rem] text-error">{loginError}</p>
            )}

            <button
              type="submit"
              disabled={loginLoading}
              className="w-full rounded-lg bg-accent py-3 text-[1rem] font-semibold text-white transition-colors hover:bg-accent-hover disabled:opacity-50"
            >
              {loginLoading ? "Signing in..." : "Sign In"}
            </button>
          </form>
        )}

        {/* Signup form */}
        {activeTab === "signup" && (
          <form onSubmit={handleSignup}>
            <div className="mb-5">
              <label htmlFor="signupEmail" className="mb-1 block text-[0.85rem] font-medium text-text-secondary">
                Email
              </label>
              <input
                id="signupEmail"
                type="email"
                required
                placeholder="doctor@hospital.com"
                value={signupEmail}
                onChange={(e) => setSignupEmail(e.target.value)}
                className="w-full rounded-lg border-[1.5px] border-border bg-input-bg px-3.5 py-[0.7rem] text-[0.95rem] text-text-primary placeholder:text-text-dim transition-[border-color,box-shadow] focus:border-accent focus:outline-none focus:shadow-[0_0_0_3px_rgba(139,92,246,0.2)]"
              />
            </div>

            <div className="mb-5">
              <label htmlFor="signupPassword" className="mb-1 block text-[0.85rem] font-medium text-text-secondary">
                Password
              </label>
              <input
                id="signupPassword"
                type="password"
                required
                minLength={6}
                placeholder="Min. 6 characters"
                value={signupPassword}
                onChange={(e) => setSignupPassword(e.target.value)}
                className="w-full rounded-lg border-[1.5px] border-border bg-input-bg px-3.5 py-[0.7rem] text-[0.95rem] text-text-primary placeholder:text-text-dim transition-[border-color,box-shadow] focus:border-accent focus:outline-none focus:shadow-[0_0_0_3px_rgba(139,92,246,0.2)]"
              />
            </div>

            {signupError && (
              <p className="mb-3 text-center text-[0.85rem] text-error">{signupError}</p>
            )}

            {signupSuccess && (
              <p className="mb-3 text-center text-[0.85rem] text-success">{signupSuccess}</p>
            )}

            <button
              type="submit"
              disabled={signupLoading}
              className="w-full rounded-lg bg-accent py-3 text-[1rem] font-semibold text-white transition-colors hover:bg-accent-hover disabled:opacity-50"
            >
              {signupLoading ? "Creating account..." : "Create Account"}
            </button>
          </form>
        )}
      </div>
    </div>
  );
}
