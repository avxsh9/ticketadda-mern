'use client';

import React, { useState, useEffect } from 'react';
import { useParams, useRouter } from 'next/navigation';
import Link from 'next/link';
import {
  Calendar,
  Clock,
  MapPin,
  Sparkles,
  Printer,
  QrCode,
  ShieldCheck,
  CheckCircle2,
  AlertCircle,
  ArrowLeft,
  Download,
  Share2,
} from 'lucide-react';

export default function TicketPassPage() {
  const params = useParams();
  const router = useRouter();
  const ticketCode = params?.ticketCode as string;

  const [ticket, setTicket] = useState<any | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!ticketCode) return;
    fetch(`/api/tickets/${ticketCode}`)
      .then((res) => {
        if (!res.ok) throw new Error('Ticket not found');
        return res.json();
      })
      .then((data) => setTicket(data.ticket))
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
  }, [ticketCode]);

  const [emailSending, setEmailSending] = useState(false);
  const [emailStatus, setEmailStatus] = useState<string | null>(null);

  const handleResendEmail = async () => {
    if (!ticket?.order?.id) return;
    setEmailSending(true);
    setEmailStatus(null);
    try {
      const res = await fetch('/api/notifications/email', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ orderId: ticket.order.id }),
      });
      const data = await res.json();
      if (res.ok) {
        setEmailStatus(`✓ Pass sent to ${ticket.order.customerEmail || 'your email'}`);
      } else {
        setEmailStatus(`✕ ${data.error || 'Failed to send pass'}`);
      }
    } catch {
      setEmailStatus('✕ Network error while sending pass');
    } finally {
      setEmailSending(false);
    }
  };

  const handleDownloadQR = () => {
    const qrSrc = ticket?.qrCodeDataUrl || (ticket?.qrData?.startsWith('data:') ? ticket.qrData : null);
    if (!qrSrc) return;
    const a = document.createElement('a');
    a.href = qrSrc;
    a.download = `ticketadda-${ticket.ticketCode}.png`;
    a.click();
  };

  const handlePrint = () => {
    window.print();
  };

  if (loading) {
    return (
      <div style={{ background: 'var(--bg-canvas, #FAFAF8)', color: 'var(--text-primary, #111827)', minHeight: '80vh', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
        <div style={{ color: 'var(--text-secondary, #4B5563)' }}>Loading verified ticket pass...</div>
      </div>
    );
  }

  if (error || !ticket) {
    return (
      <div style={{ background: 'var(--bg-canvas, #FAFAF8)', color: 'var(--text-primary, #111827)', minHeight: '80vh', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '40px 20px' }}>
        <div className="ta-card" style={{ maxWidth: '480px', textAlign: 'center', padding: '40px 24px', background: 'var(--bg-surface, #FFFFFF)', border: '1px solid var(--border-subtle, #E5E7EB)', borderRadius: '16px', boxShadow: '0 8px 30px rgba(0,0,0,0.05)' }}>
          <AlertCircle size={44} color="#EF4444" style={{ margin: '0 auto 16px' }} />
          <h2 style={{ fontSize: '1.6rem', marginBottom: '10px', color: 'var(--text-primary, #111827)' }}>Ticket Not Found</h2>
          <p style={{ color: 'var(--text-secondary, #4B5563)', marginBottom: '24px', fontSize: '0.9rem' }}>
            {error || 'This digital pass could not be retrieved. Check your code or booking confirmation.'}
          </p>
          <Link href="/events" className="ta-btn-primary" style={{ justifyContent: 'center' }}>
            Explore Events
          </Link>
        </div>
      </div>
    );
  }

  const event = ticket.order.event;
  const isUsed = ticket.status === 'USED';
  const isCancelled = ticket.status === 'CANCELLED';

  return (
    <div style={{ background: 'var(--bg-canvas, #FAFAF8)', color: 'var(--text-primary, #111827)', minHeight: '100vh', padding: '40px 20px 80px' }}>
      <div style={{ maxWidth: '600px', margin: '0 auto' }}>
        {/* Top Controls */}
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '24px', flexWrap: 'wrap', gap: '12px' }}>
          <Link
            href="/my-tickets"
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '6px',
              fontSize: '0.86rem',
              color: 'var(--text-secondary, #4B5563)',
              textDecoration: 'none',
              fontWeight: 600,
            }}
          >
            <ArrowLeft size={16} />
            <span>My Wallet</span>
          </Link>

          <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
            <button
              onClick={handleResendEmail}
              disabled={emailSending}
              className="ta-btn-secondary ta-btn-sm"
              style={{ display: 'flex', alignItems: 'center', gap: '6px' }}
            >
              <span>{emailSending ? 'Sending...' : 'Email Pass'}</span>
            </button>

            <button
              onClick={handleDownloadQR}
              className="ta-btn-secondary ta-btn-sm"
              style={{ display: 'flex', alignItems: 'center', gap: '6px' }}
              title="Download QR"
            >
              <Download size={14} />
              <span>Save QR</span>
            </button>

            <button onClick={handlePrint} className="ta-btn-secondary ta-btn-sm" style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
              <Printer size={14} />
              <span>Print</span>
            </button>

            <Link href="/" className="ta-btn-outline ta-btn-sm">
              <span>Home</span>
            </Link>
          </div>
        </div>

        {emailStatus && (
          <div
            style={{
              padding: '10px 14px',
              marginBottom: '16px',
              borderRadius: '8px',
              fontSize: '0.85rem',
              background: emailStatus.startsWith('✓') ? 'rgba(16, 185, 129, 0.1)' : 'rgba(239, 68, 68, 0.1)',
              border: `1px solid ${emailStatus.startsWith('✓') ? '#10B981' : '#EF4444'}`,
              color: emailStatus.startsWith('✓') ? '#10B981' : '#EF4444',
            }}
          >
            {emailStatus}
          </div>
        )}

        {/* PHYSICAL NOTCH DIGITAL PASS */}
        <div className="ta-pass-ticket" style={{ background: 'var(--bg-surface, #FFFFFF)', border: '1px solid var(--border-subtle, #E5E7EB)', borderRadius: '20px', overflow: 'hidden', boxShadow: '0 12px 40px rgba(0, 0, 0, 0.08)' }}>
          {/* Header Strip with Official Logo */}
          <div
            style={{
              padding: '18px 20px',
              background: 'var(--bg-surface, #FFFFFF)',
              borderBottom: '1px solid var(--border-subtle, #E5E7EB)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: '12px',
              flexWrap: 'wrap',
            }}
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src="/ticketadda-logo.png"
              alt="Ticket Adda"
              style={{ height: '32px', width: 'auto', objectFit: 'contain' }}
            />

            <span
              className={`ta-badge ${
                isCancelled ? 'ta-badge-red' : isUsed ? 'ta-badge-gray' : 'ta-badge-green'
              }`}
            >
              {isCancelled ? 'CANCELLED' : isUsed ? 'ALREADY CHECKED IN' : 'VALID PASS'}
            </span>
          </div>

          {/* Event Header Banner */}
          <div style={{ position: 'relative', height: '180px', width: '100%', overflow: 'hidden' }}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={event.bannerUrl}
              alt={event.title}
              style={{ width: '100%', height: '100%', objectFit: 'cover' }}
            />
            <div style={{ position: 'absolute', inset: 0, background: 'linear-gradient(180deg, transparent 20%, rgba(0, 0, 0, 0.8) 100%)' }} />

            <div style={{ position: 'absolute', bottom: '16px', left: '20px', right: '20px' }}>
              <div style={{ fontSize: '0.75rem', color: 'var(--accent-primary, #FF5500)', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.06em', marginBottom: '4px' }}>
                {event.organizer?.companyName || 'The Eventbash'}
              </div>
              <h2 style={{ fontSize: '1.35rem', fontWeight: 900, color: '#FFFFFF', lineHeight: 1.2 }}>
                {event.title}
              </h2>
            </div>
          </div>

          {/* Pass Metadata Grid */}
          <div style={{ padding: '20px', display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(140px, 1fr))', gap: '16px', borderBottom: '1px dashed var(--border-subtle, #E5E7EB)' }}>
            <div>
              <div style={{ fontSize: '0.74rem', color: 'var(--text-muted, #6B7280)', textTransform: 'uppercase', letterSpacing: '0.04em' }}>
                Event Date &bull; Gates
              </div>
              <div style={{ fontSize: '0.98rem', fontWeight: 700, color: 'var(--text-primary, #111827)', marginTop: '4px' }}>
                {new Date(event.startDate).toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric', year: 'numeric' })}
              </div>
              <div style={{ fontSize: '0.82rem', color: 'var(--text-secondary, #4B5563)' }}>Gates: {event.gatesOpenTime || '06:00 PM'}</div>
            </div>

            <div>
              <div style={{ fontSize: '0.74rem', color: 'var(--text-muted, #6B7280)', textTransform: 'uppercase', letterSpacing: '0.04em' }}>
                Venue Location
              </div>
              <div style={{ fontSize: '0.98rem', fontWeight: 700, color: 'var(--text-primary, #111827)', marginTop: '4px' }}>
                {event.venue.name}
              </div>
              <div style={{ fontSize: '0.82rem', color: 'var(--text-secondary, #4B5563)' }}>{event.venue.city}</div>
            </div>

            <div>
              <div style={{ fontSize: '0.74rem', color: 'var(--text-muted, #6B7280)', textTransform: 'uppercase', letterSpacing: '0.04em' }}>
                Pass Tier
              </div>
              <div style={{ fontSize: '1.1rem', fontWeight: 800, color: 'var(--accent-primary, #FF5500)', marginTop: '4px' }}>
                {ticket.ticketType.name}
              </div>
            </div>

            <div>
              <div style={{ fontSize: '0.74rem', color: 'var(--text-muted, #6B7280)', textTransform: 'uppercase', letterSpacing: '0.04em' }}>
                Ticket Holder
              </div>
              <div style={{ fontSize: '1.05rem', fontWeight: 700, color: 'var(--text-primary, #111827)', marginTop: '4px' }}>
                {ticket.attendeeName}
              </div>
            </div>

            <div>
              <div style={{ fontSize: '0.74rem', color: 'var(--text-muted, #6B7280)', textTransform: 'uppercase', letterSpacing: '0.04em' }}>
                Purchased On
              </div>
              <div style={{ fontSize: '0.96rem', fontWeight: 700, color: 'var(--text-primary, #111827)', marginTop: '4px' }}>
                {new Date(ticket.createdAt || ticket.order?.createdAt || Date.now()).toLocaleDateString('en-IN', {
                  day: 'numeric',
                  month: 'short',
                  year: 'numeric',
                })}
              </div>
              <div style={{ fontSize: '0.82rem', color: '#059669', fontWeight: 600 }}>
                {new Date(ticket.createdAt || ticket.order?.createdAt || Date.now()).toLocaleTimeString('en-IN', {
                  hour: '2-digit',
                  minute: '2-digit',
                  hour12: true,
                })}
              </div>
            </div>

            <div>
              <div style={{ fontSize: '0.74rem', color: 'var(--text-muted, #6B7280)', textTransform: 'uppercase', letterSpacing: '0.04em' }}>
                Order Ref
              </div>
              <div style={{ fontSize: '0.94rem', fontWeight: 700, color: 'var(--text-primary, #111827)', marginTop: '4px', fontFamily: 'monospace' }}>
                {ticket.order?.orderNumber || ticket.orderNumber || 'CONFIRMED'}
              </div>
              <div style={{ fontSize: '0.8rem', color: '#10B981', fontWeight: 600 }}>100% Verified Entry</div>
            </div>
          </div>

          {/* Check-in Log if Used */}
          {ticket.checkIns && ticket.checkIns.length > 0 && (
            <div style={{ margin: '16px 20px 0', padding: '12px 16px', background: 'rgba(255, 85, 0, 0.08)', borderRadius: '8px', border: '1px solid rgba(255, 85, 0, 0.2)' }}>
              <div style={{ fontSize: '0.75rem', fontWeight: 700, color: 'var(--accent-primary, #FF5500)', textTransform: 'uppercase' }}>
                Gate Check-in Record
              </div>
              <div style={{ fontSize: '0.82rem', color: 'var(--text-primary, #111827)', marginTop: '4px' }}>
                Scanned at {ticket.checkIns[0].gate || 'Main Gate'} on {new Date(ticket.checkIns[0].scannedAt).toLocaleTimeString()}
              </div>
            </div>
          )}

          {/* Bottom QR Code & Anti-Counterfeit Section */}
          <div style={{ padding: '24px 16px', textAlign: 'center', background: 'var(--bg-canvas, #F9FAFB)' }}>
            <div style={{ fontSize: '0.75rem', color: 'var(--text-muted, #6B7280)', textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: '14px', fontWeight: 700 }}>
              Official Entrance QR &bull; Scan at Turnstile
            </div>

            {/* QR Image */}
            <div
              style={{
                background: '#FFFFFF',
                padding: '16px',
                borderRadius: '12px',
                display: 'inline-block',
                boxShadow: '0 4px 20px rgba(0, 0, 0, 0.08)',
                border: '1px solid var(--border-subtle, #E5E7EB)',
                marginBottom: '14px',
                opacity: isUsed ? 0.6 : 1,
              }}
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              {ticket.qrCodeDataUrl || (ticket.qrData?.startsWith('data:') ? ticket.qrData : null) ? (
                <img
                  src={ticket.qrCodeDataUrl || (ticket.qrData?.startsWith('data:') ? ticket.qrData : '')}
                  alt={`Pass QR Code ${ticket.ticketCode}`}
                  style={{ width: '180px', height: '180px', display: 'block' }}
                />
              ) : (
                <div style={{ width: '180px', height: '180px', display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--text-muted, #6B7280)', fontSize: '0.85rem' }}>
                  <span>Generating Secure QR...</span>
                </div>
              )}
            </div>

            {/* Ticket Code */}
            <div
              style={{
                fontFamily: 'var(--font-mono)',
                fontSize: '1.15rem',
                fontWeight: 800,
                color: 'var(--text-primary, #111827)',
                letterSpacing: '0.12em',
                marginBottom: '8px',
                wordBreak: 'break-all',
              }}
            >
              {ticket.ticketCode}
            </div>

            <div style={{ display: 'inline-flex', alignItems: 'center', justifyContent: 'center', gap: '6px', fontSize: '0.76rem', color: '#10B981', fontWeight: 600, flexWrap: 'wrap' }}>
              <ShieldCheck size={14} />
              <span>Cryptographically Signed HMAC-SHA256 &bull; Anti-Counterfeit</span>
            </div>
          </div>
        </div>

        {/* Security & Gate Tips */}
        <div style={{ marginTop: '24px', textAlign: 'center', fontSize: '0.82rem', color: 'var(--text-muted, #6B7280)', lineHeight: 1.6 }}>
          Present this digital ticket directly on your mobile screen at Gate entrance. Cryptographic signatures verify authenticity offline without sensitive customer credentials.
        </div>
      </div>
    </div>
  );
}

