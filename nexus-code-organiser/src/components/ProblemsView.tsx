"use client";

import React, { useState } from "react";
import { Contest, Problem, Role, Submission, TestCase } from "../types/contest";
import { InteractiveCodeEditorModal } from "./InteractiveCodeEditorModal";
import { BookOpen, Clock, Cpu, Download, Eye, EyeOff, Pencil, Plus, Terminal, Upload } from "lucide-react";
import { downloadCsv, MAX_QUESTION_CSV_BYTES, QUESTION_CSV_TEMPLATE } from "../lib/csv";

type ProblemEditor = { kind: "question"; problemId: string }
  | { kind: "testCase"; problemId: string; caseId?: string };

interface ProblemsViewProps {
  contest: Contest;
  currentRole: Role;
  onProblemsSaved?: (problems: Problem[]) => void;
  onRefreshSubmissions?: () => void;
  onSimulateSubmission?: (newSub: Submission) => Promise<void>;
  onRegisterParticipant?: (name: string, email?: string) => Promise<void>;
}

export const ProblemsView: React.FC<ProblemsViewProps> = ({
  contest,
  currentRole,
  onProblemsSaved,
  onRefreshSubmissions,
  onSimulateSubmission,
  onRegisterParticipant,
}) => {
  const [expandedTestCases, setExpandedTestCases] = useState<Record<string, boolean>>({});
  const [selectedProblemForIDE, setSelectedProblemForIDE] = useState<Problem | null>(null);

  const [editor, setEditor] = useState<ProblemEditor | null>(null);
  const [showImport, setShowImport] = useState(false);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<{ text: string; error: boolean; problemId?: string } | null>(null);
  const canEdit = currentRole === "ORGANIZER" && Boolean(onProblemsSaved);

  const save = async (
    method: "POST" | "PATCH", body: FormData | string, success: (problems: Problem[]) => string, problemId?: string,
  ) => {
    setBusy(true);
    setMessage(null);
    try {
      const response = await fetch(`/api/contests/${encodeURIComponent(contest.id)}/problems`, {
        method,
        body,
        headers: typeof body === "string" ? { "Content-Type": "application/json" } : undefined,
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "Could not save your changes.");
      onProblemsSaved?.(result.problems);
      setMessage({ text: success(result.problems), error: false, problemId });
      return true;
    } catch (error) {
      setMessage({ text: error instanceof Error ? error.message : "Could not save your changes.", error: true, problemId });
      return false;
    } finally {
      setBusy(false);
    }
  };

  const importQuestions = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const form = event.currentTarget;
    const data = new FormData(form);
    const file = data.get("file");
    if (file instanceof File && file.size > MAX_QUESTION_CSV_BYTES) {
      setMessage({ text: "The CSV must be 1 MB or smaller.", error: true });
      return;
    }
    if (await save("POST", data, (problems) => `Imported ${problems.length} ${problems.length === 1 ? "question" : "questions"}.`)) {
      form.reset();
      setShowImport(false);
    }
  };

  const saveEditor = async (event: React.FormEvent<HTMLFormElement>, target: ProblemEditor) => {
    event.preventDefault();
    const fields = new FormData(event.currentTarget);
    const values = target.kind === "question"
      ? {
        title: fields.get("title"), description: fields.get("description"),
        timeLimit: Number(fields.get("timeLimit")), memoryLimit: Number(fields.get("memoryLimit")), maxScore: Number(fields.get("maxScore")),
      }
      : {
        input: fields.get("input"), expectedOutput: fields.get("expectedOutput"), explanation: fields.get("explanation"),
        points: Number(fields.get("points")), isHidden: fields.get("visibility") === "hidden",
      };
    const confirmation = target.kind === "question" ? "Question updated." : target.caseId ? "Test case updated." : "Test case added.";
    if (await save("PATCH", JSON.stringify({ ...target, values }), () => confirmation, target.problemId)) {
      if (target.kind === "testCase") setExpandedTestCases((previous) => ({ ...previous, [target.problemId]: true }));
      setEditor(null);
    }
  };

  const toggleExpand = (probId: string) => {
    setExpandedTestCases((prev) => ({
      ...prev,
      [probId]: !prev[probId]
    }));
  };

  return (
    <div className="space-y-6">
      <section className="portal-overview">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="portal-overview-heading">
            <BookOpen className="h-5 w-5 text-indigo-400" aria-hidden="true" />
            <h2>Questions</h2>
          </div>
          {canEdit && (
            <div className="problem-actions">
              <button className="problem-button" onClick={() => downloadCsv("question-import-template.csv", QUESTION_CSV_TEMPLATE)}>
                <Download size={15} aria-hidden="true" /> Download CSV template
              </button>
              <button className="problem-button" disabled={busy} aria-expanded={showImport} onClick={() => setShowImport(!showImport)}>
                <Upload size={15} aria-hidden="true" /> Import CSV
              </button>
            </div>
          )}
        </div>
        {showImport && (
          <form className="problem-editor" onSubmit={importQuestions}>
            <p>Use a UTF-8 CSV up to 1 MB. Keep the template headers in order. Enter one test case per row and repeat its question details. Leave the test-case columns empty to add a question without cases. Use new question codes.</p>
            <label>Question CSV<input type="file" name="file" accept=".csv,text/csv" required disabled={busy} /></label>
            <div className="problem-actions"><button className="portal-primary" type="submit" disabled={busy}>{busy ? "Saving…" : "Import questions"}</button></div>
          </form>
        )}
        {message && !message.problemId && <div className="problem-feedback" role={message.error ? "alert" : "status"}>{message.text}</div>}
      </section>

      {contest.problems.length === 0 && <p className="text-sm text-zinc-400">No questions have been added to this contest.</p>}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        {contest.problems.map((prob) => {
          const testCases = prob.testCases || [];
          const isExpanded = expandedTestCases[prob.id] !== false;
          const activeEditor = editor?.problemId === prob.id ? editor : null;
          const editedCase = activeEditor?.kind === "testCase"
            ? testCases.find((testCase) => testCase.id === activeEditor.caseId)
            : undefined;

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
                      aria-label={isExpanded ? "Hide test cases" : "Show test cases"}
                      aria-expanded={isExpanded}
                      onClick={() => toggleExpand(prob.id)}
                      className="rounded-xl border border-zinc-800 bg-zinc-900 px-2.5 py-1.5 text-xs text-zinc-300 hover:text-white flex items-center gap-1"
                    >
                      {isExpanded ? "Hide cases" : "Show cases"}
                    </button>
                  </div>
                </div>

                {canEdit && (
                  <div className="problem-actions">
                    <button className="problem-button" disabled={busy} onClick={() => {
                      setMessage(null);
                      setEditor({ kind: "question", problemId: prob.id });
                    }}><Pencil size={14} aria-hidden="true" /> Edit question</button>
                    <button className="problem-button" disabled={busy} onClick={() => {
                      setMessage(null);
                      setEditor({ kind: "testCase", problemId: prob.id });
                    }}><Plus size={14} aria-hidden="true" /> Add test case</button>
                  </div>
                )}

                {message?.problemId === prob.id && (
                  <div className="problem-feedback" role={message.error ? "alert" : "status"}>{message.text}</div>
                )}
                {activeEditor && (
                  <QuestionEditForm
                    key={`${activeEditor.kind}:${prob.id}:${editedCase?.id || "new"}`}
                    problem={prob}
                    target={activeEditor}
                    testCase={editedCase}
                    busy={busy}
                    onSubmit={(event) => saveEditor(event, activeEditor)}
                    onCancel={() => setEditor(null)}
                  />
                )}

                <p className="text-xs text-zinc-300 leading-relaxed whitespace-pre-wrap">
                  {prob.description || "Given problem requirements and constraints, implement an optimal solution."}
                </p>

                <div className="flex items-center gap-4 border-t border-zinc-800/80 pt-3 text-xs text-zinc-400 font-mono">
                  <div className="flex items-center gap-1.5">
                    <Clock className="h-3.5 w-3.5 text-amber-400" />
                    <span>Limit: {Number.parseFloat(String(prob.timeLimit))}s</span>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <Cpu className="h-3.5 w-3.5 text-purple-400" />
                    <span>Memory: {Number.parseInt(String(prob.memoryLimit), 10)} MB</span>
                  </div>
                </div>

                {/* Test Cases List */}
                {isExpanded && testCases.length > 0 && (
                  <div className="border-t border-zinc-800/80 pt-4 space-y-3">
                    <h4 className="text-[11px] font-bold uppercase tracking-wider text-zinc-400 flex items-center justify-between">
                      <span>Test Cases ({testCases.length})</span>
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
                            <div className="flex items-center justify-between gap-2">
                              {tc.points !== undefined && <span className="text-zinc-400">{tc.points} points</span>}
                              {canEdit && tc.id && (
                                <button className="problem-button ml-auto" disabled={busy} onClick={() => {
                                  setMessage(null);
                                  setEditor({ kind: "testCase", problemId: prob.id, caseId: tc.id });
                                }}><Pencil size={14} aria-hidden="true" /> Edit test case</button>
                              )}
                            </div>

                            <div className="rounded-lg bg-zinc-950 p-3 border border-zinc-800/80 space-y-1 text-[11px]">
                              <div>
                                <span className="text-zinc-400 font-semibold font-sans">Input: </span>
                                <span className="text-emerald-400 font-bold whitespace-pre-wrap">{tc.input}</span>
                              </div>
                              <div>
                                <span className="text-zinc-400 font-semibold font-sans">Output: </span>
                                <span className="text-amber-400 font-bold whitespace-pre-wrap">{tc.expectedOutput}</span>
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

function QuestionEditForm({ problem, target, testCase, busy, onSubmit, onCancel }: {
  problem: Problem;
  target: ProblemEditor;
  testCase?: TestCase;
  busy: boolean;
  onSubmit: (event: React.FormEvent<HTMLFormElement>) => void;
  onCancel: () => void;
}) {
  const isQuestion = target.kind === "question";
  return (
    <form className="problem-editor" onSubmit={onSubmit}>
      <h4 className="text-sm font-semibold">{isQuestion ? `Edit question ${problem.code}` : testCase ? "Edit test case" : "Add test case"}</h4>
      {isQuestion ? (
        <>
          <label>Title<input name="title" defaultValue={problem.title} autoFocus required /></label>
          <label>Problem statement<textarea name="description" defaultValue={problem.description} rows={5} /></label>
          <div className="problem-editor-grid">
            <label>Time limit (seconds)<input name="timeLimit" type="number" step="any" defaultValue={Number.parseFloat(String(problem.timeLimit))} required /></label>
            <label>Memory limit (MB)<input name="memoryLimit" type="number" min="1" max="2147483647" defaultValue={Number.parseInt(String(problem.memoryLimit), 10)} required /></label>
            <label>Maximum score<input name="maxScore" type="number" min="1" max="2147483647" defaultValue={problem.score} required /></label>
          </div>
        </>
      ) : (
        <>
          <label>Input<textarea name="input" defaultValue={testCase?.input} rows={3} autoFocus className="font-mono" /></label>
          <label>Expected output<textarea name="expectedOutput" defaultValue={testCase?.expectedOutput} rows={3} className="font-mono" /></label>
          <label>Explanation (optional)<textarea name="explanation" defaultValue={testCase?.explanation} rows={2} /></label>
          <div className="problem-editor-grid">
            <label>Visibility
              <select name="visibility" defaultValue={!testCase || testCase.isHidden ? "hidden" : "sample"}>
                <option value="hidden">Hidden</option><option value="sample">Sample</option>
              </select>
            </label>
            <label>Points<input name="points" type="number" min="0" max="2147483647" defaultValue={testCase?.points ?? 10} required /></label>
          </div>
        </>
      )}
      <div className="problem-actions">
        <button className="portal-primary" type="submit" disabled={busy}>{busy ? "Saving…" : isQuestion ? "Save question" : "Save test case"}</button>
        <button className="problem-button" type="button" disabled={busy} onClick={onCancel}>Cancel</button>
      </div>
    </form>
  );
}
