"use client";
import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';

export default function CreateContestPage() {
  const router = useRouter();

  const [code, setCode] = useState('');
  const [name, setName] = useState('');
  const [durationHours, setDurationHours] = useState('2.0');
  const [startTime, setStartTime] = useState('');
  const [endTime, setEndTime] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!code.trim() || !name.trim()) {
      setError('Please provide both a contest code and contest name.');
      return;
    }

    setLoading(true);
    setError('');

    try {
      const res = await fetch('/api/organiser/contests', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          code: code.trim(),
          name: name.trim(),
          durationHours: parseFloat(durationHours) || 2,
          startTime: startTime ? new Date(startTime).toISOString() : undefined,
          endTime: endTime ? new Date(endTime).toISOString() : undefined
        })
      });

      const data = await res.json();
      if (!res.ok) {
        setError(data.error || 'Failed to create contest');
        setLoading(false);
        return;
      }

      // Success! Redirect to contest manage page
      router.push(`/organiser/${data.code}/manage`);
    } catch (err: any) {
      setError(err.message || 'Error connecting to server');
      setLoading(false);
    }
  };

  return (
    <div style={{ minHeight: '100vh', background: '#0f111a', color: '#f8f9fa', padding: '3rem 1.5rem', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
      <div className="glass-panel" style={{ width: '100%', maxWidth: '540px', padding: '2rem' }}>
        
        <div style={{ marginBottom: '1.75rem' }}>
          <Link href="/organiser" style={{ color: 'var(--accent-primary)', fontSize: '0.85rem', textDecoration: 'none', display: 'inline-block', marginBottom: '0.75rem' }}>
            ← Back to Dashboard
          </Link>
          <h1 style={{ fontSize: '1.5rem', fontWeight: 700, margin: 0 }}>Create New Contest</h1>
          <p style={{ color: '#a0a5b8', fontSize: '0.875rem', marginTop: '4px' }}>
            Set up a contest instance for your competitive programming event.
          </p>
        </div>

        {error && (
          <div style={{ padding: '0.75rem 1rem', background: 'rgba(239, 68, 68, 0.15)', border: '1px solid rgba(239, 68, 68, 0.3)', color: '#fca5a5', borderRadius: '8px', marginBottom: '1.25rem', fontSize: '0.875rem' }}>
            ⚠️ {error}
          </div>
        )}

        <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
          <div>
            <label style={{ fontSize: '0.8rem', color: '#a0a5b8', fontWeight: 600, display: 'block', marginBottom: '0.35rem' }}>
              Contest Code (Unique ID)
            </label>
            <input
              type="text"
              placeholder="e.g. SW2026B"
              value={code}
              onChange={(e) => setCode(e.target.value.toUpperCase())}
              className="input-field mono"
              style={{ textTransform: 'uppercase' }}
              required
            />
            <span style={{ fontSize: '0.75rem', color: '#777', marginTop: '4px', display: 'block' }}>
              Participants will access the workspace at /contest/YOUR_CODE/workspace
            </span>
          </div>

          <div>
            <label style={{ fontSize: '0.8rem', color: '#a0a5b8', fontWeight: 600, display: 'block', marginBottom: '0.35rem' }}>
              Contest Title / Event Name
            </label>
            <input
              type="text"
              placeholder="e.g. Software Wing Round 2 Selection"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="input-field"
              required
            />
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
            <div>
              <label style={{ fontSize: '0.8rem', color: '#a0a5b8', fontWeight: 600, display: 'block', marginBottom: '0.35rem' }}>
                Start Date & Time (Optional)
              </label>
              <input
                type="datetime-local"
                value={startTime}
                onChange={(e) => setStartTime(e.target.value)}
                className="input-field"
                style={{ fontSize: '0.85rem' }}
              />
            </div>
            <div>
              <label style={{ fontSize: '0.8rem', color: '#a0a5b8', fontWeight: 600, display: 'block', marginBottom: '0.35rem' }}>
                End Date & Time (Optional)
              </label>
              <input
                type="datetime-local"
                value={endTime}
                onChange={(e) => setEndTime(e.target.value)}
                className="input-field"
                style={{ fontSize: '0.85rem' }}
              />
            </div>
          </div>

          <div>
            <label style={{ fontSize: '0.8rem', color: '#a0a5b8', fontWeight: 600, display: 'block', marginBottom: '0.35rem' }}>
              Duration (Hours - used if End Time is unset)
            </label>
            <input
              type="number"
              step="0.5"
              min="0.5"
              max="24"
              value={durationHours}
              onChange={(e) => setDurationHours(e.target.value)}
              className="input-field mono"
              required
            />
          </div>

          <div style={{ display: 'flex', gap: '1rem', marginTop: '0.5rem' }}>
            <Link href="/organiser" className="btn-secondary" style={{ flex: 1, textAlign: 'center', textDecoration: 'none' }}>
              Cancel
            </Link>
            <button type="submit" className="btn-primary" style={{ flex: 1 }} disabled={loading}>
              {loading ? 'Creating...' : '🚀 Create Contest'}
            </button>
          </div>
        </form>

      </div>
    </div>
  );
}
