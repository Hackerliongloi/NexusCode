"use client";

import React, { useState } from "react";
import { User, Check, X, UserCheck } from "lucide-react";
import { useSession } from "next-auth/react";

interface EditProfileModalProps {
  currentName: string;
  onClose: () => void;
  onUpdateName: (newName: string) => void;
}

export const EditProfileModal: React.FC<EditProfileModalProps> = ({
  currentName,
  onClose,
  onUpdateName,
}) => {
  const { data: session, update: updateSession } = useSession();
  const [nameInput, setNameInput] = useState(currentName || session?.user?.name || "");
  const [isSaving, setIsSaving] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!nameInput.trim()) {
      setErrorMsg("Display name cannot be empty.");
      return;
    }

    setIsSaving(true);
    setErrorMsg(null);

    try {
      const res = await fetch("/api/user/profile", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: nameInput.trim(),
          email: session?.user?.email,
        }),
      });

      if (res.ok) {
        const data = await res.json();
        const updatedName = data.user?.name || nameInput.trim();
        onUpdateName(updatedName);
        if (updateSession) {
          await updateSession({ ...session, user: { ...session?.user, name: updatedName } });
        }
        onClose();
      } else {
        const err = await res.json();
        setErrorMsg(err.error || "Failed to update profile name.");
      }
    } catch (err) {
      console.error("Profile update error:", err);
      setErrorMsg("Failed to update profile. Please try again.");
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 backdrop-blur-sm animate-fadeIn">
      <div className="w-full max-w-md overflow-hidden rounded-2xl border border-zinc-800 bg-zinc-950 shadow-2xl animate-slideUp">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-zinc-800 bg-zinc-900/90 px-6 py-4">
          <div className="flex items-center gap-2">
            <User className="h-4 w-4 text-cyan-400" />
            <h3 className="text-sm font-bold text-white uppercase tracking-wider">
              Edit Organizer Profile
            </h3>
          </div>
          <button
            onClick={onClose}
            className="rounded-lg bg-zinc-800 px-2.5 py-1 text-xs text-zinc-400 hover:text-white"
          >
            ✕
          </button>
        </div>

        {/* Form Body */}
        <form onSubmit={handleSubmit} className="p-6 space-y-4 text-xs">
          <div>
            <label className="block text-zinc-300 font-bold mb-1.5">
              Display Name / Full Name
            </label>
            <input
              type="text"
              value={nameInput}
              onChange={(e) => {
                setNameInput(e.target.value);
                setErrorMsg(null);
              }}
              placeholder="e.g. Karthik Kavuri"
              className="w-full rounded-xl border border-zinc-800 bg-zinc-900 px-3.5 py-2.5 text-white font-medium focus:border-cyan-500 focus:outline-none"
              required
            />
            <p className="text-[11px] text-zinc-500 mt-1">
              This name will be displayed across Nexus Code contests, leaderboards, and organizer logs.
            </p>
          </div>

          {session?.user?.email && (
            <div>
              <label className="block text-zinc-400 font-semibold mb-1">
                Account Email
              </label>
              <input
                type="text"
                value={session.user.email}
                disabled
                className="w-full rounded-xl border border-zinc-800/60 bg-zinc-900/40 px-3.5 py-2 text-zinc-500 font-mono text-xs cursor-not-allowed"
              />
            </div>
          )}

          {errorMsg && (
            <p className="text-xs text-rose-400 font-medium">{errorMsg}</p>
          )}

          <div className="flex items-center justify-end gap-3 border-t border-zinc-800 pt-4">
            <button
              type="button"
              onClick={onClose}
              className="rounded-xl border border-zinc-800 bg-zinc-900 px-4 py-2 text-xs font-semibold text-zinc-300 hover:text-white"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isSaving}
              className="inline-flex items-center gap-2 rounded-xl bg-cyan-600 px-5 py-2 text-xs font-bold text-white hover:bg-cyan-500 disabled:opacity-50 shadow-lg shadow-cyan-600/30 transition"
            >
              {isSaving ? "Saving..." : "Save Profile"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
