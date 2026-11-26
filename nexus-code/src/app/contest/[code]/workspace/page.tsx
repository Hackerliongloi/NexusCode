"use client";
import React, { useState, useEffect, useRef, useCallback } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { useSession } from 'next-auth/react';
import Editor from '@monaco-editor/react';
import { NexusLogo } from '@/components/NexusLogo';

interface TestCaseItem {
  id?: string;
  input: string;
  expectedOutput: string;
  explanation?: string | null;
  custom?: boolean;
}

interface TestResultItem {
  status: string;
  stdout: string | null;
  stderr: string | null;
  time: string;
  passed: boolean;
}

const STARTER_CODE = {
  'c++': `#include <iostream>

int main() {

    return 0;
}
`,
  c: `#include <stdio.h>

int main(void) {

    return 0;
}
`,
  python: 'import sys\n\n',
  java: `public class Main {
    public static void main(String[] args) {

    }
}
`,
};

type Language = keyof typeof STARTER_CODE;

export default function WorkspacePage() {
  const params = useParams();
  const router = useRouter();
  const rawCode = (params.code as string) || '';
  const contestCode = decodeURIComponent(rawCode).trim().toUpperCase();
  const { data: session } = useSession();

  const [contest, setContest] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [runningTests, setRunningTests] = useState(false);
  const [showEndModal, setShowEndModal] = useState(false);
  const [activeTab, setActiveTab] = useState<'problems' | 'submissions'>('problems');
  const [selectedLanguage, setSelectedLanguage] = useState<Language>('c++');
  const [drafts, setDrafts] = useState<Record<string, string>>({});
  const [submissions, setSubmissions] = useState<any[]>([]);
  const [activeProblemId, setActiveProblemId] = useState<string | null>(null);
  const draftKey = `${contestCode}:${activeProblemId}:${selectedLanguage}`;
  const code = drafts[draftKey] ?? STARTER_CODE[selectedLanguage];
  const [finishing, setFinishing] = useState(false);
  const [finishError, setFinishError] = useState<string | null>(null);

  // Layout resizing state (Drag bars)
  const [leftWidth, setLeftWidth] = useState(42); // percentage
  const [bottomHeight, setBottomHeight] = useState(260); // pixels
  const [isDraggingHoriz, setIsDraggingHoriz] = useState(false);
  const [isDraggingVert, setIsDraggingVert] = useState(false);

  // Bottom Console / Testcase Drawer state
  const [showConsole, setShowConsole] = useState(true);
  const [activeBottomTab, setActiveBottomTab] = useState<'testcase' | 'testresult'>('testcase');
  const [selectedCaseIdx, setSelectedCaseIdx] = useState(0);
  const [testCasesList, setTestCasesList] = useState<TestCaseItem[]>([]);
  const [testResults, setTestResults] = useState<TestResultItem[] | null>(null);
  const [selectedResultIdx, setSelectedResultIdx] = useState(0);

  // Timer logic
  const [timeLeft, setTimeLeft] = useState(7200); // 2 hours

  const workspaceRef = useRef<HTMLDivElement>(null);
  const rightPanelRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    let endTimestamp: number;

    const currentUserId = (session?.user as any)?.id || '';
    const currentUserEmail = session?.user?.email || '';

    const isPreview = typeof window !== 'undefined' && new URLSearchParams(window.location.search).get('preview') === 'true';

    fetch(`/api/contest/${contestCode}?userId=${currentUserId}&userEmail=${encodeURIComponent(currentUserEmail)}${isPreview ? '&preview=true' : ''}`)
      .then(async (res) => {
        if (!res.ok) {
          const errData = await res.json().catch(() => ({ error: 'Failed to load contest' }));
          throw new Error(errData.error || 'Failed to load contest');
        }
        return res.json();
      })
      .then(data => {
        if (!data.error) {
          setContest(data);
          if (!isPreview && data.isNotStarted) {
            alert(`This contest has not started yet. Start time: ${data.startTime ? new Date(data.startTime).toLocaleString() : 'Upcoming'}`);
            router.push(`/contest/${contestCode}/start`);
            return;
          }
          if (!isPreview && (data.isFinished || data.isEnded || (typeof window !== 'undefined' && localStorage.getItem(`contest_ended_${contestCode}`) === 'true'))) {
            alert(data.isEnded ? 'This contest has ended.' : 'You have already completed your attempt for this contest.');
            router.push(`/contest/${contestCode}/start`);
            return;
          }
          if (typeof window !== 'undefined' && !data.isFinished && data.status === 'LIVE') {
            localStorage.removeItem(`contest_ended_${contestCode}`);
          }
          if (data.problems?.length > 0) {
            setActiveProblemId(data.problems[0].id);
            setTestCasesList(data.problems[0].testCases || []);
          }

          const contestDeadline = new Date(data.endTime).getTime();
          const configuredDuration = (Number(data.durationMinutes) || 120) * 60_000;
          endTimestamp = !isPreview && Number.isFinite(data.attemptEndsAt)
            ? data.attemptEndsAt
            : Math.min(Number.isFinite(contestDeadline) ? contestDeadline : Infinity, Date.now() + configuredDuration);
          localStorage.setItem(`contest_end_${contestCode}`, endTimestamp.toString());
          const remaining = Math.max(0, Math.floor((endTimestamp - Date.now()) / 1000));
          setTimeLeft(remaining);
        }
        setLoading(false);
      })
      .catch((err) => {
        console.error('Error loading contest:', err);
        setLoading(false);
      });

    // Load existing submissions for this user from database
    fetch(`/api/contest/${contestCode}/submissions?userId=${currentUserId}&userEmail=${encodeURIComponent(currentUserEmail)}`)
      .then(res => res.ok ? res.json() : { submissions: [] })
      .then(dbData => {
        if (dbData.submissions && dbData.submissions.length > 0) {
          setSubmissions(dbData.submissions);
        }
      })
      .catch(err => console.error('Error loading DB submissions:', err));

    const timer = setInterval(() => {
      const stored = localStorage.getItem(`contest_end_${contestCode}`);
      if (stored) {
        const endMs = parseInt(stored, 10);
        const diff = Math.max(0, Math.floor((endMs - Date.now()) / 1000));
        setTimeLeft(diff);
      }
    }, 1000);

    return () => clearInterval(timer);
  }, [contestCode, session]);

  // Handle problem change
  const handleSelectProblem = (prob: any) => {
    setActiveProblemId(prob.id);
    setTestCasesList(prob.testCases || []);
    setSelectedCaseIdx(0);
    setTestResults(null);
  };

  // Dragging logic - Horizontal (Left/Right split)
  const handleHorizMouseDown = (e: React.MouseEvent) => {
    e.preventDefault();
    setIsDraggingHoriz(true);
  };

  // Dragging logic - Vertical (Editor/Console split)
  const handleVertMouseDown = (e: React.MouseEvent) => {
    e.preventDefault();
    setIsDraggingVert(true);
  };

  const handleMouseMove = useCallback((e: MouseEvent) => {
    if (isDraggingHoriz && workspaceRef.current) {
      const containerRect = workspaceRef.current.getBoundingClientRect();
      const newLeftWidth = ((e.clientX - containerRect.left) / containerRect.width) * 100;
      if (newLeftWidth >= 20 && newLeftWidth <= 75) {
        setLeftWidth(newLeftWidth);
      }
    }

    if (isDraggingVert && rightPanelRef.current) {
      const containerRect = rightPanelRef.current.getBoundingClientRect();
      const newBottomHeight = containerRect.bottom - e.clientY;
      if (newBottomHeight >= 100 && newBottomHeight <= containerRect.height * 0.8) {
        setBottomHeight(newBottomHeight);
      }
    }
  }, [isDraggingHoriz, isDraggingVert]);

  const handleMouseUp = useCallback(() => {
    setIsDraggingHoriz(false);
    setIsDraggingVert(false);
  }, []);

  useEffect(() => {
    if (isDraggingHoriz || isDraggingVert) {
      window.addEventListener('mousemove', handleMouseMove);
      window.addEventListener('mouseup', handleMouseUp);
    } else {
      window.removeEventListener('mousemove', handleMouseMove);
      window.removeEventListener('mouseup', handleMouseUp);
    }
    return () => {
      window.removeEventListener('mousemove', handleMouseMove);
      window.removeEventListener('mouseup', handleMouseUp);
    };
  }, [isDraggingHoriz, isDraggingVert, handleMouseMove, handleMouseUp]);

  const formatTime = (seconds: number) => {
    const h = Math.floor(seconds / 3600);
    const m = Math.floor((seconds % 3600) / 60);
    const s = seconds % 60;
    return `${h.toString().padStart(2, '0')}:${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`;
  };

  const getMonacoLang = (lang: string) => {
    if (lang === 'c++') return 'cpp';
    if (lang === 'c') return 'c';
    if (lang === 'java') return 'java';
    if (lang === 'python') return 'python';
    return 'cpp';
  };

  const handleLanguageChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    setSelectedLanguage(e.target.value as Language);
  };

  const handleRunTests = async () => {
    if (!activeProblemId || testCasesList.length === 0) return;
    setRunningTests(true);
    setShowConsole(true);
    setActiveBottomTab('testresult');

    try {
      const results: TestResultItem[] = await Promise.all(
        testCasesList.map(async (tc) => {
          const res = await fetch(`/api/contest/${contestCode}/run`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              language: selectedLanguage,
              sourceCode: code,
              input: tc.input,
              expectedOutput: tc.custom ? undefined : tc.expectedOutput,
              timeLimit: activeProblem?.timeLimit,
              memoryLimit: activeProblem?.memoryLimit
            })
          });
          const result = await res.json();
          if (!res.ok) throw new Error(result.error || 'The judge could not run the test case.');
          return result;
        })
      );
      setTestResults(results);
      setSelectedResultIdx(0);
    } catch (e: any) {
      setTestResults([{
        status: 'Execution Error',
        stdout: null,
        stderr: e.message || 'Execution error',
        time: '0.00',
        passed: false
      }]);
      setSelectedResultIdx(0);
    }
    setRunningTests(false);
  };

  const handleSubmit = async () => {
    if (!activeProblemId || timeLeft <= 0) return;
    setSubmitting(true);
    try {
      const res = await fetch(`/api/contest/${contestCode}/submit`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          problemId: activeProblemId,
          language: selectedLanguage,
          sourceCode: code,
          userId: (session?.user as any)?.id || 'mock_user_id',
          userName: session?.user?.name || session?.user?.email || 'Participant',
          userEmail: session?.user?.email || ''
        })
      });

      if (!res.ok) {
        const errorData = await res.json().catch(() => ({ error: 'Submission failed' }));
        console.error('Submission error:', errorData);
        alert(`Submission Error: ${errorData.error || 'Server error'}`);
        setSubmitting(false);
        return;
      }

      const result = await res.json();
      setSubmissions(prev => [result, ...prev]);
      setActiveTab('submissions');
    } catch (e: any) {
      console.error('Submission error:', e);
      alert('Could not submit your code. Please try again.');
    }
    setSubmitting(false);
  };

  // Helper to update custom testcase input
  const handleUpdateTestCaseInput = (index: number, val: string) => {
    setTestCasesList(prev => {
      const next = [...prev];
      next[index] = { ...next[index], input: val };
      return next;
    });
  };

  const handleAddTestCase = () => {
    setTestCasesList(prev => [
      ...prev,
      { input: '', expectedOutput: '', custom: true }
    ]);
    setSelectedCaseIdx(testCasesList.length);
  };

  const finishContest = async () => {
    setFinishing(true);
    setFinishError(null);
    try {
      const res = await fetch(`/api/contest/${contestCode}/finish`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          userId: (session?.user as { id?: string } | undefined)?.id,
          userEmail: session?.user?.email,
          name: session?.user?.name,
        }),
      });
      if (!res.ok) {
        const result = await res.json();
        throw new Error(result.error || 'Failed to end the contest');
      }
      localStorage.setItem(`contest_ended_${contestCode}`, 'true');
      localStorage.removeItem(`contest_end_${contestCode}`);
      router.push(`/?completed=${encodeURIComponent(contestCode)}`);
    } catch (error) {
      setFinishError(error instanceof Error ? error.message : 'Failed to end the contest. Please try again.');
      setFinishing(false);
    }
  };

  if (loading) return (
    <div className="flex items-center justify-center h-screen bg-bg-base text-text-secondary font-sans text-lg">
      <div className="flex items-center gap-3">
        <div className="w-5 h-5 border-2 border-accent border-t-transparent rounded-full animate-spin" />
        Loading Workspace...
      </div>
    </div>
  );
  if (!contest) return (
    <div className="flex items-center justify-center h-screen bg-bg-base text-text-secondary font-sans">
      <div className="glass-panel p-8 text-center animate-[fadeIn_0.4s_ease-out_forwards]">
        <p className="text-xl font-semibold text-danger mb-2">Contest not found</p>
        <p className="text-sm text-text-muted">The contest code may be invalid or expired.</p>
      </div>
    </div>
  );

  const activeProblem = contest.problems.find((p: any) => p.id === activeProblemId);

  // Calculate overall result status for LeetCode style header
  const allPassed = testResults && testResults.every(r => r.passed);
  const maxTime = testResults ? Math.max(...testResults.map(r => parseFloat(r.time || '0'))).toFixed(3) : '0.000';
  const hasError = testResults && testResults.find(r => !r.passed);

  return (
    <div
      className="contest-shell"
      style={{
        userSelect: (isDraggingHoriz || isDraggingVert) ? 'none' : 'auto',
        overflow: 'hidden'
      }}
    >
      <header className="contest-toolbar">
        <div className="contest-identity">
          <NexusLogo size={29} showText={false} />
          <div>
            <h1>{contest.name}</h1>
            <span className="mono">{contest.code}</span>
          </div>
        </div>

        <nav className="contest-problems" aria-label="Contest problems">
          {contest.problems.map((problem: { id: string; code: string; name: string }) => {
            const attempts = submissions.filter((submission) => submission.problemId === problem.id);
            const accepted = attempts.some((submission) => submission.verdict === 'Accepted');
            const score = attempts.reduce((best, submission) => Math.max(best, submission.score || 0), 0);
            const selected = problem.id === activeProblemId;

            return (
              <button key={problem.id} type="button" aria-pressed={selected} disabled={runningTests || submitting}
                aria-label={`Problem ${problem.code}, ${problem.name}${accepted ? ', accepted' : score ? `, ${score} points` : ''}`}
                data-verdict={accepted ? 'accepted' : score ? 'partial' : undefined}
                onClick={() => {
                  handleSelectProblem(problem);
                  setActiveTab('problems');
                }}>
                {problem.code}
                {accepted && <span aria-hidden="true">✓</span>}
                {!accepted && score > 0 && <span aria-hidden="true">{score}p</span>}
              </button>
            );
          })}
        </nav>

        <div className="contest-session">
          <time className="mono contest-countdown" data-urgent={timeLeft < 300} aria-label="Time remaining">
            {formatTime(timeLeft)}
          </time>
          <button className="contest-end" onClick={() => { setFinishError(null); setShowEndModal(true); }}>End contest</button>
        </div>
      </header>

      <div ref={workspaceRef} className="contest-workspace">
        <section className="contest-statement" style={{ width: `${leftWidth}%` }} aria-label="Problem and submissions">
          <div className="contest-tabs" aria-label="Workspace view">
            <button aria-pressed={activeTab === 'problems'} onClick={() => setActiveTab('problems')}>Problem statement</button>
            <button aria-pressed={activeTab === 'submissions'} onClick={() => setActiveTab('submissions')}>
              Submissions <span>{submissions.length}</span>
            </button>
          </div>

          <div style={{ flex: 1, overflowY: 'auto', padding: '1.25rem' }}>
            {activeTab === 'problems' ? (
              <div className="animate-fade-in">
                {activeProblem && (
                  <>
                    <h2 style={{ fontSize: '1.35rem', marginBottom: '0.5rem', fontWeight: 600, color: '#f2f3eb' }}>{activeProblem.code}. {activeProblem.name}</h2>
                    <div className="mono" style={{ display: 'flex', gap: '1rem', color: '#bbc4b8', fontSize: '0.8rem', marginBottom: '1.25rem' }}>
                      <span style={{ backgroundColor: '#303a31', padding: '2px 8px', borderRadius: '4px' }}>Time Limit: {activeProblem.timeLimit}s</span>
                      <span style={{ backgroundColor: '#303a31', padding: '2px 8px', borderRadius: '4px' }}>Memory Limit: {activeProblem.memoryLimit}MB</span>
                    </div>

                    <div style={{ color: '#d0d0d5', lineHeight: 1.7, fontSize: '0.925rem' }}>
                      {activeProblem.description.split('\n').map((line: string, i: number) => (
                        <p key={i} style={{ marginBottom: '0.65rem' }}>{line}</p>
                      ))}
                    </div>

                    {/* EXAMPLES */}
                    <div style={{ marginTop: '1.5rem', display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                      {(activeProblem.testCases as TestCaseItem[]).map((example, idx) => (
                        <div key={idx} style={{ backgroundColor: '#252d26', border: '1px solid #384439', borderRadius: '8px', padding: '1rem' }}>
                          <div style={{ fontWeight: 600, fontSize: '0.875rem', color: '#d6e3a3', marginBottom: '0.5rem' }}>
                            Example {idx + 1}:
                          </div>

                          <div style={{ marginBottom: '0.5rem' }}>
                            <span style={{ fontSize: '0.78rem', color: '#a0ad9e', fontWeight: 600 }}>Input:</span>
                            <pre className="mono" style={{ backgroundColor: '#1b201c', padding: '6px 10px', borderRadius: '4px', marginTop: '4px', color: '#a5d8e0', fontSize: '0.825rem', whiteSpace: 'pre-wrap', border: '1px solid rgba(255,255,255,0.06)' }}>
                              {example.input}
                            </pre>
                          </div>

                          <div style={{ marginBottom: '0.5rem' }}>
                            <span style={{ fontSize: '0.78rem', color: '#a0ad9e', fontWeight: 600 }}>Output:</span>
                            <pre className="mono" style={{ backgroundColor: '#1b201c', padding: '6px 10px', borderRadius: '4px', marginTop: '4px', color: '#c5e38a', fontSize: '0.825rem', whiteSpace: 'pre-wrap', border: '1px solid rgba(255,255,255,0.06)' }}>
                              {example.expectedOutput}
                            </pre>
                          </div>

                          {example.explanation && (
                            <div>
                              <span style={{ fontSize: '0.78rem', color: '#a0ad9e', fontWeight: 600 }}>Explanation:</span>
                              <div style={{ fontSize: '0.825rem', color: '#d0d0d5', marginTop: '4px', lineHeight: 1.5 }}>
                                {example.explanation}
                              </div>
                            </div>
                          )}
                        </div>
                      ))}
                    </div>
                  </>
                )}
              </div>
            ) : (
              <div className="animate-fade-in">
                <h3 style={{ marginBottom: '1rem', fontSize: '1rem', fontWeight: 600 }}>Submission History</h3>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '0.65rem' }}>
                  {submissions.length === 0 ? (
                    <div style={{ color: '#bbc4b8', fontSize: '0.85rem', padding: '2rem 0', textAlign: 'center' }}>
                      No submissions yet. Submit your code to view evaluation results.
                    </div>
                  ) : (
                    submissions.map((sub, i) => (
                      <div key={sub.id || i} style={{ padding: '12px 16px', backgroundColor: '#303a31', borderRadius: '8px', border: '1px solid rgba(255,255,255,0.1)' }}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                          <div>
                            <div style={{ fontWeight: 600, fontSize: '0.9rem', marginBottom: '2px' }}>
                              Problem {contest.problems.find((p: any) => p.id === sub.problemId)?.code || sub.problemCode}
                            </div>
                            <div style={{ fontSize: '0.78rem', color: '#bbc4b8' }}>
                              {new Date(sub.timestamp).toLocaleTimeString()} &bull; {sub.language?.toUpperCase()}
                            </div>
                          </div>
                          <div style={{ textAlign: 'right' }}>
                            <div
                              style={{
                                fontWeight: 600,
                                fontSize: '0.9rem',
                                color: sub.verdict === 'Accepted' ? '#10b981' : sub.verdict === 'Partial' ? '#f59e0b' : '#ef4444'
                              }}
                            >
                              {sub.verdict} ({sub.score}/{sub.maxScore || 100})
                            </div>
                            <div style={{ fontSize: '0.78rem', color: '#bbc4b8' }}>Passed {sub.passedCases}/{sub.totalCases || '?'} cases</div>
                          </div>
                        </div>
                        {sub.sourceCode && (
                          <details style={{ marginTop: '8px', paddingTop: '8px', borderTop: '1px solid rgba(255,255,255,0.08)' }}>
                            <summary style={{ cursor: 'pointer', fontSize: '0.8rem', color: '#c6e573', fontWeight: 600, userSelect: 'none' }}>
                              Submitted code ({sub.language?.toUpperCase() || 'CODE'})
                            </summary>
                            <pre className="mono" style={{ backgroundColor: '#1b201c', padding: '10px', borderRadius: '6px', marginTop: '8px', fontSize: '0.825rem', overflowX: 'auto', border: '1px solid #384439', color: '#a5d8e0', whiteSpace: 'pre-wrap' }}>
                              {sub.sourceCode}
                            </pre>
                          </details>
                        )}
                      </div>
                    ))
                  )}
                </div>
              </div>
            )}
          </div>
        </section>

        {/* HORIZONTAL DRAG BAR */}
        <div
          className="contest-resize"
          onMouseDown={handleHorizMouseDown}
          style={{
            width: '6px',
            backgroundColor: isDraggingHoriz ? '#c6e573' : '#303a31',
            cursor: 'col-resize',
            userSelect: 'none',
            flexShrink: 0,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            zIndex: 20
          }}
          title="Drag to resize panels"
        >
          <div style={{ width: '2px', height: '24px', borderRadius: '999px', backgroundColor: isDraggingHoriz ? '#ffffff' : '#666666' }} />
        </div>

        {/* RIGHT PANEL */}
        <section ref={rightPanelRef} className="contest-editor" aria-label="Code editor and test results">

          {/* EDITOR TOOLBAR */}
          <div className="contest-editor-toolbar">
            <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
              <label htmlFor="contest-language" className="contest-language-label">Language</label>
              <select
                id="contest-language"
                aria-label="Language"
                className="mono"
                style={{ backgroundColor: '#303a31', color: '#ffffff', border: '1px solid #7b9748', borderRadius: '4px', padding: '4px 10px', fontSize: '0.825rem', cursor: 'pointer', outline: 'none' }}
                value={selectedLanguage}
                disabled={runningTests || submitting}
                onChange={handleLanguageChange}
              >
                <option value="c++">C++ (GCC)</option>
                <option value="c">C (GCC)</option>
                <option value="python">Python 3</option>
                <option value="java">Java 17</option>
              </select>
            </div>

            <div style={{ display: 'flex', gap: '10px', alignItems: 'center' }}>
              <button
                className="btn-secondary"
                style={{ padding: '4px 12px', backgroundColor: '#303a31', borderColor: '#555555', fontSize: '0.825rem', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '6px' }}
                onClick={handleRunTests}
                disabled={runningTests || testCasesList.length === 0}
              >
                {runningTests ? 'Running…' : 'Run tests'}
              </button>
              <button
                className="btn-primary"
                style={{ padding: '4px 14px', fontSize: '0.825rem', cursor: 'pointer' }}
                onClick={handleSubmit}
                disabled={submitting || timeLeft <= 0}
              >
                {submitting ? 'Evaluating…' : 'Submit code'}
              </button>
            </div>
          </div>

          {/* MONACO EDITOR */}
          <div className="contest-source" style={{ pointerEvents: (isDraggingHoriz || isDraggingVert) ? 'none' : 'auto' }}>
            <div className="contest-source-frame">
              <Editor
                height="100%"
                language={getMonacoLang(selectedLanguage)}
                beforeMount={(monaco) => monaco.editor.defineTheme('nexus-editor', {
                  base: 'vs-dark',
                  inherit: true,
                  rules: [],
                  colors: {
                    'editor.background': '#1b201c',
                    'editorLineNumber.foreground': '#899786',
                    'editorLineNumber.activeForeground': '#d8e2d4',
                    'editor.lineHighlightBackground': '#262f27',
                    'editor.selectionBackground': '#40513a',
                  },
                })}
                theme="nexus-editor"
                value={code}
                onChange={(value) => setDrafts((previous) => ({ ...previous, [draftKey]: value ?? '' }))}
                options={{
                  autoClosingBrackets: 'always',
                  autoClosingQuotes: 'always',
                  autoClosingOvertype: 'always',
                  suggestOnTriggerCharacters: true,
                  quickSuggestions: { other: true, comments: true, strings: true },
                  snippetSuggestions: 'inline',
                  fontSize: 14,
                  tabSize: 4,
                  minimap: { enabled: false },
                  scrollBeyondLastLine: false,
                  automaticLayout: true,
                  padding: { top: 12, bottom: 12 }
                }}
              />
            </div>
          </div>

          {/* VERTICAL DRAG BAR */}
          {showConsole && (
            <div
              onMouseDown={handleVertMouseDown}
              style={{
                height: '6px',
                backgroundColor: isDraggingVert ? '#c6e573' : '#323d33',
                cursor: 'row-resize',
                userSelect: 'none',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                zIndex: 20
              }}
              title="Drag to resize console"
            >
              <div style={{ height: '2px', width: '32px', borderRadius: '999px', backgroundColor: isDraggingVert ? '#ffffff' : '#666666' }} />
            </div>
          )}

          {/* BOTTOM CONSOLE PANEL */}
          {showConsole && (
            <div
              style={{
                height: `${bottomHeight}px`,
                backgroundColor: '#212921',
                borderTop: '1px solid #374137',
                display: 'flex',
                flexDirection: 'column',
                overflow: 'hidden'
              }}
            >
              {/* Console Tab Bar */}
              <div style={{ padding: '0 1rem', backgroundColor: '#252d26', borderBottom: '1px solid #374137', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexShrink: 0 }}>
                <div style={{ display: 'flex', gap: '4px' }}>
                  <button
                    onClick={() => setActiveBottomTab('testcase')}
                    style={{
                      padding: '8px 16px',
                      fontSize: '0.825rem',
                      fontWeight: 600,
                      cursor: 'pointer',
                      display: 'flex',
                      alignItems: 'center',
                      gap: '6px',
                      backgroundColor: activeBottomTab === 'testcase' ? '#1e2420' : 'transparent',
                      color: activeBottomTab === 'testcase' ? '#c6e573' : '#bbc4b8',
                      borderBottom: activeBottomTab === 'testcase' ? '2px solid #c6e573' : '2px solid transparent'
                    }}
                  >
                    Test cases
                  </button>
                  <button
                    onClick={() => setActiveBottomTab('testresult')}
                    style={{
                      padding: '8px 16px',
                      fontSize: '0.825rem',
                      fontWeight: 600,
                      cursor: 'pointer',
                      display: 'flex',
                      alignItems: 'center',
                      gap: '6px',
                      backgroundColor: activeBottomTab === 'testresult' ? '#1e2420' : 'transparent',
                      color: activeBottomTab === 'testresult' ? '#c6e573' : '#bbc4b8',
                      borderBottom: activeBottomTab === 'testresult' ? '2px solid #c6e573' : '2px solid transparent'
                    }}
                  >
                    Results
                    {testResults && (
                      <span style={{ width: '8px', height: '8px', borderRadius: '50%', display: 'inline-block', backgroundColor: allPassed ? '#10b981' : '#ef4444' }} />
                    )}
                  </button>
                </div>

                <button
                  style={{ backgroundColor: 'transparent', border: 'none', color: '#bbc4b8', cursor: 'pointer', fontSize: '0.8rem', padding: '4px 8px' }}
                  onClick={() => setShowConsole(false)}
                  title="Minimize Console"
                >
                  Hide console
                </button>
              </div>

              {/* Panel Body */}
              <div style={{ flex: 1, padding: '1rem 1.25rem', overflowY: 'auto', fontSize: '0.875rem' }}>
                
                {/* TESTCASE TAB */}
                {activeBottomTab === 'testcase' && (
                  <div style={{ display: 'flex', flexDirection: 'column', height: '100%' }}>
                    {/* Case Selector */}
                    <div style={{ display: 'flex', gap: '8px', marginBottom: '1rem', alignItems: 'center', flexWrap: 'wrap' }}>
                      {testCasesList.map((_, idx) => (
                        <button
                          key={idx}
                          onClick={() => setSelectedCaseIdx(idx)}
                          style={{
                            padding: '4px 14px',
                            borderRadius: '6px',
                            fontSize: '0.8rem',
                            fontWeight: 600,
                            cursor: 'pointer',
                            backgroundColor: selectedCaseIdx === idx ? '#384439' : '#1f2333',
                            color: selectedCaseIdx === idx ? '#ffffff' : '#bbc4b8',
                            border: selectedCaseIdx === idx ? '1px solid #c6e573' : '1px solid #374137'
                          }}
                        >
                          Case {idx + 1}
                        </button>
                      ))}
                      {activeProblemId && <button className="btn-secondary !px-3 !py-1 text-xs" onClick={handleAddTestCase}>Add custom input</button>}
                    </div>

                    {testCasesList.length === 0 && <p className="text-text-secondary text-sm">No sample cases. Add custom input to run your code.</p>}
                    {testCasesList[selectedCaseIdx] && (
                      <div style={{ display: 'flex', flexDirection: 'column', gap: '0.875rem' }}>
                        <div>
                          <label style={{ fontSize: '0.75rem', color: '#bbc4b8', textTransform: 'uppercase', letterSpacing: '0.5px', marginBottom: '6px', display: 'block', fontWeight: 600 }} className="mono">
                            INPUT:
                          </label>
                          {testCasesList[selectedCaseIdx].custom ? (
                            <textarea aria-label="Custom input" className="input-field mono" rows={3}
                              value={testCasesList[selectedCaseIdx].input}
                              onChange={(event) => handleUpdateTestCaseInput(selectedCaseIdx, event.target.value)} />
                          ) : (
                            <pre className="mono" style={{ backgroundColor: '#171c18', color: '#a5d8e0', padding: '10px 12px', borderRadius: '8px', fontSize: '0.85rem', border: '1px solid #303a31', whiteSpace: 'pre-wrap', margin: 0 }}>
                              {testCasesList[selectedCaseIdx].input || '(No input)'}
                            </pre>
                          )}
                        </div>

                        {testCasesList[selectedCaseIdx].expectedOutput && (
                          <div>
                            <label style={{ fontSize: '0.75rem', color: '#bbc4b8', textTransform: 'uppercase', letterSpacing: '0.5px', marginBottom: '6px', display: 'block', fontWeight: 600 }} className="mono">
                              EXPECTED OUTPUT:
                            </label>
                            <pre className="mono" style={{ backgroundColor: '#171c18', color: '#c5e38a', padding: '10px 12px', borderRadius: '8px', fontSize: '0.85rem', border: '1px solid #303a31', whiteSpace: 'pre-wrap', margin: 0 }}>
                              {testCasesList[selectedCaseIdx].expectedOutput}
                            </pre>
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                )}

                {/* TEST RESULT TAB */}
                {activeBottomTab === 'testresult' && (
                  <div>
                    {runningTests ? (
                      <div style={{ color: '#bbc4b8', padding: '1rem 0', display: 'flex', alignItems: 'center', gap: '10px' }}>
                        <div style={{ width: '16px', height: '16px', border: '2px solid #c6e573', borderTopColor: 'transparent', borderRadius: '50%' }} className="animate-spin" />
                        Running test cases through Judge engine...
                      </div>
                    ) : testResults ? (
                      <div>
                        {/* Verdict Banner */}
                        <div style={{ marginBottom: '1rem', display: 'flex', alignItems: 'center', gap: '1rem' }}>
                          <span
                            style={{
                              fontSize: '1.05rem',
                              fontWeight: 700,
                              padding: '6px 14px',
                              borderRadius: '8px',
                              backgroundColor: allPassed ? 'rgba(16, 185, 129, 0.15)' : 'rgba(239, 68, 68, 0.15)',
                              color: allPassed ? '#10b981' : '#ef4444',
                              border: allPassed ? '1px solid rgba(16, 185, 129, 0.4)' : '1px solid rgba(239, 68, 68, 0.4)'
                            }}
                          >
                            {allPassed ? '✓ Accepted' : '✕ ' + (hasError?.status || 'Wrong Answer')}
                          </span>
                          <span className="mono" style={{ color: '#bbc4b8', fontSize: '0.85rem' }}>
                            Runtime: {maxTime}s
                          </span>
                        </div>

                        {/* Result Case Tabs */}
                        <div style={{ display: 'flex', gap: '8px', marginBottom: '1rem', flexWrap: 'wrap' }}>
                          {testResults.map((res, idx) => {
                            const isSelected = selectedResultIdx === idx;
                            return (
                              <button
                                key={idx}
                                onClick={() => setSelectedResultIdx(idx)}
                                style={{
                                  padding: '5px 14px',
                                  borderRadius: '6px',
                                  fontSize: '0.8rem',
                                  fontWeight: 600,
                                  cursor: 'pointer',
                                  display: 'flex',
                                  alignItems: 'center',
                                  gap: '6px',
                                  backgroundColor: isSelected ? (res.passed ? 'rgba(16, 185, 129, 0.25)' : 'rgba(239, 68, 68, 0.25)') : '#1f2333',
                                  color: res.passed ? '#10b981' : '#ef4444',
                                  border: isSelected ? (res.passed ? '1px solid #10b981' : '1px solid #ef4444') : '1px solid #374137'
                                }}
                              >
                                <span>{res.passed ? '✓' : '✕'}</span>
                                <span>Case {idx + 1}</span>
                              </button>
                            );
                          })}
                        </div>

                        {/* Detailed IO */}
                        {testResults[selectedResultIdx] && (
                          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.875rem' }}>
                            <div>
                              <div className="mono" style={{ color: '#bbc4b8', fontSize: '0.75rem', marginBottom: '4px', fontWeight: 600, letterSpacing: '0.5px' }}>
                                INPUT:
                              </div>
                              <pre className="mono" style={{ backgroundColor: '#171c18', padding: '10px 12px', borderRadius: '8px', color: '#a5d8e0', fontSize: '0.85rem', border: '1px solid #303a31', whiteSpace: 'pre-wrap', margin: 0 }}>
                                {testCasesList[selectedResultIdx]?.input || '(No input)'}
                              </pre>
                            </div>

                            <div>
                              <div className="mono" style={{ color: '#bbc4b8', fontSize: '0.75rem', marginBottom: '4px', fontWeight: 600, letterSpacing: '0.5px' }}>
                                OUTPUT:
                              </div>
                              <pre className="mono" style={{
                                backgroundColor: '#171c18',
                                padding: '10px 12px',
                                borderRadius: '8px',
                                color: testResults[selectedResultIdx].stdout ? '#f2f3eb' : '#bbc4b8',
                                fontStyle: testResults[selectedResultIdx].stdout ? 'normal' : 'italic',
                                fontSize: '0.85rem',
                                border: '1px solid #303a31',
                                whiteSpace: 'pre-wrap',
                                margin: 0
                              }}>
                                {testResults[selectedResultIdx].stdout || '(No output produced)'}
                              </pre>
                            </div>

                            {testCasesList[selectedResultIdx]?.expectedOutput && (
                              <div>
                                <div className="mono" style={{ color: '#bbc4b8', fontSize: '0.75rem', marginBottom: '4px', fontWeight: 600, letterSpacing: '0.5px' }}>
                                  EXPECTED:
                                </div>
                                <pre className="mono" style={{ backgroundColor: '#171c18', padding: '10px 12px', borderRadius: '8px', color: '#c5e38a', fontSize: '0.85rem', border: '1px solid #303a31', whiteSpace: 'pre-wrap', margin: 0 }}>
                                  {testCasesList[selectedResultIdx].expectedOutput}
                                </pre>
                              </div>
                            )}

                            {testResults[selectedResultIdx].stderr && (
                              <div>
                                <div className="mono" style={{ color: '#ef4444', fontSize: '0.75rem', marginBottom: '4px', fontWeight: 600, letterSpacing: '0.5px' }}>
                                  STDERR / COMPILE ERROR:
                                </div>
                                <pre className="mono" style={{ backgroundColor: '#221010', padding: '10px 12px', borderRadius: '8px', color: '#fca5a5', fontSize: '0.85rem', border: '1px solid rgba(239, 68, 68, 0.4)', whiteSpace: 'pre-wrap', margin: 0 }}>
                                  {testResults[selectedResultIdx].stderr}
                                </pre>
                              </div>
                            )}
                          </div>
                        )}
                      </div>
                    ) : (
                      <div style={{ color: '#a0ad9e', padding: '1rem 0', textAlign: 'center', fontSize: '0.875rem' }}>
                        Click &ldquo;Run tests&rdquo; above to execute your solution against test cases.
                      </div>
                    )}
                  </div>
                )}

              </div>
            </div>
          )}

          {/* MINIMIZED CONSOLE TOGGLE */}
          {!showConsole && (
            <div className="px-4 py-1.5 bg-surface-raised border-t border-border-divider flex justify-between items-center shrink-0">
              <button
                onClick={() => setShowConsole(true)}
                className="bg-transparent border-none text-accent text-[0.825rem] font-semibold cursor-pointer flex items-center gap-1.5 hover:text-accent-secondary transition-colors"
              >
                Show test console
              </button>
            </div>
          )}

        </section>

      </div>

      {/* END CONTEST MODAL */}
      {showEndModal && (
        <div className="fixed inset-0 bg-black/80 backdrop-blur-lg flex items-center justify-center z-[1000] p-4">
          <div className="glass-panel animate-[fadeIn_0.4s_ease-out_forwards] w-full max-w-[540px] p-8 bg-[#252d26] border border-white/[0.15] rounded-2xl shadow-[0_20px_50px_rgba(0,0,0,0.6)]">
            {/* Header */}
            <div className="flex items-center gap-3 mb-3">
              <div className="w-10 h-10 rounded-full bg-danger/15 text-danger flex items-center justify-center text-xl font-bold shrink-0">
                ⚠️
              </div>
              <div>
                <h2 className="text-[1.35rem] text-white font-semibold">End contest?</h2>
                <span className="text-[0.8rem] text-text-secondary">Contest Code: {contestCode}</span>
              </div>
            </div>

            <p className="text-text-secondary text-[0.9rem] mb-5 leading-relaxed">
              Are you sure you want to finish and end your contest session? Below is your current submission summary:
            </p>

            {/* Stats Grid */}
            <div className="grid grid-cols-3 gap-3 mb-5">
              <div className="bg-white/[0.04] p-3 rounded-[10px] text-center border border-border">
                <div className="text-[0.7rem] text-text-secondary uppercase tracking-wider">Problems Solved</div>
                <div className="text-[1.35rem] font-bold text-success mt-0.5">
                  {contest.problems ? contest.problems.filter((p: any) => submissions.some((s: any) => s.problemId === p.id && s.verdict === 'Accepted')).length : 0} / {contest.problems?.length || 0}
                </div>
              </div>
              <div className="bg-white/[0.04] p-3 rounded-[10px] text-center border border-border">
                <div className="text-[0.7rem] text-text-secondary uppercase tracking-wider">Total Score</div>
                <div className="text-[1.35rem] font-bold text-accent mt-0.5">
                  {contest.problems ? contest.problems.reduce((acc: number, p: any) => {
                    const pSubs = submissions.filter((s: any) => s.problemId === p.id);
                    const maxScore = pSubs.reduce((max: number, s: any) => Math.max(max, s.score || 0), 0);
                    return acc + maxScore;
                  }, 0) : 0}
                </div>
              </div>
              <div className="bg-white/[0.04] p-3 rounded-[10px] text-center border border-border">
                <div className="text-[0.7rem] text-text-secondary uppercase tracking-wider">Submissions</div>
                <div className="text-[1.35rem] font-bold text-io-input mt-0.5">
                  {submissions.length}
                </div>
              </div>
            </div>

            {/* Problem Breakdown */}
            <div className="bg-black/30 rounded-[10px] px-4 py-3.5 mb-6 border border-border">
              <div className="text-[0.78rem] font-semibold text-text-secondary mb-2.5 uppercase tracking-wider">
                Problem Breakdown
              </div>
              <div className="flex flex-col gap-1.5 max-h-40 overflow-y-auto">
                {contest.problems?.map((p: any) => {
                  const pSubs = submissions.filter((s: any) => s.problemId === p.id);
                  const isAccepted = pSubs.some((s: any) => s.verdict === 'Accepted');
                  const maxPScore = pSubs.reduce((max: number, s: any) => Math.max(max, s.score || 0), 0);

                  let statusColor = 'text-text-secondary';
                  let statusText = 'Not Attempted';
                  if (isAccepted) {
                    statusColor = 'text-success';
                    statusText = '✓ Solved';
                  } else if (pSubs.length > 0) {
                    statusColor = maxPScore > 0 ? 'text-warning' : 'text-danger';
                    statusText = maxPScore > 0 ? `Partial (${maxPScore} pts)` : 'Wrong Answer';
                  }

                  return (
                    <div key={p.id} className="flex justify-between items-center py-1.5 px-2.5 bg-white/[0.03] rounded-md">
                      <span className="text-[0.85rem]">
                        <strong className="text-accent mr-1.5">Problem {p.code}:</strong> {p.name}
                      </span>
                      <span className={`text-[0.78rem] font-semibold ${statusColor}`}>
                        {statusText}
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>

            {finishError && <p role="alert" className="mb-3 text-sm text-rose-300">{finishError}</p>}
            {/* Actions */}
            <div className="flex gap-3.5 justify-end">
              <button
                className="btn-secondary flex-1 !py-2.5 !px-4 text-[0.875rem] cursor-pointer"
                onClick={() => setShowEndModal(false)}
              >
                Resume Contest
              </button>
              <button
                className="btn-primary flex-1 !py-2.5 !px-4 text-[0.875rem] !bg-danger shadow-[0_4px_14px_0_rgba(239,68,68,0.4)] cursor-pointer hover:!bg-red-600 transition-colors"
                onClick={finishContest}
                disabled={finishing}
              >
                {finishing ? 'Saving…' : 'End contest'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
