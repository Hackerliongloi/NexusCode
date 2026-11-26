"use client";

import React, { useState } from "react";
import { Contest, Problem, Submission, Role, User, getContestStatus } from "../types/contest";
import { LiveLeaderboard } from "./LiveLeaderboard";
import { ContestStatsView } from "./ContestStatsView";
import { SubmissionsView } from "./SubmissionsView";
import { ProblemsView } from "./ProblemsView";
import { ParticipantsView } from "./ParticipantsView";
import { DeleteContestModal } from "./DeleteContestModal";
import { ArrowLeft, Trash2 } from "lucide-react";

interface ContestDetailViewProps {
  contest: Contest;
  submissions: Submission[];
  participants?: User[];
  currentRole: Role;
  initialTab?: string;
  onBackToDashboard: () => void;
  onProblemsSaved?: (problems: Problem[]) => void;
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
  onProblemsSaved,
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

  const status = getContestStatus(contest.startTime, contest.endTime, contest.status);
  const dateOptions = { month: "short", day: "numeric", hour: "2-digit", minute: "2-digit" } as const;

  return (
    <div className="space-y-6 pb-12">
      <button onClick={onBackToDashboard} className="portal-back">
        <ArrowLeft className="h-4 w-4" aria-hidden="true" /> All contests
      </button>

      <header className="portal-page-header">
        <div>
          <p className="portal-kicker">Contest · {contest.code}</p>
          <h1>{contest.title}</h1>
        </div>
        {onDeleteContest && (
          <button onClick={() => setIsDeleteModalOpen(true)} className="portal-delete">
            <Trash2 className="h-4 w-4" aria-hidden="true" /> Delete contest
          </button>
        )}
      </header>

      <nav className="portal-detail-tabs" aria-label="Contest sections">
        {([
          ["overview", "Overview"],
          ["problems", `Problems (${contest.problems.length})`],
          ["participants", `Participants (${totalParticipantsCount})`],
          ["leaderboard", "Leaderboard"],
          ["submissions", submissionUserFilter ? `Submissions (${submissionUserFilter.userName})` : "Submissions"],
          ["statistics", "Statistics"],
        ] as const).map(([value, label]) => (
          <button key={value} aria-pressed={activeTab === value} onClick={() => {
            if (value === "submissions") setSubmissionUserFilter(null);
            setActiveTab(value);
          }}>{label}</button>
        ))}
      </nav>

      {/* Tab Content Rendering */}
      <div>
        {activeTab === "overview" && (
          <section className="portal-overview">
            <div className="portal-overview-heading">
              <h2>Contest details</h2>
              <span className="portal-status" data-status={status}>
                {status === "LIVE" ? "Live" : status === "UPCOMING" ? "Scheduled" : "Ended"}
              </span>
            </div>
            <p>{contest.description || "No description has been provided."}</p>
            <dl className="portal-overview-facts">
              <div><dt>Access code</dt><dd><code>{contest.code}</code></dd></div>
              <div><dt>Starts</dt><dd>{new Date(contest.startTime).toLocaleString([], dateOptions)}</dd></div>
              <div><dt>Ends</dt><dd>{new Date(contest.endTime).toLocaleString([], dateOptions)}</dd></div>
              <div><dt>Duration</dt><dd>{contest.durationFormatted || (contest.durationMinutes ? `${contest.durationMinutes} minutes` : "2 hours")}</dd></div>
              <div><dt>Problems</dt><dd>{contest.problems.length}</dd></div>
            </dl>
            <button onClick={() => setActiveTab("leaderboard")} className="portal-primary">Open leaderboard</button>
          </section>
        )}

        {activeTab === "problems" && (
          <ProblemsView
            contest={contest}
            currentRole={currentRole}
            onProblemsSaved={onProblemsSaved}
          />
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
