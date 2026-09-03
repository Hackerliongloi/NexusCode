"use client";
import React, { useState, useEffect } from 'react';
import { useRouter, useParams } from 'next/navigation';
import { useSession } from 'next-auth/react';
import { NexusLogo } from '@/components/NexusLogo';

export default function StartContestPage() {
  const router = useRouter();
  const params = useParams();
  const rawCode = (params.code as string) || '';
  const contestCode = decodeURIComponent(rawCode).trim().toUpperCase();
  const { data: session } = useSession();

  const [contest, setContest] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [showCompletedModal, setShowCompletedModal] = useState(false);
  const [starting, setStarting] = useState(false);

  const fetchContestData = () => {
    const userId = (session?.user as any)?.id || '';
    const userEmail = session?.user?.email || '';
    setLoading(true);

    fetch(`/api/contest/${contestCode}?userId=${userId}&userEmail=${encodeURIComponent(userEmail)}`)
      .then(async (res) => {
        if (!res.ok) {
          const data = await res.json().catch(() => ({}));
          throw new Error(data.error || 'Contest not found');
        }
        return res.json();
      })
      .then((data) => {
        setContest(data);
        if (data.isFinished || data.isEnded) {
          setShowCompletedModal(true);
        } else {
          if (typeof window !== 'undefined') {
            localStorage.removeItem(`contest_ended_${contestCode}`);
          }
          setShowCompletedModal(false);
        }
        setLoading(false);
      })
      .catch((err) => {
        setError(err.message || 'Contest not found');
        setLoading(false);
      });
  };

  useEffect(() => {
    fetchContestData();
  }, [contestCode, session]);

  const handleStart = async () => {
    if (!session?.user?.email) {
      alert('Please sign in with Google to start and participate in the contest.');
      const { signIn } = await import('next-auth/react');
      signIn('google');
      return;
    }

    if (contest?.isNotStarted) {
      alert(`Contest has not started yet. Starts at ${new Date(contest.startTime).toLocaleString()}.`);
      return;
    }
    if (contest?.isFinished || contest?.isEnded) {
      setShowCompletedModal(true);
      return;
    }
    setStarting(true);
    try {
      const userObj = session?.user as any;
      const payload = {
        userId: userObj?.id,
        name: userObj?.name,
        email: userObj?.email,
        image: userObj?.image,
      };

      const res = await fetch(`/api/contest/${contestCode}/start`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });

      if (!res.ok) {
        const errorData = await res.json().catch(() => ({}));
        alert(errorData.error || 'Failed to start contest');
        setStarting(false);
        return;
      }
    } catch (err) {
      console.error('Error starting contest API:', err);
    }

    let durationMs = 7200 * 1000;
    if (contest?.startTime && contest?.endTime) {
      const start = new Date(contest.startTime).getTime();
      const end = new Date(contest.endTime).getTime();
      if (!isNaN(start) && !isNaN(end) && end > start) {
        durationMs = end - start;
      }
    }

    const userEndTimestamp = Date.now() + durationMs;
    if (typeof window !== 'undefined') {
      localStorage.setItem(`contest_end_${contestCode}`, userEndTimestamp.toString());
      localStorage.setItem(`contest_duration_${contestCode}`, Math.floor(durationMs / 1000).toString());
      localStorage.removeItem(`contest_ended_${contestCode}`);
    }

    router.push(`/contest/${contestCode}/workspace`);
  };

  const getDurationString = () => {
    if (!contest?.startTime || !contest?.endTime) return '2 Hours';
    const start = new Date(contest.startTime).getTime();
    const end = new Date(contest.endTime).getTime();
    const diffMs = end - start;
    if (isNaN(diffMs) || diffMs <= 0) return '2 Hours';

    const totalMinutes = Math.round(diffMs / (1000 * 60));
    const hours = Math.floor(totalMinutes / 60);
    const minutes = totalMinutes % 60;

    if (hours > 0 && minutes > 0) {
      return `${hours} ${hours === 1 ? 'Hour' : 'Hours'} ${minutes} ${minutes === 1 ? 'Min' : 'Mins'}`;
    } else if (hours > 0) {
      return `${hours} ${hours === 1 ? 'Hour' : 'Hours'}`;
    } else {
      return `${minutes} ${minutes === 1 ? 'Min' : 'Mins'}`;
    }
  };

  if (loading) {
    return (
      <div className="page-container flex-center" style={{ minHeight: '100vh', color: 'var(--text-secondary)' }}>
        Loading Contest Details...
      </div>
    );
  }

  if (error || !contest) {
    return (
      <div className="page-container flex-center" style={{ minHeight: '100vh', flexDirection: 'column' }}>
        <div className="glass-panel animate-fade-in" style={{ padding: '3rem', width: '100%', maxWidth: '480px', textAlign: 'center' }}>
          <h2 style={{ fontSize: '1.5rem', marginBottom: '1rem', color: '#fca5a5' }}>Contest Not Found</h2>
          <p style={{ color: 'var(--text-secondary)', marginBottom: '2rem', fontSize: '0.95rem' }}>
            No contest found with access code <span className="mono" style={{ background: 'rgba(255,255,255,0.1)', padding: '2px 6px', borderRadius: '4px' }}>{contestCode}</span>.
          </p>
          <button className="btn-primary" style={{ width: '100%' }} onClick={() => router.push('/')}>
            Return to Home
          </button>
        </div>
      </div>
    );
  }

  const isFinished = !!contest?.isFinished;
  const isEnded = !!contest?.isEnded;
  const isNotStarted = !!contest?.isNotStarted;
  const durationStr = getDurationString();

  return (
    <div className="page-container flex-center" style={{ minHeight: '100vh', flexDirection: 'column', position: 'relative' }}>
      
      {/* Contest Completed / Upcoming Pop-up Modal */}
      {showCompletedModal && (
        <div style={{
          position: 'fixed',
          top: 0,
          left: 0,
          right: 0,
          bottom: 0,
          backgroundColor: 'rgba(0, 0, 0, 0.75)',
          backdropFilter: 'blur(8px)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          zIndex: 9999,
          padding: '1.5rem'
        }}>
          <div className="glass-panel animate-scale-up" style={{
            maxWidth: '480px',
            width: '100%',
            padding: '2.5rem',
            textAlign: 'center',
            border: '1px solid rgba(239, 68, 68, 0.4)',
            boxShadow: '0 20px 50px rgba(0, 0, 0, 0.6)'
          }}>
            <div style={{
              width: '64px',
              height: '64px',
              borderRadius: '50%',
              background: 'rgba(239, 68, 68, 0.15)',
              border: '2px solid var(--danger)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              margin: '0 auto 1.5rem auto',
              fontSize: '2rem'
            }}>
              {isEnded ? '⏳' : '✅'}
            </div>

            <h2 style={{ fontSize: '1.75rem', fontWeight: 700, color: '#fca5a5', marginBottom: '0.75rem' }}>
              {isEnded ? 'Contest Has Ended!' : 'Test Already Completed!'}
            </h2>

            <p style={{ color: 'var(--text-secondary)', lineHeight: '1.6', fontSize: '0.975rem', marginBottom: '1.75rem' }}>
              {isEnded
                ? `The contest ${contest.name || contestCode} has concluded. Participation and re-attemption are closed.`
                : `You have already finished and submitted your test for contest ${contest.name || contestCode}. Re-attempting is restricted.`}
            </p>

            <button
              className="btn-primary"
              style={{ width: '100%', padding: '12px 18px', fontSize: '1rem' }}
              onClick={() => router.push('/')}
            >
              Return to Home
            </button>
          </div>
        </div>
      )}

      <div className="glass-panel animate-fade-in" style={{ padding: '3rem', width: '100%', maxWidth: '640px' }}>
        
        <div style={{ textAlign: 'center', marginBottom: '2rem' }}>
          <div style={{ marginBottom: '1rem', display: 'flex', justifyContent: 'center' }}>
            <NexusLogo size={36} fontSize="1.5rem" />
          </div>
          <h2 style={{ color: 'var(--text-secondary)', fontSize: '0.875rem', textTransform: 'uppercase', letterSpacing: '1.5px', marginBottom: '0.5rem' }}>
            Contest Code: <span className="mono" style={{ color: 'var(--accent-primary)', fontWeight: 600 }}>{contestCode}</span>
          </h2>
          <h1 style={{ fontSize: '2.5rem', marginBottom: '0.5rem' }}>
            <span className="gradient-text">{contest.name || contest.title || 'Coding Contest'}</span>
          </h1>
        </div>

        {isNotStarted && (
          <div style={{
            background: 'rgba(234, 179, 8, 0.12)',
            border: '1px solid rgba(234, 179, 8, 0.4)',
            borderRadius: '12px',
            padding: '1.25rem',
            marginBottom: '1.5rem',
            textAlign: 'center',
            color: '#fef08a'
          }}>
            <h3 style={{ fontSize: '1.1rem', marginBottom: '0.5rem', color: '#eab308' }}>
              ⏳ Contest Has Not Started Yet
            </h3>
            <p style={{ fontSize: '0.875rem', lineHeight: '1.5', margin: 0 }}>
              This contest is scheduled to start on <strong>{new Date(contest.startTime).toLocaleString()}</strong>. Participation will open automatically at start time.
            </p>
          </div>
        )}

        {(isFinished || isEnded) && (
          <div style={{
            background: 'rgba(239, 68, 68, 0.12)',
            border: '1px solid rgba(239, 68, 68, 0.4)',
            borderRadius: '12px',
            padding: '1.25rem',
            marginBottom: '1.5rem',
            textAlign: 'center',
            color: '#fca5a5'
          }}>
            <h3 style={{ fontSize: '1.1rem', marginBottom: '0.5rem', color: '#ef4444' }}>
              {isEnded ? '⏳ Contest Ended' : '🚫 Test Attempt Completed'}
            </h3>
            <p style={{ fontSize: '0.875rem', lineHeight: '1.5', margin: 0 }}>
              {isEnded
                ? 'This contest has concluded and is no longer accepting new participants.'
                : 'You have already finished your attempt for this contest.'}
            </p>
          </div>
        )}

        {/* Duration Box */}
        <div style={{
          background: 'linear-gradient(135deg, rgba(99, 102, 241, 0.12), rgba(139, 92, 246, 0.08))',
          border: '1px solid rgba(99, 102, 241, 0.3)',
          borderRadius: '12px',
          padding: '1.25rem 1.5rem',
          marginBottom: '1.5rem',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: '1rem'
        }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.875rem' }}>
            <div style={{
              width: '42px',
              height: '42px',
              borderRadius: '10px',
              background: 'rgba(99, 102, 241, 0.2)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              color: '#818cf8',
              flexShrink: 0
            }}>
              <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <circle cx="12" cy="12" r="10"></circle>
                <polyline points="12 6 12 12 16 14"></polyline>
              </svg>
            </div>
            <div>
              <span style={{ fontSize: '0.8rem', textTransform: 'uppercase', letterSpacing: '0.5px', color: 'var(--text-secondary)', fontWeight: 500 }}>
                Contest Duration
              </span>
              <div style={{ fontSize: '1.25rem', fontWeight: 700, color: 'var(--text-primary)' }}>
                {durationStr}
              </div>
            </div>
          </div>
          {contest.startTime && contest.endTime && (
            <div style={{ textAlign: 'right', fontSize: '0.8rem', color: 'var(--text-secondary)' }}>
              <div>Start: {new Date(contest.startTime).toLocaleDateString([], { month: 'short', day: 'numeric' })} {new Date(contest.startTime).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</div>
              <div>End: {new Date(contest.endTime).toLocaleDateString([], { month: 'short', day: 'numeric' })} {new Date(contest.endTime).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</div>
            </div>
          )}
        </div>
        
        {/* Contest Description Box */}
        <div style={{ background: 'rgba(0,0,0,0.2)', padding: '1.5rem', borderRadius: '12px', marginBottom: '2rem', border: '1px solid var(--border-color)' }}>
          <h3 style={{ marginBottom: '1rem', borderBottom: '1px solid var(--border-color)', paddingBottom: '0.5rem', fontSize: '1.1rem', color: 'var(--text-primary)' }}>
            Contest Description
          </h3>
          <div style={{ color: 'var(--text-secondary)', lineHeight: '1.6', fontSize: '0.95rem', whiteSpace: 'pre-wrap' }}>
            {contest.description || 'No description provided for this contest.'}
          </div>
        </div>

        {isNotStarted || isFinished || isEnded ? (
          <button className="btn-secondary" style={{ width: '100%', fontSize: '1.125rem', padding: '16px', opacity: 0.6, cursor: 'not-allowed' }} disabled>
            {isNotStarted ? 'Contest Not Started Yet' : isEnded ? 'Contest Ended' : 'Contest Completed'}
          </button>
        ) : (
          <button className="btn-primary" style={{ width: '100%', fontSize: '1.125rem', padding: '16px' }} onClick={handleStart} disabled={starting}>
            {starting ? 'Starting Contest...' : 'Start Contest Now'}
          </button>
        )}
      </div>
    </div>
  );
}
