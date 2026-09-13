'use client';

import React, { useState, useEffect, Suspense } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import {
  Ticket,
  Calendar,
  MapPin,
  QrCode,
  Sparkles,
  ArrowRight,
  CheckCircle2,
  Loader2,
  InboxIcon,
} from 'lucide-react';

// We need Suspense for useSearchParams
function MyTicketsContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const orderIdParam = searchParams.get('orderId'); // For guest access after payment

  const [orders, setOrders] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [isGuest, setIsGuest] = useState(false);
  const [resendingOrderId, setResendingOrderId] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<string | null>(null);

  useEffect(() => {
    const loadTickets = async () => {
      setLoading(true);
      try {
        // Try authenticated user first
        const meRes = await fetch('/api/auth/me');
        const meData = meRes.ok ? await meRes.json() : null;

        if (meData?.user) {
          setOrders(meData.user.orders || []);
          setIsGuest(false);
        } else if (orderIdParam) {
          // Guest user — fetch order by ID from query param (set by return URL)
          const orderRes = await fetch(`/api/orders/by-id?orderId=${orderIdParam}`);
          if (orderRes.ok) {
            const orderData = await orderRes.json();
            if (orderData.order) {
              setOrders([orderData.order]);
              setIsGuest(true);
            }
          } else {
            // No order found, redirect to login
            router.push('/login?redirect=/my-tickets');
          }
        } else {
          router.push('/login?redirect=/my-tickets');
        }
      } catch {
        router.push('/login?redirect=/my-tickets');
      } finally {
        setLoading(false);
      }
    };

    loadTickets();
  }, [router, orderIdParam]);

  const handleResendEmail = async (orderId: string, email: string) => {
    setResendingOrderId(orderId);
    setFeedback(null);
    try {
      const res = await fetch('/api/notifications/email', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ orderId }),
      });
      const data = await res.json();
      if (res.ok) {
        setFeedback(`✓ Pass resent to ${email}`);
      } else {
        setFeedback(`✕ ${data.error || 'Failed to resend pass'}`);
      }
    } catch {
      setFeedback('✕ Network error while sending pass');
    } finally {
      setResendingOrderId(null);
      // Auto-clear feedback after 5 seconds
      setTimeout(() => setFeedback(null), 5000);
    }
  };

  if (loading) {
    return (
      <div style={{ background: '#07080C', color: '#FAF8F5', minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', flexDirection: 'column', gap: '16px' }}>
        <Loader2 size={32} color="var(--accent-primary)" style={{ animation: 'spin 1s linear infinite' }} />
        <div style={{ color: '#A39E96' }}>Loading your digital passes...</div>
      </div>
    );
  }

  // Flatten all tickets across orders with full event/order context
  const allTickets = orders.flatMap((o) =>
    (o.tickets || []).map((t: any) => ({
      ...t,
      event: o.event,
      orderId: o.id,
      orderNumber: o.orderNumber,
      orderDate: o.createdAt,
      customerEmail: o.customerEmail,
    }))
  );

  return (
    <div style={{ background: '#07080C', color: '#FAF8F5', minHeight: '100vh', paddingBottom: '100px' }}>
      <section style={{ padding: '60px 0 36px', borderBottom: '1px solid rgba(255, 255, 255, 0.08)', background: '#0B0D13' }}>
        <div className="editorial-container">
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '20px' }}>
            <div>
              <div style={{ display: 'inline-flex', alignItems: 'center', gap: '8px', marginBottom: '10px' }}>
                <span className="ta-badge ta-badge-orange">DIGITAL WALLET</span>
                <span style={{ fontSize: '0.84rem', color: '#A39E96' }}>Anti-Counterfeit HMAC Verified Passes</span>
              </div>
              <h1 style={{ fontSize: 'clamp(2rem, 4vw, 3rem)', fontWeight: 800, textTransform: 'uppercase', letterSpacing: '-0.03em', marginBottom: '10px' }}>
                MY PASSES &amp; <span style={{ color: 'var(--accent-primary)' }}>TICKETS</span>
              </h1>
              <p style={{ fontSize: '1rem', color: '#A39E96', maxWidth: '640px' }}>
                Present your unique QR pass at the entrance gate for instant verification.
                {isGuest && (
                  <span style={{ display: 'block', marginTop: '6px', color: '#fbbf24', fontSize: '0.9rem' }}>
                    💡 <Link href="/login" style={{ color: '#FF5500', textDecoration: 'underline' }}>Create an account</Link> to access your tickets anytime.
                  </span>
                )}
              </p>
            </div>

            <Link href="/events" className="ta-btn-primary">
              <Sparkles size={16} />
              <span>Browse Events</span>
            </Link>
          </div>
        </div>
      </section>

      {feedback && (
        <div className="editorial-container" style={{ paddingTop: '20px' }}>
          <div
            style={{
              padding: '12px 18px',
              borderRadius: '8px',
              fontSize: '0.88rem',
              background: feedback.startsWith('✓') ? 'rgba(29, 185, 84, 0.15)' : 'rgba(230, 57, 70, 0.15)',
              border: `1px solid ${feedback.startsWith('✓') ? '#1DB954' : '#E63946'}`,
              color: feedback.startsWith('✓') ? '#1DB954' : '#E63946',
            }}
          >
            {feedback}
          </div>
        </div>
      )}

      <section style={{ padding: '48px 0' }}>
        <div className="editorial-container">
          {allTickets.length === 0 ? (
            <div className="ta-empty-state" style={{ maxWidth: '600px', margin: '0 auto', textAlign: 'center' }}>
              <InboxIcon size={44} color="var(--accent-primary)" style={{ margin: '0 auto 16px' }} />
              <h3 style={{ marginBottom: '12px' }}>No tickets in your wallet yet</h3>
              <p style={{ color: '#A39E96', marginBottom: '24px' }}>
                You haven&apos;t booked any event tickets yet. Browse our live catalog to find events near you.
              </p>
              <Link href="/events" className="ta-btn-primary">
                Browse Upcoming Events
              </Link>
            </div>
          ) : (
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(340px, 1fr))', gap: '24px' }}>
              {allTickets.map((t) => {
                const eventDate = t.event?.startDate
                  ? new Date(t.event.startDate).toLocaleDateString('en-IN', {
                      weekday: 'short',
                      month: 'short',
                      day: 'numeric',
                    })
                  : 'Date TBD';
                const isUsed = t.status === 'USED';
                const isCancelled = t.status === 'CANCELLED' || t.status === 'REFUNDED';

                return (
                  <div
                    key={t.id}
                    className="ticket-pass-editorial"
                    style={{
                      padding: '24px',
                      display: 'flex',
                      flexDirection: 'column',
                      background: '#10121A',
                      border: `1px solid ${isUsed ? 'rgba(255,255,255,0.06)' : isCancelled ? 'rgba(239,68,68,0.2)' : 'rgba(255,255,255,0.1)'}`,
                      opacity: isUsed ? 0.7 : 1,
                    }}
                  >
                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '14px' }}>
                      <span className="ta-badge ta-badge-orange">TICKET ADDA PASS</span>
                      <span
                        className={`ta-badge ${
                          isCancelled ? 'ta-badge-red' : isUsed ? 'ta-badge-gray' : 'ta-badge-green'
                        }`}
                      >
                        {isCancelled ? 'CANCELLED' : isUsed ? 'USED' : <><CheckCircle2 size={11} /> VALID</>}
                      </span>
                    </div>

                    <h3 style={{ fontSize: '1.15rem', fontWeight: 800, color: '#FAF8F5', marginBottom: '6px' }}>
                      {t.event?.title || 'Event'}
                    </h3>

                    <div style={{ fontSize: '0.84rem', color: '#A39E96', display: 'flex', flexDirection: 'column', gap: '4px', marginBottom: '16px' }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                        <Calendar size={13} color="var(--accent-primary)" />
                        <span>{eventDate}</span>
                      </div>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                        <MapPin size={13} color="var(--accent-primary)" />
                        <span>{t.event?.venue?.name}, {t.event?.venue?.city || t.event?.city || ''}</span>
                      </div>
                    </div>

                    <div style={{ background: '#090A0E', padding: '12px 14px', borderRadius: '6px', marginBottom: '16px' }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.82rem', marginBottom: '4px' }}>
                        <span style={{ color: '#68645E' }}>Pass Type:</span>
                        <span style={{ fontWeight: 700, color: '#FAF8F5' }}>{t.ticketType?.name || '—'}</span>
                      </div>
                      <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.82rem', marginBottom: '4px' }}>
                        <span style={{ color: '#68645E' }}>Attendee:</span>
                        <span style={{ fontWeight: 600, color: '#FAF8F5' }}>{t.attendeeName}</span>
                      </div>
                      <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.82rem' }}>
                        <span style={{ color: '#68645E' }}>Code:</span>
                        <span style={{ fontFamily: 'monospace', color: 'var(--accent-primary)', fontWeight: 700, fontSize: '0.78rem' }}>
                          {t.ticketCode}
                        </span>
                      </div>
                      <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.82rem', marginTop: '4px' }}>
                        <span style={{ color: '#68645E' }}>Order:</span>
                        <span style={{ fontFamily: 'monospace', color: '#A39E96', fontSize: '0.78rem' }}>
                          {t.orderNumber}
                        </span>
                      </div>
                    </div>

                    <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', marginTop: 'auto' }}>
                      {!isCancelled && (
                        <Link
                          href={`/tickets/${t.ticketCode}`}
                          className="ta-btn-primary"
                          style={{ width: '100%', textAlign: 'center' }}
                        >
                          <QrCode size={16} />
                          <span>Open Gate QR Pass</span>
                          <ArrowRight size={14} />
                        </Link>
                      )}

                      {!isCancelled && t.customerEmail && (
                        <button
                          onClick={() => handleResendEmail(t.orderId, t.customerEmail)}
                          disabled={resendingOrderId === t.orderId}
                          style={{
                            background: 'transparent',
                            border: '1px solid rgba(255,255,255,0.1)',
                            color: '#A39E96',
                            padding: '9px 14px',
                            borderRadius: '8px',
                            cursor: resendingOrderId === t.orderId ? 'not-allowed' : 'pointer',
                            fontSize: '0.84rem',
                            width: '100%',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            gap: '6px',
                            transition: 'all 0.15s ease',
                          }}
                        >
                          <Ticket size={14} />
                          <span>{resendingOrderId === t.orderId ? 'Sending...' : 'Resend to Email'}</span>
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </section>
    </div>
  );
}

export default function MyTicketsPage() {
  return (
    <Suspense
      fallback={
        <div style={{ background: '#07080C', minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
          <Loader2 size={32} color="var(--accent-primary)" style={{ animation: 'spin 1s linear infinite' }} />
        </div>
      }
    >
      <MyTicketsContent />
    </Suspense>
  );
}
