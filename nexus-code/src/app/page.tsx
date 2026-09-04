"use client";
import React, { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useSession, signIn, signOut } from 'next-auth/react';

import { NexusLogo } from '@/components/NexusLogo';

export default function LandingPage() {
  const router = useRouter();
  const { data: session, status } = useSession();
  const [contestCode, setContestCode] = useState("");
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [completedContestCode, setCompletedContestCode] = useState<string | null>(null);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const err = params.get('error');
    if (err && err !== 'AccessDenied') {
      setErrorMessage(`Authentication failed (${err}). Please try again.`);
    }

    const completed = params.get('completed');
    if (completed) {
      setCompletedContestCode(completed);
    }
  }, []);

  const handleLogin = () => {
    setErrorMessage(null);
    signIn('google', { callbackUrl: '/' }, { prompt: 'select_account' });
  };

  const handleEnterContest = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanCode = contestCode.trim().toUpperCase();
    if (cleanCode) {
      router.push(`/contest/${encodeURIComponent(cleanCode)}/start`);
    }
  };

  const closeCompletedModal = () => {
    setCompletedContestCode(null);
    router.replace('/');
  };

  return (
    <div className="page-container flex-center" style={{ minHeight: '100vh', flexDirection: 'column', position: 'relative' }}>
      
      {/* Completed Pop-up Modal */}
      {completedContestCode && (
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
            border: '1px solid rgba(34, 197, 94, 0.4)',
            boxShadow: '0 20px 50px rgba(0, 0, 0, 0.6)'
          }}>
            <div style={{
              width: '64px',
              height: '64px',
              borderRadius: '50%',
              background: 'rgba(34, 197, 94, 0.15)',
              border: '2px solid var(--success)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              margin: '0 auto 1.5rem auto',
              fontSize: '2rem'
            }}>
              🎉
            </div>

            <h2 style={{ fontSize: '1.75rem', fontWeight: 700, color: '#86efac', marginBottom: '0.75rem' }}>
              Test Submitted!
            </h2>

            <p style={{ color: 'var(--text-secondary)', lineHeight: '1.6', fontSize: '0.95rem', marginBottom: '1.75rem' }}>
              Thank you for participating in contest <strong style={{ color: 'var(--text-primary)' }}>{completedContestCode}</strong>. Your final score and code submissions have been recorded.
            </p>

            <button
              className="btn-primary"
              style={{ width: '100%', padding: '12px 18px', fontSize: '1rem', background: 'var(--success)' }}
              onClick={closeCompletedModal}
            >
              Done
            </button>
          </div>
        </div>
      )}

      <div className="glass-panel animate-fade-in" style={{ padding: '3rem', width: '100%', maxWidth: '480px', textAlign: 'center' }}>
        
        <div style={{ marginBottom: '1.5rem', display: 'flex', justifyContent: 'center' }}>
          <NexusLogo size={48} fontSize="2.25rem" />
        </div>
        <h2 style={{ fontSize: '1.1rem', color: 'var(--text-secondary)', marginBottom: '2.5rem', fontWeight: 400, letterSpacing: '0.5px' }}>
          Competitive Programming Platform
        </h2>
        
        {errorMessage && (
          <div style={{ padding: '1rem', marginBottom: '1.5rem', background: 'rgba(239, 68, 68, 0.15)', border: '1px solid var(--danger)', borderRadius: '8px', color: '#fca5a5', fontSize: '0.875rem', lineHeight: 1.5 }}>
            {errorMessage}
          </div>
        )}

        {status === 'loading' ? (
          <p style={{ color: 'var(--text-secondary)' }}>Loading session...</p>
        ) : !session ? (
          <div>
            <p style={{ marginBottom: '1.5rem', color: 'var(--text-secondary)', fontSize: '0.95rem' }}>
              Sign in using your Google account to access contests
            </p>
            <button
              className="btn-primary"
              style={{
                width: '100%',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: '0.75rem',
                padding: '12px 20px',
                fontSize: '1rem',
                fontWeight: 500
              }}
              onClick={handleLogin}
            >
              <svg width="20" height="20" viewBox="0 0 24 24">
                <path
                  fill="#EA4335"
                  d="M12 5c1.6 0 3 .6 4.1 1.6l3.1-3.1C17.3 1.8 14.8 1 12 1 7.5 1 3.7 3.6 1.9 7.3l3.7 2.9C6.5 7.3 9 5 12 5z"
                />
                <path
                  fill="#4285F4"
                  d="M23.5 12.3c0-.8-.1-1.6-.2-2.3H12v4.5h6.5c-.3 1.5-1.1 2.8-2.4 3.7l3.7 2.9c2.2-2 3.7-5 3.7-8.8z"
                />
                <path
                  fill="#FBBC05"
                  d="M5.6 14.8c-.3-.8-.4-1.8-.4-2.8s.1-2 .4-2.8L1.9 6.3C.7 8.7 0 10.3 0 12s.7 3.3 1.9 5.7l3.7-2.9z"
                />
                <path
                  fill="#34A853"
                  d="M12 23c3.2 0 6-1.1 8-3l-3.7-2.9c-1.1.7-2.5 1.2-4.3 1.2-3 0-5.5-2.3-6.4-5.2L1.9 16C3.7 19.7 7.5 23 12 23z"
                />
              </svg>
              Sign In with Google
            </button>
          </div>
        ) : (
          <form onSubmit={handleEnterContest}>
            <p style={{ marginBottom: '0.5rem', color: 'var(--text-primary)', fontWeight: 500 }}>
              Welcome, {session.user?.name || session.user?.email}
            </p>
            <p style={{ marginBottom: '1.5rem', color: 'var(--text-secondary)', fontSize: '0.875rem' }}>
              Enter your contest access code below
            </p>
            <input 
              type="text" 
              className="input-field" 
              placeholder="e.g. SW2026A" 
              value={contestCode}
              onChange={(e) => setContestCode(e.target.value.toUpperCase())}
              style={{ marginBottom: '1.5rem', textAlign: 'center', fontSize: '1.25rem', letterSpacing: '2px' }}
              required
            />
            <button type="submit" className="btn-primary" style={{ width: '100%', marginBottom: '1rem' }}>
              ENTER CONTEST
            </button>
            <button 
              type="button" 
              className="btn-secondary" 
              style={{ width: '100%', fontSize: '0.875rem' }}
              onClick={() => signOut()}
            >
              Sign Out
            </button>
          </form>
        )}
      </div>
      
      <p style={{ marginTop: '2rem', color: 'rgba(255, 255, 255, 0.3)', fontSize: '0.875rem' }}>
        IIITDM Kancheepuram
      </p>
    </div>
  );
}
