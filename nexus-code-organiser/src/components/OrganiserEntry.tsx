"use client";

import { ArrowRight } from "lucide-react";
import Link from "next/link";
import { signIn, signOut, useSession } from "next-auth/react";
import { NexusLogo } from "./NexusLogo";

const previewRows = [
  { name: "M. Rao", scores: [100, 100, 60], total: 260 },
  { name: "A. Kumar", scores: [100, 70, 50], total: 220 },
  { name: "D. Mehta", scores: [100, 40, 0], total: 140 },
];

export function OrganiserEntry({ login = false }: { login?: boolean }) {
  const { data: session, status } = useSession();

  return (
    <div className="organiser-entry">
      <header className="entry-bar">
        <Link href="/"><NexusLogo size="sm" showSubtitle={false} /></Link>
        <span>Organiser portal</span>
      </header>
      <main className="entry-content">
        <section>
          <p className="entry-kicker">Contest management</p>
          <h1>{login ? "Organiser sign-in." : <>Run your next<br /> coding contest<span>.</span></>}</h1>
          <p className="entry-description">Set the problems, schedule the round, and follow submissions from the first run to the final standings.</p>
          <div className="entry-auth">
            {status === "loading" ? (
              <p role="status">Checking your session…</p>
            ) : session ? (
              <>
                <p>Signed in as {session.user?.name || session.user?.email}</p>
                <Link className="entry-cta" href="/">Open dashboard <ArrowRight aria-hidden="true" size={17} /></Link>
                <button className="entry-sign-out" onClick={() => signOut()}>Sign out</button>
              </>
            ) : (
              <>
                <p>Sign in with your Google account to manage your contests.</p>
                <button className="entry-cta" onClick={() => signIn("google", { callbackUrl: "/" })}>
                  Continue with Google <ArrowRight aria-hidden="true" size={17} />
                </button>
              </>
            )}
          </div>
        </section>

        <figure className="entry-preview">
          <figcaption><span>Live leaderboard</span><span>Preview</span></figcaption>
          <div className="entry-scoreboard">
            <div className="entry-scoreboard-title"><span>Summer qualifiers</span><span>01:24:08</span></div>
            <table aria-label="Example leaderboard">
              <thead><tr><th scope="col">Rank</th><th scope="col">Participant</th><th scope="col">A</th><th scope="col">B</th><th scope="col">C</th><th scope="col">Total</th></tr></thead>
              <tbody>
                {previewRows.map((row, index) => (
                  <tr key={row.name}>
                    <td>{index + 1}</td><th scope="row">{row.name}</th>
                    {row.scores.map((score, position) => (
                      <td className="entry-task-score" data-score={score === 100 ? "full" : score ? "partial" : "none"} key={position}>{score || "–"}</td>
                    ))}
                    <td>{row.total}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </figure>
      </main>
      <footer className="entry-footer"><span>Nexus Code</span></footer>
    </div>
  );
}
