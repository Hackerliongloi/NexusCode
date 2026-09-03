"use client";

import React, { useState } from "react";
import { Contest, Submission } from "../types/contest";
import { CodeViewerModal } from "./CodeViewerModal";
import { SubmissionFormModal } from "./SubmissionFormModal";
import { FileCode, CheckCircle2, XCircle, Clock, Terminal, AlertTriangle, Code, Mail, RefreshCw, Plus } from "lucide-react";

interface SubmissionsViewProps {
  contest: Contest;
  submissions: Submission[];
  filterUser?: { userId: string; userName: string } | null;
  onClearFilter?: () => void;
  onRefresh?: () => void;
  onSimulateSubmission?: (newSub: Submission) => Promise<void>;
}

export const SubmissionsView: React.FC<SubmissionsViewProps> = ({
  contest,
  submissions,
  filterUser,
  onClearFilter,
  onRefresh,
  onSimulateSubmission,
}) => {
  const [selectedSubmissionForCode, setSelectedSubmissionForCode] = useState<Submission | null>(null);
  const [isSubmitModalOpen, setIsSubmitModalOpen] = useState(false);

  const filteredSubs = filterUser
    ? submissions.filter(
        (s) =>
          s.userId === filterUser.userId ||
          s.userName.toLowerCase() === filterUser.userName.toLowerCase()
      )
    : submissions;

  const sortedSubs = [...filteredSubs].sort((a, b) => b.timestamp - a.timestamp);

  return (
    <div className="space-y-6">
      <div className="rounded-2xl border border-zinc-800/80 bg-zinc-950/80 p-6 shadow-xl flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-white flex items-center gap-2">
            <FileCode className="h-5 w-5 text-indigo-400" />
            {filterUser ? `${filterUser.userName.toUpperCase()}'S SUBMISSIONS` : "LIVE SUBMISSIONS STREAM"}
          </h2>
          <p className="text-xs text-zinc-400 mt-1">
            {filterUser
              ? `Filtered code evaluations for participant ${filterUser.userName} in ${contest.title}`
              : `Real-time feed of code judge evaluations for ${contest.title}`}
          </p>
        </div>

        <div className="flex items-center gap-3">
          <button
            onClick={() => setIsSubmitModalOpen(true)}
            className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-3.5 py-1.5 text-xs font-bold text-white hover:bg-indigo-500 transition shadow-sm"
          >
            <Plus className="h-3.5 w-3.5" />
            Submit Solution
          </button>

          {onRefresh && (
            <button
              onClick={() => onRefresh()}
              className="inline-flex items-center gap-1.5 rounded-xl border border-zinc-800 bg-zinc-900 px-3 py-1.5 text-xs font-medium text-zinc-300 hover:bg-zinc-800 hover:text-white transition"
              title="Sync latest submissions"
            >
              <RefreshCw className="h-3.5 w-3.5 text-indigo-400" />
              Sync Stream
            </button>
          )}

          {filterUser && onClearFilter && (
            <button
              onClick={onClearFilter}
              className="rounded-xl border border-indigo-500/30 bg-indigo-500/10 px-3.5 py-1.5 text-xs font-semibold text-indigo-300 hover:bg-indigo-500/20 hover:text-white transition"
            >
              ✕ Clear Participant Filter
            </button>
          )}

          <span className="text-xs font-mono font-bold text-zinc-400 bg-zinc-900 px-3 py-1.5 rounded-xl border border-zinc-800">
            Total Logs: {sortedSubs.length}
          </span>
        </div>
      </div>

      {filterUser && (
        <div className="flex items-center justify-between rounded-xl border border-indigo-500/30 bg-indigo-950/40 px-5 py-3 text-xs">
          <div className="flex items-center gap-3">
            <div className="flex h-7 w-7 items-center justify-center rounded-full bg-indigo-500/20 font-bold text-indigo-300 text-xs border border-indigo-500/30">
              {filterUser.userName.charAt(0)}
            </div>
            <div>
              <span className="text-zinc-400">Showing submissions for: </span>
              <strong className="text-white font-bold">{filterUser.userName}</strong>
              <span className="text-zinc-500 ml-2 font-mono text-[11px]">
                ({sortedSubs.length} total attempt{sortedSubs.length === 1 ? "" : "s"})
              </span>
            </div>
          </div>
          {onClearFilter && (
            <button
              onClick={onClearFilter}
              className="text-xs font-semibold text-zinc-400 hover:text-white underline underline-offset-4"
            >
              Show All Participants
            </button>
          )}
        </div>
      )}

      {sortedSubs.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-zinc-800 bg-zinc-950/60 p-12 text-center space-y-3">
          <FileCode className="h-10 w-10 text-zinc-600 mx-auto" />
          <h4 className="text-base font-bold text-white">No Submissions Found</h4>
          <p className="text-xs text-zinc-400 max-w-md mx-auto leading-relaxed">
            {filterUser
              ? `No submissions recorded yet for participant ${filterUser.userName}.`
              : "No submissions recorded yet for this contest."}
          </p>
          {filterUser && onClearFilter && (
            <button
              onClick={onClearFilter}
              className="mt-2 rounded-xl bg-indigo-600 px-4 py-2 text-xs font-bold text-white hover:bg-indigo-500 transition"
            >
              Clear Filter & View All Submissions
            </button>
          )}
        </div>
      ) : (
        <div className="overflow-hidden rounded-2xl border border-zinc-800/80 bg-zinc-950 shadow-2xl">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="border-b border-zinc-800 bg-zinc-900/90 text-zinc-400 uppercase tracking-wider text-[11px]">
                  <th className="py-3.5 px-6 font-bold">Time</th>
                  <th className="py-3.5 px-6 font-bold">Participant</th>
                  <th className="py-3.5 px-6 font-bold">Problem</th>
                  <th className="py-3.5 px-6 font-bold">Verdict</th>
                  <th className="py-3.5 px-6 font-bold">Language</th>
                  <th className="py-3.5 px-6 font-bold">Exec Time</th>
                  <th className="py-3.5 px-6 font-bold text-right">View Code</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-800/60">
                {sortedSubs.map((sub) => {
                  const isAccepted = sub.status === "ACCEPTED";
                  const isWA = sub.status === "WRONG_ANSWER";
                  const userEmail = sub.userEmail || `${sub.userName.toLowerCase().replace(/[^a-z0-9]/g, '')}@softwarewing.org`;

                  return (
                    <tr key={sub.id} className="hover:bg-zinc-900/50 transition-all duration-150">
                      <td className="py-4 px-6 font-mono text-zinc-400 text-[11px]">
                        {sub.timeFormatted}
                      </td>

                      <td className="py-4 px-6">
                        <div className="font-bold text-white">{sub.userName}</div>
                        <div className="text-[11px] font-mono text-zinc-400 flex items-center gap-1 mt-0.5">
                          <Mail className="h-3 w-3 text-indigo-400/70 shrink-0" />
                          {userEmail}
                        </div>
                      </td>

                      <td className="py-4 px-6">
                        <span className="inline-flex items-center gap-1.5 rounded-md bg-zinc-800 px-2.5 py-1 text-xs font-bold text-zinc-200">
                          Problem {sub.problemCode}
                        </span>
                      </td>

                      <td className="py-4 px-6">
                        <span
                          className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-bold ${
                            isAccepted
                              ? "bg-emerald-500/20 text-emerald-400 border border-emerald-500/30"
                              : isWA
                              ? "bg-rose-500/20 text-rose-400 border border-rose-500/30"
                              : "bg-amber-500/20 text-amber-400 border border-amber-500/30"
                          }`}
                        >
                          {isAccepted ? <CheckCircle2 className="h-3.5 w-3.5" /> : <XCircle className="h-3.5 w-3.5" />}
                          {sub.status.replace("_", " ")}
                        </span>
                      </td>

                      <td className="py-4 px-6 font-mono text-zinc-300">
                        {sub.language}
                      </td>

                      <td className="py-4 px-6 font-mono text-zinc-400">
                        {sub.execTimeMs ? `${sub.execTimeMs} ms` : "-"}
                      </td>

                      <td className="py-4 px-6 text-right">
                        <button
                          onClick={() => setSelectedSubmissionForCode(sub)}
                          className="inline-flex items-center gap-1.5 rounded-xl border border-indigo-500/30 bg-indigo-500/10 px-3 py-1.5 text-xs font-bold text-indigo-300 hover:bg-indigo-600 hover:text-white transition shadow-sm"
                        >
                          <Code className="h-3.5 w-3.5" />
                          View Code
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {selectedSubmissionForCode && (
        <CodeViewerModal
          submission={selectedSubmissionForCode}
          problem={contest.problems.find((p) => p.code === selectedSubmissionForCode.problemCode)}
          onClose={() => setSelectedSubmissionForCode(null)}
        />
      )}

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
