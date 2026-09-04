"use client";

import React, { useState, useEffect } from "react";
import { Contest, Problem, Submission, LeaderboardEntry, Role, User, getContestStatus } from "../types/contest";
import { calculateLeaderboard } from "../lib/scoringEngine";
import { ParticipantDetailModal } from "./ParticipantDetailModal";
import { SubmissionFormModal } from "./SubmissionFormModal";
import { Trophy, Check, X, RefreshCw, Play, Pause, AlertCircle, Info, ChevronRight, Shield, Mail, FileCode, UserPlus } from "lucide-react";

interface LiveLeaderboardProps {
  contest: Contest;
  submissions: Submission[];
  registeredParticipants?: User[];
  currentRole: Role;
  onSelectParticipant?: (userId: string, userName: string) => void;
  onRefresh?: () => void;
  onSimulateSubmission?: (newSub: Submission) => Promise<void>;
  onRegisterParticipant?: (name: string, email?: string) => Promise<void>;
}

export const LiveLeaderboard: React.FC<LiveLeaderboardProps> = ({
  contest,
  submissions,
  registeredParticipants = [],
  currentRole,
  onSelectParticipant,
  onRefresh,
  onSimulateSubmission,
  onRegisterParticipant,
}) => {
  const [selectedEntry, setSelectedEntry] = useState<LeaderboardEntry | null>(null);
  const [isPollingActive, setIsPollingActive] = useState(true);
  const [secondsUntilRefresh, setSecondsUntilRefresh] = useState(3);
  const [lastUpdatedTime, setLastUpdatedTime] = useState<string>("Just now");
  const [highlightedUser, setHighlightedUser] = useState<string | null>(null);
  const [isSubmitModalOpen, setIsSubmitModalOpen] = useState(false);

  // Filter registered participants relevant to this contest to prevent flickering
  const relevantParticipants = (registeredParticipants || []).filter(
    (p) => !p.contestId || p.contestId === contest.id
  );

  // Derived Leaderboard calculated from submissions & registered participants state
  const leaderboard = calculateLeaderboard(contest.problems, submissions, relevantParticipants);

  // Dynamic participant count derived live from registered participants & submissions
  const submissionUserIds = new Set(submissions.map((s) => s.userId));
  const regUserIds = new Set(relevantParticipants.map((u) => u.id));
  const allUserIds = new Set([...Array.from(submissionUserIds), ...Array.from(regUserIds)]);
  const totalParticipantsCount = Math.max(contest.totalParticipants || 0, leaderboard.length, allUserIds.size);

  // Auto-polling effect (every 3 seconds)
  useEffect(() => {
    if (!isPollingActive) return;

    const timer = setInterval(() => {
      setSecondsUntilRefresh((prev) => {
        if (prev <= 1) {
          onRefresh?.();
          setLastUpdatedTime(new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' }));
          return 3;
        }
        return prev - 1;
      });
    }, 1000);

    return () => clearInterval(timer);
  }, [isPollingActive, onRefresh]);

  const handleManualSync = () => {
    onRefresh?.();
    setSecondsUntilRefresh(3);
    setLastUpdatedTime(new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' }));
  };

  return (
    <div className="space-y-6">
      {/* Top Banner Card */}
      <div className="rounded-2xl border border-zinc-800/80 bg-zinc-950/80 p-6 shadow-xl">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2">
              <h2 className="text-xl font-bold text-white uppercase tracking-tight">
                {contest.title}
              </h2>
              {(() => {
                const effectiveStatus = getContestStatus(contest.startTime, contest.endTime, contest.status);
                if (effectiveStatus === "LIVE") {
                  return (
                    <span className="inline-flex items-center gap-1.5 rounded-full border border-rose-500/30 bg-rose-500/10 px-2.5 py-0.5 text-xs font-bold text-rose-400">
                      <span className="relative flex h-2 w-2">
                        <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-rose-400 opacity-75"></span>
                        <span className="relative inline-flex h-2 w-2 rounded-full bg-rose-500"></span>
                      </span>
                      🔴 LIVE
                    </span>
                  );
                } else if (effectiveStatus === "UPCOMING") {
                  return (
                    <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-500/30 bg-emerald-500/10 px-2.5 py-0.5 text-xs font-bold text-emerald-400">
                      🟢 UPCOMING
                    </span>
                  );
                } else {
                  return (
                    <span className="inline-flex items-center gap-1.5 rounded-full border border-zinc-700 bg-zinc-800 px-2.5 py-0.5 text-xs font-medium text-zinc-400">
                      ⚪ ENDED
                    </span>
                  );
                }
              })()}
            </div>
            <p className="text-xs text-zinc-400 mt-1">
              Participants: <strong className="text-white">{totalParticipantsCount}</strong> &nbsp;•&nbsp; 
              Single Source of Truth: Submissions Stream &nbsp;•&nbsp; Derived Rankings
            </p>
          </div>

          {/* Polling & Refresh Bar */}
          <div className="flex items-center gap-3">
            <button
              onClick={() => setIsSubmitModalOpen(true)}
              className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-3.5 py-2 text-xs font-bold text-white hover:bg-indigo-500 transition shadow-md shadow-indigo-600/30"
            >
              <FileCode className="h-3.5 w-3.5" />
              Submit Solution
            </button>

            <div className="flex items-center gap-2 rounded-xl border border-zinc-800 bg-zinc-900/90 px-3 py-1.5 text-xs text-zinc-300">
              <button
                onClick={() => setIsPollingActive(!isPollingActive)}
                className="text-zinc-400 hover:text-white"
                title={isPollingActive ? "Pause Auto Sync" : "Resume Auto Sync"}
              >
                {isPollingActive ? <Pause className="h-3.5 w-3.5 text-amber-400" /> : <Play className="h-3.5 w-3.5 text-emerald-400" />}
              </button>
              <span>Auto-refresh in <strong className="text-indigo-400 font-mono">{secondsUntilRefresh}s</strong></span>
              <RefreshCw className={`h-3.5 w-3.5 text-indigo-400 ${isPollingActive ? "animate-spin" : ""}`} />
            </div>

            <button
              onClick={handleManualSync}
              className="rounded-xl border border-zinc-800 bg-zinc-900 px-3 py-1.5 text-xs font-medium text-zinc-300 hover:bg-zinc-800 hover:text-white"
            >
              Sync Now
            </button>
          </div>
        </div>
      </div>

      {/* Leaderboard Table Container */}
      <div className="overflow-hidden rounded-2xl border border-zinc-800/80 bg-zinc-950 shadow-2xl">
        <div className="flex items-center justify-between border-b border-zinc-800/80 px-6 py-4 bg-zinc-900/50">
          <h3 className="text-sm font-bold text-white tracking-wider uppercase flex items-center gap-2">
            <Trophy className="h-4 w-4 text-amber-400" />
            CONTEST LEADERBOARD
          </h3>
          <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-indigo-400">
            <Shield className="h-3.5 w-3.5" />
            Click any participant row to view their submissions in Submissions tab
          </span>
        </div>

        {leaderboard.length === 0 ? (
          <div className="p-12 text-center space-y-3 bg-zinc-950">
            <Trophy className="h-10 w-10 text-amber-400/50 mx-auto" />
            <h4 className="text-base font-bold text-white">Leaderboard Empty</h4>
            <p className="text-xs text-zinc-400 max-w-md mx-auto leading-relaxed">
              No submissions recorded yet for <strong className="text-white">{contest.title}</strong>. As participants join and submit code solutions, scores will update live on this leaderboard!
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="border-b border-zinc-800 bg-zinc-900/90 text-zinc-400 uppercase tracking-wider text-[11px]">
                  <th className="py-3.5 px-4 font-bold text-center w-16">Rank</th>
                  <th className="py-3.5 px-4 font-bold">Participant & Email</th>
                  {contest.problems.map((prob) => (
                    <th key={prob.id} className="py-3.5 px-4 font-bold text-center">
                      {prob.code} ({prob.score})
                    </th>
                  ))}
                  <th className="py-3.5 px-4 font-bold text-right">Solved</th>
                  <th className="py-3.5 px-4 font-bold text-right pr-6">Score</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-800/60">
              {leaderboard.map((entry) => {
                const isTop1 = entry.rank === 1;
                const isTop3 = entry.rank <= 3;
                const isHighlighted = highlightedUser === entry.userId;
                const userEmail = entry.userEmail || `${entry.userName.toLowerCase().replace(/[^a-z0-9]/g, '')}@softwarewing.org`;

                return (
                  <tr
                    key={entry.userId}
                    onClick={() => {
                      if (onSelectParticipant) {
                        onSelectParticipant(entry.userId, entry.userName);
                      } else {
                        setSelectedEntry(entry);
                      }
                    }}
                    className={`group transition-all duration-200 cursor-pointer ${
                      isHighlighted
                        ? "bg-indigo-500/15 ring-1 ring-indigo-500/50"
                        : isTop1
                        ? "bg-amber-500/5 hover:bg-amber-500/10"
                        : "hover:bg-zinc-900/60"
                    }`}
                  >
                    {/* Rank */}
                    <td className="py-4 px-4 text-center font-extrabold">
                      <span
                        className={`inline-flex h-7 w-7 items-center justify-center rounded-full text-xs ${
                          entry.rank === 1
                            ? "bg-amber-400 text-zinc-950 shadow-md shadow-amber-400/30"
                            : entry.rank === 2
                            ? "bg-zinc-300 text-zinc-950 font-bold"
                            : entry.rank === 3
                            ? "bg-amber-700/80 text-white font-bold"
                            : "text-zinc-400"
                        }`}
                      >
                        {entry.rank}
                      </span>
                    </td>

                    {/* Participant Name & Email */}
                    <td className="py-4 px-4 font-semibold text-white">
                      <div className="flex items-center gap-2.5">
                        <div className="flex h-8 w-8 items-center justify-center rounded-full bg-zinc-800 text-zinc-300 font-bold text-xs">
                          {entry.userName.charAt(0)}
                        </div>
                        <div>
                          <p className="font-bold text-white group-hover:text-indigo-400 transition flex items-center gap-1.5">
                            {entry.userName}
                            <span className="text-[10px] text-indigo-400 opacity-0 group-hover:opacity-100 transition flex items-center gap-0.5 font-normal ml-1">
                              View Submissions <ChevronRight className="h-3 w-3" />
                            </span>
                          </p>
                          <p className="text-[11px] text-zinc-400 font-mono flex items-center gap-1 mt-0.5">
                            <Mail className="h-3 w-3 text-indigo-400/70 shrink-0" />
                            {userEmail}
                          </p>
                        </div>
                      </div>
                    </td>

                    {/* Per Problem Cells (A, B, C, D) */}
                    {contest.problems.map((prob) => {
                      const summary = entry.problemSummaries[prob.code];
                      const isAccepted = summary?.status === "ACCEPTED";
                      const isPartial = summary?.status === "PARTIAL" || (summary?.scoreAwarded > 0 && !isAccepted);
                      const isWA = summary?.status === "WRONG_ANSWER";

                      return (
                        <td key={prob.id} className="py-4 px-4 text-center">
                          {isAccepted ? (
                            <span
                              className="inline-flex h-7 min-w-[28px] items-center justify-center px-1 rounded-lg bg-emerald-500/20 text-emerald-400 font-extrabold border border-emerald-500/40 shadow-sm text-xs"
                              title={`Full Score (+${summary.scoreAwarded}/${prob.score}) at ${summary.firstAcceptedTimeFormatted || 'N/A'}`}
                            >
                              ✓
                            </span>
                          ) : isPartial ? (
                            <span
                              className="inline-flex h-7 min-w-[32px] items-center justify-center px-1.5 rounded-lg bg-amber-500/20 text-amber-400 font-extrabold border border-amber-500/40 shadow-sm text-xs"
                              title={`Partial Score (+${summary.scoreAwarded}/${prob.score}) across ${summary.attemptsCount} attempts`}
                            >
                              +{summary.scoreAwarded}
                            </span>
                          ) : isWA ? (
                            <span
                              className="inline-flex h-7 w-7 items-center justify-center rounded-lg bg-rose-500/20 text-rose-400 font-extrabold border border-rose-500/30 text-xs"
                              title={`Failed (${summary.attemptsCount} attempts)`}
                            >
                              ✗
                            </span>
                          ) : (
                            <span className="text-zinc-600 font-mono text-sm">–</span>
                          )}
                        </td>
                      );
                    })}

                    {/* Solved Count */}
                    <td className="py-4 px-4 text-right font-medium text-zinc-300">
                      {entry.solvedCount} / {contest.problems.length}
                    </td>

                    {/* Score */}
                    <td className="py-4 px-4 text-right font-extrabold text-indigo-400 text-sm pr-6">
                      {entry.totalScore}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
      </div>

      {/* Participant Detail Modal (Organizer Only) */}
      {selectedEntry && (
        <ParticipantDetailModal
          entry={selectedEntry}
          problems={contest.problems}
          submissions={submissions}
          onClose={() => setSelectedEntry(null)}
        />
      )}

      {/* Submission Form Modal */}
      {isSubmitModalOpen && (
        <SubmissionFormModal
          contest={contest}
          onClose={() => setIsSubmitModalOpen(false)}
          onSubmitSuccess={() => onRefresh?.()}
          onSimulateSubmission={onSimulateSubmission}
        />
      )}
    </div>
  );
};
