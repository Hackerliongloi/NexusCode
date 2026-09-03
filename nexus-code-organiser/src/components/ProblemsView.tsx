"use client";

import React, { useState } from "react";
import { Contest, Problem, Role, Submission, TestCase } from "../types/contest";
import { InteractiveCodeEditorModal } from "./InteractiveCodeEditorModal";
import { BookOpen, Plus, Clock, Cpu, Award, Edit3, Shield, CheckCircle2, Lock, Code, Eye, EyeOff, Play, Terminal } from "lucide-react";

interface ProblemsViewProps {
  contest: Contest;
  currentRole: Role;
  onRefreshSubmissions?: () => void;
  onSimulateSubmission?: (newSub: Submission) => Promise<void>;
  onRegisterParticipant?: (name: string, email?: string) => Promise<void>;
}

export const ProblemsView: React.FC<ProblemsViewProps> = ({
  contest,
  currentRole,
  onRefreshSubmissions,
  onSimulateSubmission,
  onRegisterParticipant,
}) => {
  const [expandedTestCases, setExpandedTestCases] = useState<Record<string, boolean>>({});
  const [selectedProblemForIDE, setSelectedProblemForIDE] = useState<Problem | null>(null);

  const toggleExpand = (probId: string) => {
    setExpandedTestCases((prev) => ({
      ...prev,
      [probId]: !prev[probId]
    }));
  };

  return (
    <div className="space-y-6">
      <div className="rounded-2xl border border-zinc-800/80 bg-zinc-950/80 p-6 shadow-xl flex items-center justify-between">
        <div>
          <h2 className="text-xl font-bold text-white flex items-center gap-2">
            <BookOpen className="h-5 w-5 text-indigo-400" />
            CONTEST PROBLEMS & INTERACTIVE CODE IDE
          </h2>
          <p className="text-xs text-zinc-400 mt-1">
            Solve problems, test solutions against sample & hidden testcases, and submit to update the live leaderboard for {contest.title}
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        {contest.problems.map((prob) => {
          const testCases = prob.testCases || [];
          const isExpanded = expandedTestCases[prob.id] !== false; // expanded by default

          return (
            <div
              key={prob.id}
              className="rounded-2xl border border-zinc-800/80 bg-zinc-950/80 p-6 shadow-lg space-y-4 hover:border-zinc-700 transition-all duration-200 flex flex-col justify-between card-hover-glow"
            >
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-indigo-500/20 text-indigo-400 font-extrabold text-base border border-indigo-500/30">
                      {prob.code}
                    </span>
                    <div>
                      <h3 className="text-lg font-bold text-white">{prob.title}</h3>
                      <p className="text-xs text-indigo-400 font-semibold">{prob.score} Points</p>
                    </div>
                  </div>

                  <div className="flex items-center gap-2">
                    <button
                      onClick={() => setSelectedProblemForIDE(prob)}
                      className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-3.5 py-1.5 text-xs font-bold text-white hover:bg-indigo-500 shadow-md shadow-indigo-600/30 transition"
                    >
                      <Terminal className="h-3.5 w-3.5" />
                      Solve Code
                    </button>

                    <button
                      onClick={() => toggleExpand(prob.id)}
                      className="rounded-xl border border-zinc-800 bg-zinc-900 px-2.5 py-1.5 text-xs text-zinc-300 hover:text-white flex items-center gap-1"
                    >
                      <Code className="h-3.5 w-3.5 text-indigo-400" />
                      {isExpanded ? "▲" : "▼"}
                    </button>
                  </div>
                </div>

                <p className="text-xs text-zinc-300 leading-relaxed">
                  {prob.description || "Given problem requirements and constraints, implement an optimal solution."}
                </p>

                <div className="flex items-center gap-4 border-t border-zinc-800/80 pt-3 text-xs text-zinc-400 font-mono">
                  <div className="flex items-center gap-1.5">
                    <Clock className="h-3.5 w-3.5 text-amber-400" />
                    <span>Limit: {prob.timeLimit}s</span>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <Cpu className="h-3.5 w-3.5 text-purple-400" />
                    <span>Memory: {prob.memoryLimit}MB</span>
                  </div>
                </div>

                {/* Test Cases List */}
                {isExpanded && testCases.length > 0 && (
                  <div className="border-t border-zinc-800/80 pt-4 space-y-3">
                    <h4 className="text-[11px] font-bold uppercase tracking-wider text-zinc-400 flex items-center justify-between">
                      <span>Test Cases ({testCases.length})</span>
                      <span className="text-indigo-400 text-[10px] lowercase font-normal">
                        sample & hidden judge testcase inspector
                      </span>
                    </h4>

                    <div className="space-y-3 max-h-64 overflow-y-auto pr-1">
                      {testCases.map((tc, idx) => {
                        const sampleNum = testCases.slice(0, idx + 1).filter(t => !t.isHidden).length;

                        return (
                          <div
                            key={tc.id || idx}
                            className={`rounded-xl border p-3.5 space-y-2 font-mono text-xs ${
                              tc.isHidden
                                ? "border-rose-500/30 bg-rose-500/5"
                                : "border-zinc-800 bg-zinc-900/90"
                            }`}
                          >
                            <div className="flex items-center justify-between font-sans">
                              <span className="font-bold text-white text-xs">
                                {tc.isHidden ? `Hidden Judge Testcase #${idx + 1}` : `Example ${sampleNum}:`}
                              </span>
                              {tc.isHidden ? (
                                <span className="inline-flex items-center gap-1 rounded-full bg-rose-500/20 border border-rose-500/30 px-2.5 py-0.5 text-[10px] font-bold text-rose-400">
                                  <EyeOff className="h-3 w-3" />
                                  Hidden Testcase
                                </span>
                              ) : (
                                <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/20 border border-emerald-500/30 px-2.5 py-0.5 text-[10px] font-bold text-emerald-400">
                                  <Eye className="h-3 w-3" />
                                  Sample Testcase
                                </span>
                              )}
                            </div>

                            <div className="rounded-lg bg-zinc-950 p-3 border border-zinc-800/80 space-y-1 text-[11px]">
                              <div>
                                <span className="text-zinc-400 font-semibold font-sans">Input: </span>
                                <span className="text-emerald-400 font-bold">{tc.input}</span>
                              </div>
                              <div>
                                <span className="text-zinc-400 font-semibold font-sans">Output: </span>
                                <span className="text-amber-400 font-bold">{tc.expectedOutput}</span>
                              </div>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                )}
              </div>
            </div>
          );
        })}
      </div>

      {selectedProblemForIDE && (
        <InteractiveCodeEditorModal
          contest={contest}
          problem={selectedProblemForIDE}
          onClose={() => setSelectedProblemForIDE(null)}
          onRefreshSubmissions={onRefreshSubmissions}
          onSimulateSubmission={onSimulateSubmission}
          onRegisterParticipant={onRegisterParticipant}
        />
      )}
    </div>
  );
};
