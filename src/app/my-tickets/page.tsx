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
  Search,
  Download,
  Share2,
  Mail,
  ShieldCheck,
  Clock,
  ChevronRight,
  HelpCircle,
  ExternalLink,
  X,
} from 'lucide-react';

function MyTicketsContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const orderIdParam = searchParams.get('orderId');

  const [orders, setOrders] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [currentUser, setCurrentUser] = useState<any | null>(null);
  const [isGuest, setIsGuest] = useState(false);
  const [resendingOrderId, setResendingOrderId] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<string | null>(null);

  // Search / Lookup state
  const [searchQuery, setSearchQuery] = useState('');
  const [searchLoading, setSearchLoading] = useState(false);
  const [searchError, setSearchError] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<'UPCOMING' | 'PAST' | 'ALL'>('UPCOMING');

  // QR Modal state
  const [selectedQr, setSelectedQr] = useState<{
    qrDataUrl: string;
    ticketCode: string;
    attendeeName: string;
    eventTitle: string;
    tierName: string;
  } | null>(null);

  // Load passes on mount
  useEffect(() => {
    const loadTickets = async () => {
      setLoading(true);
      try {
        // 1. Try authenticated user session
        const meRes = await fetch('/api/auth/me');
        const meData = meRes.ok ? await meRes.json() : null;

        if (meData?.user) {
          setCurrentUser(meData.user);
          setOrders(meData.user.orders || []);
          setIsGuest(false);
        } else if (orderIdParam) {
          // 2. Guest user from payment return redirect
          const orderRes = await fetch(`/api/orders/by-id?orderId=${orderIdParam}`);
          if (orderRes.ok) {
            const orderData = await orderRes.json();
            if (orderData.order) {
              setOrders([orderData.order]);
              setIsGuest(true);
            }
          }
        }
      } catch (err) {
        console.error('Failed to load tickets:', err);
      } finally {
        setLoading(false);
      }
    };

    loadTickets();
  }, [orderIdParam]);

  // Handle in-page ticket lookup by Order Number, Phone or Email
  const handleLookup = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!searchQuery.trim()) return;

    setSearchLoading(true);
    setSearchError(null);

    try {
      const res = await fetch('/api/orders/lookup', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ query: searchQuery.trim() }),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'No matching booking found.');
      }

      setOrders(data.orders || []);
      setIsGuest(true);
      setFeedback(`Found ${data.orders.length} booking order(s) for "${searchQuery.trim()}"`);
      setTimeout(() => setFeedback(null), 5000);
    } catch (err: any) {
      setSearchError(err.message);
    } finally {
      setSearchLoading(false);
    }
  };

  // Resend email confirmation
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
        setFeedback(`✓ Digital passes sent successfully to ${email}`);
      } else {
        setFeedback(`✕ ${data.error || 'Failed to resend pass'}`);
      }
    } catch {
      setFeedback('✕ Network error while sending pass');
    } finally {
      setResendingOrderId(null);
      setTimeout(() => setFeedback(null), 5000);
    }
  };

  // Download QR code image
  const handleDownloadQr = (qrDataUrl: string, code: string) => {
    if (!qrDataUrl) return;
    const a = document.createElement('a');
    a.href = qrDataUrl;
    a.download = `ticketadda-pass-${code}.png`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
  };

  // Flatten tickets across orders
  const allTickets = orders.flatMap((o) =>
    (o.tickets || []).map((t: any) => ({
      ...t,
      event: o.event,
      orderId: o.id,
      orderNumber: o.orderNumber,
      orderDate: o.createdAt,
      customerEmail: o.customerEmail,
      customerPhone: o.customerPhone,
    }))
  );

  // Filter tickets based on active tab
  const now = new Date();
  const filteredTickets = allTickets.filter((t) => {
    if (activeTab === 'ALL') return true;
    const eventDate = t.event?.endDate || t.event?.startDate ? new Date(t.event.endDate || t.event.startDate) : null;
    const isPast = eventDate ? eventDate < now : false;

    if (activeTab === 'UPCOMING') return !isPast && t.status !== 'CANCELLED';
    if (activeTab === 'PAST') return isPast || t.status === 'USED' || t.status === 'CANCELLED';
    return true;
  });

  if (loading) {
    return (
      <div style={{ background: 'var(--bg-canvas)', color: 'var(--text-primary)', minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', flexDirection: 'column', gap: '16px' }}>
        <Loader2 size={36} color="var(--accent-primary)" style={{ animation: 'spin 1s linear infinite' }} />
        <div style={{ color: 'var(--text-secondary)', fontSize: '0.95rem', fontWeight: 600 }}>Syncing your digital pass wallet...</div>
      </div>
    );
  }

  return (
    <div style={{ background: 'var(--bg-canvas)', color: 'var(--text-primary)', minHeight: '100vh', paddingBottom: '120px' }}>
      {/* Editorial Header */}
      <section
        style={{
          padding: '56px 0 36px',
          borderBottom: '1px solid var(--border-hairline)',
          background: 'var(--bg-surface)',
        }}
      >
        <div className="editorial-container">
          <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', flexWrap: 'wrap', gap: '24px' }}>
            <div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '12px', flexWrap: 'wrap' }}>
                <span className="ta-badge ta-badge-orange">DIGITAL WALLET</span>
                <span style={{ fontSize: '0.84rem', color: 'var(--text-muted)', display: 'flex', alignItems: 'center', gap: '4px' }}>
                  <ShieldCheck size={14} color="#10B981" /> HMAC-SHA256 Anti-Counterfeit Passes
                </span>
              </div>
              <h1 style={{ fontSize: 'clamp(2.2rem, 4vw, 3.2rem)', fontWeight: 800, textTransform: 'uppercase', letterSpacing: '-0.03em', marginBottom: '12px', color: 'var(--text-primary)' }}>
                MY PASSES &amp; <span style={{ color: 'var(--accent-primary)' }}>TICKETS</span>
              </h1>
              <p style={{ fontSize: '0.95rem', color: 'var(--text-secondary)', maxWidth: '640px', lineHeight: 1.6 }}>
                Access verified entry QR passes directly from your phone. Present these at turnstiles for high-speed gate admission.
              </p>

              {/* Guest banner / Account prompt */}
              {!currentUser && (
                <div
                  style={{
                    marginTop: '16px',
                    padding: '12px 18px',
                    borderRadius: '8px',
                    background: 'var(--accent-soft)',
                    border: '1px solid rgba(255, 85, 0, 0.25)',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '12px',
                    flexWrap: 'wrap',
                  }}
                >
                  <span style={{ fontSize: '0.88rem', color: 'var(--text-primary)', fontWeight: 600 }}>
                    💡 Have an account or need to link your tickets?
                  </span>
                  <Link
                    href="/login?redirect=/my-tickets"
                    style={{
                      background: 'var(--accent-primary)',
                      color: '#FFFFFF',
                      padding: '6px 14px',
                      borderRadius: '6px',
                      fontSize: '0.82rem',
                      fontWeight: 700,
                      textDecoration: 'none',
                    }}
                  >
                    Sign In / Register
                  </Link>
                </div>
              )}
            </div>

            {/* Quick stats or CTA */}
            <div style={{ display: 'flex', gap: '12px', flexWrap: 'wrap' }}>
              <Link href="/events" className="ta-btn-primary" style={{ display: 'inline-flex', alignItems: 'center', gap: '8px' }}>
                <Sparkles size={16} />
                <span>Explore Events</span>
              </Link>
              <a
                href="https://wa.me/919310429158?text=Hi%20Ticket%20Adda%20Concierge%2C%20I%20need%20help%20with%20my%20tickets"
                target="_blank"
                rel="noreferrer"
                className="ta-btn-secondary"
                style={{ display: 'inline-flex', alignItems: 'center', gap: '8px' }}
              >
                <span>WhatsApp Help</span>
              </a>
            </div>
          </div>
        </div>
      </section>

      {/* Instant Feedback Alert */}
      {feedback && (
        <div className="editorial-container" style={{ paddingTop: '20px' }}>
          <div
            style={{
              padding: '12px 20px',
              borderRadius: '8px',
              fontSize: '0.9rem',
              fontWeight: 600,
              background: feedback.startsWith('✓') ? 'rgba(29, 185, 84, 0.15)' : 'rgba(255, 85, 0, 0.15)',
              border: `1px solid ${feedback.startsWith('✓') ? '#1DB954' : 'var(--accent-primary)'}`,
              color: feedback.startsWith('✓') ? '#1DB954' : '#FFAA80',
            }}
          >
            {feedback}
          </div>
        </div>
      )}

      {/* Main Content Area */}
      <section style={{ padding: '36px 0 60px' }}>
        <div className="editorial-container">
          {/* Top Bar: Tabs + Search Lookup Box */}
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              flexWrap: 'wrap',
              gap: '20px',
              marginBottom: '32px',
              borderBottom: '1px solid var(--border-hairline)',
              paddingBottom: '20px',
            }}
          >
            {/* Tabs */}
            <div style={{ display: 'flex', gap: '8px' }}>
              <button
                type="button"
                onClick={() => setActiveTab('UPCOMING')}
                style={{
                  padding: '8px 18px',
                  borderRadius: '8px',
                  fontSize: '0.86rem',
                  fontWeight: 700,
                  border: activeTab === 'UPCOMING' ? '1px solid var(--accent-primary)' : '1px solid var(--border-hairline)',
                  cursor: 'pointer',
                  background: activeTab === 'UPCOMING' ? 'var(--accent-primary)' : 'var(--bg-surface)',
                  color: activeTab === 'UPCOMING' ? '#FFFFFF' : 'var(--text-secondary)',
                  transition: 'all 0.15s ease',
                  boxShadow: activeTab === 'UPCOMING' ? '0 4px 14px rgba(255, 85, 0, 0.25)' : 'var(--shadow-subtle)',
                }}
              >
                Upcoming Passes ({allTickets.filter((t) => t.status === 'VALID').length})
              </button>
              <button
                type="button"
                onClick={() => setActiveTab('ALL')}
                style={{
                  padding: '8px 18px',
                  borderRadius: '8px',
                  fontSize: '0.86rem',
                  fontWeight: 700,
                  border: activeTab === 'ALL' ? '1px solid var(--accent-primary)' : '1px solid var(--border-hairline)',
                  cursor: 'pointer',
                  background: activeTab === 'ALL' ? 'var(--accent-primary)' : 'var(--bg-surface)',
                  color: activeTab === 'ALL' ? '#FFFFFF' : 'var(--text-secondary)',
                  transition: 'all 0.15s ease',
                  boxShadow: activeTab === 'ALL' ? '0 4px 14px rgba(255, 85, 0, 0.25)' : 'var(--shadow-subtle)',
                }}
              >
                All Bookings ({allTickets.length})
              </button>
              <button
                type="button"
                onClick={() => setActiveTab('PAST')}
                style={{
                  padding: '8px 18px',
                  borderRadius: '8px',
                  fontSize: '0.86rem',
                  fontWeight: 700,
                  border: activeTab === 'PAST' ? '1px solid var(--accent-primary)' : '1px solid var(--border-hairline)',
                  cursor: 'pointer',
                  background: activeTab === 'PAST' ? 'var(--accent-primary)' : 'var(--bg-surface)',
                  color: activeTab === 'PAST' ? '#FFFFFF' : 'var(--text-secondary)',
                  transition: 'all 0.15s ease',
                  boxShadow: activeTab === 'PAST' ? '0 4px 14px rgba(255, 85, 0, 0.25)' : 'var(--shadow-subtle)',
                }}
              >
                Past &amp; Used
              </button>
            </div>

            {/* In-Page Booking Finder */}
            <form onSubmit={handleLookup} style={{ display: 'flex', gap: '8px', flex: '1', maxWidth: '440px', minWidth: '0', width: '100%' }}>
              <div style={{ position: 'relative', width: '100%' }}>
                <Search size={15} color="var(--text-muted)" style={{ position: 'absolute', left: '12px', top: '50%', transform: 'translateY(-50%)' }} />
                <input
                  type="text"
                  placeholder="Find booking by Order # or Mobile..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  style={{
                    width: '100%',
                    background: 'var(--bg-surface)',
                    border: '1px solid var(--border-hairline)',
                    borderRadius: '8px',
                    padding: '9px 12px 9px 36px',
                    color: 'var(--text-primary)',
                    fontSize: '0.86rem',
                    outline: 'none',
                    boxShadow: 'inset 0 1px 2px rgba(0,0,0,0.02)',
                  }}
                />
              </div>
              <button
                type="submit"
                disabled={searchLoading}
                className="ta-btn-secondary"
                style={{ padding: '9px 16px', fontSize: '0.84rem', whiteSpace: 'nowrap' }}
              >
                {searchLoading ? 'Searching...' : 'Find'}
              </button>
            </form>
          </div>

          {searchError && (
            <div
              style={{
                marginBottom: '24px',
                padding: '12px 18px',
                borderRadius: '8px',
                background: 'rgba(239, 68, 68, 0.12)',
                border: '1px solid rgba(239, 68, 68, 0.3)',
                color: '#EF4444',
                fontSize: '0.88rem',
              }}
            >
              {searchError}
            </div>
          )}

          {/* Passes Grid */}
          {filteredTickets.length === 0 ? (
            <div
              style={{
                background: 'var(--bg-surface)',
                border: '1px solid var(--border-hairline)',
                borderRadius: '16px',
                padding: '60px 24px',
                textAlign: 'center',
                maxWidth: '680px',
                margin: '0 auto',
                boxShadow: 'var(--shadow-subtle)',
              }}
            >
              <InboxIcon size={48} color="var(--accent-primary)" style={{ margin: '0 auto 16px' }} />
              <h3 style={{ fontSize: '1.4rem', fontWeight: 800, marginBottom: '10px', color: 'var(--text-primary)' }}>No passes found in this view</h3>
              <p style={{ color: 'var(--text-secondary)', fontSize: '0.92rem', marginBottom: '28px', lineHeight: 1.6 }}>
                {activeTab === 'UPCOMING'
                  ? "You don't have any upcoming event passes. Search by your mobile/order number above or book tickets to live concerts & festivals."
                  : 'No tickets matched this filter.'}
              </p>
              <div style={{ display: 'flex', justifyContent: 'center', gap: '12px', flexWrap: 'wrap' }}>
                <Link href="/events" className="ta-btn-primary">
                  Browse Upcoming Events
                </Link>
                {!currentUser && (
                  <Link href="/login?redirect=/my-tickets" className="ta-btn-secondary">
                    Sign In with Email / OTP
                  </Link>
                )}
              </div>
            </div>
          ) : (
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(min(100%, 320px), 1fr))', gap: '20px' }}>
              {filteredTickets.map((t) => {
                const eventDate = t.event?.startDate
                  ? new Date(t.event.startDate).toLocaleDateString('en-IN', {
                      weekday: 'short',
                      month: 'short',
                      day: 'numeric',
                      year: 'numeric',
                    })
                  : 'Date TBD';
                const eventTime = t.event?.startDate
                  ? new Date(t.event.startDate).toLocaleTimeString('en-IN', {
                      hour: '2-digit',
                      minute: '2-digit',
                    })
                  : '';
                const isUsed = t.status === 'USED';
                const isCancelled = t.status === 'CANCELLED' || t.status === 'REFUNDED';
                const qrSrc = t.qrDataUrl || (t.qrData?.startsWith('data:') ? t.qrData : null);

                return (
                  <div
                    key={t.id}
                    style={{
                      background: 'var(--bg-surface)',
                      border: `1px solid ${isUsed ? 'var(--border-hairline)' : isCancelled ? 'rgba(239,68,68,0.3)' : 'var(--border-hairline)'}`,
                      borderRadius: '16px',
                      overflow: 'hidden',
                      display: 'flex',
                      flexDirection: 'column',
                      boxShadow: 'var(--shadow-subtle)',
                      opacity: isUsed ? 0.75 : 1,
                      position: 'relative',
                      transition: 'all 0.2s ease',
                    }}
                  >
                    {/* Top Notch Accent Bar */}
                    <div
                      style={{
                        height: '4px',
                        background: isCancelled
                          ? '#EF4444'
                          : isUsed
                          ? '#9CA3AF'
                          : 'linear-gradient(90deg, #FF5500 0%, #FFAA00 100%)',
                      }}
                    />

                    {/* Card Header */}
                    <div style={{ padding: '20px 24px 16px' }}>
                      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '12px' }}>
                        <span className="ta-badge ta-badge-orange" style={{ fontSize: '0.72rem' }}>
                          OFFICIAL GATE PASS
                        </span>
                        <span
                          className={`ta-badge ${
                            isCancelled ? 'ta-badge-red' : isUsed ? 'ta-badge-gray' : 'ta-badge-green'
                          }`}
                          style={{ fontSize: '0.74rem', display: 'inline-flex', alignItems: 'center', gap: '4px' }}
                        >
                          {isCancelled ? (
                            'CANCELLED'
                          ) : isUsed ? (
                            'CHECKED IN'
                          ) : (
                            <>
                              <span style={{ width: '6px', height: '6px', borderRadius: '50%', background: '#10B981', display: 'inline-block' }} />
                              VALID FOR ENTRY
                            </>
                          )}
                        </span>
                      </div>

                      <h3 style={{ fontSize: '1.25rem', fontWeight: 800, color: 'var(--text-primary)', marginBottom: '8px', lineHeight: 1.3 }}>
                        {t.event?.title || 'Live Festival Event'}
                      </h3>

                      <div style={{ fontSize: '0.84rem', color: 'var(--text-secondary)', display: 'flex', flexDirection: 'column', gap: '6px' }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                          <Calendar size={14} color="var(--accent-primary)" />
                          <span>{eventDate} {eventTime ? `• ${eventTime}` : ''}</span>
                        </div>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                          <MapPin size={14} color="var(--accent-primary)" />
                          <span>{t.event?.venue?.name || 'Grand Arena'}, {t.event?.venue?.city || t.event?.city || 'India'}</span>
                        </div>
                      </div>
                    </div>

                    {/* Tear-Off Divider Line with Left & Right Cutout Notches */}
                    <div style={{ position: 'relative', margin: '4px 0', borderTop: '1px dashed var(--border-hairline)' }}>
                      <div
                        style={{
                          position: 'absolute',
                          left: '-10px',
                          top: '-10px',
                          width: '20px',
                          height: '20px',
                          borderRadius: '50%',
                          background: 'var(--bg-canvas)',
                          boxShadow: 'inset -2px 0 3px rgba(0,0,0,0.04)',
                        }}
                      />
                      <div
                        style={{
                          position: 'absolute',
                          right: '-10px',
                          top: '-10px',
                          width: '20px',
                          height: '20px',
                          borderRadius: '50%',
                          background: 'var(--bg-canvas)',
                          boxShadow: 'inset 2px 0 3px rgba(0,0,0,0.04)',
                        }}
                      />
                    </div>

                    {/* Pass Details & Inline QR Section */}
                    <div style={{ padding: '16px 24px', display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '16px' }}>
                      {/* Left: Attendee Info */}
                      <div style={{ flex: 1, minWidth: 0 }}>
                        <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)', textTransform: 'uppercase', fontWeight: 700, marginBottom: '2px' }}>
                          PASS TIER
                        </div>
                        <div style={{ fontSize: '0.95rem', fontWeight: 800, color: 'var(--text-primary)', marginBottom: '10px', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                          {t.ticketType?.name || 'General Access Pass'}
                        </div>

                        <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)', textTransform: 'uppercase', fontWeight: 700, marginBottom: '2px' }}>
                          ATTENDEE
                        </div>
                        <div style={{ fontSize: '0.88rem', fontWeight: 700, color: 'var(--text-primary)', marginBottom: '10px' }}>
                          {t.attendeeName}
                        </div>

                        <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)', textTransform: 'uppercase', fontWeight: 700, marginBottom: '2px' }}>
                          CODE &amp; ORDER
                        </div>
                        <div style={{ fontFamily: 'monospace', fontSize: '0.78rem', color: 'var(--accent-primary)', fontWeight: 700 }}>
                          {t.ticketCode}
                        </div>
                        <div style={{ fontFamily: 'monospace', fontSize: '0.72rem', color: 'var(--text-muted)' }}>
                          Ref: {t.orderNumber}
                        </div>
                        <div style={{ fontSize: '0.72rem', color: '#059669', fontWeight: 600, marginTop: '4px' }}>
                          📅 Booked: {new Date(t.createdAt || t.order?.createdAt || Date.now()).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })} at {new Date(t.createdAt || t.order?.createdAt || Date.now()).toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit', hour12: true })}
                        </div>
                      </div>

                      {/* Right: Inline Interactive QR Code */}
                      {qrSrc ? (
                        <div
                          onClick={() =>
                            setSelectedQr({
                              qrDataUrl: qrSrc,
                              ticketCode: t.ticketCode,
                              attendeeName: t.attendeeName,
                              eventTitle: t.event?.title || 'Event',
                              tierName: t.ticketType?.name || 'Pass',
                            })
                          }
                          title="Click to expand QR for turnstile gate scan"
                          style={{
                            background: '#FFFFFF',
                            padding: '6px',
                            borderRadius: '8px',
                            cursor: 'pointer',
                            display: 'flex',
                            flexDirection: 'column',
                            alignItems: 'center',
                            flexShrink: 0,
                            border: '1px solid var(--border-hairline)',
                            boxShadow: 'var(--shadow-subtle)',
                            transition: 'transform 0.15s ease',
                          }}
                        >
                          {/* eslint-disable-next-line @next/next/no-img-element */}
                          <img
                            src={qrSrc}
                            alt={`QR for ${t.ticketCode}`}
                            style={{ width: '84px', height: '84px', display: 'block' }}
                          />
                          <span style={{ fontSize: '0.62rem', fontWeight: 800, color: 'var(--text-primary)', marginTop: '3px' }}>
                            TAP TO ENLARGE
                          </span>
                        </div>
                      ) : (
                        <Link
                          href={`/tickets/${t.ticketCode}`}
                          style={{
                            background: 'var(--bg-elevated)',
                            padding: '16px',
                            borderRadius: '8px',
                            display: 'flex',
                            flexDirection: 'column',
                            alignItems: 'center',
                            gap: '6px',
                            textDecoration: 'none',
                            color: 'var(--text-secondary)',
                            border: '1px solid var(--border-hairline)',
                          }}
                        >
                          <QrCode size={36} color="var(--accent-primary)" />
                          <span style={{ fontSize: '0.7rem', fontWeight: 700 }}>View Pass</span>
                        </Link>
                      )}
                    </div>

                    {/* Actions Bar */}
                    <div
                      style={{
                        padding: '16px 24px',
                        background: 'var(--bg-elevated)',
                        borderTop: '1px solid var(--border-hairline)',
                        display: 'flex',
                        flexDirection: 'column',
                        gap: '8px',
                        marginTop: 'auto',
                      }}
                    >
                      {!isCancelled && (
                        <Link
                          href={`/tickets/${t.ticketCode}`}
                          className="ta-btn-primary"
                          style={{
                            width: '100%',
                            textAlign: 'center',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            gap: '8px',
                            padding: '10px 16px',
                            fontSize: '0.88rem',
                          }}
                        >
                          <QrCode size={16} />
                          <span>Open Fullscreen Gate Pass</span>
                          <ArrowRight size={14} />
                        </Link>
                      )}

                      <div style={{ display: 'flex', gap: '8px' }}>
                        {qrSrc && (
                          <button
                            type="button"
                            onClick={() => handleDownloadQr(qrSrc, t.ticketCode)}
                            style={{
                              flex: 1,
                              background: 'var(--bg-surface)',
                              border: '1px solid var(--border-hairline)',
                              color: 'var(--text-primary)',
                              padding: '8px 12px',
                              borderRadius: '6px',
                              fontSize: '0.78rem',
                              fontWeight: 700,
                              cursor: 'pointer',
                              display: 'flex',
                              alignItems: 'center',
                              justifyContent: 'center',
                              gap: '6px',
                              boxShadow: '0 1px 2px rgba(0,0,0,0.02)',
                            }}
                          >
                            <Download size={13} />
                            <span>Save QR</span>
                          </button>
                        )}

                        {t.customerEmail && (
                          <button
                            type="button"
                            onClick={() => handleResendEmail(t.orderId, t.customerEmail)}
                            disabled={resendingOrderId === t.orderId}
                            style={{
                              flex: 1,
                              background: 'var(--bg-surface)',
                              border: '1px solid var(--border-hairline)',
                              color: 'var(--text-secondary)',
                              padding: '8px 12px',
                              borderRadius: '6px',
                              fontSize: '0.78rem',
                              fontWeight: 600,
                              cursor: resendingOrderId === t.orderId ? 'not-allowed' : 'pointer',
                              display: 'flex',
                              alignItems: 'center',
                              justifyContent: 'center',
                              gap: '6px',
                              boxShadow: '0 1px 2px rgba(0,0,0,0.02)',
                            }}
                          >
                            <Mail size={13} />
                            <span>{resendingOrderId === t.orderId ? 'Sending...' : 'Email Pass'}</span>
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {/* Gate Admission Guidelines Strip */}
          <div
            style={{
              marginTop: '56px',
              padding: '28px',
              background: 'var(--bg-surface)',
              border: '1px solid var(--border-hairline)',
              borderRadius: '16px',
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))',
              gap: '24px',
              boxShadow: 'var(--shadow-subtle)',
            }}
          >
            <div style={{ display: 'flex', gap: '14px' }}>
              <div style={{ width: '40px', height: '40px', borderRadius: '8px', background: 'var(--accent-soft)', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                <QrCode size={20} color="var(--accent-primary)" />
              </div>
              <div>
                <h4 style={{ fontSize: '0.95rem', fontWeight: 700, marginBottom: '4px', color: 'var(--text-primary)' }}>Keep Screen Bright at Gate</h4>
                <p style={{ fontSize: '0.82rem', color: 'var(--text-secondary)', lineHeight: 1.5 }}>
                  Turn up your phone brightness when presenting the QR pass to the gate laser scanner for instant entry.
                </p>
              </div>
            </div>

            <div style={{ display: 'flex', gap: '14px' }}>
              <div style={{ width: '40px', height: '40px', borderRadius: '8px', background: 'rgba(16, 185, 129, 0.12)', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                <ShieldCheck size={20} color="#10B981" />
              </div>
              <div>
                <h4 style={{ fontSize: '0.95rem', fontWeight: 700, marginBottom: '4px', color: 'var(--text-primary)' }}>One Pass Per Attendee</h4>
                <p style={{ fontSize: '0.82rem', color: 'var(--text-secondary)', lineHeight: 1.5 }}>
                  Each QR code admits 1 person (or 1 couple for couple passes). Once checked in, duplicate scans are automatically flagged.
                </p>
              </div>
            </div>

            <div style={{ display: 'flex', gap: '14px' }}>
              <div style={{ width: '40px', height: '40px', borderRadius: '8px', background: 'rgba(59, 130, 246, 0.12)', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                <HelpCircle size={20} color="#3B82F6" />
              </div>
              <div>
                <h4 style={{ fontSize: '0.95rem', fontWeight: 700, marginBottom: '4px', color: 'var(--text-primary)' }}>Need Gate Concierge?</h4>
                <p style={{ fontSize: '0.82rem', color: 'var(--text-secondary)', lineHeight: 1.5 }}>
                  Lost phone or pass issues? Visit the Ticket Adda Box Office Desk at the venue entrance with your Govt ID.
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* QR Code Zoom Modal */}
      {selectedQr && (
        <div
          onClick={() => setSelectedQr(null)}
          style={{
            position: 'fixed',
            inset: 0,
            zIndex: 9999,
            background: 'rgba(0, 0, 0, 0.85)',
            backdropFilter: 'blur(8px)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: '20px',
          }}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            style={{
              background: '#FFFFFF',
              color: '#08090C',
              padding: '24px 20px',
              borderRadius: '16px',
              maxWidth: 'min(380px, calc(100vw - 32px))',
              width: '100%',
              maxHeight: '90vh',
              overflowY: 'auto',
              textAlign: 'center',
              boxShadow: '0 25px 50px -12px rgba(0, 0, 0, 0.7)',
              position: 'relative',
            }}
          >
            <button
              onClick={() => setSelectedQr(null)}
              style={{
                position: 'absolute',
                right: '16px',
                top: '16px',
                background: '#F3F4F6',
                border: 'none',
                borderRadius: '50%',
                width: '32px',
                height: '32px',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                cursor: 'pointer',
                color: '#4B5563',
              }}
            >
              <X size={18} />
            </button>

            <span style={{ display: 'inline-block', padding: '4px 10px', background: 'rgba(255, 85, 0, 0.1)', color: '#FF5500', borderRadius: '4px', fontSize: '0.72rem', fontWeight: 800, marginBottom: '8px' }}>
              OFFICIAL GATE PASS
            </span>

            <h3 style={{ fontSize: '1.2rem', fontWeight: 800, color: '#111827', marginBottom: '4px' }}>
              {selectedQr.eventTitle}
            </h3>
            <p style={{ fontSize: '0.84rem', color: '#6B7280', marginBottom: '16px' }}>
              {selectedQr.tierName} • {selectedQr.attendeeName}
            </p>

            <div style={{ background: '#F9FAFB', padding: '16px', borderRadius: '12px', display: 'inline-block', marginBottom: '16px', border: '1px solid #E5E7EB' }}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={selectedQr.qrDataUrl}
                alt={selectedQr.ticketCode}
                style={{ width: '220px', height: '220px', display: 'block', margin: '0 auto' }}
              />
              <div style={{ fontFamily: 'monospace', fontWeight: 800, color: '#FF5500', fontSize: '0.86rem', marginTop: '10px' }}>
                {selectedQr.ticketCode}
              </div>
            </div>

            <p style={{ fontSize: '0.78rem', color: '#6B7280', marginBottom: '18px' }}>
              Present this code directly to the security scanner at the gate.
            </p>

            <button
              onClick={() => handleDownloadQr(selectedQr.qrDataUrl, selectedQr.ticketCode)}
              style={{
                width: '100%',
                background: '#FF5500',
                color: '#FFFFFF',
                fontWeight: 800,
                fontSize: '0.88rem',
                padding: '12px',
                borderRadius: '8px',
                border: 'none',
                cursor: 'pointer',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: '8px',
              }}
            >
              <Download size={16} />
              <span>Save Pass to Photos</span>
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

export default function MyTicketsPage() {
  return (
    <Suspense
      fallback={
        <div style={{ background: 'var(--bg-canvas)', minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
          <Loader2 size={32} color="var(--accent-primary)" style={{ animation: 'spin 1s linear infinite' }} />
        </div>
      }
    >
      <MyTicketsContent />
    </Suspense>
  );
}
