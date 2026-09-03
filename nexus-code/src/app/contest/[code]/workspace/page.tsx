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
}

interface TestResultItem {
  status: string;
  stdout: string | null;
  stderr: string | null;
  time: string;
  passed: boolean;
}

const getBoilerplate = (lang: string) => {
  if (lang === 'c++') {
    return `#include <iostream>\nusing namespace std;\n\nvoid solve() {\n    // Write your solution here\n    \n}\n\nint main() {\n    ios_base::sync_with_stdio(false);\n    cin.tie(NULL);\n    int t = 1;\n    if (cin >> t) {\n        while (t--) {\n            solve();\n        }\n    }\n    return 0;\n}`;
  }
  if (lang === 'c') {
    return `#include <stdio.h>\n\nvoid solve() {\n    // Write your solution here\n    \n}\n\nint main() {\n    int t = 1;\n    if (scanf("%d", &t) == 1) {\n        while (t--) {\n            solve();\n        }\n    }\n    return 0;\n}`;
  }
  if (lang === 'python') {
    return `import sys\n\ndef solve():\n    # Write your solution here\n    pass\n\nif __name__ == "__main__":\n    solve()`;
  }
  if (lang === 'java') {
    return `import java.util.*;\n\npublic class Main {\n    public static void main(String[] args) {\n        Scanner sc = new Scanner(System.in);\n        if (sc.hasNextInt()) {\n            int t = sc.nextInt();\n            while (t-- > 0) {\n                // Write your solution here\n                \n            }\n        }\n    }\n}`;
  }
  return '';
};

interface ProblemExample {
  input: string;
  output: string;
  explanation: string;
}

