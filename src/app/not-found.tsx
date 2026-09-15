import React from 'react';
import Link from 'next/link';
import { Compass, ArrowLeft, Search } from 'lucide-react';

export default function NotFound() {
  return (
    <div
      style={{
        background: 'var(--bg-canvas, #FAFAF8)',
        color: 'var(--text-primary, #111827)',
        minHeight: '85vh',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: '40px 20px',
      }}
    >
      <div
        className="ta-card"
        style={{
          maxWidth: '520px',
          width: '100%',
          textAlign: 'center',
          padding: '48px 36px',
          background: 'var(--bg-surface, #FFFFFF)',
          border: '1px solid var(--border-subtle, #E5E7EB)',
          borderRadius: '16px',
          boxShadow: '0 4px 20px rgba(0, 0, 0, 0.05)',
        }}
      >
        <div
          style={{
            width: '64px',
            height: '64px',
            borderRadius: '50%',
            background: 'rgba(255, 85, 0, 0.1)',
            border: '1px solid rgba(255, 85, 0, 0.25)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            margin: '0 auto 20px',
          }}
        >
          <Compass size={32} color="var(--accent-primary, #FF5500)" />
        </div>

        <span className="ta-badge ta-badge-orange" style={{ marginBottom: '14px' }}>
          404 NOT FOUND
        </span>

        <h1
          style={{
            fontSize: '1.8rem',
            fontWeight: 800,
            letterSpacing: '-0.02em',
            marginBottom: '12px',
            color: 'var(--text-primary, #111827)',
          }}
        >
          PAGE NOT FOUND
        </h1>

        <p
          style={{
            fontSize: '0.94rem',
            color: 'var(--text-secondary, #4B5563)',
            lineHeight: 1.6,
            marginBottom: '32px',
          }}
        >
          The page or experience you are looking for does not exist, has moved, or the event has concluded.
        </p>

        <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
          <Link href="/events" className="ta-btn-primary" style={{ width: '100%', justifyContent: 'center' }}>
            <Search size={16} />
            <span>Explore Live Events</span>
          </Link>

          <Link href="/" className="ta-btn-secondary" style={{ width: '100%', justifyContent: 'center' }}>
            <ArrowLeft size={16} />
            <span>Return to Homepage</span>
          </Link>
        </div>
      </div>
    </div>
  );
}

