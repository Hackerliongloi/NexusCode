"use client";

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { signOut, useSession } from 'next-auth/react';
import { NexusLogo } from '@/components/NexusLogo';
import { signInWithGoogle } from '@/lib/googleSignIn';

export default function LandingPage() {
  const router = useRouter();
  const { data: session, status } = useSession();
  const [signingIn, setSigningIn] = useState(false);
  const [contestCode, setContestCode] = useState('');
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [completedContestCode, setCompletedContestCode] = useState<string | null>(null);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const error = params.get('error');
    if (error && error !== 'AccessDenied') setErrorMessage('Google sign-in could not be completed. Please try again or contact the contest organiser.');
    setCompletedContestCode(params.get('completed'));
  }, []);

  return (
    <div className="front-door">
      <header className="front-header">
        <NexusLogo size={33} fontSize="1.12rem" />
        <span className="front-header-label">Participant portal</span>
        {session && <button className="front-text-button" onClick={() => signOut()}>Sign out</button>}
      </header>

      <main className="front-main">
        <section className="front-copy">
          <p className="front-kicker">Coding contests</p>
          <h1>Can you beat<br className="front-break" /> the clock<span>?</span></h1>
          <p className="front-description">Join your coding contest, run your solution against test cases, and submit before time runs out.</p>

          <div className="front-entry">
            {errorMessage && <p role="alert" className="front-error">{errorMessage}</p>}
            {status === 'loading' ? (
              <p className="front-hint" role="status">Checking your session…</p>
            ) : session ? (
              <form onSubmit={(event) => {
                event.preventDefault();
                const code = contestCode.trim().toUpperCase();
                if (code) router.push(`/contest/${encodeURIComponent(code)}/start`);
              }}>
                <label className="front-entry-title" htmlFor="contest-code">Contest access code</label>
                <p id="contest-code-hint" className="front-hint">Use the code shared by your organiser.</p>
                <div className="front-form-row">
                  <input id="contest-code" aria-describedby="contest-code-hint" value={contestCode}
                    onChange={(event) => setContestCode(event.target.value.toUpperCase())}
                    placeholder="e.g. SW2026A" autoCapitalize="characters" enterKeyHint="go" autoComplete="off" spellCheck={false} required />
                  <button className="front-button" type="submit" disabled={!contestCode.trim()}>Enter contest <span aria-hidden="true">→</span></button>
                </div>
              </form>
            ) : (
              <>
                <h2 className="front-entry-title">Enter a contest</h2>
                <p className="front-hint">Sign in with Google, then enter the code from your organiser.</p>
                <button className="front-button" disabled={signingIn} aria-busy={signingIn} onClick={async () => {
                  setSigningIn(true);
                  setErrorMessage(null);
                  try {
                    await signInWithGoogle('/');
                  } catch (error) {
                    setSigningIn(false);
                    setErrorMessage(error instanceof Error ? error.message : 'Google sign-in could not be started.');
                  }
                }}>{signingIn ? "Opening Google…" : "Continue with Google"} <span aria-hidden="true">→</span></button>
              </>
            )}
          </div>
        </section>

        <figure className="front-preview">
          <figcaption><span>Contest workspace</span><span>Preview</span></figcaption>
          <div className="front-console" aria-hidden="true">
            <div className="front-console-bar">
              <div className="front-problems"><span>A</span><span>B</span><span>C</span></div>
              <span className="front-timer">01:24:08</span>
            </div>
            <div className="front-console-title"><span>solution.py</span><span>Python</span></div>
            <div className="front-code">
              <div><i>1</i><code><b>def</b> <em>prefix_sums</em>(values):</code></div>
              <div><i>2</i><code>    total = <strong>0</strong></code></div>
              <div><i>3</i><code>    <b>for</b> value <b>in</b> values:</code></div>
              <div><i>4</i><code>        total += value</code></div>
              <div><i>5</i><code>        <b>yield</b> total</code></div>
            </div>
            <div className="front-console-result"><span><b>✓</b> Accepted</span><span>3 / 3 test cases</span></div>
          </div>
        </figure>
      </main>

      <footer className="front-footer"><span>Nexus Code</span></footer>

      {completedContestCode && (
        <div className="front-dialog-backdrop">
          <section className="front-dialog" role="dialog" aria-modal="true" aria-labelledby="completed-title">
            <p className="front-kicker">{completedContestCode}</p>
            <h2 id="completed-title">Contest submitted</h2>
            <p>Your final score and submissions have been recorded.</p>
            <button className="front-button" autoFocus onClick={() => {
              setCompletedContestCode(null);
              router.replace('/');
            }}>Done</button>
          </section>
        </div>
      )}
    </div>
  );
}
