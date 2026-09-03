"use client";

import React from "react";
import { Contest, Submission } from "../types/contest";
import { calculateContestStats } from "../lib/scoringEngine";
import { BarChart3, CheckCircle2, XCircle, AlertTriangle, Cpu, Clock, Award, TrendingUp, HelpCircle, Shield } from "lucide-react";

interface ContestStatsViewProps {
  contest: Contest;
  submissions: Submission[];
}

export const ContestStatsView: React.FC<ContestStatsViewProps> = ({
  contest,
  submissions,
}) => {
  const stats = calculateContestStats(contest.problems, submissions, contest.totalParticipants);

  return (
    <div className="space-y-8">
      {/* Top Banner */}
      <div className="rounded-2xl border border-zinc-800/80 bg-zinc-950/80 p-6 shadow-xl">
        <div className="flex items-center justify-between border-b border-zinc-800/80 pb-4">
          <div>
            <h2 className="text-xl font-bold text-white flex items-center gap-2">
              <BarChart3 className="h-5 w-5 text-indigo-400" />
              CONTEST STATISTICS & ANALYTICS
            </h2>
            <p className="text-xs text-zinc-400 mt-1">
              Organizer-exclusive metrics for {contest.title}
            </p>
          </div>
          <span className="rounded-full bg-indigo-500/20 border border-indigo-500/30 px-3 py-1 text-xs font-bold text-indigo-400 flex items-center gap-1.5">
            <Shield className="h-3.5 w-3.5" />
            Organizer View
          </span>
        </div>

        {/* 6 Key Stat Cards Grid */}
        <div className="mt-6 grid grid-cols-2 sm:grid-cols-3 md:grid-cols-6 gap-4">
          <div className="rounded-xl border border-zinc-800 bg-zinc-900/60 p-4 text-center">
            <span className="text-[10px] font-bold uppercase tracking-wider text-zinc-400">Participants</span>
            <p className="mt-1 text-2xl font-extrabold text-white">{stats.totalParticipants}</p>
          </div>
          <div className="rounded-xl border border-zinc-800 bg-zinc-900/60 p-4 text-center">
            <span className="text-[10px] font-bold uppercase tracking-wider text-zinc-400">Total Submissions</span>
            <p className="mt-1 text-2xl font-extrabold text-indigo-400">{stats.totalSubmissions}</p>
          </div>
          <div className="rounded-xl border border-emerald-500/30 bg-emerald-500/5 p-4 text-center">
            <span className="text-[10px] font-bold uppercase tracking-wider text-emerald-400">Accepted</span>
            <p className="mt-1 text-2xl font-extrabold text-emerald-400">{stats.acceptedCount}</p>
          </div>
          <div className="rounded-xl border border-rose-500/30 bg-rose-500/5 p-4 text-center">
            <span className="text-[10px] font-bold uppercase tracking-wider text-rose-400">Wrong Answers</span>
            <p className="mt-1 text-2xl font-extrabold text-rose-400">{stats.wrongAnswerCount}</p>
          </div>
          <div className="rounded-xl border border-amber-500/30 bg-amber-500/5 p-4 text-center">
            <span className="text-[10px] font-bold uppercase tracking-wider text-amber-400">Compilation Err</span>
            <p className="mt-1 text-2xl font-extrabold text-amber-400">{stats.compilationErrorCount}</p>
          </div>
          <div className="rounded-xl border border-purple-500/30 bg-purple-500/5 p-4 text-center">
            <span className="text-[10px] font-bold uppercase tracking-wider text-purple-400">Runtime Errors</span>
            <p className="mt-1 text-2xl font-extrabold text-purple-400">{stats.runtimeErrorCount}</p>
          </div>
        </div>

        {/* Highlights Banner: Most Solved & Hardest Problem */}
        {stats.totalSubmissions > 0 ? (
          <div className="mt-6 grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="flex items-center gap-4 rounded-xl border border-emerald-500/30 bg-gradient-to-r from-emerald-950/40 to-zinc-900 p-4">
              <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-emerald-500/20 text-emerald-400 font-extrabold text-lg">
                {stats.mostSolvedProblem}
              </div>
              <div>
                <span className="text-xs font-bold uppercase tracking-wider text-emerald-400">
                  Most Solved Problem
                </span>
                <h4 className="text-sm font-bold text-white">
                  Problem {stats.mostSolvedProblem}: {contest.problems.find(p => p.code === stats.mostSolvedProblem)?.title || stats.mostSolvedProblem}
                </h4>
                <p className="text-xs text-zinc-400">High solve rate & clear testcase execution.</p>
              </div>
            </div>

            <div className="flex items-center gap-4 rounded-xl border border-rose-500/30 bg-gradient-to-r from-rose-950/40 to-zinc-900 p-4">
              <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-rose-500/20 text-rose-400 font-extrabold text-lg">
                {stats.hardestProblem}
              </div>
              <div>
                <span className="text-xs font-bold uppercase tracking-wider text-rose-400">
                  Hardest Problem
                </span>
                <h4 className="text-sm font-bold text-white">
                  Problem {stats.hardestProblem}: {contest.problems.find(p => p.code === stats.hardestProblem)?.title || stats.hardestProblem}
                </h4>
                <p className="text-xs text-zinc-400">Lowest success rate during contest timeframe.</p>
              </div>
            </div>
          </div>
        ) : (
          <div className="mt-6 rounded-xl border border-zinc-800 bg-zinc-900/40 p-4 text-center">
            <p className="text-xs text-zinc-400">
              💡 No submissions recorded yet for this contest. Real-time statistics, success rates, and insights will calculate automatically as participants submit code.
            </p>
          </div>
        )}
      </div>

      {/* Problem-wise Breakdown Table */}
      <div className="overflow-hidden rounded-2xl border border-zinc-800/80 bg-zinc-950 shadow-2xl">
        <div className="px-6 py-4 border-b border-zinc-800/80 bg-zinc-900/50">
          <h3 className="text-sm font-bold text-white tracking-wider uppercase flex items-center gap-2">
            <TrendingUp className="h-4 w-4 text-indigo-400" />
            PROBLEM-WISE LEADERBOARD BREAKDOWN
          </h3>
          <p className="text-xs text-zinc-400 mt-1">
            Enables organizers to evaluate difficulty curve & post-contest editorial needs.
          </p>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="border-b border-zinc-800 bg-zinc-900/90 text-zinc-400 uppercase tracking-wider text-[11px]">
                <th className="py-3.5 px-6 font-bold">Problem</th>
                <th className="py-3.5 px-6 font-bold text-center">Attempts</th>
                <th className="py-3.5 px-6 font-bold text-center">Solved</th>
                <th className="py-3.5 px-6 font-bold">Success Rate</th>
                <th className="py-3.5 px-6 font-bold text-right">Insight</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-800/60">
              {stats.problemStats.map((pStat) => {
                const isHardest = pStat.problemCode === stats.hardestProblem;
                const isMostSolved = pStat.problemCode === stats.mostSolvedProblem;

                return (
                  <tr key={pStat.problemId} className="hover:bg-zinc-900/50 transition-all duration-150">
                    <td className="py-4 px-6">
                      <div className="flex items-center gap-3">
                        <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-zinc-800 font-extrabold text-white text-xs">
                          {pStat.problemCode}
                        </span>
                        <div>
                          <p className="font-bold text-white text-sm">{pStat.title}</p>
                          <p className="text-[10px] text-zinc-500">Problem {pStat.problemCode}</p>
                        </div>
                      </div>
                    </td>

                    <td className="py-4 px-6 text-center font-bold text-zinc-200">
                      {pStat.totalAttempts}
                    </td>

                    <td className="py-4 px-6 text-center font-bold text-emerald-400">
                      {pStat.solvedCount}
                    </td>

                    <td className="py-4 px-6 min-w-[200px]">
                      <div className="flex items-center gap-3">
                        <div className="h-2.5 w-32 overflow-hidden rounded-full bg-zinc-800">
                          <div
                            className={`h-full rounded-full transition-all duration-500 ${
                              pStat.successRate > 50
                                ? "bg-emerald-500"
                                : pStat.successRate > 30
                                ? "bg-amber-500"
                                : "bg-rose-500"
                            }`}
                            style={{ width: `${pStat.successRate}%` }}
                          ></div>
                        </div>
                        <span className="font-extrabold text-zinc-200">{pStat.successRate}%</span>
                      </div>
                    </td>

                    <td className="py-4 px-6 text-right">
                      {isHardest ? (
                        <span className="inline-flex items-center gap-1 rounded-full bg-rose-500/20 px-2.5 py-1 text-[11px] font-bold text-rose-400 border border-rose-500/30">
                          Significantly Harder
                        </span>
                      ) : isMostSolved ? (
                        <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/20 px-2.5 py-1 text-[11px] font-bold text-emerald-400 border border-emerald-500/30">
                          Most Solved
                        </span>
                      ) : (
                        <span className="text-zinc-500 text-xs">Balanced</span>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
