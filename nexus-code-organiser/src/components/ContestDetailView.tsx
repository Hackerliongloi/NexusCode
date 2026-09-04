"use client";

import React, { useState } from "react";
import { Contest, Submission, Role, User, getContestStatus } from "../types/contest";
import { LiveLeaderboard } from "./LiveLeaderboard";
import { ContestStatsView } from "./ContestStatsView";
import { SubmissionsView } from "./SubmissionsView";
import { ProblemsView } from "./ProblemsView";
import { ParticipantsView } from "./ParticipantsView";
import { DeleteContestModal } from "./DeleteContestModal";
import { Trophy, BookOpen, Users, FileCode, BarChart3, ArrowLeft, Code, Clock, Shield, Sparkles, Trash2 } from "lucide-react";

interface ContestDetailViewProps {
  contest: Contest;
  submissions: Submission[];
  participants?: User[];
  currentRole: Role;
  initialTab?: string;
  onBackToDashboard: () => void;
  onDeleteContest?: (contestId: string) => void;
  onRefreshSubmissions?: () => void;
  onSimulateSubmission?: (newSub: Submission) => Promise<void>;
  onRegisterParticipant?: (name: string, email?: string) => Promise<void>;
}

export const ContestDetailView: React.FC<ContestDetailViewProps> = ({
  contest,
  submissions,
  participants = [],
  currentRole,
  initialTab = "leaderboard",
  onBackToDashboard,
  onDeleteContest,
  onRefreshSubmissions,
  onSimulateSubmission,
  onRegisterParticipant,
}) => {
  const [activeTab, setActiveTab] = useState<string>(initialTab);
  const [submissionUserFilter, setSubmissionUserFilter] = useState<{ userId: string; userName: string } | null>(null);
  const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false);

  // Dynamically compute participant count from DB participants & submissions
  const submissionUserIds = new Set(submissions.map((s) => s.userId));
  const dbParticipantIds = new Set((participants || []).map((p) => p.id));
  const allParticipantIds = new Set([...Array.from(submissionUserIds), ...Array.from(dbParticipantIds)]);
  const totalParticipantsCount = Math.max(contest.totalParticipants || 0, allParticipantIds.size);

  const handleSelectParticipantForSubmissions = (userId: string, userName: string) => {
    setSubmissionUserFilter({ userId, userName });
    setActiveTab("submissions");
  };

  return (
    <div className="space-y-6 pb-12">
      {/* Top Back Navigation Bar */}
      <div className="flex items-center justify-between">
        <button
          onClick={onBackToDashboard}
          className="inline-flex items-center gap-2 rounded-xl border border-zinc-800 bg-zinc-900/80 px-4 py-2 text-xs font-semibold text-zinc-300 transition hover:bg-zinc-800 hover:text-white"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to Organizer Dashboard
        </button>

        <div className="flex items-center gap-3">
          <div className="flex items-center gap-2">
            <span className="text-xs text-zinc-400">Contest Access Code:</span>
            <span className="rounded-lg border border-indigo-500/30 bg-indigo-500/10 px-2.5 py-1 font-mono text-xs font-bold text-indigo-400">
              {contest.code}
            </span>
          </div>

          {onDeleteContest && (
            <button
              onClick={() => setIsDeleteModalOpen(true)}
              className="inline-flex items-center gap-1.5 rounded-xl border border-rose-500/30 bg-rose-500/10 px-3 py-1.5 text-xs font-semibold text-rose-400 transition hover:bg-rose-600 hover:text-white"
              title="Delete Contest"
            >
              <Trash2 className="h-3.5 w-3.5" />
              Delete Contest
            </button>
          )}
        </div>
      </div>

      {/* Sub-Navigation Tabs */}
      <div className="flex overflow-x-auto border border-zinc-800/80 bg-zinc-950/80 p-1.5 rounded-2xl shadow-sm">
        <button
          onClick={() => setActiveTab("overview")}
          className={`flex items-center gap-2 rounded-xl px-4 py-2.5 text-xs font-semibold whitespace-nowrap transition-all duration-200 ${
            activeTab === "overview"
              ? "bg-zinc-800 text-white shadow-sm"
              : "text-zinc-400 hover:text-zinc-200 hover:bg-zinc-900/50"
          }`}
        >
          <Sparkles className="h-4 w-4 text-amber-400" />
          Overview
        </button>

        <button
          onClick={() => setActiveTab("problems")}
          className={`flex items-center gap-2 rounded-xl px-4 py-2.5 text-xs font-semibold whitespace-nowrap transition-all duration-200 ${
            activeTab === "problems"
              ? "bg-zinc-800 text-white shadow-sm"
              : "text-zinc-400 hover:text-zinc-200 hover:bg-zinc-900/50"
          }`}
        >
          <BookOpen className="h-4 w-4 text-indigo-400" />
          Problems ({contest.problems.length})
        </button>

        <button
          onClick={() => setActiveTab("participants")}
          className={`flex items-center gap-2 rounded-xl px-4 py-2.5 text-xs font-semibold whitespace-nowrap transition-all duration-200 ${
            activeTab === "participants"
              ? "bg-zinc-800 text-white shadow-sm"
              : "text-zinc-400 hover:text-zinc-200 hover:bg-zinc-900/50"
          }`}
        >
          <Users className="h-4 w-4 text-purple-400" />
          Participants ({totalParticipantsCount})
        </button>

        <button
          onClick={() => setActiveTab("leaderboard")}
          className={`flex items-center gap-2 rounded-xl px-4 py-2.5 text-xs font-bold whitespace-nowrap transition ${
            activeTab === "leaderboard"
              ? "bg-gradient-to-r from-amber-500 to-rose-500 text-zinc-950 shadow-md"
              : "text-amber-400 hover:text-amber-300"
          }`}
        >
          <Trophy className="h-4 w-4" />
          🔥 Live Leaderboard
        </button>

        <button
          onClick={() => {
            setSubmissionUserFilter(null);
            setActiveTab("submissions");
          }}
          className={`flex items-center gap-2 rounded-xl px-4 py-2.5 text-xs font-semibold whitespace-nowrap transition-all duration-200 ${
            activeTab === "submissions"
              ? "bg-zinc-800 text-white shadow-sm"
              : "text-zinc-400 hover:text-zinc-200 hover:bg-zinc-900/50"
          }`}
        >
          <FileCode className="h-4 w-4 text-blue-400" />
          Submissions Stream {submissionUserFilter ? `(${submissionUserFilter.userName})` : ""}
        </button>

        <button
          onClick={() => setActiveTab("statistics")}
          className={`flex items-center gap-2 rounded-xl px-4 py-2.5 text-xs font-semibold whitespace-nowrap transition-all duration-200 ${
            activeTab === "statistics"
              ? "bg-zinc-800 text-white shadow-sm"
              : "text-zinc-400 hover:text-zinc-200 hover:bg-zinc-900/50"
          }`}
        >
          <BarChart3 className="h-4 w-4 text-emerald-400" />
          Statistics & Insights
        </button>
      </div>

      {/* Tab Content Rendering */}
      <div>
        {activeTab === "overview" && (
          <div className="rounded-2xl border border-zinc-800 bg-zinc-950 p-6 space-y-6">
            <div className="flex items-center justify-between border-b border-zinc-800 pb-4">
              <div>
                <h2 className="text-xl font-bold text-white">{contest.title}</h2>
                <p className="text-xs text-zinc-400 mt-1">{contest.description}</p>
              </div>
              {(() => {
                const effectiveStatus = getContestStatus(contest.startTime, contest.endTime, contest.status);
                if (effectiveStatus === "LIVE") {
                  return (
                    <span className="inline-flex items-center gap-1.5 rounded-full bg-rose-500/10 border border-rose-500/30 px-3 py-1 text-xs font-bold text-rose-400">
                      🔴 Status: LIVE
                    </span>
                  );
                } else if (effectiveStatus === "UPCOMING") {
                  return (
                    <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-500/10 border border-emerald-500/30 px-3 py-1 text-xs font-bold text-emerald-400">
                      🟢 Status: UPCOMING
                    </span>
                  );
                } else {
                  return (
                    <span className="inline-flex items-center gap-1.5 rounded-full bg-zinc-800 border border-zinc-700 px-3 py-1 text-xs font-semibold text-zinc-400">
                      ⚪ Status: ENDED
                    </span>
                  );
                }
              })()}
            </div>

            {/* Contest Description Section */}
            <div className="rounded-xl border border-zinc-800 bg-zinc-900/60 p-5 space-y-2">
              <h3 className="text-xs font-bold uppercase tracking-wider text-indigo-400 flex items-center gap-2">
                <Sparkles className="h-4 w-4" />
                Contest Description
              </h3>
              <p className="text-xs text-zinc-300 leading-relaxed whitespace-pre-line">
                {contest.description || "No specific description provided for this contest."}
              </p>
            </div>

            {/* Quick Metrics Grid */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="rounded-xl border border-zinc-800 bg-zinc-900/60 p-4">
                <span className="text-[10px] font-bold text-zinc-400 uppercase tracking-wider">Join Code</span>
                <p className="text-xl font-mono font-bold text-indigo-400 mt-1">{contest.code}</p>
              </div>
              <div className="rounded-xl border border-zinc-800 bg-zinc-900/60 p-4">
                <span className="text-[10px] font-bold text-zinc-400 uppercase tracking-wider">Participation Window</span>
                <p className="text-xs font-mono font-semibold text-amber-400 mt-1">
                  Opens: {new Date(contest.startTime).toLocaleString([], { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' })}
                </p>
                <p className="text-[11px] font-mono text-zinc-400 mt-0.5">
                  Closes: {new Date(contest.endTime).toLocaleString([], { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' })}
                </p>
              </div>
              <div className="rounded-xl border border-zinc-800 bg-zinc-900/60 p-4">
                <span className="text-[10px] font-bold text-zinc-400 uppercase tracking-wider">Total Problems</span>
                <p className="text-xl font-bold text-emerald-400 mt-1">{contest.problems.length} Problems ({contest.problems.map(p => p.code).join(", ")})</p>
              </div>
            </div>

            {/* Total Time Required Banner (Extracted from Schema) */}
            <div className="rounded-xl border border-amber-500/30 bg-amber-500/10 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-amber-500/20 text-amber-400 border border-amber-500/30 shadow-inner">
                  <Clock className="h-5 w-5" />
                </div>
                <div>
                  <span className="text-[10px] font-bold text-amber-400 uppercase tracking-wider">
                    Total Time Required for User
                  </span>
                  <p className="text-sm font-bold text-white mt-0.5">
                    Contest Duration: <span className="text-amber-300 font-extrabold">{contest.durationFormatted || (contest.durationMinutes ? `${contest.durationMinutes} minutes` : "2 hours")}</span>
                    {contest.durationMinutes ? ` (${contest.durationMinutes} minutes allocated)` : ""}
                  </p>
                </div>
              </div>

              <div className="inline-flex items-center gap-1.5 rounded-lg border border-amber-500/30 bg-amber-500/20 px-3 py-1 text-xs font-mono font-bold text-amber-300 shrink-0">
                <Clock className="h-3.5 w-3.5 text-amber-400" />
                <span>{contest.durationFormatted || `${contest.durationMinutes || 120} mins`}</span>
              </div>
            </div>

            <div className="flex justify-end gap-3 pt-4 border-t border-zinc-800">
              <button
                onClick={() => setActiveTab("leaderboard")}
                className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-5 py-2.5 text-xs font-bold text-white hover:bg-indigo-500"
              >
                Open Live Leaderboard
              </button>
            </div>
          </div>
        )}

        {activeTab === "problems" && (
          <ProblemsView contest={contest} currentRole={currentRole} />
        )}

        {activeTab === "participants" && (
          <ParticipantsView
            contest={contest}
            submissions={submissions}
            dbParticipants={participants}
            currentRole={currentRole}
            onRegisterParticipant={onRegisterParticipant}
          />
        )}

        {activeTab === "leaderboard" && (
          <LiveLeaderboard
            contest={contest}
            submissions={submissions}
            registeredParticipants={participants}
            currentRole={currentRole}
            onSelectParticipant={handleSelectParticipantForSubmissions}
            onRefresh={onRefreshSubmissions}
            onSimulateSubmission={onSimulateSubmission}
            onRegisterParticipant={onRegisterParticipant}
          />
        )}

        {activeTab === "submissions" && (
          <SubmissionsView
            contest={contest}
            submissions={submissions}
            filterUser={submissionUserFilter}
            onClearFilter={() => setSubmissionUserFilter(null)}
            onRefresh={onRefreshSubmissions}
            onSimulateSubmission={onSimulateSubmission}
          />
        )}

        {activeTab === "statistics" && (
          <ContestStatsView contest={contest} submissions={submissions} />
        )}
      </div>

      {/* Dedicated Delete Contest Confirmation Modal */}
      {isDeleteModalOpen && (
        <DeleteContestModal
          contest={contest}
          onClose={() => setIsDeleteModalOpen(false)}
          onConfirmDelete={(contestId) => {
            if (onDeleteContest) {
              onDeleteContest(contestId);
            }
          }}
        />
      )}
    </div>
  );
};
