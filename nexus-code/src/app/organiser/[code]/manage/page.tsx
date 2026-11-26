"use client";
import React, { useState, useEffect } from 'react';
import { useParams, useRouter } from 'next/navigation';
import Link from 'next/link';

export default function OrganiserManageContestPage() {
  const params = useParams();
  const contestCode = (params.code as string).toUpperCase();
  const router = useRouter();

  const [contest, setContest] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<'problems' | 'submissions' | 'settings'>('problems');

  // Contest Settings Form State
  const [editName, setEditName] = useState('');
  const [editDescription, setEditDescription] = useState('');
  const [editStatus, setEditStatus] = useState('LIVE');
  const [editStartTime, setEditStartTime] = useState('');
  const [editEndTime, setEditEndTime] = useState('');
  const [updatingSettings, setUpdatingSettings] = useState(false);

  // New Problem Form State
  const [showAddProblemModal, setShowAddProblemModal] = useState(false);
  const [newProbCode, setNewProbCode] = useState('C');
  const [newProbName, setNewProbName] = useState('');
  const [newProbDesc, setNewProbDesc] = useState('');
  const [newProbTimeLimit, setNewProbTimeLimit] = useState('1.0');
  const [newProbMemoryLimit, setNewProbMemoryLimit] = useState('256');
  const [newProbMaxScore, setNewProbMaxScore] = useState('100');
  const [addingProblem, setAddingProblem] = useState(false);

  // Active Problem for Testcase Management
  const [activeProblemId, setActiveProblemId] = useState<string | null>(null);

  // New Test Case Form State
  const [showAddTestCaseModal, setShowAddTestCaseModal] = useState(false);
  const [tcInput, setTcInput] = useState('');
  const [tcExpectedOutput, setTcExpectedOutput] = useState('');
  const [tcIsHidden, setTcIsHidden] = useState(false);
  const [tcPoints, setTcPoints] = useState('25');
  const [addingTestCase, setAddingTestCase] = useState(false);

  const fetchContestData = () => {
    fetch(`/api/organiser/contest/${contestCode}`)
      .then(res => res.json())
      .then(data => {
        if (!data.error) {
          setContest(data);
          setEditName(data.name || '');
          setEditDescription(data.description || '');
          setEditStatus(data.status || 'LIVE');
          if (data.startTime) {
            const s = new Date(data.startTime);
            const localS = new Date(s.getTime() - s.getTimezoneOffset() * 60000).toISOString().slice(0, 16);
            setEditStartTime(localS);
          }
          if (data.endTime) {
            const e = new Date(data.endTime);
            const localE = new Date(e.getTime() - e.getTimezoneOffset() * 60000).toISOString().slice(0, 16);
            setEditEndTime(localE);
          }
          if (data.problems?.length > 0 && !activeProblemId) {
            setActiveProblemId(data.problems[0].id);
          }
        }
        setLoading(false);
      })
      .catch(() => setLoading(false));
  };

  useEffect(() => {
    fetchContestData();
  }, [contestCode]);

  const handleUpdateSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    setUpdatingSettings(true);
    try {
      const res = await fetch(`/api/organiser/contest/${contestCode}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: editName,
          description: editDescription,
          status: editStatus,
          startTime: editStartTime ? new Date(editStartTime).toISOString() : undefined,
          endTime: editEndTime ? new Date(editEndTime).toISOString() : undefined,
        })
      });
      if (res.ok) {
        alert('Contest settings and time constraints updated successfully!');
        fetchContestData();
      } else {
        const err = await res.json();
        alert(err.error || 'Failed to update contest');
      }
    } catch (e: any) {
      alert(e.message || 'Error updating contest');
    }
    setUpdatingSettings(false);
  };

  const handleForceLive = async () => {
    setUpdatingSettings(true);
    try {
      const res = await fetch(`/api/organiser/contest/${contestCode}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          status: 'LIVE',
          startTime: new Date().toISOString(),
          endTime: new Date(Date.now() + 4 * 60 * 60 * 1000).toISOString(),
        })
      });
      if (res.ok) {
        alert('Contest status forced to LIVE for 4 hours!');
        fetchContestData();
      }
    } catch (e: any) {
      alert(e.message);
    }
    setUpdatingSettings(false);
  };

  const handleResetAttempts = async () => {
    if (!confirm('Reset all participant records and submissions for this contest? This allows all users to re-enter fresh.')) return;
    setUpdatingSettings(true);
    try {
      const res = await fetch(`/api/organiser/contest/${contestCode}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ resetParticipants: true })
      });
      if (res.ok) {
        alert('Participant attempts reset successfully!');
        fetchContestData();
      }
    } catch (e: any) {
      alert(e.message);
    }
    setUpdatingSettings(false);
  };

  const handleCreateProblem = async (e: React.FormEvent) => {
    e.preventDefault();
    setAddingProblem(true);
    try {
      const res = await fetch(`/api/organiser/contest/${contestCode}/problem`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          code: newProbCode,
          name: newProbName,
          description: newProbDesc,
          timeLimit: newProbTimeLimit,
          memoryLimit: newProbMemoryLimit,
          maxScore: newProbMaxScore
        })
      });
      if (res.ok) {
        setShowAddProblemModal(false);
        setNewProbName('');
        setNewProbDesc('');
        fetchContestData();
      } else {
        const err = await res.json();
        alert(err.error || 'Failed to create problem');
      }
    } catch (e: any) {
      alert(e.message || 'Error creating problem');
    }
    setAddingProblem(false);
  };

  const handleDeleteProblem = async (problemId: string) => {
    if (!confirm('Are you sure you want to delete this problem and all its testcases?')) return;
    try {
      await fetch(`/api/organiser/contest/${contestCode}/problem?problemId=${problemId}`, {
        method: 'DELETE'
      });
      fetchContestData();
    } catch (e) {
      console.error(e);
    }
  };

  const handleCreateTestCase = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeProblemId) return;
    setAddingTestCase(true);
    try {
      const res = await fetch(`/api/organiser/contest/${contestCode}/testcase`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          problemId: activeProblemId,
          input: tcInput,
          expectedOutput: tcExpectedOutput,
          isHidden: tcIsHidden,
          points: tcPoints
        })
      });
      if (res.ok) {
        setShowAddTestCaseModal(false);
        setTcInput('');
        setTcExpectedOutput('');
        fetchContestData();
      }
    } catch (e) {
      console.error(e);
    }
    setAddingTestCase(false);
  };

  const handleDeleteTestCase = async (testCaseId: string) => {
    if (!confirm('Delete this testcase?')) return;
    try {
      await fetch(`/api/organiser/contest/${contestCode}/testcase?testCaseId=${testCaseId}`, {
        method: 'DELETE'
      });
      fetchContestData();
    } catch (e) {
      console.error(e);
    }
  };

  if (loading) return <div style={{ background: '#0d0f17', minHeight: '100vh', color: '#fff', padding: '3rem', textAlign: 'center' }}>Loading Organiser Control Center...</div>;
  if (!contest) return <div style={{ background: '#0d0f17', minHeight: '100vh', color: '#fff', padding: '3rem', textAlign: 'center' }}>Contest not found.</div>;

  const activeProblem = contest.problems?.find((p: any) => p.id === activeProblemId);

  return (
    <div style={{ minHeight: '100vh', background: '#0d0f17', color: '#e0e0e0', padding: '1.5rem 2rem' }}>
      <div style={{ maxWidth: '1300px', margin: '0 auto' }}>
        
        {/* BREADCRUMB & HEADER */}
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem' }}>
          <div>
            <Link href="/organiser" style={{ color: '#888', fontSize: '0.85rem', textDecoration: 'none' }}>
              ← Organiser Dashboard
            </Link>
            <div style={{ display: 'flex', alignItems: 'center', gap: '1rem', marginTop: '0.5rem' }}>
              <h1 style={{ fontSize: '1.8rem', margin: 0, fontWeight: 700 }}>{contest.name}</h1>
              <span className="mono" style={{ background: 'rgba(255,255,255,0.1)', padding: '4px 10px', borderRadius: '6px', fontSize: '0.85rem' }}>{contest.code}</span>
            </div>
          </div>

          <div style={{ display: 'flex', gap: '0.875rem' }}>
            <Link href={`/contest/${contest.code}/workspace?preview=true`} className="btn-secondary" style={{ padding: '8px 16px', fontSize: '0.875rem' }}>
              👁 Preview Workspace
            </Link>
            <button onClick={() => setShowAddProblemModal(true)} className="btn-primary" style={{ padding: '8px 18px', fontSize: '0.875rem' }}>
              + Add New Problem
            </button>
          </div>
        </div>

        {/* WORKSPACE NAVIGATION TABS */}
        <div style={{ display: 'flex', borderBottom: '1px solid #222533', marginBottom: '1.5rem' }}>
          <button
            onClick={() => setActiveTab('problems')}
            style={{
              padding: '0.75rem 1.5rem',
              background: activeTab === 'problems' ? 'rgba(255,255,255,0.06)' : 'transparent',
              color: activeTab === 'problems' ? 'var(--accent-primary)' : '#aaa',
              borderBottom: activeTab === 'problems' ? '2px solid var(--accent-primary)' : '2px solid transparent',
              fontWeight: 600,
              fontSize: '0.9rem',
              cursor: 'pointer'
            }}
          >
            🧩 Problems & Testcases ({contest.problems?.length || 0})
          </button>
          <button
            onClick={() => setActiveTab('submissions')}
            style={{
              padding: '0.75rem 1.5rem',
              background: activeTab === 'submissions' ? 'rgba(255,255,255,0.06)' : 'transparent',
              color: activeTab === 'submissions' ? 'var(--accent-primary)' : '#aaa',
              borderBottom: activeTab === 'submissions' ? '2px solid var(--accent-primary)' : '2px solid transparent',
              fontWeight: 600,
              fontSize: '0.9rem',
              cursor: 'pointer'
            }}
          >
            📥 Submissions Feed ({contest._count?.submissions || 0})
          </button>
          <button
            onClick={() => setActiveTab('settings')}
            style={{
              padding: '0.75rem 1.5rem',
              background: activeTab === 'settings' ? 'rgba(255,255,255,0.06)' : 'transparent',
              color: activeTab === 'settings' ? 'var(--accent-primary)' : '#aaa',
              borderBottom: activeTab === 'settings' ? '2px solid var(--accent-primary)' : '2px solid transparent',
              fontWeight: 600,
              fontSize: '0.9rem',
              cursor: 'pointer'
            }}
          >
            ⚙️ Contest Settings & Time Constraints
          </button>
        </div>

        {/* 1. PROBLEMS & TESTCASES MANAGER TAB */}
        {activeTab === 'problems' && (
          <div style={{ display: 'grid', gridTemplateColumns: '280px 1fr', gap: '1.5rem' }}>
            
            {/* LEFT PROBLEM SIDEBAR LIST */}
            <div style={{ background: '#1e2420', border: '1px solid #303a31', borderRadius: '12px', padding: '1rem', height: 'fit-content' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem', paddingBottom: '0.5rem', borderBottom: '1px solid #303a31' }}>
                <span style={{ fontWeight: 600, fontSize: '0.85rem', color: '#aaa' }}>CONTEST PROBLEMS</span>
                <button onClick={() => setShowAddProblemModal(true)} style={{ background: 'transparent', border: 'none', color: 'var(--accent-primary)', cursor: 'pointer', fontSize: '0.8rem', fontWeight: 600 }}>+ Add</button>
              </div>

              {contest.problems?.length === 0 ? (
                <div style={{ color: '#666', fontSize: '0.85rem', padding: '1rem 0' }}>No problems added yet. Click "+ Add" to create your first problem.</div>
              ) : (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
                  {contest.problems?.map((p: any) => (
                    <button
                      key={p.id}
                      onClick={() => setActiveProblemId(p.id)}
                      style={{
                        padding: '0.75rem 1rem',
                        borderRadius: '8px',
                        background: activeProblemId === p.id ? '#303a31' : '#252d26',
                        border: activeProblemId === p.id ? '1px solid var(--accent-primary)' : '1px solid #303a31',
                        color: '#fff',
                        textAlign: 'left',
                        cursor: 'pointer',
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'center'
                      }}
                    >
                      <div>
                        <div style={{ fontWeight: 600, fontSize: '0.9rem' }}>{p.code}. {p.name}</div>
                        <div style={{ fontSize: '0.75rem', color: '#888' }}>{p.testCases?.length || 0} Testcases • {p.maxScore} pts</div>
                      </div>
                    </button>
                  ))}
                </div>
              )}
            </div>

            {/* RIGHT PROBLEM & TESTCASE DETAILS PANEL */}
            {activeProblem ? (
              <div style={{ background: '#1e2420', border: '1px solid #303a31', borderRadius: '12px', padding: '1.5rem' }}>
                
                {/* PROBLEM SUMMARY HEADER */}
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '1.25rem', paddingBottom: '1rem', borderBottom: '1px solid #303a31' }}>
                  <div>
                    <h2 style={{ fontSize: '1.4rem', margin: '0 0 0.35rem 0' }}>Problem {activeProblem.code}: {activeProblem.name}</h2>
                    <div style={{ display: 'flex', gap: '1rem', fontSize: '0.8rem', color: '#aaa' }} className="mono">
                      <span>⏱ Time Limit: {activeProblem.timeLimit}s</span>
                      <span>💾 Memory Limit: {activeProblem.memoryLimit}MB</span>
                      <span>🏆 Max Score: {activeProblem.maxScore} pts</span>
                    </div>
                  </div>

                  <button
                    onClick={() => handleDeleteProblem(activeProblem.id)}
                    className="btn-secondary"
                    style={{ color: 'var(--danger)', borderColor: 'var(--danger)', fontSize: '0.8rem', padding: '5px 12px' }}
                  >
                    🗑 Delete Problem
                  </button>
                </div>

                {/* DESCRIPTION DISPLAY */}
                <div style={{ marginBottom: '2rem' }}>
                  <div style={{ fontSize: '0.8rem', color: '#888', fontWeight: 600, textTransform: 'uppercase', marginBottom: '0.5rem' }}>Problem Description:</div>
                  <div style={{ background: '#10121b', padding: '1rem', borderRadius: '8px', border: '1px solid #303a31', fontSize: '0.9rem', lineHeight: 1.6, whiteSpace: 'pre-wrap', color: '#d0d0d5' }}>
                    {activeProblem.description}
                  </div>
                </div>

                {/* TESTCASES MANAGER SECTION */}
                <div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
                    <div>
                      <h3 style={{ fontSize: '1.1rem', margin: 0 }}>Test Cases Management</h3>
                      <span style={{ fontSize: '0.8rem', color: '#888' }}>Configure public sample testcases and secret hidden evaluation testcases</span>
                    </div>

                    <button
                      onClick={() => setShowAddTestCaseModal(true)}
                      className="btn-primary"
                      style={{ padding: '6px 14px', fontSize: '0.825rem' }}
                    >
                      + Add Testcase
                    </button>
                  </div>

                  {/* TESTCASES LIST TABLE */}
                  {activeProblem.testCases?.length === 0 ? (
                    <div style={{ background: '#10121b', padding: '2rem', borderRadius: '8px', textAlign: 'center', color: '#888', border: '1px solid #303a31' }}>
                      No test cases added for Problem {activeProblem.code}. Click "+ Add Testcase" to add sample or hidden cases.
                    </div>
                  ) : (
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '0.875rem' }}>
                      {activeProblem.testCases.map((tc: any, index: number) => (
                        <div
                          key={tc.id}
                          style={{
                            background: '#10121b',
                            border: tc.isHidden ? '1px solid rgba(239, 68, 68, 0.3)' : '1px solid rgba(16, 185, 129, 0.3)',
                            borderRadius: '8px',
                            padding: '1rem'
                          }}
                        >
                          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.75rem' }}>
                            <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                              <span style={{ fontWeight: 600, fontSize: '0.875rem' }}>Testcase #{index + 1}</span>
                              <span
                                style={{
                                  padding: '2px 8px',
                                  borderRadius: '4px',
                                  fontSize: '0.75rem',
                                  fontWeight: 600,
                                  background: tc.isHidden ? 'rgba(239, 68, 68, 0.15)' : 'rgba(16, 185, 129, 0.15)',
                                  color: tc.isHidden ? 'var(--danger)' : 'var(--success)'
                                }}
                              >
                                {tc.isHidden ? '🔒 HIDDEN CASE' : '👁 PUBLIC SAMPLE'}
                              </span>
                              <span style={{ fontSize: '0.78rem', color: '#888' }}>Points: {tc.points}</span>
                            </div>

                            <button
                              onClick={() => handleDeleteTestCase(tc.id)}
                              style={{ background: 'transparent', border: 'none', color: 'var(--danger)', cursor: 'pointer', fontSize: '0.8rem' }}
                            >
                              ✖ Remove
                            </button>
                          </div>

                          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
                            <div>
                              <div style={{ fontSize: '0.75rem', color: '#888', marginBottom: '0.25rem' }}>INPUT:</div>
                              <pre className="mono" style={{ background: '#090a10', padding: '8px', borderRadius: '4px', margin: 0, fontSize: '0.8rem', color: '#38bdf8', border: '1px solid #1c2030', whiteSpace: 'pre-wrap' }}>
                                {tc.input || '(Empty)'}
                              </pre>
                            </div>
                            <div>
                              <div style={{ fontSize: '0.75rem', color: '#888', marginBottom: '0.25rem' }}>EXPECTED OUTPUT:</div>
                              <pre className="mono" style={{ background: '#090a10', padding: '8px', borderRadius: '4px', margin: 0, fontSize: '0.8rem', color: '#a3e635', border: '1px solid #1c2030', whiteSpace: 'pre-wrap' }}>
                                {tc.expectedOutput || '(Empty)'}
                              </pre>
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

              </div>
            ) : (
              <div style={{ background: '#1e2420', border: '1px solid #303a31', borderRadius: '12px', padding: '3rem', textAlign: 'center', color: '#888' }}>
                Select a problem from the left sidebar or click "+ Add New Problem" to configure.
              </div>
            )}
          </div>
        )}

        {/* 2. SUBMISSIONS STREAM TAB */}
        {activeTab === 'submissions' && (
          <div style={{ background: '#1e2420', border: '1px solid #303a31', borderRadius: '12px', padding: '1.5rem' }}>
            <h2 style={{ fontSize: '1.2rem', marginBottom: '1rem' }}>Live Contest Submissions Stream</h2>

            {contest.submissions?.length === 0 ? (
              <div style={{ color: '#888', padding: '2rem 0', textAlign: 'center' }}>No submissions received yet for this contest.</div>
            ) : (
              <div style={{ overflowX: 'auto' }}>
                <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.875rem' }}>
                  <thead>
                    <tr style={{ borderBottom: '1px solid #303a31', color: '#888', textAlign: 'left' }}>
                      <th style={{ padding: '8px 12px' }}>Time</th>
                      <th style={{ padding: '8px 12px' }}>User ID</th>
                      <th style={{ padding: '8px 12px' }}>Problem</th>
                      <th style={{ padding: '8px 12px' }}>Lang</th>
                      <th style={{ padding: '8px 12px' }}>Verdict</th>
                      <th style={{ padding: '8px 12px' }}>Passed</th>
                      <th style={{ padding: '8px 12px' }}>Score</th>
                      <th style={{ padding: '8px 12px' }}>Exec Time</th>
                    </tr>
                  </thead>
                  <tbody>
                    {contest.submissions.map((sub: any) => (
                      <tr key={sub.id} style={{ borderBottom: '1px solid #1c2030' }}>
                        <td style={{ padding: '10px 12px', color: '#888' }}>{new Date(sub.timestamp).toLocaleTimeString()}</td>
                        <td style={{ padding: '10px 12px' }} className="mono">{sub.userId}</td>
                        <td style={{ padding: '10px 12px', fontWeight: 600 }}>Problem {sub.problem?.code}</td>
                        <td style={{ padding: '10px 12px', textTransform: 'uppercase' }}>{sub.language}</td>
                        <td style={{ padding: '10px 12px' }}>
                          <span style={{
                            fontWeight: 600,
                            color: sub.verdict === 'Accepted' ? 'var(--success)' : sub.verdict === 'Partial' ? 'var(--warning)' : 'var(--danger)'
                          }}>
                            {sub.verdict}
                          </span>
                        </td>
                        <td style={{ padding: '10px 12px' }}>{sub.passedCases} cases</td>
                        <td style={{ padding: '10px 12px', fontWeight: 600 }}>{sub.score} pts</td>
                        <td style={{ padding: '10px 12px' }} className="mono">{sub.executionTime ? `${sub.executionTime.toFixed(3)}s` : '-'}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        )}

        {/* 3. CONTEST SETTINGS & TIME CONSTRAINTS TAB */}
        {activeTab === 'settings' && (
          <div style={{ background: '#1e2420', border: '1px solid #303a31', borderRadius: '12px', padding: '2rem', maxWidth: '720px' }}>
            <h2 style={{ fontSize: '1.3rem', marginBottom: '0.5rem', color: '#fff' }}>⚙️ Contest Settings & Time Constraints</h2>
            <p style={{ color: '#888', fontSize: '0.85rem', marginBottom: '1.75rem' }}>
              Manage access status, start/end date-time boundaries, and participant resets.
            </p>

            {/* QUICK OVERRIDE BUTTONS */}
            <div style={{ background: '#0d0f17', border: '1px solid #303a31', padding: '1.25rem', borderRadius: '10px', marginBottom: '1.75rem', display: 'flex', gap: '1rem', flexWrap: 'wrap' }}>
              <div style={{ flex: 1, minWidth: '220px' }}>
                <div style={{ fontWeight: 600, fontSize: '0.9rem', color: '#10b981', marginBottom: '4px' }}>🟢 Instant Force LIVE</div>
                <div style={{ fontSize: '0.78rem', color: '#888', marginBottom: '10px' }}>Overide any lockouts and force status to LIVE for 4 hours.</div>
                <button
                  type="button"
                  onClick={handleForceLive}
                  disabled={updatingSettings}
                  className="btn-primary"
                  style={{ width: '100%', fontSize: '0.85rem', padding: '8px 14px', background: '#10b981' }}
                >
                  🚀 Set LIVE Now
                </button>
              </div>

              <div style={{ flex: 1, minWidth: '220px' }}>
                <div style={{ fontWeight: 600, fontSize: '0.9rem', color: '#f59e0b', marginBottom: '4px' }}>🔄 Reset Attempt Lockouts</div>
                <div style={{ fontSize: '0.78rem', color: '#888', marginBottom: '10px' }}>Clear finished attempts so participants can test again fresh.</div>
                <button
                  type="button"
                  onClick={handleResetAttempts}
                  disabled={updatingSettings}
                  className="btn-secondary"
                  style={{ width: '100%', fontSize: '0.85rem', padding: '8px 14px', borderColor: '#f59e0b', color: '#f59e0b' }}
                >
                  🔄 Reset Participant Attempts
                </button>
              </div>
            </div>

            <form onSubmit={handleUpdateSettings} style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
              <div>
                <label style={{ fontSize: '0.8rem', color: '#aaa', fontWeight: 600, display: 'block', marginBottom: '0.35rem' }}>
                  Contest Title
                </label>
                <input
                  type="text"
                  value={editName}
                  onChange={(e) => setEditName(e.target.value)}
                  className="input-field"
                  style={{ background: '#0d0f17' }}
                  required
                />
              </div>

              <div>
                <label style={{ fontSize: '0.8rem', color: '#aaa', fontWeight: 600, display: 'block', marginBottom: '0.35rem' }}>
                  Contest Status Override
                </label>
                <select
                  value={editStatus}
                  onChange={(e) => setEditStatus(e.target.value)}
                  className="input-field mono"
                  style={{ background: '#0d0f17', color: editStatus === 'LIVE' ? '#10b981' : editStatus === 'UPCOMING' ? '#eab308' : '#ef4444' }}
                >
                  <option value="LIVE">LIVE (Accessible Now)</option>
                  <option value="UPCOMING">UPCOMING (Locked Until Start Date)</option>
                  <option value="ENDED">ENDED (Concluded & Closed)</option>
                </select>
                <span style={{ fontSize: '0.75rem', color: '#666', marginTop: '4px', display: 'block' }}>
                  Selecting LIVE will unlock participation even if date windows drift.
                </span>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
                <div>
                  <label style={{ fontSize: '0.8rem', color: '#aaa', fontWeight: 600, display: 'block', marginBottom: '0.35rem' }}>
                    Start Date & Time
                  </label>
                  <input
                    type="datetime-local"
                    value={editStartTime}
                    onChange={(e) => setEditStartTime(e.target.value)}
                    className="input-field"
                    style={{ background: '#0d0f17', fontSize: '0.85rem' }}
                  />
                </div>
                <div>
                  <label style={{ fontSize: '0.8rem', color: '#aaa', fontWeight: 600, display: 'block', marginBottom: '0.35rem' }}>
                    End Date & Time
                  </label>
                  <input
                    type="datetime-local"
                    value={editEndTime}
                    onChange={(e) => setEditEndTime(e.target.value)}
                    className="input-field"
                    style={{ background: '#0d0f17', fontSize: '0.85rem' }}
                  />
                </div>
              </div>

              <div>
                <label style={{ fontSize: '0.8rem', color: '#aaa', fontWeight: 600, display: 'block', marginBottom: '0.35rem' }}>
                  Description
                </label>
                <textarea
                  value={editDescription}
                  onChange={(e) => setEditDescription(e.target.value)}
                  rows={4}
                  className="input-field"
                  style={{ background: '#0d0f17', fontSize: '0.875rem' }}
                />
              </div>

              <button type="submit" disabled={updatingSettings} className="btn-primary" style={{ padding: '12px', marginTop: '0.5rem' }}>
                {updatingSettings ? 'Saving Settings...' : '💾 Save Settings & Time Constraints'}
              </button>
            </form>
          </div>
        )}

        {/* MODAL: ADD PROBLEM */}
        {showAddProblemModal && (
          <div style={{ position: 'fixed', top: 0, left: 0, right: 0, bottom: 0, background: 'rgba(0,0,0,0.7)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 100 }}>
            <div style={{ background: '#161926', border: '1px solid #282d42', borderRadius: '14px', width: '600px', maxWidth: '90%', padding: '2rem' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.25rem' }}>
                <h3 style={{ fontSize: '1.25rem', margin: 0 }}>Add New Problem to {contest.code}</h3>
                <button onClick={() => setShowAddProblemModal(false)} style={{ background: 'transparent', border: 'none', color: '#aaa', cursor: 'pointer', fontSize: '1rem' }}>✖</button>
              </div>

              <form onSubmit={handleCreateProblem} style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                <div style={{ display: 'grid', gridTemplateColumns: '100px 1fr', gap: '1rem' }}>
                  <div>
                    <label style={{ fontSize: '0.8rem', color: '#aaa', display: 'block', marginBottom: '0.25rem' }}>Code</label>
                    <input type="text" value={newProbCode} onChange={(e) => setNewProbCode(e.target.value.toUpperCase())} className="input-field mono" style={{ background: '#0d0e14' }} required />
                  </div>
                  <div>
                    <label style={{ fontSize: '0.8rem', color: '#aaa', display: 'block', marginBottom: '0.25rem' }}>Problem Name</label>
                    <input type="text" value={newProbName} onChange={(e) => setNewProbName(e.target.value)} placeholder="e.g. Subarray Sum Equals K" className="input-field" style={{ background: '#0d0e14' }} required />
                  </div>
                </div>

                <div>
                  <label style={{ fontSize: '0.8rem', color: '#aaa', display: 'block', marginBottom: '0.25rem' }}>Description (Markdown Supported)</label>
                  <textarea value={newProbDesc} onChange={(e) => setNewProbDesc(e.target.value)} rows={5} placeholder="Describe the problem, input format, and constraints..." className="input-field" style={{ background: '#0d0e14', fontSize: '0.85rem' }} required />
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: '0.75rem' }}>
                  <div>
                    <label style={{ fontSize: '0.78rem', color: '#aaa', display: 'block', marginBottom: '0.25rem' }}>Time Limit (s)</label>
                    <input type="number" step="0.5" value={newProbTimeLimit} onChange={(e) => setNewProbTimeLimit(e.target.value)} className="input-field mono" style={{ background: '#0d0e14' }} required />
                  </div>
                  <div>
                    <label style={{ fontSize: '0.78rem', color: '#aaa', display: 'block', marginBottom: '0.25rem' }}>Memory Limit (MB)</label>
                    <input type="number" value={newProbMemoryLimit} onChange={(e) => setNewProbMemoryLimit(e.target.value)} className="input-field mono" style={{ background: '#0d0e14' }} required />
                  </div>
                  <div>
                    <label style={{ fontSize: '0.78rem', color: '#aaa', display: 'block', marginBottom: '0.25rem' }}>Max Score</label>
                    <input type="number" value={newProbMaxScore} onChange={(e) => setNewProbMaxScore(e.target.value)} className="input-field mono" style={{ background: '#0d0e14' }} required />
                  </div>
                </div>

                <div style={{ display: 'flex', gap: '1rem', marginTop: '1rem' }}>
                  <button type="button" onClick={() => setShowAddProblemModal(false)} className="btn-secondary" style={{ flex: 1 }}>Cancel</button>
                  <button type="submit" disabled={addingProblem} className="btn-primary" style={{ flex: 1 }}>{addingProblem ? 'Creating...' : 'Create Problem'}</button>
                </div>
              </form>
            </div>
          </div>
        )}

        {/* MODAL: ADD TEST CASE */}
        {showAddTestCaseModal && (
          <div style={{ position: 'fixed', top: 0, left: 0, right: 0, bottom: 0, background: 'rgba(0,0,0,0.7)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 100 }}>
            <div style={{ background: '#161926', border: '1px solid #282d42', borderRadius: '14px', width: '550px', maxWidth: '90%', padding: '2rem' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.25rem' }}>
                <h3 style={{ fontSize: '1.25rem', margin: 0 }}>Add Testcase to Problem {activeProblem?.code}</h3>
                <button onClick={() => setShowAddTestCaseModal(false)} style={{ background: 'transparent', border: 'none', color: '#aaa', cursor: 'pointer', fontSize: '1rem' }}>✖</button>
              </div>

              <form onSubmit={handleCreateTestCase} style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                <div>
                  <label style={{ fontSize: '0.8rem', color: '#aaa', display: 'block', marginBottom: '0.25rem' }}>Input Standard Stream (`stdin`):</label>
                  <textarea value={tcInput} onChange={(e) => setTcInput(e.target.value)} rows={3} placeholder="e.g. 1\n3\n1 2 3" className="input-field mono" style={{ background: '#0d0e14', fontSize: '0.85rem' }} />
                </div>

                <div>
                  <label style={{ fontSize: '0.8rem', color: '#aaa', display: 'block', marginBottom: '0.25rem' }}>Expected Output (`stdout`):</label>
                  <textarea value={tcExpectedOutput} onChange={(e) => setTcExpectedOutput(e.target.value)} rows={3} placeholder="e.g. 2" className="input-field mono" style={{ background: '#0d0e14', fontSize: '0.85rem' }} />
                </div>

                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', background: '#0d0e14', padding: '0.75rem 1rem', borderRadius: '8px', border: '1px solid #303a31' }}>
                  <div>
                    <div style={{ fontWeight: 600, fontSize: '0.85rem' }}>Is Hidden Case?</div>
                    <div style={{ fontSize: '0.75rem', color: '#888' }}>Hidden cases are only run during submission evaluation.</div>
                  </div>
                  <input type="checkbox" checked={tcIsHidden} onChange={(e) => setTcIsHidden(e.target.checked)} style={{ width: '18px', height: '18px', cursor: 'pointer' }} />
                </div>

                <div>
                  <label style={{ fontSize: '0.8rem', color: '#aaa', display: 'block', marginBottom: '0.25rem' }}>Case Score Points</label>
                  <input type="number" value={tcPoints} onChange={(e) => setTcPoints(e.target.value)} className="input-field mono" style={{ background: '#0d0e14' }} required />
                </div>

                <div style={{ display: 'flex', gap: '1rem', marginTop: '0.5rem' }}>
                  <button type="button" onClick={() => setShowAddTestCaseModal(false)} className="btn-secondary" style={{ flex: 1 }}>Cancel</button>
                  <button type="submit" disabled={addingTestCase} className="btn-primary" style={{ flex: 1 }}>{addingTestCase ? 'Saving...' : 'Save Test Case'}</button>
                </div>
              </form>
            </div>
          </div>
        )}

      </div>
    </div>
  );
}
