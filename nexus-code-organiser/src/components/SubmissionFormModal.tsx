"use client";

import React, { useState } from "react";
import { Contest, Problem, Submission, SubmissionStatus } from "../types/contest";
import { FileCode, Play, X, CheckCircle2, AlertCircle, Code, User, Mail, Sparkles } from "lucide-react";

interface SubmissionFormModalProps {
  contest: Contest;
  onClose: () => void;
  onSubmitSuccess?: () => void;
  onSimulateSubmission?: (sub: Submission) => Promise<void>;
}

export const SubmissionFormModal: React.FC<SubmissionFormModalProps> = ({
  contest,
  onClose,
  onSubmitSuccess,
  onSimulateSubmission,
}) => {
  const [userName, setUserName] = useState("Karthik Kavuri");
  const [problemCode, setProblemCode] = useState<string>(contest.problems[0]?.code || "A");
  const [status, setStatus] = useState<SubmissionStatus>("ACCEPTED");
  const [language, setLanguage] = useState("Python 3.11");
  const [sourceCode, setSourceCode] = useState(
    `# Python 3 solution for Problem ${problemCode}\ndef solve():\n    print("Hello Software Wing!")\n\nsolve()`
  );
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const selectedProblem = contest.problems.find((p) => p.code === problemCode) || contest.problems[0];

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!userName.trim()) {
      setErrorMsg("Participant name is required.");
      return;
    }

    setIsSubmitting(true);
    setErrorMsg(null);

    const problemScore = selectedProblem?.score || 100;
    const scoreAwarded = status === "ACCEPTED" ? problemScore : 0;
    const now = Date.now();
    const timeFormatted = new Date(now).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });

    const newSub: Submission = {
      id: `sub_${now}`,
      userId: `u-${userName.toLowerCase().replace(/[^a-z0-9]/g, "")}`,
      userName: userName.trim(),
      userEmail: `${userName.toLowerCase().replace(/[^a-z0-9]/g, "")}@softwarewing.org`,
      contestId: contest.id,
      problemId: selectedProblem?.id || "p-a",
      problemCode: selectedProblem?.code || "A",
      status: status,
      scoreAwarded: scoreAwarded,
      timestamp: now,
      timeFormatted: timeFormatted,
      language: language,
      execTimeMs: status === "ACCEPTED" ? Math.floor(Math.random() * 50) + 10 : 0,
      sourceCode: sourceCode || "// Code submission",
    };

    try {
      const res = await fetch("/api/submissions", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(newSub),
      });

      if (!res.ok) {
        throw new Error("Failed to post submission to server");
      }

      if (onSimulateSubmission) {
        await onSimulateSubmission(newSub);
      }

      if (onSubmitSuccess) {
        onSubmitSuccess();
      }
      onClose();
    } catch (err: any) {
      console.error("Error submitting code:", err);
      if (onSimulateSubmission) {
        await onSimulateSubmission(newSub);
      }
      if (onSubmitSuccess) {
        onSubmitSuccess();
      }
      onClose();
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 backdrop-blur-sm animate-fadeIn">
      <div className="w-full max-w-lg overflow-hidden rounded-2xl border border-zinc-800 bg-zinc-950 shadow-2xl space-y-0 animate-slideUp">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-zinc-800 bg-zinc-900/90 px-6 py-4">
          <div className="flex items-center gap-2">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-indigo-500/20 text-indigo-400 border border-indigo-500/30">
              <FileCode className="h-4 w-4" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-white uppercase tracking-wider">
                Submit Solution / Code Evaluation
              </h3>
              <p className="text-[11px] text-zinc-400">Contest: {contest.title}</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="rounded-lg bg-zinc-800 px-2.5 py-1 text-xs text-zinc-400 hover:text-white transition"
          >
            ✕
          </button>
        </div>

        {/* Form Body */}
        <form onSubmit={handleSubmit} className="p-6 space-y-4 text-xs">
          {errorMsg && (
            <div className="rounded-xl border border-rose-500/30 bg-rose-500/10 p-3 text-rose-400 flex items-center gap-2">
              <AlertCircle className="h-4 w-4 shrink-0" />
              <span>{errorMsg}</span>
            </div>
          )}

          <div>
            <label className="block text-zinc-300 font-bold mb-1.5 flex items-center gap-1.5">
              <User className="h-3.5 w-3.5 text-indigo-400" />
              Participant Name
            </label>
            <input
              type="text"
              value={userName}
              onChange={(e) => setUserName(e.target.value)}
              placeholder="e.g. Arun Kumar"
              className="w-full rounded-xl border border-zinc-800 bg-zinc-900 px-3.5 py-2.5 text-white font-medium focus:border-indigo-500 focus:outline-none"
              required
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-zinc-300 font-bold mb-1.5 flex items-center gap-1.5">
                <Code className="h-3.5 w-3.5 text-indigo-400" />
                Problem
              </label>
              <select
                value={problemCode}
                onChange={(e) => {
                  setProblemCode(e.target.value);
                  const p = contest.problems.find((pr) => pr.code === e.target.value);
                  setSourceCode(
                    `# Solution for Problem ${e.target.value} (${p?.title || "Problem"})\ndef solve():\n    # Implement solution\n    pass\n\nsolve()`
                  );
                }}
                className="w-full rounded-xl border border-zinc-800 bg-zinc-900 px-3 py-2.5 text-white font-medium focus:border-indigo-500 focus:outline-none"
              >
                {contest.problems.map((prob) => (
                  <option key={prob.id} value={prob.code}>
                    Problem {prob.code}: {prob.title} ({prob.score} pts)
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-zinc-300 font-bold mb-1.5 flex items-center gap-1.5">
                <Sparkles className="h-3.5 w-3.5 text-amber-400" />
                Verdict Status
              </label>
              <select
                value={status}
                onChange={(e) => setStatus(e.target.value as SubmissionStatus)}
                className="w-full rounded-xl border border-zinc-800 bg-zinc-900 px-3 py-2.5 text-white font-medium focus:border-indigo-500 focus:outline-none"
              >
                <option value="ACCEPTED">ACCEPTED (Full Score)</option>
                <option value="WRONG_ANSWER">WRONG ANSWER (0 pts)</option>
                <option value="TIME_LIMIT_EXCEEDED">TIME LIMIT EXCEEDED</option>
                <option value="COMPILATION_ERROR">COMPILATION ERROR</option>
                <option value="RUNTIME_ERROR">RUNTIME ERROR</option>
              </select>
            </div>
          </div>

          <div>
            <label className="block text-zinc-300 font-bold mb-1.5">Language</label>
            <select
              value={language}
              onChange={(e) => setLanguage(e.target.value)}
              className="w-full rounded-xl border border-zinc-800 bg-zinc-900 px-3 py-2.5 text-white font-medium focus:border-indigo-500 focus:outline-none"
            >
              <option value="Python 3.11">Python 3.11</option>
              <option value="C++20">C++20 (GCC 13)</option>
              <option value="Java 21">Java 21 (OpenJDK)</option>
              <option value="Go 1.22">Go 1.22</option>
              <option value="JavaScript">Node.js ES2024</option>
            </select>
          </div>

          <div>
            <label className="block text-zinc-300 font-bold mb-1.5">Source Code</label>
            <textarea
              rows={4}
              value={sourceCode}
              onChange={(e) => setSourceCode(e.target.value)}
              className="w-full rounded-xl border border-zinc-800 bg-zinc-900 p-3 font-mono text-xs text-emerald-400 focus:border-indigo-500 focus:outline-none"
            />
          </div>

          <div className="flex items-center justify-end gap-3 border-t border-zinc-800 pt-4">
            <button
              type="button"
              onClick={onClose}
              className="rounded-xl border border-zinc-800 bg-zinc-900 px-4 py-2 text-xs font-semibold text-zinc-300 hover:text-white"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isSubmitting}
              className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-5 py-2 text-xs font-bold text-white hover:bg-indigo-500 disabled:opacity-50 shadow-lg shadow-indigo-600/30"
            >
              {isSubmitting ? (
                <>
                  <div className="h-3.5 w-3.5 animate-spin rounded-full border-2 border-white border-t-transparent" />
                  Evaluating Code...
                </>
              ) : (
                <>
                  <Play className="h-3.5 w-3.5" />
                  Submit Code & Update Leaderboard
                </>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
