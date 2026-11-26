"use client";
import React, { useState, useEffect } from 'react';
import { useRouter, useParams } from 'next/navigation';
import { useSession } from 'next-auth/react';
import { NexusLogo } from '@/components/NexusLogo';
import { signInWithGoogle } from '@/lib/googleSignIn';

export default function StartContestPage() {
  const router = useRouter();
  const params = useParams();
  const rawCode = (params.code as string) || '';
  const contestCode = decodeURIComponent(rawCode).trim().toUpperCase();
  const { data: session } = useSession();

  const [contest, setContest] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [starting, setStarting] = useState(false);
  const [startError, setStartError] = useState<string | null>(null);

  const fetchContestData = () => {
    const userId = (session?.user as any)?.id || '';
    const userEmail = session?.user?.email || '';
    setLoading(true);
    setError(null);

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
        if (!data.isFinished && !data.isEnded) {
          localStorage.removeItem(`contest_ended_${contestCode}`);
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
      setStartError(null);
      try {
        await signInWithGoogle(`/contest/${encodeURIComponent(contestCode)}/start`);
      } catch (error) {
        setStartError(error instanceof Error ? error.message : 'Google sign-in could not be started.');
      }
      return;
    }

    if (contest?.isNotStarted) {
      alert(`Contest has not started yet. Starts at ${new Date(contest.startTime).toLocaleString()}.`);
      return;
    }
    if (contest?.isFinished || contest?.isEnded) return;
    setStartError(null);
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

      const result = await res.json();
      if (!res.ok) throw new Error(result.error || 'Failed to start contest');
      localStorage.setItem(`contest_end_${contestCode}`, String(result.attemptEndsAt));
      localStorage.removeItem(`contest_ended_${contestCode}`);
      router.push(`/contest/${encodeURIComponent(contestCode)}/workspace`);
    } catch (error) {
      setStartError(error instanceof Error ? error.message : 'Failed to start contest. Please try again.');
      setStarting(false);
    }
  };

  const getDurationString = () => {
    const totalMinutes = Number(contest?.durationMinutes) || 120;
    const hours = Math.floor(totalMinutes / 60);
    const minutes = totalMinutes % 60;
    return [hours && `${hours} ${hours === 1 ? 'hour' : 'hours'}`, minutes && `${minutes} min`].filter(Boolean).join(' ');
  };

  const ended = Boolean(contest?.isEnded);
  const finished = Boolean(contest?.isFinished);
  const upcoming = Boolean(contest?.isNotStarted);
  const status = ended ? 'Ended' : finished ? 'Completed' : upcoming ? 'Scheduled' : 'Open';
  const dateFormat = new Intl.DateTimeFormat(undefined, { dateStyle: 'medium', timeStyle: 'short' });

  return (
    <div className="front-door">
      <header className="front-header">
        <NexusLogo size={33} fontSize="1.12rem" />
        <span className="front-header-label">Participant portal</span>
        <button className="front-text-button" onClick={() => router.push('/')}>Back to home</button>
      </header>

      <main className="contest-brief">
        <p className="front-kicker">Contest <span /> {contestCode}</p>
        {loading ? (
          <h1 role="status">Loading contest…</h1>
        ) : error || !contest ? (
          <>
            <h1>Contest unavailable</h1>
            <p role="alert" className="brief-description">{error || 'Check the access code and try again.'}</p>
            <button className="front-button" onClick={() => router.push('/')}>Return to home</button>
          </>
        ) : (
          <>
            <h1>{contest.name || contest.title || 'Coding contest'}</h1>
            <p className="brief-description">{contest.description || 'No contest description has been provided.'}</p>
            <dl className="brief-details">
              <div><dt>Status</dt><dd>{status}</dd></div>
              <div><dt>Duration</dt><dd>{getDurationString()}</dd></div>
              {contest.startTime && <div><dt>Starts</dt><dd>{dateFormat.format(new Date(contest.startTime))}</dd></div>}
              {contest.endTime && <div><dt>Ends</dt><dd>{dateFormat.format(new Date(contest.endTime))}</dd></div>}
            </dl>
            <div className="brief-action">
              {startError && <p role="alert" className="front-error">{startError}</p>}
              {ended || finished || upcoming ? (
                <p role="status">{ended ? 'This contest has ended.' : finished ? 'You have already finished this contest.' : 'You can enter once the contest starts.'}</p>
              ) : (
                <button className="front-button" onClick={handleStart} disabled={starting}>
                  {starting ? 'Starting…' : session ? 'Start contest' : 'Sign in to start'} <span aria-hidden="true">→</span>
                </button>
              )}
            </div>
          </>
        )}
      </main>

      <footer className="front-footer"><span>Nexus Code</span></footer>
    </div>
  );
}
