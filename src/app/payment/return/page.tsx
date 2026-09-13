'use client';

import React, { useEffect, useState, Suspense } from 'react';
import { useSearchParams, useRouter } from 'next/navigation';
import Link from 'next/link';
import {
  CheckCircle2,
  XCircle,
  Clock,
  Loader2,
  Ticket,
  RefreshCw,
  ShieldCheck,
  ArrowRight,
} from 'lucide-react';

function PaymentReturnContent() {
  const searchParams = useSearchParams();
  const router = useRouter();

  const statusParam = searchParams.get('status'); // success | failed | pending | error | null
  const orderId = searchParams.get('orderId');
  const orderNumber = searchParams.get('orderNumber');
  const reason = searchParams.get('reason');

  const [resolvedStatus, setResolvedStatus] = useState<string | null>(statusParam);
  const [pollCount, setPollCount] = useState(0);
  const [isPolling, setIsPolling] = useState(false);
  const [isVerifying, setIsVerifying] = useState(false); // True when no status param — self-verifying

  // ─────────────────────────────────────────────────────────────────────────────
  // Case 1: No status param — Cashfree sent us directly to /payment/return
  // without going through /api/checkout/cashfree/return first.
  // This happens if returnUrl was misconfigured OR Cashfree bypassed the route.
  // Self-heal: poll our backend to verify the order.
  // ─────────────────────────────────────────────────────────────────────────────
  useEffect(() => {
    if (statusParam || !orderId) return;

    let cancelled = false;
    setIsVerifying(true);

    const verify = async () => {
      // Try up to 5 times with 2-second intervals
      for (let i = 0; i < 5; i++) {
        if (cancelled) return;
        try {
          const res = await fetch(`/api/checkout/cashfree/poll?orderId=${orderId}`);
          if (res.ok) {
            const data = await res.json();
            if (!cancelled) {
              if (data.status === 'PAID') {
                setResolvedStatus('success');
                setIsVerifying(false);
                return;
              } else if (data.status === 'FAILED' || data.status === 'EXPIRED') {
                setResolvedStatus('failed');
                setIsVerifying(false);
                return;
              }
            }
          }
        } catch (_) {
          // Keep retrying
        }
        if (i < 4) await new Promise((r) => setTimeout(r, 2000));
      }
      // After 5 tries, set pending
      if (!cancelled) {
        setResolvedStatus('pending');
        setIsVerifying(false);
        setIsPolling(true);
      }
    };

    verify();
    return () => { cancelled = true; };
  }, [statusParam, orderId]);

  // ─────────────────────────────────────────────────────────────────────────────
  // Case 2: status=pending — keep polling until confirmed or timed out
  // ─────────────────────────────────────────────────────────────────────────────
  useEffect(() => {
    if (resolvedStatus !== 'pending' || !orderId) return;
    if (pollCount >= 12) {
      setIsPolling(false);
      return;
    }

    setIsPolling(true);
    const timer = setTimeout(async () => {
      try {
        const res = await fetch(`/api/checkout/cashfree/poll?orderId=${orderId}`);
        if (res.ok) {
          const data = await res.json();
          if (data.status === 'PAID') {
            setResolvedStatus('success');
            setIsPolling(false);
          } else if (data.status === 'FAILED' || data.status === 'EXPIRED') {
            setResolvedStatus('failed');
            setIsPolling(false);
          } else {
            setPollCount((prev) => prev + 1);
          }
        } else {
          setPollCount((prev) => prev + 1);
        }
      } catch {
        setPollCount((prev) => prev + 1);
      }
    }, 3000);

    return () => clearTimeout(timer);
  }, [resolvedStatus, orderId, pollCount]);

  // ─────────────────────────────────────────────────────────────────────────────
  // Auto-redirect to My Tickets on success — include orderId for guest users
  // ─────────────────────────────────────────────────────────────────────────────
  useEffect(() => {
    if (resolvedStatus === 'success') {
      const myTicketsUrl = orderId
        ? `/my-tickets?orderId=${orderId}`
        : '/my-tickets';

      const timer = setTimeout(() => {
        router.push(myTicketsUrl);
      }, 4500);
      return () => clearTimeout(timer);
    }
  }, [resolvedStatus, router, orderId]);

  // ─────────────────────────────────────────────────────────────────────────────
  // While self-verifying (no status param), show loading
  // ─────────────────────────────────────────────────────────────────────────────
  if (isVerifying || resolvedStatus === null) {
    return (
      <div
        style={{
          minHeight: '100vh',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          padding: '24px',
          background: 'var(--bg-primary, #07080C)',
        }}
      >
        <div style={{ textAlign: 'center' }}>
          <div
            style={{
              width: '72px',
              height: '72px',
              border: '3px solid rgba(255, 107, 0, 0.15)',
              borderTop: '3px solid var(--accent-primary, #FF5500)',
              borderRadius: '50%',
              animation: 'spin 0.9s linear infinite',
              margin: '0 auto 24px',
            }}
          />
          <h2 style={{ color: 'var(--text-primary, #FAF8F5)', fontSize: '1.3rem', fontWeight: 700, marginBottom: '10px' }}>
            Verifying your payment...
          </h2>
          <p style={{ color: 'var(--text-muted, #68645E)', fontSize: '0.9rem' }}>
            Please keep this tab open. Do not press back.
          </p>
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: '6px',
              marginTop: '20px',
              fontSize: '0.8rem',
              color: '#22c55e',
            }}
          >
            <ShieldCheck size={14} />
            <span>Secured by Cashfree Payments</span>
          </div>
        </div>
      </div>
    );
  }

  const myTicketsUrl = orderId ? `/my-tickets?orderId=${orderId}` : '/my-tickets';

  return (
    <div
      style={{
        minHeight: '100vh',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: '24px',
        background: 'var(--bg-primary, #07080C)',
      }}
    >
      <div
        style={{
          maxWidth: '520px',
          width: '100%',
          background: 'var(--bg-card, #0E1017)',
          border: '1px solid var(--border-subtle, rgba(255,255,255,0.08))',
          borderRadius: '24px',
          padding: '56px 40px',
          textAlign: 'center',
        }}
      >
        {/* ================================================================ */}
        {/* SUCCESS                                                          */}
        {/* ================================================================ */}
        {resolvedStatus === 'success' && (
          <>
            <div
              style={{
                width: '80px',
                height: '80px',
                borderRadius: '50%',
                background: 'rgba(34, 197, 94, 0.15)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                margin: '0 auto 24px',
                boxShadow: '0 0 40px rgba(34,197,94,0.15)',
              }}
            >
              <CheckCircle2 size={44} color="#22c55e" />
            </div>
            <h1
              style={{
                fontSize: '2rem',
                fontWeight: 800,
                marginBottom: '12px',
                color: 'var(--text-primary, #FAF8F5)',
              }}
            >
              Booking Confirmed! 🎉
            </h1>
            <p style={{ color: 'var(--text-secondary, #A39E96)', marginBottom: '8px', fontSize: '1rem', lineHeight: 1.6 }}>
              Your payment was successful. Tickets have been issued and emailed to you.
            </p>
            {orderNumber && (
              <div
                style={{
                  background: 'rgba(255,107,0,0.08)',
                  border: '1px solid rgba(255,107,0,0.2)',
                  borderRadius: '12px',
                  padding: '12px 20px',
                  display: 'inline-block',
                  margin: '16px 0 28px',
                }}
              >
                <div style={{ color: 'var(--text-muted, #68645E)', fontSize: '0.78rem', textTransform: 'uppercase', letterSpacing: '0.06em', marginBottom: '2px' }}>
                  Order Number
                </div>
                <div
                  style={{
                    fontSize: '1.15rem',
                    fontWeight: 700,
                    color: 'var(--accent-primary, #FF5500)',
                    fontFamily: 'monospace',
                    letterSpacing: '0.05em',
                  }}
                >
                  {orderNumber}
                </div>
              </div>
            )}
            <p style={{ color: 'var(--text-muted, #68645E)', fontSize: '0.85rem', marginBottom: '28px' }}>
              Redirecting you to your tickets shortly...
            </p>
            <div style={{ display: 'flex', gap: '12px', justifyContent: 'center', flexWrap: 'wrap' }}>
              <Link
                href={myTicketsUrl}
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '8px',
                  background: 'var(--accent-primary, #FF5500)',
                  color: 'white',
                  padding: '12px 28px',
                  borderRadius: '12px',
                  fontWeight: 700,
                  fontSize: '0.95rem',
                  textDecoration: 'none',
                }}
              >
                <Ticket size={18} />
                View My Tickets
                <ArrowRight size={16} />
              </Link>
              <Link
                href="/events"
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '8px',
                  background: 'rgba(255,255,255,0.05)',
                  color: 'var(--text-secondary, #A39E96)',
                  padding: '12px 24px',
                  borderRadius: '12px',
                  fontWeight: 600,
                  fontSize: '0.95rem',
                  textDecoration: 'none',
                  border: '1px solid rgba(255,255,255,0.08)',
                }}
              >
                Browse More Events
              </Link>
            </div>
          </>
        )}

        {/* ================================================================ */}
        {/* PENDING / POLLING                                                */}
        {/* ================================================================ */}
        {resolvedStatus === 'pending' && (
          <>
            <div
              style={{
                width: '80px',
                height: '80px',
                borderRadius: '50%',
                background: 'rgba(251, 191, 36, 0.15)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                margin: '0 auto 24px',
              }}
            >
              {isPolling ? (
                <Loader2 size={44} color="#fbbf24" style={{ animation: 'spin 1s linear infinite' }} />
              ) : (
                <Clock size={44} color="#fbbf24" />
              )}
            </div>
            <h1
              style={{
                fontSize: '1.8rem',
                fontWeight: 700,
                marginBottom: '12px',
                color: 'var(--text-primary, #FAF8F5)',
              }}
            >
              {isPolling ? 'Confirming Payment...' : 'Payment Pending'}
            </h1>
            <p style={{ color: 'var(--text-secondary, #A39E96)', marginBottom: '24px', lineHeight: 1.7 }}>
              {isPolling
                ? 'Waiting for your bank to confirm the payment. Please do not close this tab.'
                : 'Payment confirmation is taking longer than expected. Check My Tickets or your email in a few minutes.'}
            </p>
            {orderNumber && (
              <div
                style={{
                  fontFamily: 'monospace',
                  fontSize: '1rem',
                  color: 'var(--accent-primary, #FF5500)',
                  marginBottom: '24px',
                  background: 'rgba(255,107,0,0.08)',
                  border: '1px solid rgba(255,107,0,0.15)',
                  padding: '10px 20px',
                  borderRadius: '8px',
                  display: 'inline-block',
                }}
              >
                {orderNumber}
              </div>
            )}
            <div style={{ display: 'flex', gap: '12px', justifyContent: 'center', flexWrap: 'wrap' }}>
              <Link
                href={myTicketsUrl}
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '8px',
                  background: 'var(--accent-primary, #FF5500)',
                  color: 'white',
                  padding: '12px 24px',
                  borderRadius: '12px',
                  fontWeight: 600,
                  fontSize: '0.95rem',
                  textDecoration: 'none',
                }}
              >
                <Ticket size={18} />
                Check My Tickets
              </Link>
            </div>
          </>
        )}

        {/* ================================================================ */}
        {/* FAILED                                                           */}
        {/* ================================================================ */}
        {resolvedStatus === 'failed' && (
          <>
            <div
              style={{
                width: '80px',
                height: '80px',
                borderRadius: '50%',
                background: 'rgba(239, 68, 68, 0.15)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                margin: '0 auto 24px',
              }}
            >
              <XCircle size={44} color="#ef4444" />
            </div>
            <h1
              style={{
                fontSize: '2rem',
                fontWeight: 700,
                marginBottom: '12px',
                color: 'var(--text-primary, #FAF8F5)',
              }}
            >
              Payment Failed
            </h1>
            <p style={{ color: 'var(--text-secondary, #A39E96)', marginBottom: '24px', lineHeight: 1.7 }}>
              Your payment could not be processed. <strong>No amount has been charged.</strong>
              <br />
              Your reserved seats have been released back to the pool.
            </p>
            <div style={{ display: 'flex', gap: '12px', justifyContent: 'center', flexWrap: 'wrap' }}>
              <button
                onClick={() => window.history.back()}
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '8px',
                  background: 'var(--accent-primary, #FF5500)',
                  color: 'white',
                  padding: '12px 24px',
                  borderRadius: '12px',
                  fontWeight: 600,
                  fontSize: '0.95rem',
                  border: 'none',
                  cursor: 'pointer',
                }}
              >
                <RefreshCw size={18} />
                Try Again
              </button>
              <Link
                href="/events"
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '8px',
                  background: 'rgba(255,255,255,0.05)',
                  color: 'var(--text-secondary, #A39E96)',
                  padding: '12px 24px',
                  borderRadius: '12px',
                  fontWeight: 600,
                  fontSize: '0.95rem',
                  textDecoration: 'none',
                  border: '1px solid rgba(255,255,255,0.08)',
                }}
              >
                Browse Events
              </Link>
            </div>
          </>
        )}

        {/* ================================================================ */}
        {/* ERROR                                                            */}
        {/* ================================================================ */}
        {resolvedStatus === 'error' && (
          <>
            <div
              style={{
                width: '80px',
                height: '80px',
                borderRadius: '50%',
                background: 'rgba(239, 68, 68, 0.1)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                margin: '0 auto 24px',
              }}
            >
              <XCircle size={44} color="#ef4444" />
            </div>
            <h1
              style={{
                fontSize: '1.8rem',
                fontWeight: 700,
                marginBottom: '12px',
                color: 'var(--text-primary, #FAF8F5)',
              }}
            >
              Something Went Wrong
            </h1>
            <p style={{ color: 'var(--text-secondary, #A39E96)', marginBottom: '8px', lineHeight: 1.7 }}>
              We encountered an issue processing your order.
              {reason && (
                <span style={{ display: 'block', fontSize: '0.82rem', marginTop: '8px', color: 'var(--text-muted, #68645E)' }}>
                  Reason: {reason.replace(/_/g, ' ')}
                </span>
              )}
            </p>
            <p style={{ color: 'var(--text-muted, #68645E)', fontSize: '0.88rem', marginBottom: '28px' }}>
              If you were charged, contact us at{' '}
              <a href="mailto:support@ticketadda.in" style={{ color: 'var(--accent-primary, #FF5500)' }}>
                support@ticketadda.in
              </a>
            </p>
            <div style={{ display: 'flex', gap: '12px', justifyContent: 'center', flexWrap: 'wrap' }}>
              <Link
                href={myTicketsUrl}
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '8px',
                  background: 'var(--accent-primary, #FF5500)',
                  color: 'white',
                  padding: '12px 24px',
                  borderRadius: '12px',
                  fontWeight: 600,
                  fontSize: '0.95rem',
                  textDecoration: 'none',
                }}
              >
                <Ticket size={18} />
                Check My Tickets
              </Link>
              <Link
                href="/"
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '8px',
                  background: 'rgba(255,255,255,0.05)',
                  color: 'var(--text-secondary, #A39E96)',
                  padding: '12px 24px',
                  borderRadius: '12px',
                  fontWeight: 600,
                  fontSize: '0.95rem',
                  textDecoration: 'none',
                  border: '1px solid rgba(255,255,255,0.08)',
                }}
              >
                Home
              </Link>
            </div>
          </>
        )}
      </div>
    </div>
  );
}

export default function PaymentReturnPage() {
  return (
    <Suspense
      fallback={
        <div
          style={{
            minHeight: '100vh',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            background: '#07080C',
          }}
        >
          <Loader2 size={32} color="#FF5500" style={{ animation: 'spin 1s linear infinite' }} />
        </div>
      }
    >
      <PaymentReturnContent />
    </Suspense>
  );
}
