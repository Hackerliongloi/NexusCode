"use client";

import React from "react";
import { signIn, signOut, useSession } from "next-auth/react";
import { ShieldCheck, ArrowRight, Sparkles, CheckCircle2, Lock, LogOut } from "lucide-react";
import { NexusLogo } from "../../components/NexusLogo";
import Link from "next/link";

export default function LoginPage() {
  const { data: session, status } = useSession();
  const isLoading = status === "loading";

  return (
    <div className="min-h-screen bg-zinc-950 text-white flex flex-col justify-between selection:bg-indigo-500/40 selection:text-white relative overflow-hidden">
      {/* Dynamic Background Glow FX */}
      <div className="absolute top-1/4 left-1/2 -translate-x-1/2 -translate-y-1/2 h-[500px] w-[500px] rounded-full bg-indigo-600/10 blur-[140px] pointer-events-none" />
      <div className="absolute bottom-10 right-10 h-80 w-80 rounded-full bg-cyan-500/8 blur-[120px] pointer-events-none" />
      <div className="absolute top-2/3 left-1/3 h-48 w-48 rounded-full bg-purple-500/5 blur-[80px] pointer-events-none" />

      {/* Top Header */}
      <header className="w-full border-b border-zinc-800/60 glass px-6 py-4">
        <div className="mx-auto max-w-7xl flex items-center justify-between">
          <Link href="/" className="flex items-center gap-2.5">
            <NexusLogo size="sm" showSubtitle={true} subtitleText="Organiser Portal" />
          </Link>
        </div>
      </header>

      {/* Main Login Card Container */}
      <main className="flex-1 flex items-center justify-center p-6 relative z-10">
        <div className="w-full max-w-md overflow-hidden rounded-3xl border border-zinc-800/80 bg-zinc-950/90 p-8 shadow-2xl backdrop-blur-xl space-y-8 border-t-2 border-t-indigo-500/40 animate-slideUp">
          {/* Card Branding */}
          <div className="text-center space-y-4">
            <div className="mx-auto flex justify-center">
              <NexusLogo size="lg" showSubtitle={false} />
            </div>

            <h1 className="text-xl font-extrabold tracking-tight text-white">
              Organizer Login
            </h1>
            <p className="text-xs text-zinc-400 max-w-xs mx-auto leading-relaxed">
              Sign in with your Google account to manage Nexus Code contests & access the live leaderboard.
            </p>
          </div>

          {/* User Session State */}
          {isLoading ? (
            <div className="py-8 text-center space-y-2">
              <div className="inline-block h-6 w-6 animate-spin rounded-full border-2 border-cyan-500 border-t-transparent"></div>
              <p className="text-xs text-zinc-500">Checking authentication status...</p>
            </div>
          ) : session ? (
            /* Signed In View */
            <div className="rounded-2xl border border-emerald-500/30 bg-emerald-500/5 p-5 space-y-4 text-center">
              <div className="flex items-center justify-center gap-3">
                {session.user?.image ? (
                  <img
                    src={session.user.image}
                    alt={session.user.name || "User"}
                    className="h-12 w-12 rounded-full border-2 border-emerald-500/50 shadow"
                  />
                ) : (
                  <div className="flex h-12 w-12 items-center justify-center rounded-full bg-emerald-500 text-zinc-950 font-bold text-lg">
                    {session.user?.name?.charAt(0) || "U"}
                  </div>
                )}
                <div className="text-left">
                  <h3 className="font-bold text-white text-sm">{session.user?.name}</h3>
                  <p className="text-xs text-zinc-400">{session.user?.email}</p>
                </div>
              </div>

              <div className="pt-2 flex flex-col gap-2">
                <Link
                  href="/"
                  className="inline-flex items-center justify-center gap-2 rounded-xl bg-cyan-600 px-4 py-2.5 text-xs font-bold text-white shadow-lg hover:bg-cyan-500 transition"
                >
                  Continue to Organizer Dashboard
                  <ArrowRight className="h-4 w-4" />
                </Link>

                <button
                  onClick={() => signOut()}
                  className="inline-flex items-center justify-center gap-1.5 text-xs text-zinc-400 hover:text-rose-400 py-1"
                >
                  <LogOut className="h-3.5 w-3.5" />
                  Sign Out
                </button>
              </div>
            </div>
          ) : (
            /* Google Sign In Button */
            <div className="space-y-4">
              <button
                onClick={() => signIn("google", { callbackUrl: "/" })}
                className="group relative flex w-full items-center justify-center gap-3 rounded-2xl border border-zinc-700 bg-zinc-900 px-6 py-3.5 text-sm font-semibold text-white transition duration-200 hover:border-zinc-500 hover:bg-zinc-800 shadow-xl active:scale-[0.98]"
              >
                {/* Official Google Icon SVG */}
                <svg className="h-5 w-5" viewBox="0 0 24 24">
                  <path
                    fill="#4285F4"
                    d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17z"
                  />
                  <path
                    fill="#34A853"
                    d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.1-6.72-4.93H1.29v3.15C3.26 21.3 7.31 24 12 24z"
                  />
                  <path
                    fill="#FBBC05"
                    d="M5.28 14.27c-.25-.72-.38-1.49-.38-2.27s.13-1.55.38-2.27V6.58H1.29C.47 8.21 0 10.05 0 12s.47 3.79 1.29 5.42l3.99-3.15z"
                  />
                  <path
                    fill="#EA4335"
                    d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.58l3.99 3.15c.95-2.83 3.6-4.98 6.72-4.98z"
                  />
                </svg>

                <span>Sign in with Google</span>
              </button>

              {/* Feature Highlights */}
              <div className="border-t border-zinc-800/80 pt-4 space-y-2 text-xs text-zinc-400">
                <div className="flex items-center gap-2">
                  <CheckCircle2 className="h-3.5 w-3.5 text-emerald-400 shrink-0" />
                  <span>Exclusive Nexus Code Organizer privileges</span>
                </div>
                <div className="flex items-center gap-2">
                  <CheckCircle2 className="h-3.5 w-3.5 text-emerald-400 shrink-0" />
                  <span>Real-time Live Leaderboard & interactive IDE</span>
                </div>
                <div className="flex items-center gap-2">
                  <CheckCircle2 className="h-3.5 w-3.5 text-emerald-400 shrink-0" />
                  <span>Problem management with Sample & Hidden testcases</span>
                </div>
              </div>
            </div>
          )}
        </div>
      </main>

      {/* Footer */}
      <footer className="w-full border-t border-zinc-900/60 px-6 py-4 text-center text-xs text-zinc-500">
        Nexus Code &copy; 2026. Next-Gen Competitive Coding Platform.
      </footer>
    </div>
  );
}
