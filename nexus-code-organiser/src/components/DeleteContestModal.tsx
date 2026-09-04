"use client";

import React, { useState } from "react";
import { Contest } from "../types/contest";
import { Trash2, AlertTriangle, X, ShieldAlert, Loader2 } from "lucide-react";

interface DeleteContestModalProps {
  contest: Contest | null;
  onClose: () => void;
  onConfirmDelete: (contestId: string) => Promise<void> | void;
}

export const DeleteContestModal: React.FC<DeleteContestModalProps> = ({
  contest,
  onClose,
  onConfirmDelete,
}) => {
  const [isDeleting, setIsDeleting] = useState(false);

  if (!contest) return null;

  const handleDelete = async () => {
    try {
      setIsDeleting(true);
      await onConfirmDelete(contest.id);
      onClose();
    } catch (err) {
      console.error("Failed to delete contest:", err);
    } finally {
      setIsDeleting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 backdrop-blur-md animate-fadeIn">
      <div className="relative w-full max-w-md overflow-hidden rounded-2xl border border-rose-500/30 bg-zinc-950 p-6 sm:p-7 shadow-2xl space-y-6 animate-slideUp">
        {/* Top Glow & Noise Accent */}
        <div className="absolute right-0 top-0 -mr-12 -mt-12 h-40 w-40 rounded-full bg-rose-500/10 blur-3xl pointer-events-none" />

        {/* Close Button */}
        <button
          onClick={onClose}
          disabled={isDeleting}
          className="absolute right-4 top-4 rounded-xl border border-zinc-800 bg-zinc-900/80 p-1.5 text-zinc-400 hover:text-white transition"
        >
          <X className="h-4 w-4" />
        </button>

        {/* Header Alert Icon */}
        <div className="flex items-center gap-3.5">
          <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-rose-500/10 text-rose-400 border border-rose-500/30 shadow-lg shadow-rose-500/10">
            <AlertTriangle className="h-6 w-6 animate-pulse" />
          </div>
          <div>
            <span className="inline-flex items-center gap-1 text-[10px] font-bold uppercase tracking-wider text-rose-400">
              <ShieldAlert className="h-3 w-3" />
              Destructive Action
            </span>
            <h3 className="text-lg font-extrabold text-white">Delete Contest?</h3>
          </div>
        </div>

        {/* Contest Info Box */}
        <div className="rounded-xl border border-zinc-800 bg-zinc-900/60 p-4 space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-xs text-zinc-400 font-medium">Target Contest:</span>
            <span className="rounded-md border border-indigo-500/30 bg-indigo-500/10 px-2 py-0.5 font-mono text-[11px] font-bold text-indigo-400">
              {contest.code}
            </span>
          </div>
          <p className="text-sm font-bold text-white truncate">{contest.title}</p>
          <p className="text-[11px] text-zinc-400">
            Contains <strong className="text-zinc-200">{contest.problems?.length || 0} problems</strong> & live participant data.
          </p>
        </div>

        {/* Warning Text */}
        <p className="text-xs text-rose-300/90 leading-relaxed bg-rose-500/10 border border-rose-500/20 p-3 rounded-xl">
          ⚠️ Are you sure you want to permanently delete this contest? All associated problems, test cases, leaderboards, and submissions will be permanently purged. <strong>This action cannot be undone.</strong>
        </p>

        {/* Action Buttons */}
        <div className="flex items-center justify-end gap-3 pt-2">
          <button
            type="button"
            disabled={isDeleting}
            onClick={onClose}
            className="rounded-xl border border-zinc-800 bg-zinc-900 px-4.5 py-2.5 text-xs font-semibold text-zinc-300 hover:bg-zinc-800 hover:text-white transition"
          >
            Cancel
          </button>

          <button
            type="button"
            disabled={isDeleting}
            onClick={handleDelete}
            className="inline-flex items-center gap-2 rounded-xl bg-rose-600 px-5 py-2.5 text-xs font-bold text-white shadow-lg shadow-rose-600/30 hover:bg-rose-500 transition active:scale-95 disabled:opacity-50"
          >
            {isDeleting ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                Deleting Contest...
              </>
            ) : (
              <>
                <Trash2 className="h-4 w-4" />
                Yes, Delete Contest
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  );
};
