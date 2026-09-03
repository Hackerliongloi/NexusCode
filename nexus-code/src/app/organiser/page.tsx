"use client";
import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { NexusLogo } from '@/components/NexusLogo';

export default function OrganiserDashboardPage() {
  const [contests, setContests] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchContests = () => {
    fetch('/api/organiser/contests')
      .then(res => res.json())
      .then(data => {
        if (Array.isArray(data)) setContests(data);
        setLoading(false);
      });
  };

  useEffect(() => {
    fetchContests();
  }, []);

  const handleDeleteContest = async (code: string) => {
    if (!confirm(`Are you sure you want to delete contest ${code}? All problems and submissions will be deleted.`)) return;
    
    try {
      const res = await fetch(`/api/organiser/contest/${code}`, { method: 'DELETE' });
      if (res.ok) {
        fetchContests();
      } else {
        const data = await res.json();
        alert(data.error || 'Failed to delete contest');
      }
    } catch (e: any) {
      alert(e.message || 'Failed to delete contest');
    }
  };

  const totalProblems = contests.reduce((acc, c) => acc + (c._count?.problems || 0), 0);
  const totalSubmissions = contests.reduce((acc, c) => acc + (c._count?.submissions || 0), 0);

  return (
    <div style={{ minHeight: '100vh', background: '#0f111a', color: '#f8f9fa', padding: '2.5rem 1.5rem' }}>
      <div style={{ maxWidth: '1100px', margin: '0 auto' }}>
        
        {/* HEADER */}
        <header style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '2.5rem' }}>
          <div>
            <div style={{ marginBottom: '0.5rem' }}>
              <NexusLogo size={36} fontSize="1.35rem" />
            </div>
            <h1 style={{ fontSize: '1.5rem', fontWeight: 700, margin: 0 }}>
              <span className="gradient-text">Organiser Control Portal</span>
            </h1>
            <p style={{ color: '#a0a5b8', margin: '4px 0 0 0', fontSize: '0.925rem' }}>
              Manage competitive programming contests, problem statements, and test cases.
            </p>
          </div>

          <div style={{ display: 'flex', gap: '1rem' }}>
            <Link 
              href="/organiser/create" 
              className="btn-primary"
              style={{ textDecoration: 'none', padding: '10px 18px', fontSize: '0.9rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}
            >
              ➕ Create Contest
            </Link>
          </div>
        </header>

        {/* STATS OVERVIEW CARDS */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '1.25rem', marginBottom: '2.5rem' }}>
          <div className="glass-panel" style={{ padding: '1.25rem' }}>
            <div style={{ fontSize: '0.8rem', color: '#a0a5b8', textTransform: 'uppercase', letterSpacing: '0.5px' }}>Total Contests</div>
            <div style={{ fontSize: '2rem', fontWeight: 700, marginTop: '0.35rem', color: 'var(--accent-primary)' }}>{contests.length}</div>
          </div>
          <div className="glass-panel" style={{ padding: '1.25rem' }}>
            <div style={{ fontSize: '0.8rem', color: '#a0a5b8', textTransform: 'uppercase', letterSpacing: '0.5px' }}>Total Problems</div>
            <div style={{ fontSize: '2rem', fontWeight: 700, marginTop: '0.35rem', color: '#38bdf8' }}>{totalProblems}</div>
          </div>
          <div className="glass-panel" style={{ padding: '1.25rem' }}>
            <div style={{ fontSize: '0.8rem', color: '#a0a5b8', textTransform: 'uppercase', letterSpacing: '0.5px' }}>Total Submissions</div>
            <div style={{ fontSize: '2rem', fontWeight: 700, marginTop: '0.35rem', color: 'var(--success)' }}>{totalSubmissions}</div>
          </div>
        </div>

        {/* CONTEST LIST SECTION */}
        <div>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.25rem' }}>
            <h2 style={{ fontSize: '1.25rem', fontWeight: 600, margin: 0 }}>Hosted Contests</h2>
          </div>

          {loading ? (
            <div className="glass-panel flex-center" style={{ padding: '3rem', color: '#aaa' }}>Loading contests...</div>
          ) : contests.length === 0 ? (
            <div className="glass-panel" style={{ padding: '3rem', textAlign: 'center', color: '#aaa' }}>
              <div style={{ fontSize: '2.5rem', marginBottom: '0.5rem' }}>🏆</div>
              <div style={{ fontSize: '1.1rem', fontWeight: 600, color: '#fff', marginBottom: '0.35rem' }}>No Contests Created Yet</div>
              <p style={{ fontSize: '0.875rem', marginBottom: '1.25rem' }}>Click below to create your first competitive programming contest.</p>
              <Link href="/organiser/create" className="btn-primary" style={{ display: 'inline-block', textDecoration: 'none' }}>
                Create New Contest
              </Link>
            </div>
          ) : (
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(320px, 1fr))', gap: '1.25rem' }}>
              {contests.map((c) => (
                <div key={c.id} className="glass-panel" style={{ padding: '1.5rem', display: 'flex', flexDirection: 'column', justifyContent: 'space-between' }}>
                  <div>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '0.75rem' }}>
                      <span className="mono" style={{ background: 'rgba(99, 102, 241, 0.15)', color: 'var(--accent-primary)', padding: '3px 10px', borderRadius: '6px', fontSize: '0.8rem', border: '1px solid rgba(99, 102, 241, 0.3)', fontWeight: 600 }}>
                        {c.code}
                      </span>
                      <span style={{ fontSize: '0.75rem', color: new Date(c.endTime) > new Date() ? 'var(--success)' : '#888', background: 'rgba(255,255,255,0.05)', padding: '2px 8px', borderRadius: '4px' }}>
                        {new Date(c.endTime) > new Date() ? '● Live' : 'Ended'}
                      </span>
                    </div>

                    <h3 style={{ fontSize: '1.15rem', margin: '0 0 0.5rem 0', color: '#fff' }}>{c.name}</h3>

                    <div style={{ display: 'flex', gap: '1rem', color: '#a0a5b8', fontSize: '0.825rem', marginBottom: '1.25rem' }} className="mono">
                      <span>{c._count?.problems || 0} Problems</span>
                      <span>{c._count?.submissions || 0} Submissions</span>
                    </div>
                  </div>

                  <div style={{ display: 'flex', gap: '0.75rem', borderTop: '1px solid var(--border-color)', paddingTop: '1rem' }}>
                    <Link
                      href={`/organiser/${c.code}/manage`}
                      className="btn-primary"
                      style={{ flex: 1, textDecoration: 'none', textAlign: 'center', padding: '8px 12px', fontSize: '0.825rem' }}
                    >
                      ⚙️ Manage Contest
                    </Link>
                    <Link
                      href={`/contest/${c.code}/workspace`}
                      className="btn-secondary"
                      style={{ textDecoration: 'none', padding: '8px 12px', fontSize: '0.825rem' }}
                      target="_blank"
                    >
                      👁 View
                    </Link>
                    <button
                      onClick={() => handleDeleteContest(c.code)}
                      style={{ background: 'rgba(239, 68, 68, 0.1)', color: 'var(--danger)', border: '1px solid rgba(239, 68, 68, 0.3)', padding: '8px 12px', borderRadius: '8px', cursor: 'pointer', fontSize: '0.825rem' }}
                      title="Delete Contest"
                    >
                      🗑
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

      </div>
    </div>
  );
}
