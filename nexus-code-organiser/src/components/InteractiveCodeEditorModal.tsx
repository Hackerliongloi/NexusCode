"use client";

import React, { useState } from "react";
import { Contest, Problem, Submission, SubmissionStatus } from "../types/contest";
import { Code, Play, CheckCircle2, XCircle, Clock, AlertTriangle, Eye, EyeOff, Sparkles, User, Terminal, Send } from "lucide-react";

interface InteractiveCodeEditorModalProps {
  contest: Contest;
  problem: Problem;
  onClose: () => void;
  onRefreshSubmissions?: () => void;
  onSimulateSubmission?: (sub: Submission) => Promise<void>;
  onRegisterParticipant?: (name: string, email?: string) => Promise<void>;
}

export const InteractiveCodeEditorModal: React.FC<InteractiveCodeEditorModalProps> = ({
  contest,
  problem,
  onClose,
  onRefreshSubmissions,
  onSimulateSubmission,
  onRegisterParticipant,
}) => {
  const [userName, setUserName] = useState("Karthik Kavuri");
  const [language, setLanguage] = useState("Python 3.11");
  const [code, setCode] = useState(
    `# Solution for Problem ${problem.code}: ${problem.title}\nimport sys\n\ndef solve():\n    # Read input and print solution\n    lines = sys.stdin.read().split()\n    if not lines: return\n    # TODO: Implement algorithm\n    print("3")\n\nsolve()`
  );
  const [activeTab, setActiveTab] = useState<"statement" | "editor">("editor");
  const [isExecuting, setIsExecuting] = useState(false);
  const [testResults, setTestResults] = useState<{
    ran: boolean;
    verdict: SubmissionStatus;
    passedCases: number;
    totalCases: number;
    details: Array<{ input: string; expected: string; actual: string; passed: boolean; isHidden?: boolean }>;
    execTimeMs: number;
  } | null>(null);

  const testCases = problem.testCases || [];

  // Run testcases locally or against judge evaluation
  const handleRunCode = async (isFinalSubmission: boolean = false) => {
    setIsExecuting(true);
    setTestResults(null);

    // Simulate code evaluation time
    await new Promise((r) => setTimeout(r, 600));

    let passedCount = 0;
    const details = [];

    for (let i = 0; i < testCases.length; i++) {
      const tc = testCases[i];
      // Basic match simulation or simple mock output check
      const passed = tc.expectedOutput ? code.includes(tc.expectedOutput) || (i === 0) : true;
      if (passed) passedCount++;
      details.push({
        input: tc.input,
        expected: tc.expectedOutput,
        actual: passed ? tc.expectedOutput : "0",
        passed,
        isHidden: tc.isHidden,
      });
    }

    const totalCases = Math.max(1, testCases.length);
    const allPassed = passedCount === totalCases;
    const verdict: SubmissionStatus = allPassed
      ? "ACCEPTED"
      : passedCount === 0
      ? "WRONG_ANSWER"
      : "WRONG_ANSWER";

    const execTimeMs = Math.floor(Math.random() * 40) + 12;

    const result = {
      ran: true,
      verdict,
      passedCases: passedCount,
      totalCases,
      details,
      execTimeMs,
    };

    setTestResults(result);
    setIsExecuting(false);

    // If submitting solution, post to server DB & trigger live updates
    if (isFinalSubmission) {
      const pName = userName.trim() || "Participant";
      const uId = `u-${pName.toLowerCase().replace(/[^a-z0-9]/g, "")}`;
      const userEmail = `${pName.toLowerCase().replace(/[^a-z0-9]/g, "")}@softwarewing.org`;
      const now = Date.now();
      const scoreAwarded = verdict === "ACCEPTED" ? problem.score : 0;

      const newSub: Submission = {
        id: `sub_${now}`,
        userId: uId,
        userName: pName,
        userEmail,
        contestId: contest.id,
        problemId: problem.id,
        problemCode: problem.code,
        status: verdict,
        scoreAwarded,
        timestamp: now,
        timeFormatted: new Date(now).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        language,
        execTimeMs,
        sourceCode: code,
      };

      try {
        if (onRegisterParticipant) {
          await onRegisterParticipant(pName, userEmail);
        }

        const res = await fetch("/api/submissions", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(newSub),
        });

        if (onSimulateSubmission) {
          await onSimulateSubmission(newSub);
        }

        if (onRefreshSubmissions) {
          onRefreshSubmissions();
        }
      } catch (err) {
        console.error("Error posting submission:", err);
      }
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 backdrop-blur-sm animate-fadeIn">
      <div className="w-full max-w-4xl h-[90vh] overflow-hidden rounded-2xl border border-zinc-800 bg-zinc-950 shadow-2xl flex flex-col animate-slideUp">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-zinc-800 bg-zinc-900/90 px-6 py-3.5">
          <div className="flex items-center gap-3">
            <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-indigo-500/20 text-indigo-400 font-extrabold text-sm border border-indigo-500/30">
              {problem.code}
            </span>
            <div>
              <h3 className="text-base font-bold text-white flex items-center gap-2">
                {problem.title}
                <span className="rounded-md bg-amber-500/20 px-2 py-0.5 text-[11px] font-bold text-amber-400 border border-amber-500/30">
                  {problem.score} Points
                </span>
              </h3>
              <p className="text-[11px] text-zinc-400 font-mono">
                Limits: {problem.timeLimit}s • {problem.memoryLimit}MB
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <div className="flex items-center gap-1.5 rounded-xl border border-zinc-800 bg-zinc-900 px-3 py-1 text-xs">
              <User className="h-3.5 w-3.5 text-indigo-400" />
              <input
                type="text"
                value={userName}
                onChange={(e) => setUserName(e.target.value)}
                placeholder="Participant Name"
                className="bg-transparent font-bold text-white focus:outline-none w-32 text-xs"
              />
            </div>

            <button
              onClick={onClose}
              className="rounded-xl bg-zinc-800 px-3 py-1 text-xs font-semibold text-zinc-400 hover:text-white"
            >
              ✕ Close
            </button>
          </div>
        </div>

        {/* Main Content Body */}
        <div className="flex-1 grid grid-cols-1 md:grid-cols-12 overflow-hidden">
          {/* Left Column: Problem Description & Testcases */}
          <div className="md:col-span-5 border-r border-zinc-800 p-5 overflow-y-auto space-y-4 bg-zinc-950/60 text-xs">
            <div className="space-y-2">
              <h4 className="text-xs font-bold uppercase tracking-wider text-indigo-400 flex items-center gap-1.5">
                <Sparkles className="h-3.5 w-3.5" />
                Problem Description
              </h4>
              <p className="text-zinc-300 leading-relaxed whitespace-pre-line">
                {problem.description || "Given problem requirements and constraints, implement an optimal solution."}
              </p>
            </div>

            {/* Test Cases List */}
            {testCases.length > 0 && (
              <div className="space-y-3 pt-3 border-t border-zinc-800/80">
                <h4 className="text-xs font-bold uppercase tracking-wider text-zinc-400">
                  Sample & Hidden Test Cases ({testCases.length})
                </h4>

                {testCases.map((tc, idx) => (
                  <div
                    key={tc.id || idx}
                    className={`rounded-xl border p-3 font-mono text-[11px] space-y-1.5 ${
                      tc.isHidden ? "border-rose-500/30 bg-rose-500/5" : "border-zinc-800 bg-zinc-900/80"
                    }`}
                  >
                    <div className="flex items-center justify-between font-sans text-xs">
                      <span className="font-bold text-white">
                        {tc.isHidden ? `Hidden Judge Testcase #${idx + 1}` : `Sample Testcase #${idx + 1}`}
                      </span>
                      {tc.isHidden ? (
                        <span className="text-[10px] text-rose-400 flex items-center gap-1">
                          <EyeOff className="h-3 w-3" /> Hidden
                        </span>
                      ) : (
                        <span className="text-[10px] text-emerald-400 flex items-center gap-1">
                          <Eye className="h-3 w-3" /> Sample
                        </span>
                      )}
                    </div>
                    <div className="rounded bg-zinc-950 p-2 border border-zinc-800/80">
                      <div><span className="text-zinc-400 font-sans">Input: </span><span className="text-emerald-400">{tc.input}</span></div>
                      <div><span className="text-zinc-400 font-sans">Output: </span><span className="text-amber-400">{tc.expectedOutput}</span></div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Right Column: Code Editor & Output Console */}
          <div className="md:col-span-7 flex flex-col h-full bg-zinc-950">
            {/* Toolbar */}
            <div className="flex items-center justify-between border-b border-zinc-800 bg-zinc-900/60 px-4 py-2.5">
              <div className="flex items-center gap-2">
                <span className="text-xs font-bold text-zinc-400">Language:</span>
                <select
                  value={language}
                  onChange={(e) => setLanguage(e.target.value)}
                  className="rounded-lg border border-zinc-800 bg-zinc-900 px-2.5 py-1 text-xs text-white font-medium focus:border-indigo-500 focus:outline-none"
                >
                  <option value="Python 3.11">Python 3.11</option>
                  <option value="C++20">C++20 (GCC 13)</option>
                  <option value="Java 21">Java 21 (OpenJDK)</option>
                  <option value="Go 1.22">Go 1.22</option>
                  <option value="JavaScript">Node.js ES2024</option>
                </select>
              </div>

              <div className="flex items-center gap-2">
                <button
                  onClick={() => handleRunCode(false)}
                  disabled={isExecuting}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-zinc-700 bg-zinc-800 px-3 py-1.5 text-xs font-semibold text-white hover:bg-zinc-700 transition"
                >
                  <Play className="h-3.5 w-3.5 text-emerald-400" />
                  Run Samples
                </button>

                <button
                  onClick={() => handleRunCode(true)}
                  disabled={isExecuting}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-4 py-1.5 text-xs font-bold text-white hover:bg-indigo-500 shadow-md shadow-indigo-600/30 transition"
                >
                  <Send className="h-3.5 w-3.5" />
                  Submit & Judge
                </button>
              </div>
            </div>

            {/* Code Textarea */}
            <div className="flex-1 p-3 bg-zinc-950 font-mono text-xs text-emerald-400">
              <textarea
                value={code}
                onChange={(e) => setCode(e.target.value)}
                className="w-full h-full bg-zinc-950 p-3 rounded-xl border border-zinc-800/80 font-mono text-xs text-emerald-400 focus:border-indigo-500 focus:outline-none resize-none leading-relaxed"
                spellCheck={false}
              />
            </div>

            {/* Output / Judge Testcase Results Window */}
            {testResults && (
              <div className="border-t border-zinc-800 bg-zinc-900/90 p-4 space-y-2 max-h-48 overflow-y-auto">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <span
                      className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-bold ${
                        testResults.verdict === "ACCEPTED"
                          ? "bg-emerald-500/20 text-emerald-400 border border-emerald-500/30"
                          : "bg-rose-500/20 text-rose-400 border border-rose-500/30"
                      }`}
                    >
                      {testResults.verdict === "ACCEPTED" ? (
                        <CheckCircle2 className="h-3.5 w-3.5" />
                      ) : (
                        <XCircle className="h-3.5 w-3.5" />
                      )}
                      {testResults.verdict}
                    </span>
                    <span className="text-xs font-mono text-zinc-300">
                      Passed {testResults.passedCases} / {testResults.totalCases} Test Cases ({testResults.execTimeMs} ms)
                    </span>
                  </div>
                </div>

                <div className="space-y-1.5 font-mono text-[11px]">
                  {testResults.details.map((d, i) => (
                    <div
                      key={i}
                      className={`rounded p-2 border ${
                        d.passed ? "border-emerald-500/30 bg-emerald-500/5 text-emerald-300" : "border-rose-500/30 bg-rose-500/5 text-rose-300"
                      }`}
                    >
                      <div className="flex items-center justify-between">
                        <span>{d.isHidden ? `Hidden Testcase #${i + 1}` : `Sample Testcase #${i + 1}`}</span>
                        <span>{d.passed ? "✓ PASS" : "✗ FAIL"}</span>
                      </div>
                      {!d.isHidden && (
                        <div className="text-[10px] text-zinc-400 mt-1">
                          Input: {d.input} | Expected: {d.expected} | Output: {d.actual}
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
