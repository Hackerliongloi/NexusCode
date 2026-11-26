"use client";

import React, { useState, useEffect } from "react";
import { Contest, Submission, LeaderboardEntry, Role, User, getContestStatus } from "../types/contest";
import { calculateLeaderboard } from "../lib/scoringEngine";
import { downloadCsv, writeStandingsCsv } from "../lib/csv";
import { ParticipantDetailModal } from "./ParticipantDetailModal";
import { SubmissionFormModal } from "./SubmissionFormModal";
import { Download, RefreshCw, Play, Pause } from "lucide-react";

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
  onSelectParticipant,
  onRefresh,
  onSimulateSubmission,
}) => {
  const [selectedEntry, setSelectedEntry] = useState<LeaderboardEntry | null>(null);
  const [isPollingActive, setIsPollingActive] = useState(true);
  const [secondsUntilRefresh, setSecondsUntilRefresh] = useState(3);
  const [lastUpdatedTime, setLastUpdatedTime] = useState<string>("Just now");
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

  const exportStandings = () => {
    const code = contest.code.replace(/[^A-Za-z0-9_-]/g, "-");
    downloadCsv(`${code}-standings.csv`, writeStandingsCsv(contest.problems.map((problem) => problem.code), leaderboard));
  };

  const status = getContestStatus(contest.startTime, contest.endTime, contest.status);

  return (
    <div className="space-y-4">
      <div className="portal-board-header">
        <div>
          <div className="portal-overview-heading">
            <h2>Standings</h2>
            <span className="portal-status" data-status={status}>
              {status === "LIVE" ? "Live" : status === "UPCOMING" ? "Scheduled" : "Ended"}
            </span>
          </div>
          <p>{totalParticipantsCount} participants · Updated {lastUpdatedTime}</p>
        </div>
        <div className="portal-board-actions">
          <button className="portal-back" onClick={() => setIsPollingActive(!isPollingActive)}>
            {isPollingActive ? <Pause size={14} aria-hidden="true" /> : <Play size={14} aria-hidden="true" />}
            {isPollingActive ? `Pause auto-refresh (${secondsUntilRefresh}s)` : "Resume auto-refresh"}
          </button>
          <button className="portal-back" onClick={handleManualSync}><RefreshCw size={14} aria-hidden="true" /> Refresh now</button>
          <button className="portal-back" onClick={exportStandings}><Download size={14} aria-hidden="true" /> Export CSV</button>
          <button className="portal-primary" onClick={() => setIsSubmitModalOpen(true)}>Submit solution</button>
        </div>
      </div>

      {leaderboard.length === 0 ? (
        <section className="portal-overview">
          <h3>No standings yet</h3>
          <p>Scores will appear here as participants join and submit solutions.</p>
        </section>
      ) : (
        <div className="portal-board">
          <table aria-label="Contest standings">
            <thead>
              <tr>
                <th scope="col">Rank</th>
                <th scope="col">Participant</th>
                {contest.problems.map((problem) => <th key={problem.id} scope="col" title={problem.title}>{problem.code}</th>)}
                <th scope="col">Solved</th>
                <th scope="col">Score</th>
              </tr>
            </thead>
            <tbody>
              {leaderboard.map((entry) => {
                const openParticipant = () => {
                  if (onSelectParticipant) onSelectParticipant(entry.userId, entry.userName);
                  else setSelectedEntry(entry);
                };

                return (
                  <tr key={entry.userId} onClick={openParticipant}>
                    <td>{entry.rank}</td>
                    <th scope="row">
                      <button onClick={(event) => {
                        event.stopPropagation();
                        openParticipant();
                      }}>{entry.userName}</button>
                      {entry.userEmail && <span>{entry.userEmail}</span>}
                    </th>
                    {contest.problems.map((problem) => {
                      const summary = entry.problemSummaries[problem.code];
                      const score = summary?.scoreAwarded ?? 0;
                      const result = summary?.status === "ACCEPTED" ? "Accepted"
                        : score > 0 ? "Partial"
                        : summary?.status === "WRONG_ANSWER" ? "Wrong answer" : "No score";

                      return (
                        <td key={problem.id}>
                          <span className="portal-board-score" data-result={result}
                            aria-label={`${result}, ${score} of ${problem.score} points`}>
                            {result === "No score" ? "–" : score}
                          </span>
                        </td>
                      );
                    })}
                    <td>{entry.solvedCount} / {contest.problems.length}</td>
                    <td>{entry.totalScore}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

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
