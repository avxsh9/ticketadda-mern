'use client';

import React, { Suspense } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { ShieldAlert, ArrowLeft, LogIn, Mail } from 'lucide-react';

function ForbiddenContent() {
  const searchParams = useSearchParams();
  const reason = searchParams.get('reason');

  const reasonMessages: Record<string, string> = {
    admin_access_required: 'The Admin Console is restricted to authorized platform administrators.',
    scanner_access_required: 'The Gate Check-In scanner is restricted to verified gate staff, organizers, and security managers.',
    organizer_access_required: 'The Organizer Hub is restricted to registered event partner organizations.',
  };

  const message = (reason && reasonMessages[reason]) || 'You do not have the required permissions to view this protected page.';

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
          maxWidth: '540px',
          width: '100%',
          textAlign: 'center',
          padding: '48px 36px',
          background: 'var(--bg-surface, #FFFFFF)',
          border: '1px solid var(--border-subtle, #E5E7EB)',
          borderRadius: '16px',
          boxShadow: '0 8px 30px rgba(0, 0, 0, 0.06)',
        }}
      >
        <div
          style={{
            width: '64px',
            height: '64px',
            borderRadius: '50%',
            background: 'rgba(239, 68, 68, 0.1)',
            border: '1px solid rgba(239, 68, 68, 0.25)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            margin: '0 auto 20px',
          }}
        >
          <ShieldAlert size={32} color="#EF4444" />
        </div>

        <span className="ta-badge ta-badge-red" style={{ marginBottom: '14px' }}>
          403 FORBIDDEN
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
          ACCESS RESTRICTED
        </h1>

        <p
          style={{
            fontSize: '0.94rem',
            color: 'var(--text-secondary, #4B5563)',
            lineHeight: 1.6,
            marginBottom: '32px',
          }}
        >
          {message} If you believe you should have access, please sign in with your elevated staff or administrator account.
        </p>

        <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
          <Link href="/login" className="ta-btn-primary" style={{ width: '100%', justifyContent: 'center' }}>
            <LogIn size={16} />
            <span>Sign In with Another Account</span>
          </Link>

          <Link href="/" className="ta-btn-secondary" style={{ width: '100%', justifyContent: 'center' }}>
            <ArrowLeft size={16} />
            <span>Back to Homepage</span>
          </Link>
        </div>

        <div
          style={{
            marginTop: '28px',
            paddingTop: '20px',
            borderTop: '1px solid var(--border-subtle, #E5E7EB)',
            fontSize: '0.82rem',
            color: 'var(--text-muted, #9CA3AF)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            gap: '6px',
          }}
        >
          <Mail size={13} />
          <span>Need help? Contact concierge: contact@ticketadda.in</span>
        </div>
      </div>
    </div>
  );
}

export default function ForbiddenPage() {
  return (
    <Suspense fallback={<div style={{ background: 'var(--bg-canvas, #FAFAF8)', color: 'var(--text-primary, #111827)', minHeight: '80vh', textAlign: 'center', padding: '60px' }}>Loading...</div>}>
      <ForbiddenContent />
    </Suspense>
  );
}