const getProblemExamples = (probCode: string): ProblemExample[] => {
  if (probCode === 'A') {
    return [
      {
        input: '3\n1 2 3',
        output: '2',
        explanation: 'Merge adjacent elements 1 and 2 to form [3, 3]. Now all elements in the array are equal to 3. Total operations required = 2.'
      },
      {
        input: '4\n2 2 2 2',
        output: '0',
        explanation: 'All 4 elements in the array are already equal to 2, so 0 operations are required.'
      },
      {
        input: '5\n1 1 1 1 1',
        output: '0',
        explanation: 'All 5 elements are equal to 1. 0 operations required.'
      }
    ];
  }
  if (probCode === 'B') {
    return [
      {
        input: '3\n1 2 3',
        output: '2',
        explanation: 'Traversal path from room 1 to room 3 via room 2 takes 2 steps.'
      },
      {
        input: '4\n1 2 3 4',
        output: '3',
        explanation: 'Traversal path 1 -> 2 -> 3 -> 4 requires 3 edge transitions.'
      },
      {
        input: '2\n5 5',
        output: '1',
        explanation: 'Direct connection between identical nodes 5 to 5 requires 1 step.'
      }
    ];
  }
  return [
    {
      input: '3\n1 2 3',
      output: '2',
      explanation: 'Optimal solution takes 2 operations.'
    },
    {
      input: '4\n2 2 2 2',
      output: '0',
      explanation: 'Array is already uniform.'
    },
    {
      input: '5\n10 20 30 40 50',
      output: '40',
      explanation: 'Minimum total cost is 40.'
    }
  ];
};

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
  const [selectedLanguage, setSelectedLanguage] = useState('c++');
  const [code, setCode] = useState(() => getBoilerplate('c++'));
  const [submissions, setSubmissions] = useState<any[]>([]);
  const [activeProblemId, setActiveProblemId] = useState<string | null>(null);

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

  // Default sample test cases for problems if DB has none
  const getDefaultTestCases = (probCode: string): TestCaseItem[] => {
    if (probCode === 'A') {
      return [
        { input: '2\n3\n1 2 3\n4\n2 4 6 8', expectedOutput: '2\n6' },
        { input: '1\n5\n10 20 30 40 50', expectedOutput: '40' }
      ];
    }
    return [
      { input: '1\n3\n1 2 3', expectedOutput: '2' },
      { input: '2\n2\n5 5\n4\n1 2 3 4', expectedOutput: '1\n3' }
    ];
  };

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
            const initialCases = data.problems[0].testCases?.length > 0
              ? data.problems[0].testCases
              : getDefaultTestCases(data.problems[0].code);
            setTestCasesList(initialCases);
          }

          let contestEndTimeMs = 0;
          if (data.endTime) {
            const e = new Date(data.endTime).getTime();
            if (!isNaN(e)) contestEndTimeMs = e;
          }

          const stored = localStorage.getItem(`contest_end_${contestCode}`);
          const storedMs = stored ? parseInt(stored, 10) : 0;

          if (contestEndTimeMs > 0) {
            // Strictly cap end timestamp to contest.endTime
            endTimestamp = storedMs ? Math.min(storedMs, contestEndTimeMs) : contestEndTimeMs;
          } else if (storedMs && storedMs > Date.now()) {
            endTimestamp = storedMs;
          } else {
            let durationMs = 7200 * 1000;
            if (data.startTime && data.endTime) {
              const s = new Date(data.startTime).getTime();
              const e = new Date(data.endTime).getTime();
              if (!isNaN(s) && !isNaN(e) && e > s) {
                durationMs = e - s;
              }
            }
            endTimestamp = Date.now() + durationMs;
          }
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
    const cases = prob.testCases?.length > 0
      ? prob.testCases
      : getDefaultTestCases(prob.code);
    setTestCasesList(cases);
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
    const lang = e.target.value;
    setSelectedLanguage(lang);
    setCode(getBoilerplate(lang));
  };

  const handleRunTests = async () => {
    if (!activeProblemId) return;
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
              expectedOutput: tc.expectedOutput,
              timeLimit: activeProblem?.timeLimit,
              memoryLimit: activeProblem?.memoryLimit
            })
          });
          return await res.json();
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
    if (!activeProblemId) return;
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
      { input: '', expectedOutput: '' }
    ]);
    setSelectedCaseIdx(testCasesList.length);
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
      className="h-screen flex flex-col bg-bg-base text-text-primary select-none"
      style={{
        height: '100vh',
        display: 'flex',
        flexDirection: 'column',
        backgroundColor: '#0f111a',
        color: '#f8f9fa',
        userSelect: (isDraggingHoriz || isDraggingVert) ? 'none' : 'auto',
        overflow: 'hidden'
      }}
    >
      {/* HEADER */}
      <header
        className="px-5 py-2.5 bg-surface-raised border-b border-border flex justify-between items-center z-10 shrink-0"
        style={{
          padding: '0.65rem 1.25rem',
          backgroundColor: '#181b29',
          borderBottom: '1px solid rgba(255,255,255,0.1)',
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          flexShrink: 0,
          zIndex: 10
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
          <NexusLogo size={28} fontSize="1.1rem" />
          <div style={{ height: '18px', width: '1px', backgroundColor: 'rgba(255,255,255,0.15)' }} />
          <h1 style={{ fontSize: '1.05rem', fontWeight: 600, margin: 0, lineHeight: 1 }}>
            <span className="gradient-text">{contest.name}</span>
          </h1>
          <span className="mono" style={{ padding: '2px 8px', backgroundColor: 'rgba(255,255,255,0.08)', borderRadius: '4px', fontSize: '0.8rem', border: '1px solid rgba(255,255,255,0.1)' }}>
            {contest.code}
          </span>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '1.75rem' }}>
          <div className="mono" style={{ fontWeight: 600, fontSize: '1.1rem', color: timeLeft < 300 ? '#ef4444' : '#f8f9fa' }}>
            ⏱ {formatTime(timeLeft)}
          </div>
          <button
            className="btn-secondary"
            style={{ padding: '4px 12px', fontSize: '0.8rem', color: '#ef4444', borderColor: '#ef4444', cursor: 'pointer' }}
            onClick={() => setShowEndModal(true)}
          >
            End Contest
          </button>
        </div>
      </header>

      {/* MAIN WORKSPACE */}
      <div ref={workspaceRef} style={{ display: 'flex', flex: 1, overflow: 'hidden', position: 'relative', height: 'calc(100vh - 50px)' }}>

        {/* LEFT PANEL */}
        <div
          style={{ width: `${leftWidth}%`, display: 'flex', flexDirection: 'column', backgroundColor: '#141722', overflow: 'hidden', borderRight: '1px solid #222636' }}
        >
          {/* Tab Bar */}
          <div style={{ display: 'flex', borderBottom: '1px solid #222636', backgroundColor: '#181b29', flexShrink: 0 }}>
            <button
              style={{
                flex: 1,
                padding: '10px',
                fontSize: '0.875rem',
                fontWeight: 600,
                cursor: 'pointer',
                backgroundColor: activeTab === 'problems' ? 'rgba(255,255,255,0.06)' : 'transparent',
                color: activeTab === 'problems' ? '#6366f1' : '#a0a5b8',
                borderBottom: activeTab === 'problems' ? '2px solid #6366f1' : '2px solid transparent'
              }}
              onClick={() => setActiveTab('problems')}
            >
              Problem Statement
            </button>
            <button
              style={{
                flex: 1,
                padding: '10px',
                fontSize: '0.875rem',
                fontWeight: 600,
                cursor: 'pointer',
                backgroundColor: activeTab === 'submissions' ? 'rgba(255,255,255,0.06)' : 'transparent',
                color: activeTab === 'submissions' ? '#6366f1' : '#a0a5b8',
                borderBottom: activeTab === 'submissions' ? '2px solid #6366f1' : '2px solid transparent'
              }}
              onClick={() => setActiveTab('submissions')}
            >
              My Submissions ({submissions.length})
            </button>
          </div>
          
          <div style={{ flex: 1, overflowY: 'auto', padding: '1.25rem' }}>
            {activeTab === 'problems' ? (
              <div className="animate-fade-in">
                {/* Problem Selector Pills */}
                <div style={{ display: 'flex', gap: '0.5rem', marginBottom: '1.25rem', flexWrap: 'wrap' }}>
                  {contest.problems.map((p: any) => {
                    const pSubs = submissions.filter((s: any) => s.problemId === p.id);
                    const isAccepted = pSubs.some((s: any) => s.verdict === 'Accepted');
                    const maxPScore = pSubs.reduce((max: number, s: any) => Math.max(max, s.score || 0), 0);
                    const isPartial = !isAccepted && maxPScore > 0;
                    const isSelected = p.id === activeProblemId;

                    return (
                      <button
                        key={p.id}
                        onClick={() => handleSelectProblem(p)}
                        style={{
                          padding: '6px 14px',
                          borderRadius: '6px',
                          fontWeight: 600,
                          fontSize: '0.875rem',
                          cursor: 'pointer',
                          display: 'flex',
                          alignItems: 'center',
                          gap: '6px',
                          backgroundColor: isSelected ? '#6366f1' : isAccepted ? 'rgba(16, 185, 129, 0.2)' : isPartial ? 'rgba(245, 158, 11, 0.2)' : '#222636',
                          color: '#ffffff',
                          border: isSelected ? '1px solid #6366f1' : isAccepted ? '1px solid #10b981' : isPartial ? '1px solid #f59e0b' : '1px solid #2a2f42'
                        }}
                        title={`${p.code}: ${p.name} - Highest Score: ${maxPScore}/${p.maxScore || p.score || 100} pts`}
                      >
                        <span>{p.code}</span>
                        {isAccepted && <span style={{ color: '#10b981', fontSize: '0.75rem' }}>✓</span>}
                        {isPartial && <span style={{ color: '#f59e0b', fontSize: '0.7rem' }}>{maxPScore}p</span>}
                      </button>
                    );
                  })}
                </div>
                
                {activeProblem && (
                  <>
                    <h2 style={{ fontSize: '1.35rem', marginBottom: '0.5rem', fontWeight: 600, color: '#f8f9fa' }}>{activeProblem.code}. {activeProblem.name}</h2>
                    <div className="mono" style={{ display: 'flex', gap: '1rem', color: '#a0a5b8', fontSize: '0.8rem', marginBottom: '1.25rem' }}>
                      <span style={{ backgroundColor: '#222636', padding: '2px 8px', borderRadius: '4px' }}>Time Limit: {activeProblem.timeLimit}s</span>
                      <span style={{ backgroundColor: '#222636', padding: '2px 8px', borderRadius: '4px' }}>Memory Limit: {activeProblem.memoryLimit}MB</span>
                    </div>

                    <div style={{ color: '#d0d0d5', lineHeight: 1.7, fontSize: '0.925rem' }}>
                      {activeProblem.description.split('\n').map((line: string, i: number) => (
                        <p key={i} style={{ marginBottom: '0.65rem' }}>{line}</p>
                      ))}
                    </div>

                    {/* EXAMPLES */}
                    <div style={{ marginTop: '1.5rem', display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                      {getProblemExamples(activeProblem.code).map((example, idx) => (
                        <div key={idx} style={{ backgroundColor: '#181b29', border: '1px solid #2a2f42', borderRadius: '8px', padding: '1rem' }}>
                          <div style={{ fontWeight: 600, fontSize: '0.875rem', color: '#f472b6', marginBottom: '0.5rem' }}>
                            Example {idx + 1}:
                          </div>

                          <div style={{ marginBottom: '0.5rem' }}>
                            <span style={{ fontSize: '0.78rem', color: '#6c7289', fontWeight: 600 }}>Input:</span>
                            <pre className="mono" style={{ backgroundColor: '#1e1e1e', padding: '6px 10px', borderRadius: '4px', marginTop: '4px', color: '#38bdf8', fontSize: '0.825rem', whiteSpace: 'pre-wrap', border: '1px solid rgba(255,255,255,0.06)' }}>
                              {example.input}
                            </pre>
                          </div>

                          <div style={{ marginBottom: '0.5rem' }}>
                            <span style={{ fontSize: '0.78rem', color: '#6c7289', fontWeight: 600 }}>Output:</span>
                            <pre className="mono" style={{ backgroundColor: '#1e1e1e', padding: '6px 10px', borderRadius: '4px', marginTop: '4px', color: '#a3e635', fontSize: '0.825rem', whiteSpace: 'pre-wrap', border: '1px solid rgba(255,255,255,0.06)' }}>
                              {example.output}
                            </pre>
                          </div>

                          {example.explanation && (
                            <div>
                              <span style={{ fontSize: '0.78rem', color: '#6c7289', fontWeight: 600 }}>Explanation:</span>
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
                    <div style={{ color: '#a0a5b8', fontSize: '0.85rem', padding: '2rem 0', textAlign: 'center' }}>
                      No submissions yet. Submit your code to view evaluation results.
                    </div>
                  ) : (
                    submissions.map((sub, i) => (
                      <div key={sub.id || i} style={{ padding: '12px 16px', backgroundColor: '#222636', borderRadius: '8px', border: '1px solid rgba(255,255,255,0.1)' }}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                          <div>
                            <div style={{ fontWeight: 600, fontSize: '0.9rem', marginBottom: '2px' }}>
                              Problem {contest.problems.find((p: any) => p.id === sub.problemId)?.code || sub.problemCode}
                            </div>
                            <div style={{ fontSize: '0.78rem', color: '#a0a5b8' }}>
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
                            <div style={{ fontSize: '0.78rem', color: '#a0a5b8' }}>Passed {sub.passedCases}/{sub.totalCases || '?'} cases</div>
                          </div>
                        </div>
                        {sub.sourceCode && (
                          <details style={{ marginTop: '8px', paddingTop: '8px', borderTop: '1px solid rgba(255,255,255,0.08)' }}>
                            <summary style={{ cursor: 'pointer', fontSize: '0.8rem', color: '#6366f1', fontWeight: 600, userSelect: 'none' }}>
                              📜 Submitted Code ({sub.language?.toUpperCase() || 'CODE'})
                            </summary>
                            <pre className="mono" style={{ backgroundColor: '#1e1e1e', padding: '10px', borderRadius: '6px', marginTop: '8px', fontSize: '0.825rem', overflowX: 'auto', border: '1px solid #2a2f42', color: '#38bdf8', whiteSpace: 'pre-wrap' }}>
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
        </div>

        {/* HORIZONTAL DRAG BAR */}
        <div
          onMouseDown={handleHorizMouseDown}
          style={{
            width: '6px',
            backgroundColor: isDraggingHoriz ? '#6366f1' : '#222636',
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
        <div ref={rightPanelRef} style={{ flex: 1, display: 'flex', flexDirection: 'column', backgroundColor: '#1e1e1e', overflow: 'hidden', position: 'relative' }}>

          {/* EDITOR TOOLBAR */}
          <div style={{ padding: '8px 16px', backgroundColor: '#252526', borderBottom: '1px solid #282d3f', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexShrink: 0 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
              <span style={{ fontSize: '0.8rem', color: '#6c7289' }}>Language:</span>
              <select
                className="mono"
                style={{ backgroundColor: '#333338', color: '#ffffff', border: '1px solid #4f46e5', borderRadius: '4px', padding: '4px 10px', fontSize: '0.825rem', cursor: 'pointer', outline: 'none' }}
                value={selectedLanguage}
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
                style={{ padding: '4px 12px', backgroundColor: '#333338', borderColor: '#555555', fontSize: '0.825rem', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '6px' }}
                onClick={handleRunTests}
                disabled={runningTests}
              >
                {runningTests ? '⚡ Running...' : '▶ Run Tests'}
              </button>
              <button
                className="btn-primary"
                style={{ padding: '4px 14px', fontSize: '0.825rem', cursor: 'pointer' }}
                onClick={handleSubmit}
                disabled={submitting}
              >
                {submitting ? '⚡ Evaluating...' : '⬆ Submit Code'}
              </button>
            </div>
          </div>

          {/* MONACO EDITOR */}
          <div style={{ flex: 1, position: 'relative', overflow: 'hidden', pointerEvents: (isDraggingHoriz || isDraggingVert) ? 'none' : 'auto' }}>
            <Editor
              height="100%"
              language={getMonacoLang(selectedLanguage)}
              theme="vs-dark"
              value={code}
              onChange={(value) => setCode(value || '')}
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

          {/* VERTICAL DRAG BAR */}
          {showConsole && (
            <div
              onMouseDown={handleVertMouseDown}
              style={{
                height: '6px',
                backgroundColor: isDraggingVert ? '#6366f1' : '#2c2c34',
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
                backgroundColor: '#18181c',
                borderTop: '1px solid #282d3f',
                display: 'flex',
                flexDirection: 'column',
                overflow: 'hidden'
              }}
            >
              {/* Console Tab Bar */}
              <div style={{ padding: '0 1rem', backgroundColor: '#181b29', borderBottom: '1px solid #282d3f', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexShrink: 0 }}>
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
                      backgroundColor: activeBottomTab === 'testcase' ? '#141722' : 'transparent',
                      color: activeBottomTab === 'testcase' ? '#6366f1' : '#a0a5b8',
                      borderBottom: activeBottomTab === 'testcase' ? '2px solid #6366f1' : '2px solid transparent'
                    }}
                  >
                    📝 Testcase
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
                      backgroundColor: activeBottomTab === 'testresult' ? '#141722' : 'transparent',
                      color: activeBottomTab === 'testresult' ? '#6366f1' : '#a0a5b8',
                      borderBottom: activeBottomTab === 'testresult' ? '2px solid #6366f1' : '2px solid transparent'
                    }}
                  >
                    📊 Test Result
                    {testResults && (
                      <span style={{ width: '8px', height: '8px', borderRadius: '50%', display: 'inline-block', backgroundColor: allPassed ? '#10b981' : '#ef4444' }} />
                    )}
                  </button>
                </div>

                <button
                  style={{ backgroundColor: 'transparent', border: 'none', color: '#a0a5b8', cursor: 'pointer', fontSize: '0.8rem', padding: '4px 8px' }}
                  onClick={() => setShowConsole(false)}
                  title="Minimize Console"
                >
                  ✖ Close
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
                            backgroundColor: selectedCaseIdx === idx ? '#2a2f42' : '#1f2333',
                            color: selectedCaseIdx === idx ? '#ffffff' : '#a0a5b8',
                            border: selectedCaseIdx === idx ? '1px solid #6366f1' : '1px solid #282d3f'
                          }}
                        >
                          Case {idx + 1}
                        </button>
                      ))}
                    </div>

                    {/* Input / Output Fields (Read-Only) */}
                    {testCasesList[selectedCaseIdx] && (
                      <div style={{ display: 'flex', flexDirection: 'column', gap: '0.875rem' }}>
                        <div>
                          <label style={{ fontSize: '0.75rem', color: '#a0a5b8', textTransform: 'uppercase', letterSpacing: '0.5px', marginBottom: '6px', display: 'block', fontWeight: 600 }} className="mono">
                            INPUT:
                          </label>
                          <pre className="mono" style={{ backgroundColor: '#090a10', color: '#38bdf8', padding: '10px 12px', borderRadius: '8px', fontSize: '0.85rem', border: '1px solid #222636', whiteSpace: 'pre-wrap', margin: 0 }}>
                            {testCasesList[selectedCaseIdx].input || '(No input)'}
                          </pre>
                        </div>

                        {testCasesList[selectedCaseIdx].expectedOutput && (
                          <div>
                            <label style={{ fontSize: '0.75rem', color: '#a0a5b8', textTransform: 'uppercase', letterSpacing: '0.5px', marginBottom: '6px', display: 'block', fontWeight: 600 }} className="mono">
                              EXPECTED OUTPUT:
                            </label>
                            <pre className="mono" style={{ backgroundColor: '#090a10', color: '#a3e635', padding: '10px 12px', borderRadius: '8px', fontSize: '0.85rem', border: '1px solid #222636', whiteSpace: 'pre-wrap', margin: 0 }}>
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
                      <div style={{ color: '#a0a5b8', padding: '1rem 0', display: 'flex', alignItems: 'center', gap: '10px' }}>
                        <div style={{ width: '16px', height: '16px', border: '2px solid #6366f1', borderTopColor: 'transparent', borderRadius: '50%' }} className="animate-spin" />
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
                          <span className="mono" style={{ color: '#a0a5b8', fontSize: '0.85rem' }}>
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
                                  border: isSelected ? (res.passed ? '1px solid #10b981' : '1px solid #ef4444') : '1px solid #282d3f'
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
                              <div className="mono" style={{ color: '#a0a5b8', fontSize: '0.75rem', marginBottom: '4px', fontWeight: 600, letterSpacing: '0.5px' }}>
                                INPUT:
                              </div>
                              <pre className="mono" style={{ backgroundColor: '#090a10', padding: '10px 12px', borderRadius: '8px', color: '#38bdf8', fontSize: '0.85rem', border: '1px solid #222636', whiteSpace: 'pre-wrap', margin: 0 }}>
                                {testCasesList[selectedResultIdx]?.input || '(No input)'}
                              </pre>
                            </div>

                            <div>
                              <div className="mono" style={{ color: '#a0a5b8', fontSize: '0.75rem', marginBottom: '4px', fontWeight: 600, letterSpacing: '0.5px' }}>
                                OUTPUT:
                              </div>
                              <pre className="mono" style={{
                                backgroundColor: '#090a10',
                                padding: '10px 12px',
                                borderRadius: '8px',
                                color: testResults[selectedResultIdx].stdout ? '#f8f9fa' : '#a0a5b8',
                                fontStyle: testResults[selectedResultIdx].stdout ? 'normal' : 'italic',
                                fontSize: '0.85rem',
                                border: '1px solid #222636',
                                whiteSpace: 'pre-wrap',
                                margin: 0
                              }}>
                                {testResults[selectedResultIdx].stdout || '(No output produced)'}
                              </pre>
                            </div>

                            {testCasesList[selectedResultIdx]?.expectedOutput && (
                              <div>
                                <div className="mono" style={{ color: '#a0a5b8', fontSize: '0.75rem', marginBottom: '4px', fontWeight: 600, letterSpacing: '0.5px' }}>
                                  EXPECTED:
                                </div>
                                <pre className="mono" style={{ backgroundColor: '#090a10', padding: '10px 12px', borderRadius: '8px', color: '#a3e635', fontSize: '0.85rem', border: '1px solid #222636', whiteSpace: 'pre-wrap', margin: 0 }}>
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
                      <div style={{ color: '#6c7289', padding: '1rem 0', textAlign: 'center', fontSize: '0.875rem' }}>
                        Click &ldquo;▶ Run Tests&rdquo; above to execute your solution against test cases.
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
                ▲ Console / Testcases
              </button>
            </div>
          )}

        </div>

      </div>

      {/* END CONTEST MODAL */}
      {showEndModal && (
        <div className="fixed inset-0 bg-black/80 backdrop-blur-lg flex items-center justify-center z-[1000] p-4">
          <div className="glass-panel animate-[fadeIn_0.4s_ease-out_forwards] w-full max-w-[540px] p-8 bg-[#18181f] border border-white/[0.15] rounded-2xl shadow-[0_20px_50px_rgba(0,0,0,0.6)]">
            {/* Header */}
            <div className="flex items-center gap-3 mb-3">
              <div className="w-10 h-10 rounded-full bg-danger/15 text-danger flex items-center justify-center text-xl font-bold shrink-0">
                ⚠️
              </div>
              <div>
                <h2 className="text-[1.35rem] text-white font-semibold">End Contest Confirmation</h2>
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
                onClick={async () => {
                  const currentUserId = (session?.user as any)?.id || '';
                  const currentUserEmail = session?.user?.email || '';
                  const currentUserName = session?.user?.name || 'Participant';
                  try {
                    await fetch(`/api/contest/${contestCode}/finish`, {
                      method: 'POST',
                      headers: { 'Content-Type': 'application/json' },
                      body: JSON.stringify({
                        userId: currentUserId,
                        userEmail: currentUserEmail,
                        name: currentUserName
                      })
                    });
                  } catch (err) {
                    console.error('Error recording contest finish in DB:', err);
                  }
                  localStorage.setItem(`contest_ended_${contestCode}`, 'true');
                  localStorage.removeItem(`contest_end_${contestCode}`);
                  router.push(`/?completed=${contestCode}`);
                }}
              >
                End Contest
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
