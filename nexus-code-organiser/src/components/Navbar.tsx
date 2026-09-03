"use client";

import React from "react";
import { ShieldCheck, Trophy, LayoutDashboard, LogOut, LogIn, User } from "lucide-react";
import { useSession, signOut } from "next-auth/react";
import Link from "next/link";

import { NexusLogo } from "./NexusLogo";
import { EditProfileModal } from "./EditProfileModal";

interface NavbarProps {
  activeContestTitle?: string;
  onGoHome: () => void;
  onUpdateUserName?: (name: string) => void;
}

export const Navbar: React.FC<NavbarProps> = ({
  activeContestTitle,
  onGoHome,
  onUpdateUserName,
}) => {
  const { data: session } = useSession();
  const [showEditProfileModal, setShowEditProfileModal] = React.useState(false);
  const [currentDisplayName, setCurrentDisplayName] = React.useState<string>("");

  const displayName = currentDisplayName || session?.user?.name || "Organizer";

  return (
    <header className="sticky top-0 z-40 w-full border-b border-zinc-800/60 glass">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
        {/* Left: Brand logo & Navigation */}
        <div className="flex items-center gap-4">
          <button
            onClick={onGoHome}
            className="flex items-center gap-2.5 text-left transition hover:opacity-90 focus:outline-none"
          >
            <NexusLogo size="sm" showSubtitle={true} subtitleText="Competitive Platform" />
          </button>

          {activeContestTitle && (
            <div className="hidden sm:flex items-center gap-2 border-l border-zinc-800 pl-4 ml-2">
              <span className="relative flex h-2 w-2">
                <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-rose-400 opacity-75"></span>
                <span className="relative inline-flex h-2 w-2 rounded-full bg-rose-500"></span>
              </span>
              <span className="text-xs font-medium text-zinc-300 truncate max-w-[200px]">
                {activeContestTitle}
              </span>
            </div>
          )}
        </div>

        {/* Right: Dashboard Link & Google User Profile */}
        <div className="flex items-center gap-3">
          <button
            onClick={onGoHome}
            className="flex items-center gap-1.5 rounded-lg border border-zinc-800/80 bg-zinc-900/80 px-3.5 py-1.5 text-xs font-medium text-zinc-300 transition-all duration-200 hover:bg-zinc-800 hover:text-white hover:border-zinc-700 focus-ring"
          >
            <LayoutDashboard className="h-3.5 w-3.5 text-zinc-400" />
            Dashboard
          </button>

          {/* User Profile / Login Link */}
          {session ? (
            <div className="flex items-center gap-2.5 border-l border-zinc-800 pl-3">
              <button
                onClick={() => setShowEditProfileModal(true)}
                className="flex items-center gap-2 rounded-xl p-1 hover:bg-zinc-900 transition group text-left"
                title="Edit Profile Name"
              >
                {session.user?.image ? (
                  <img
                    src={session.user.image}
                    alt={displayName}
                    className="h-8 w-8 rounded-full border border-cyan-500/50"
                  />
                ) : (
                  <div className="flex h-8 w-8 items-center justify-center rounded-full bg-gradient-to-br from-cyan-400 to-indigo-600 text-xs font-extrabold text-zinc-950 shadow-sm">
                    {displayName.charAt(0)}
                  </div>
                )}
                <div className="hidden sm:block text-left">
                  <p className="text-xs font-semibold text-zinc-200 leading-tight truncate max-w-[130px] group-hover:text-cyan-400 transition flex items-center gap-1">
                    {displayName}
                    <User className="h-3 w-3 text-zinc-500 group-hover:text-cyan-400 transition shrink-0" />
                  </p>
                  <p className="text-[10px] text-amber-400 font-semibold flex items-center gap-1">
                    <ShieldCheck className="h-3 w-3 inline" />
                    Organizer
                  </p>
                </div>
              </button>

              <button
                onClick={() => signOut()}
                className="rounded-lg border border-zinc-800/80 bg-zinc-900/80 p-1.5 text-zinc-400 hover:text-rose-400 hover:border-rose-500/30 hover:bg-rose-500/5 transition-all duration-200 ml-1"
                title="Sign Out"
              >
                <LogOut className="h-3.5 w-3.5" />
              </button>
            </div>
          ) : (
            <Link
              href="/login"
              className="inline-flex items-center gap-1.5 rounded-lg border border-indigo-500/40 bg-indigo-500/10 px-3.5 py-1.5 text-xs font-bold text-indigo-400 transition hover:bg-indigo-500/20"
            >
              <LogIn className="h-3.5 w-3.5" />
              Sign in with Google
            </Link>
          )}
        </div>
      </div>

      {showEditProfileModal && (
        <EditProfileModal
          currentName={displayName}
          onClose={() => setShowEditProfileModal(false)}
          onUpdateName={(newName) => {
            setCurrentDisplayName(newName);
            if (onUpdateUserName) onUpdateUserName(newName);
          }}
        />
      )}
    </header>
  );
};
