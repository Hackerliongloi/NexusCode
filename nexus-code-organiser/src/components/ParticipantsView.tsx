"use client";

import React from "react";
import { Contest, Role, Submission, User } from "../types/contest";
import { Users, Mail, CheckCircle2, UserPlus } from "lucide-react";

interface ParticipantsViewProps {
  contest: Contest;
  submissions?: Submission[];
  dbParticipants?: User[];
  currentRole: Role;
  onRegisterParticipant?: (name: string, email?: string) => Promise<void>;
}

export const ParticipantsView: React.FC<ParticipantsViewProps> = ({
  contest,
  submissions = [],
  dbParticipants = [],
  currentRole,
  onRegisterParticipant,
}) => {
  const [isRegisterModalOpen, setIsRegisterModalOpen] = React.useState(false);
  const [newPartName, setNewPartName] = React.useState("");
  const [newPartEmail, setNewPartEmail] = React.useState("");
  const [isRegistering, setIsRegistering] = React.useState(false);

  const existingIds = new Set(dbParticipants.map((u) => u.id));
  const participants: User[] = [...dbParticipants];

  // Dynamically include any new participant from active submissions
  for (const sub of submissions) {
    if (sub.userId && !existingIds.has(sub.userId)) {
      existingIds.add(sub.userId);
      const emailUsername = sub.userName.toLowerCase().replace(/[^a-z0-9]/g, "");
      participants.push({
        id: sub.userId,
        name: sub.userName,
        email: sub.userEmail || `${emailUsername || "participant"}@softwarewing.org`,
        role: "PARTICIPANT",
      });
    }
  }

  const totalCount = Math.max(contest.totalParticipants || 0, participants.length);

  const handleRegisterSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newPartName.trim()) return;
    setIsRegistering(true);
    try {
      if (onRegisterParticipant) {
        await onRegisterParticipant(newPartName.trim(), newPartEmail.trim() || undefined);
      }
      setNewPartName("");
      setNewPartEmail("");
      setIsRegisterModalOpen(false);
    } catch (err) {
      console.error(err);
    } finally {
      setIsRegistering(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="rounded-2xl border border-zinc-800/80 bg-zinc-950/80 p-6 shadow-xl flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-white flex items-center gap-2">
            <Users className="h-5 w-5 text-indigo-400" />
            REGISTERED PARTICIPANTS ({totalCount})
          </h2>
          <p className="text-xs text-zinc-400 mt-1">
            Active participants registered for {contest.title}
          </p>
        </div>

        <div className="flex items-center gap-3">
          <button
            onClick={() => setIsRegisterModalOpen(true)}
            className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-3.5 py-2 text-xs font-bold text-white hover:bg-indigo-500 transition shadow-md shadow-indigo-600/30"
          >
            <UserPlus className="h-3.5 w-3.5" />
            Register Participant
          </button>

          <span className="text-xs font-semibold text-emerald-400 bg-emerald-500/10 px-3 py-1.5 rounded-xl border border-emerald-500/30 flex items-center gap-1.5">
            <CheckCircle2 className="h-3.5 w-3.5" />
            Code Access Verified
          </span>
        </div>
      </div>

      {participants.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-zinc-800 bg-zinc-950/60 p-12 text-center space-y-4">
          <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-indigo-500/10 text-indigo-400 border border-indigo-500/20 shadow-inner">
            <UserPlus className="h-8 w-8 text-indigo-400" />
          </div>
          <div className="max-w-md mx-auto">
            <h3 className="text-lg font-bold text-white">No Participants Registered Yet</h3>
            <p className="text-xs text-zinc-400 mt-1 leading-relaxed">
              This contest is ready. Share access code <strong className="text-indigo-400 font-mono">{contest.code}</strong> with students to allow them to join and submit solutions!
            </p>
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4">
          {participants.map((user) => (
            <div
              key={user.id}
              className="rounded-2xl border border-zinc-800/80 bg-zinc-950/80 p-5 flex items-center gap-3.5 shadow-md hover:border-zinc-700 hover:bg-zinc-900/40 transition-all duration-200 card-hover-glow"
            >
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-indigo-500 to-purple-600 font-extrabold text-white text-sm shadow">
                {user.name.charAt(0)}
              </div>
              <div className="overflow-hidden">
                <h4 className="font-bold text-white text-sm truncate">{user.name}</h4>
                <p className="text-xs text-zinc-400 flex items-center gap-1 mt-0.5 truncate">
                  <Mail className="h-3 w-3 shrink-0 text-zinc-500" />
                  {user.email}
                </p>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Register Participant Modal */}
      {isRegisterModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 backdrop-blur-sm animate-fadeIn">
          <div className="w-full max-w-md overflow-hidden rounded-2xl border border-zinc-800 bg-zinc-950 shadow-2xl animate-slideUp">
            <div className="flex items-center justify-between border-b border-zinc-800 bg-zinc-900/90 px-6 py-4">
              <div className="flex items-center gap-2">
                <UserPlus className="h-4 w-4 text-indigo-400" />
                <h3 className="text-sm font-bold text-white uppercase tracking-wider">
                  Register New Participant
                </h3>
              </div>
              <button
                onClick={() => setIsRegisterModalOpen(false)}
                className="rounded-lg bg-zinc-800 px-2.5 py-1 text-xs text-zinc-400 hover:text-white"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleRegisterSubmit} className="p-6 space-y-4 text-xs">
              <div>
                <label className="block text-zinc-300 font-bold mb-1.5">Participant Name</label>
                <input
                  type="text"
                  value={newPartName}
                  onChange={(e) => setNewPartName(e.target.value)}
                  placeholder="e.g. Sneha Reddy"
                  className="w-full rounded-xl border border-zinc-800 bg-zinc-900 px-3.5 py-2.5 text-white font-medium focus:border-indigo-500 focus:outline-none"
                  required
                />
              </div>

              <div>
                <label className="block text-zinc-300 font-bold mb-1.5">Email (Optional)</label>
                <input
                  type="email"
                  value={newPartEmail}
                  onChange={(e) => setNewPartEmail(e.target.value)}
                  placeholder="participant@example.test"
                  className="w-full rounded-xl border border-zinc-800 bg-zinc-900 px-3.5 py-2.5 text-white font-medium focus:border-indigo-500 focus:outline-none"
                />
              </div>

              <div className="flex items-center justify-end gap-3 border-t border-zinc-800 pt-4">
                <button
                  type="button"
                  onClick={() => setIsRegisterModalOpen(false)}
                  className="rounded-xl border border-zinc-800 bg-zinc-900 px-4 py-2 text-xs font-semibold text-zinc-300 hover:text-white"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isRegistering}
                  className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-5 py-2 text-xs font-bold text-white hover:bg-indigo-500 disabled:opacity-50 shadow-lg shadow-indigo-600/30"
                >
                  {isRegistering ? "Registering..." : "Register & Add"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
