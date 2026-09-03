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

  const [emailInput, setEmailInput] = useState("");
  const [nameInput, setNameInput] = useState("");
  const [authMode, setAuthMode] = useState<'email' | 'google'>('email');
  const [submittingAuth, setSubmittingAuth] = useState(false);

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

  const handleEmailLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!emailInput.trim()) return;
    setSubmittingAuth(true);
    setErrorMessage(null);
    try {
      const res = await signIn('credentials', {
        redirect: false,
        email: emailInput.trim(),
        name: nameInput.trim() || 'Participant',
      });
      if (res?.error) {
        setErrorMessage('Failed to sign in. Please check your details and try again.');
      }
    } catch (err: any) {
      setErrorMessage(err.message || 'Authentication error');
    }
    setSubmittingAuth(false);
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
            {authMode === 'email' ? (
              <form onSubmit={handleEmailLogin} style={{ display: 'flex', flexDirection: 'column', gap: '1rem', marginBottom: '1.5rem' }}>
                <p style={{ marginBottom: '0.5rem', color: 'var(--text-secondary)', fontSize: '0.9rem' }}>
                  Sign in with your email address to get started
                </p>
                <input
                  type="text"
                  placeholder="Your Name (Optional)"
                  value={nameInput}
                  onChange={(e) => setNameInput(e.target.value)}
                  className="input-field"
                  style={{ textAlign: 'center' }}
                />
                <input
                  type="email"
                  placeholder="name@example.com"
                  value={emailInput}
                  onChange={(e) => setEmailInput(e.target.value)}
                  className="input-field"
                  style={{ textAlign: 'center' }}
                  required
                />
                <button type="submit" className="btn-primary" style={{ width: '100%' }} disabled={submittingAuth}>
                  {submittingAuth ? 'Signing In...' : 'Sign In with Email'}
                </button>
              </form>
            ) : (
              <div style={{ marginBottom: '1.5rem' }}>
                <p style={{ marginBottom: '1.5rem', color: 'var(--text-secondary)', fontSize: '0.9rem' }}>
                  Sign in using your Google account
                </p>
                <button className="btn-primary" style={{ width: '100%' }} onClick={handleLogin}>
                  Continue with Google
                </button>
              </div>
            )}

            <div style={{ borderTop: '1px solid var(--border-color)', paddingTop: '1rem', marginTop: '0.5rem' }}>
              <button
                type="button"
                style={{ background: 'transparent', border: 'none', color: 'var(--accent-primary)', cursor: 'pointer', fontSize: '0.85rem' }}
                onClick={() => setAuthMode(authMode === 'email' ? 'google' : 'email')}
              >
                {authMode === 'email' ? 'Or Sign In with Google →' : '← Or Sign In with Email & Name'}
              </button>
            </div>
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
