import React, { useState } from "react";
import { LeaderboardEntry, Submission, Problem } from "../types/contest";
import { CodeViewerModal } from "./CodeViewerModal";
import { User, CheckCircle2, XCircle, Clock, Award, ShieldAlert, FileText, Check, AlertTriangle, Cpu, Code, Mail } from "lucide-react";

interface ParticipantDetailModalProps {
  entry: LeaderboardEntry;
  problems: Problem[];
  submissions: Submission[];
  onClose: () => void;
}

export const ParticipantDetailModal: React.FC<ParticipantDetailModalProps> = ({
  entry,
  problems,
  submissions,
  onClose,
}) => {
  const [selectedSubForCode, setSelectedSubForCode] = useState<Submission | null>(null);

  // Filter submissions for this participant
  const userSubmissions = submissions
    .filter((s) => s.userId === entry.userId || s.userName.toLowerCase() === entry.userName.toLowerCase())
    .sort((a, b) => b.timestamp - a.timestamp);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 backdrop-blur-sm animate-fadeIn">
      <div className="w-full max-w-xl overflow-hidden rounded-2xl border border-zinc-800 bg-zinc-950 shadow-2xl animate-slideUp">
        {/* Header */}
        <div className="relative border-b border-zinc-800 bg-gradient-to-r from-zinc-900 via-indigo-950/40 to-zinc-900 p-6">
          <button
            onClick={onClose}
            className="absolute right-4 top-4 rounded-lg bg-zinc-800/80 px-2.5 py-1 text-xs font-semibold text-zinc-400 hover:bg-zinc-700 hover:text-white"
          >
            ✕ Close
          </button>

          <div className="flex items-center gap-4">
            <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-gradient-to-br from-indigo-500 to-purple-600 font-extrabold text-white text-xl shadow-lg">
              {entry.userName.charAt(0)}
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="text-xl font-bold text-white">{entry.userName}</h3>
                <span className="rounded-full bg-amber-500/20 border border-amber-500/30 px-2.5 py-0.5 text-[11px] font-bold text-amber-400">
                  Organizer Access Only
                </span>
              </div>
              <p className="text-xs font-mono text-indigo-300 flex items-center gap-1.5 mt-1">
                <Mail className="h-3.5 w-3.5 text-indigo-400 shrink-0" />
                {entry.userEmail || `${entry.userName.toLowerCase().replace(/[^a-z0-9]/g, '')}@softwarewing.org`}
              </p>
            </div>
          </div>

          {/* Quick Stats Grid */}
          <div className="mt-5 grid grid-cols-3 gap-3 border-t border-zinc-800/80 pt-4">
            <div className="rounded-xl border border-zinc-800/80 bg-zinc-900/80 p-3 text-center">
              <span className="text-[10px] font-bold uppercase tracking-wider text-zinc-400">Rank</span>
              <p className="text-lg font-extrabold text-amber-400">#{entry.rank}</p>
            </div>
            <div className="rounded-xl border border-zinc-800/80 bg-zinc-900/80 p-3 text-center">
              <span className="text-[10px] font-bold uppercase tracking-wider text-zinc-400">Score</span>
              <p className="text-lg font-extrabold text-indigo-400">{entry.totalScore}</p>
            </div>
            <div className="rounded-xl border border-zinc-800/80 bg-zinc-900/80 p-3 text-center">
              <span className="text-[10px] font-bold uppercase tracking-wider text-zinc-400">Solved</span>
              <p className="text-lg font-extrabold text-emerald-400">{entry.solvedCount} / {problems.length}</p>
            </div>
          </div>
        </div>

        {/* Modal Body */}
        <div className="max-h-[60vh] overflow-y-auto p-6 space-y-6">
          {/* Per Problem Overview */}
          <div>
            <h4 className="text-xs font-bold text-zinc-300 uppercase tracking-wider mb-3">
              Problem Overview Status
            </h4>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {problems.map((prob) => {
                const summary = entry.problemSummaries[prob.code];
                const isAccepted = summary?.status === "ACCEPTED";
                const isPartial = summary?.status === "PARTIAL" || (summary?.scoreAwarded > 0 && !isAccepted);
                const isWA = summary?.status === "WRONG_ANSWER";

                return (
                  <div
                    key={prob.id}
                    className={`rounded-xl border p-3 flex items-center justify-between ${
                      isAccepted
                        ? "border-emerald-500/30 bg-emerald-500/5"
                        : isPartial
                        ? "border-amber-500/30 bg-amber-500/5"
                        : isWA
                        ? "border-rose-500/30 bg-rose-500/5"
                        : "border-zinc-800 bg-zinc-900/40"
                    }`}
                  >
                    <div>
                      <span className="text-xs font-bold text-white">Problem {prob.code}</span>
                      <p className="text-[11px] text-zinc-400 truncate max-w-[150px]">{prob.title}</p>
                    </div>

                    <div className="text-right">
                      {isAccepted ? (
                        <span className="inline-flex items-center gap-1 text-xs font-bold text-emerald-400">
                          <Check className="h-3.5 w-3.5" />
                          Accepted (+{summary?.scoreAwarded} pts)
                        </span>
                      ) : isPartial ? (
                        <span className="inline-flex items-center gap-1 text-xs font-bold text-amber-400">
                          <Award className="h-3.5 w-3.5 text-amber-400" />
                          Partial (+{summary?.scoreAwarded}/{prob.score} pts)
                        </span>
                      ) : isWA ? (
                        <span className="inline-flex items-center gap-1 text-xs font-bold text-rose-400">
                          <XCircle className="h-3.5 w-3.5" />
                          Failed ({summary?.attemptsCount} attempts)
                        </span>
                      ) : (
                        <span className="text-xs text-zinc-500 font-medium">Not Attempted</span>
                      )}
                      {isAccepted && summary?.firstAcceptedTimeFormatted && (
                        <p className="text-[10px] text-zinc-400">{summary.firstAcceptedTimeFormatted}</p>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Chronological Submission Logs */}
          <div>
            <h4 className="text-xs font-bold text-zinc-300 uppercase tracking-wider mb-3">
              Chronological Attempt History ({userSubmissions.length} Submissions)
            </h4>

            {userSubmissions.length === 0 ? (
              <p className="text-xs text-zinc-500 italic">No submissions logged yet.</p>
            ) : (
              <div className="space-y-2">
                {userSubmissions.map((sub) => {
                  const isAccepted = sub.status === "ACCEPTED";
                  const isWA = sub.status === "WRONG_ANSWER";

                  return (
                    <div
                      key={sub.id}
                      className="flex items-center justify-between rounded-xl border border-zinc-800/80 bg-zinc-900/60 px-4 py-2.5 text-xs transition hover:bg-zinc-900"
                    >
                      <div className="flex items-center gap-3">
                        <span className="font-bold text-zinc-300 w-20">
                          Problem {sub.problemCode}
                        </span>

                        <span
                          className={`inline-flex items-center gap-1 font-semibold ${
                            isAccepted
                              ? "text-emerald-400"
                              : isWA
                              ? "text-rose-400"
                              : sub.status === "COMPILATION_ERROR"
                              ? "text-amber-400"
                              : "text-purple-400"
                          }`}
                        >
                          {isAccepted ? (
                            <CheckCircle2 className="h-3.5 w-3.5" />
                          ) : (
                            <XCircle className="h-3.5 w-3.5" />
                          )}
                          {sub.status.replace("_", " ")}
                        </span>
                      </div>

                      <div className="flex items-center gap-3 text-zinc-400 font-mono">
                        <span className="text-[11px]">{sub.language}</span>
                        <span className="text-zinc-200 font-bold">{sub.timeFormatted}</span>

                        <button
                          onClick={() => setSelectedSubForCode(sub)}
                          className="inline-flex items-center gap-1 rounded-lg border border-indigo-500/30 bg-indigo-500/10 px-2 py-1 text-[11px] font-bold text-indigo-300 hover:bg-indigo-600 hover:text-white transition"
                        >
                          <Code className="h-3 w-3" />
                          Code
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>

        {/* Footer */}
        <div className="border-t border-zinc-800 bg-zinc-900/90 px-6 py-3 text-right">
          <button
            onClick={onClose}
            className="rounded-xl bg-zinc-800 px-4 py-2 text-xs font-semibold text-white hover:bg-zinc-700"
          >
            Done
          </button>
        </div>
      </div>

      {selectedSubForCode && (
        <CodeViewerModal
          submission={selectedSubForCode}
          problem={problems.find((p) => p.code === selectedSubForCode.problemCode)}
          onClose={() => setSelectedSubForCode(null)}
        />
      )}
    </div>
  );
};
