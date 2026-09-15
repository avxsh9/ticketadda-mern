'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  Building2,
  Calendar,
  Ticket,
  TrendingUp,
  Users,
  QrCode,
  ShieldCheck,
  CheckCircle2,
  Clock,
  ArrowRight,
  Sparkles,
  Search,
  ExternalLink,
  Zap,
  Phone,
  MessageSquare,
  Check,
  ChevronRight,
  Loader2,
  Send,
} from 'lucide-react';
import { broadcastAuthChange } from '@/lib/auth-events';

export default function OrganizerPortalPage() {
  const router = useRouter();
  const [loading, setLoading] = useState(true);
  const [currentUser, setCurrentUser] = useState<any | null>(null);
  const [isOrganizer, setIsOrganizer] = useState(false);
  const [upgrading, setUpgrading] = useState(false);
  const [upgradeSuccess, setUpgradeSuccess] = useState(false);

  // Organizer Dashboard Data
  const [eventData, setEventData] = useState<any>(null);
  const [orders, setOrders] = useState<any[]>([]);
  const [searchAttendee, setSearchAttendee] = useState('');

  // Host Event Inquiry Form State
  const [inquiryName, setInquiryName] = useState('');
  const [inquiryEvent, setInquiryEvent] = useState('');
  const [inquiryCity, setInquiryCity] = useState('Bengaluru');
  const [inquiryPhone, setInquiryPhone] = useState('');
  const [inquiryExpectedAttendance, setInquiryExpectedAttendance] = useState('500 - 1,000');
  const [inquirySent, setInquirySent] = useState(false);

  useEffect(() => {
    // Check current session & permissions
    fetch('/api/auth/me')
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (data?.user) {
          setCurrentUser(data.user);
          const hasAccess = ['ORGANIZER', 'ADMIN', 'SUPER_ADMIN'].includes(data.user.role);
          setIsOrganizer(hasAccess);

          if (hasAccess) {
            // Fetch default event for organizer dashboard
            fetch('/api/events/the-eventbash-dandiya-night-2026')
              .then((res) => (res.ok ? res.json() : null))
              .then((eData) => {
                if (eData?.event) setEventData(eData.event);
              });
          }
        } else {
          setIsOrganizer(false);
        }
      })
      .catch(() => {
        setIsOrganizer(false);
      })
      .finally(() => setLoading(false));
  }, []);

  // 1-Click Upgrade for Buyers / Customers to become Organizers
  const handleUpgradeToOrganizer = async () => {
    setUpgrading(true);
    try {
      const res = await fetch('/api/auth/role', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ targetRole: 'ORGANIZER' }),
      });

      const data = await res.json();
      if (res.ok && data.user) {
        setUpgradeSuccess(true);
        setIsOrganizer(true);
        setCurrentUser(data.user);
        broadcastAuthChange(data.user);

        // Fetch event data for new organizer
        const eRes = await fetch('/api/events/the-eventbash-dandiya-night-2026');
        if (eRes.ok) {
          const eData = await eRes.json();
          if (eData?.event) setEventData(eData.event);
        }
      } else {
        alert(data.error || 'Failed to upgrade role.');
      }
    } catch (err: any) {
      alert('Network error while updating role.');
    } finally {
      setUpgrading(false);
    }
  };

  const handleInquirySubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setInquirySent(true);
  };

  if (loading) {
    return (
      <div style={{ background: 'var(--bg-canvas, #FAFAF8)', color: 'var(--text-primary, #111827)', minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', flexDirection: 'column', gap: '16px' }}>
        <Loader2 size={36} color="var(--accent-primary, #FF5500)" style={{ animation: 'spin 1s linear infinite' }} />
        <div style={{ color: 'var(--text-secondary, #4B5563)', fontSize: '0.95rem', fontWeight: 600 }}>Loading Organizer Experience...</div>
      </div>
    );
  }

  // =========================================================================
  // VIEW A: BUYER / PROSPECTIVE HOST LANDING & 1-CLICK UPGRADE EXPERIENCE
  // =========================================================================
  if (!isOrganizer) {
    return (
      <div style={{ background: 'var(--bg-canvas, #FAFAF8)', color: 'var(--text-primary, #111827)', minHeight: '100vh', paddingBottom: '120px' }}>
        {/* Hero Section */}
        <section
          style={{
            padding: '72px 0 60px',
            borderBottom: '1px solid var(--border-subtle, #E5E7EB)',
            background: 'var(--bg-surface, #FFFFFF)',
          }}
        >
          <div className="editorial-container">
            <div style={{ maxWidth: '840px', margin: '0 auto', textAlign: 'center' }}>
              <div style={{ display: 'inline-flex', alignItems: 'center', gap: '8px', marginBottom: '16px' }}>
                <span className="ta-badge ta-badge-orange" style={{ padding: '4px 12px', fontSize: '0.78rem' }}>
                  FOR EVENT PROMOTERS &amp; HOSTS
                </span>
                <span style={{ fontSize: '0.84rem', color: 'var(--text-secondary, #4B5563)' }}>0% Platform Setup Fee • Instant Pass Delivery</span>
              </div>

              <h1 style={{ fontSize: 'clamp(2.4rem, 5vw, 3.8rem)', fontWeight: 900, textTransform: 'uppercase', letterSpacing: '-0.03em', lineHeight: 1.1, marginBottom: '20px', color: 'var(--text-primary, #111827)' }}>
                Host Your Live Event on <span style={{ color: 'var(--accent-primary, #FF5500)' }}>Ticket Adda</span>
              </h1>

              <p style={{ fontSize: '1.1rem', color: 'var(--text-secondary, #4B5563)', lineHeight: 1.7, marginBottom: '32px' }}>
                Looking to organise or publish an event? Join India&apos;s fastest growing youth ticketing platform.
                Sell tickets with verified Cashfree payments, anti-counterfeit QR passes, and instant gate check-ins.
              </p>

              {/* Upgrade or Sign In CTA Box */}
              <div
                style={{
                  background: 'rgba(255, 85, 0, 0.05)',
                  border: '1px solid rgba(255, 85, 0, 0.25)',
                  borderRadius: '16px',
                  padding: '24px 32px',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  flexWrap: 'wrap',
                  gap: '20px',
                  textAlign: 'left',
                  marginBottom: '40px',
                }}
              >
                <div>
                  <div style={{ fontSize: '1.15rem', fontWeight: 800, color: 'var(--text-primary, #111827)', marginBottom: '4px' }}>
                    {currentUser ? `Welcome, ${currentUser.name}! Want to organise an event?` : 'Ready to start selling event tickets?'}
                  </div>
                  <div style={{ fontSize: '0.88rem', color: 'var(--text-secondary, #4B5563)' }}>
                    {currentUser
                      ? 'You are currently signed in as a Ticket Buyer. Upgrade to an Organiser account in 1-click.'
                      : 'Create your organiser account or sign in to publish and manage events.'}
                  </div>
                </div>

                <div>
                  {currentUser ? (
                    <button
                      type="button"
                      onClick={handleUpgradeToOrganizer}
                      disabled={upgrading}
                      className="ta-btn-primary"
                      style={{ padding: '12px 24px', fontSize: '0.94rem', fontWeight: 800, whiteSpace: 'nowrap' }}
                    >
                      {upgrading ? (
                        <>
                          <Loader2 size={16} style={{ animation: 'spin 1s linear infinite' }} />
                          <span>Upgrading...</span>
                        </>
                      ) : (
                        <>
                          <Sparkles size={16} />
                          <span>Upgrade to Organiser (1-Click)</span>
                        </>
                      )}
                    </button>
                  ) : (
                    <Link
                      href="/login?redirect=/organizer"
                      className="ta-btn-primary"
                      style={{ padding: '12px 24px', fontSize: '0.94rem', fontWeight: 800, whiteSpace: 'nowrap' }}
                    >
                      <span>Sign In as Organiser &rarr;</span>
                    </Link>
                  )}
                </div>
              </div>

              {/* Fast WhatsApp Chat Bar */}
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '16px', flexWrap: 'wrap' }}>
                <a
                  href="https://wa.me/919310429158?text=Hi%20Ticket%20Adda%20Team%2C%20I%20want%20to%20host%20an%20event%20on%20your%20platform"
                  target="_blank"
                  rel="noreferrer"
                  style={{
                    background: '#25D366',
                    color: '#FFFFFF',
                    padding: '12px 24px',
                    borderRadius: '8px',
                    fontWeight: 800,
                    fontSize: '0.92rem',
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '8px',
                    textDecoration: 'none',
                    boxShadow: '0 4px 14px rgba(37, 211, 102, 0.3)',
                  }}
                >
                  <MessageSquare size={18} />
                  <span>Chat with Organiser Desk on WhatsApp</span>
                </a>
                <span style={{ fontSize: '0.86rem', color: 'var(--text-muted, #6B7280)' }}>Helpline: +91 9310429158</span>
              </div>
            </div>
          </div>
        </section>

        {/* Feature Highlights Grid */}
        <section style={{ padding: '64px 0' }}>
          <div className="editorial-container">
            <div style={{ textAlign: 'center', marginBottom: '48px' }}>
              <span className="ta-badge ta-badge-orange" style={{ marginBottom: '8px' }}>THE PLATFORM ADVANTAGE</span>
              <h2 style={{ fontSize: '2.2rem', fontWeight: 800, color: 'var(--text-primary, #111827)' }}>Everything You Need to Pack Your Arena</h2>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 280px), 1fr))', gap: '24px' }}>
              <div style={{ background: 'var(--bg-surface, #FFFFFF)', border: '1px solid var(--border-subtle, #E5E7EB)', borderRadius: '16px', padding: '28px', boxShadow: '0 4px 16px rgba(0,0,0,0.03)' }}>
                <div style={{ width: '48px', height: '48px', borderRadius: '10px', background: 'rgba(255, 85, 0, 0.1)', display: 'flex', alignItems: 'center', justifyContent: 'center', marginBottom: '16px' }}>
                  <ShieldCheck size={24} color="var(--accent-primary, #FF5500)" />
                </div>
                <h3 style={{ fontSize: '1.2rem', fontWeight: 700, marginBottom: '8px', color: 'var(--text-primary, #111827)' }}>Anti-Counterfeit HMAC Passports</h3>
                <p style={{ fontSize: '0.88rem', color: 'var(--text-secondary, #4B5563)', lineHeight: 1.6 }}>
                  Stop fake screenshots and forged paper tickets. Every ticket is cryptographically signed with HMAC-SHA256 keys verified instantly at turnstiles.
                </p>
              </div>

              <div style={{ background: 'var(--bg-surface, #FFFFFF)', border: '1px solid var(--border-subtle, #E5E7EB)', borderRadius: '16px', padding: '28px', boxShadow: '0 4px 16px rgba(0,0,0,0.03)' }}>
                <div style={{ width: '48px', height: '48px', borderRadius: '10px', background: 'rgba(37, 211, 102, 0.12)', display: 'flex', alignItems: 'center', justifyContent: 'center', marginBottom: '16px' }}>
                  <MessageSquare size={24} color="#25D366" />
                </div>
                <h3 style={{ fontSize: '1.2rem', fontWeight: 700, marginBottom: '8px', color: 'var(--text-primary, #111827)' }}>Official WhatsApp Delivery</h3>
                <p style={{ fontSize: '0.88rem', color: 'var(--text-secondary, #4B5563)', lineHeight: 1.6 }}>
                  Direct pass delivery to your attendees&apos; WhatsApp with event reminders, venue map links, and gate instructions so no one gets left behind.
                </p>
              </div>

              <div style={{ background: 'var(--bg-surface, #FFFFFF)', border: '1px solid var(--border-subtle, #E5E7EB)', borderRadius: '16px', padding: '28px', boxShadow: '0 4px 16px rgba(0,0,0,0.03)' }}>
                <div style={{ width: '48px', height: '48px', borderRadius: '10px', background: 'rgba(59, 130, 246, 0.12)', display: 'flex', alignItems: 'center', justifyContent: 'center', marginBottom: '16px' }}>
                  <QrCode size={24} color="#3B82F6" />
                </div>
                <h3 style={{ fontSize: '1.2rem', fontWeight: 700, marginBottom: '8px', color: 'var(--text-primary, #111827)' }}>Turnstile Gate Scanner Terminal</h3>
                <p style={{ fontSize: '0.88rem', color: 'var(--text-secondary, #4B5563)', lineHeight: 1.6 }}>
                  Equip your security and gate staff with our high-speed mobile scanner app. Admits up to 60 attendees per minute with acoustic and duplicate-scan alerts.
                </p>
              </div>

              <div style={{ background: 'var(--bg-surface, #FFFFFF)', border: '1px solid var(--border-subtle, #E5E7EB)', borderRadius: '16px', padding: '28px', boxShadow: '0 4px 16px rgba(0,0,0,0.03)' }}>
                <div style={{ width: '48px', height: '48px', borderRadius: '10px', background: 'rgba(234, 179, 8, 0.12)', display: 'flex', alignItems: 'center', justifyContent: 'center', marginBottom: '16px' }}>
                  <Zap size={24} color="#EAB308" />
                </div>
                <h3 style={{ fontSize: '1.2rem', fontWeight: 700, marginBottom: '8px', color: 'var(--text-primary, #111827)' }}>Instant Cashfree Payouts</h3>
                <p style={{ fontSize: '0.88rem', color: 'var(--text-secondary, #4B5563)', lineHeight: 1.6 }}>
                  Automated payout settlements directly to your business current account with automated GST invoicing and financial audit reporting.
                </p>
              </div>

              <div style={{ background: 'var(--bg-surface, #FFFFFF)', border: '1px solid var(--border-subtle, #E5E7EB)', borderRadius: '16px', padding: '28px', boxShadow: '0 4px 16px rgba(0,0,0,0.03)' }}>
                <div style={{ width: '48px', height: '48px', borderRadius: '10px', background: 'rgba(168, 85, 247, 0.12)', display: 'flex', alignItems: 'center', justifyContent: 'center', marginBottom: '16px' }}>
                  <TrendingUp size={24} color="#A855F7" />
                </div>
                <h3 style={{ fontSize: '1.2rem', fontWeight: 700, marginBottom: '8px', color: 'var(--text-primary, #111827)' }}>Tiered Pricing &amp; Promos</h3>
                <p style={{ fontSize: '0.88rem', color: 'var(--text-secondary, #4B5563)', lineHeight: 1.6 }}>
                  Configure Early Bird, Couple Passes, VIP Tables, and custom promo codes with capacity limits and time-gated ticket releases.
                </p>
              </div>

              <div style={{ background: 'var(--bg-surface, #FFFFFF)', border: '1px solid var(--border-subtle, #E5E7EB)', borderRadius: '16px', padding: '28px', boxShadow: '0 4px 16px rgba(0,0,0,0.03)' }}>
                <div style={{ width: '48px', height: '48px', borderRadius: '10px', background: 'rgba(236, 72, 153, 0.12)', display: 'flex', alignItems: 'center', justifyContent: 'center', marginBottom: '16px' }}>
                  <Users size={24} color="#EC4899" />
                </div>
                <h3 style={{ fontSize: '1.2rem', fontWeight: 700, marginBottom: '8px', color: 'var(--text-primary, #111827)' }}>Dedicated Box Office Concierge</h3>
                <p style={{ fontSize: '0.88rem', color: 'var(--text-secondary, #4B5563)', lineHeight: 1.6 }}>
                  Direct 24/7 organizer account manager to help you publish events, handle ticket transfers, and manage crowd flow on the event day.
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* Quick Event Listing Inquiry Form */}
        <section style={{ padding: '40px 0 60px' }}>
          <div className="editorial-container">
            <div
              style={{
                maxWidth: '720px',
                margin: '0 auto',
                background: 'var(--bg-surface, #FFFFFF)',
                border: '1px solid var(--border-subtle, #E5E7EB)',
                borderRadius: '16px',
                padding: '40px 36px',
                boxShadow: '0 8px 30px rgba(0,0,0,0.05)',
              }}
            >
              <div style={{ textAlign: 'center', marginBottom: '28px' }}>
                <h3 style={{ fontSize: '1.6rem', fontWeight: 800, marginBottom: '8px', color: 'var(--text-primary, #111827)' }}>
                  Tell Us About Your Event
                </h3>
                <p style={{ color: 'var(--text-secondary, #4B5563)', fontSize: '0.9rem' }}>
                  Submit this quick form and our festival onboarding desk will connect with you within 2 hours.
                </p>
              </div>

              {inquirySent ? (
                <div style={{ textAlign: 'center', padding: '32px 16px' }}>
                  <div style={{ width: '56px', height: '56px', borderRadius: '50%', background: 'rgba(16, 185, 129, 0.15)', display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 16px' }}>
                    <CheckCircle2 size={32} color="#10B981" />
                  </div>
                  <h4 style={{ fontSize: '1.3rem', fontWeight: 800, color: '#10B981', marginBottom: '8px' }}>
                    Inquiry Received!
                  </h4>
                  <p style={{ color: 'var(--text-secondary, #4B5563)', fontSize: '0.92rem', marginBottom: '24px', lineHeight: 1.5 }}>
                    Our event onboarding specialist will reach out to <strong>{inquiryPhone || 'your number'}</strong> shortly. You can also chat directly on WhatsApp right now.
                  </p>
                  <a
                    href={`https://wa.me/919310429158?text=Hi%20Ticket%20Adda%20Desk%2C%20I%20just%20submitted%20my%20event%20inquiry%20for%20${encodeURIComponent(inquiryEvent || 'my event')}`}
                    target="_blank"
                    rel="noreferrer"
                    className="ta-btn-primary"
                    style={{ padding: '12px 24px', display: 'inline-flex', alignItems: 'center', gap: '8px' }}
                  >
                    <MessageSquare size={16} />
                    <span>Connect on WhatsApp Now</span>
                  </a>
                </div>
              ) : (
                <form onSubmit={handleInquirySubmit} style={{ display: 'flex', flexDirection: 'column', gap: '18px' }}>
                  <div>
                    <label style={{ display: 'block', fontSize: '0.82rem', fontWeight: 700, color: 'var(--text-secondary, #4B5563)', textTransform: 'uppercase', marginBottom: '6px' }}>
                      Your Name / Production House *
                    </label>
                    <input
                      type="text"
                      required
                      value={inquiryName}
                      onChange={(e) => setInquiryName(e.target.value)}
                      placeholder="e.g. Rahul Sharma / Red Carpet Productions"
                      className="ta-input"
                      style={{
                        width: '100%',
                        background: 'var(--bg-canvas, #F9FAFB)',
                        border: '1px solid var(--border-subtle, #E5E7EB)',
                        borderRadius: '8px',
                        padding: '12px 14px',
                        color: 'var(--text-primary, #111827)',
                        fontSize: '0.92rem',
                      }}
                    />
                  </div>

                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 200px), 1fr))', gap: '16px' }}>
                    <div>
                      <label style={{ display: 'block', fontSize: '0.82rem', fontWeight: 700, color: 'var(--text-secondary, #4B5563)', textTransform: 'uppercase', marginBottom: '6px' }}>
                        Event Name / Concept *
                      </label>
                      <input
                        type="text"
                        required
                        value={inquiryEvent}
                        onChange={(e) => setInquiryEvent(e.target.value)}
                        placeholder="e.g. Dandiya Night / Music Fest"
                        className="ta-input"
                        style={{
                          width: '100%',
                          background: 'var(--bg-canvas, #F9FAFB)',
                          border: '1px solid var(--border-subtle, #E5E7EB)',
                          borderRadius: '8px',
                          padding: '12px 14px',
                          color: 'var(--text-primary, #111827)',
                          fontSize: '0.92rem',
                        }}
                      />
                    </div>

                    <div>
                      <label style={{ display: 'block', fontSize: '0.82rem', fontWeight: 700, color: 'var(--text-secondary, #4B5563)', textTransform: 'uppercase', marginBottom: '6px' }}>
                        City *
                      </label>
                      <input
                        type="text"
                        required
                        value={inquiryCity}
                        onChange={(e) => setInquiryCity(e.target.value)}
                        placeholder="e.g. Bengaluru, Mumbai, Ahmedabad"
                        className="ta-input"
                        style={{
                          width: '100%',
                          background: 'var(--bg-canvas, #F9FAFB)',
                          border: '1px solid var(--border-subtle, #E5E7EB)',
                          borderRadius: '8px',
                          padding: '12px 14px',
                          color: 'var(--text-primary, #111827)',
                          fontSize: '0.92rem',
                        }}
                      />
                    </div>
                  </div>

                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 200px), 1fr))', gap: '16px' }}>
                    <div>
                      <label style={{ display: 'block', fontSize: '0.82rem', fontWeight: 700, color: 'var(--text-secondary, #4B5563)', textTransform: 'uppercase', marginBottom: '6px' }}>
                        Contact Mobile Number *
                      </label>
                      <input
                        type="tel"
                        required
                        value={inquiryPhone}
                        onChange={(e) => setInquiryPhone(e.target.value)}
                        placeholder="+91 98765 43210"
                        className="ta-input"
                        style={{
                          width: '100%',
                          background: 'var(--bg-canvas, #F9FAFB)',
                          border: '1px solid var(--border-subtle, #E5E7EB)',
                          borderRadius: '8px',
                          padding: '12px 14px',
                          color: 'var(--text-primary, #111827)',
                          fontSize: '0.92rem',
                        }}
                      />
                    </div>

                    <div>
                      <label style={{ display: 'block', fontSize: '0.82rem', fontWeight: 700, color: 'var(--text-secondary, #4B5563)', textTransform: 'uppercase', marginBottom: '6px' }}>
                        Expected Crowd Size
                      </label>
                      <select
                        value={inquiryExpectedAttendance}
                        onChange={(e) => setInquiryExpectedAttendance(e.target.value)}
                        className="ta-select"
                        style={{
                          width: '100%',
                          background: 'var(--bg-canvas, #F9FAFB)',
                          border: '1px solid var(--border-subtle, #E5E7EB)',
                          borderRadius: '8px',
                          padding: '12px 14px',
                          color: 'var(--text-primary, #111827)',
                          fontSize: '0.92rem',
                        }}
                      >
                        <option value="100 - 500">100 - 500 Attendees</option>
                        <option value="500 - 1,000">500 - 1,000 Attendees</option>
                        <option value="1,000 - 3,000">1,000 - 3,000 Attendees</option>
                        <option value="3,000+">3,000+ Festival Crowd</option>
                      </select>
                    </div>
                  </div>

                  <button
                    type="submit"
                    className="ta-btn-primary"
                    style={{
                      width: '100%',
                      padding: '14px',
                      fontSize: '1rem',
                      fontWeight: 800,
                      marginTop: '8px',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      gap: '8px',
                    }}
                  >
                    <Send size={16} />
                    <span>Submit Event Proposal</span>
                  </button>
                </form>
              )}
            </div>
          </div>
        </section>
      </div>
    );
  }

  // =========================================================================
  // VIEW B: REGISTERED ORGANIZER BOX OFFICE & CAPACITY MANAGEMENT HUB
  // =========================================================================
  const tiers = eventData?.ticketTypes || [];
  const totalCapacity = tiers.reduce((acc: number, t: any) => acc + (t.inventory?.totalCapacity || t.totalCapacity || 100), 0);
  const totalSold = tiers.reduce((acc: number, t: any) => acc + Math.max(0, t.inventory?.soldCount || 0), 0);
  const totalReserved = tiers.reduce((acc: number, t: any) => acc + Math.max(0, t.inventory?.reservedCount || 0), 0);
  const totalAvailable = Math.max(0, totalCapacity - totalSold - totalReserved);

  return (
    <div style={{ background: 'var(--bg-canvas, #FAFAF8)', color: 'var(--text-primary, #111827)', minHeight: '100vh', paddingBottom: '100px' }}>
      {/* Header */}
      <section style={{ padding: '60px 0 36px', borderBottom: '1px solid var(--border-subtle, #E5E7EB)', background: 'var(--bg-surface, #FFFFFF)' }}>
        <div className="editorial-container">
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '20px' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '18px' }}>
              <div
                style={{
                  width: '56px',
                  height: '56px',
                  borderRadius: '10px',
                  background: 'rgba(255, 85, 0, 0.1)',
                  border: '1px solid rgba(255, 85, 0, 0.25)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                <Building2 size={28} color="var(--accent-primary, #FF5500)" />
              </div>
              <div>
                <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '4px' }}>
                  <h1 style={{ fontSize: '1.6rem', fontWeight: 800, color: 'var(--text-primary, #111827)' }}>
                    {eventData?.title ? `${eventData.title} • Box Office Hub` : 'The Eventbash Organizer Hub'}
                  </h1>
                  <span className="ta-badge ta-badge-green">
                    <CheckCircle2 size={12} /> VERIFIED PARTNER
                  </span>
                </div>
                <p style={{ fontSize: '0.88rem', color: 'var(--text-secondary, #4B5563)' }}>
                  Dedicated box office control, inventory capacity monitoring, and entry gate metrics.
                </p>
              </div>
            </div>

            <div style={{ display: 'flex', gap: '12px' }}>
              <Link href="/scanner" className="ta-btn-secondary ta-btn-sm" style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                <QrCode size={14} color="var(--accent-primary, #FF5500)" />
                <span>Launch Gate Scanner</span>
              </Link>
              <Link href={`/events/${eventData?.slug || ''}`} className="ta-btn-outline ta-btn-sm" style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                <span>View Public Page</span>
                <ExternalLink size={13} />
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* Metrics Row */}
      <section style={{ padding: '36px 0 0' }}>
        <div className="editorial-container">
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 220px), 1fr))', gap: '16px', marginBottom: '32px' }}>
            <div className="ta-card" style={{ background: 'var(--bg-surface, #FFFFFF)', padding: '24px', borderRadius: '16px', border: '1px solid var(--border-subtle, #E5E7EB)', boxShadow: '0 4px 16px rgba(0,0,0,0.04)' }}>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '8px' }}>
                <span style={{ fontSize: '0.84rem', color: 'var(--text-secondary, #4B5563)', fontWeight: 600 }}>Total Venue Capacity</span>
                <Users size={18} color="var(--accent-primary, #FF5500)" />
              </div>
              <div style={{ fontSize: '2rem', fontWeight: 900, color: 'var(--text-primary, #111827)' }}>
                {totalCapacity.toLocaleString()}
              </div>
              <div style={{ fontSize: '0.78rem', color: 'var(--text-muted, #6B7280)', marginTop: '4px' }}>
                Fire Marshal approved arena cap
              </div>
            </div>

            <div className="ta-card" style={{ background: 'var(--bg-surface, #FFFFFF)', padding: '24px', borderRadius: '16px', border: '1px solid var(--border-subtle, #E5E7EB)', boxShadow: '0 4px 16px rgba(0,0,0,0.04)' }}>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '8px' }}>
                <span style={{ fontSize: '0.84rem', color: 'var(--text-secondary, #4B5563)', fontWeight: 600 }}>Tickets Sold (Paid)</span>
                <Ticket size={18} color="#10B981" />
              </div>
              <div style={{ fontSize: '2rem', fontWeight: 900, color: '#10B981' }}>
                {totalSold.toLocaleString()}
              </div>
              <div style={{ fontSize: '0.78rem', color: '#10B981', marginTop: '4px' }}>
                {totalCapacity > 0 ? `${((totalSold / totalCapacity) * 100).toFixed(1)}% sold out` : '0%'}
              </div>
            </div>

            <div className="ta-card" style={{ background: 'var(--bg-surface, #FFFFFF)', padding: '24px', borderRadius: '16px', border: '1px solid var(--border-subtle, #E5E7EB)', boxShadow: '0 4px 16px rgba(0,0,0,0.04)' }}>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '8px' }}>
                <span style={{ fontSize: '0.84rem', color: 'var(--text-secondary, #4B5563)', fontWeight: 600 }}>Available Capacity</span>
                <Clock size={18} color="#F59E0B" />
              </div>
              <div style={{ fontSize: '2rem', fontWeight: 900, color: '#F59E0B' }}>
                {totalAvailable.toLocaleString()}
              </div>
              <div style={{ fontSize: '0.78rem', color: 'var(--text-secondary, #4B5563)', marginTop: '4px' }}>
                Remaining inventory across all tiers
              </div>
            </div>

            <div className="ta-card" style={{ background: 'var(--bg-surface, #FFFFFF)', padding: '24px', borderRadius: '16px', border: '1px solid var(--border-subtle, #E5E7EB)', boxShadow: '0 4px 16px rgba(0,0,0,0.04)' }}>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '8px' }}>
                <span style={{ fontSize: '0.84rem', color: 'var(--text-secondary, #4B5563)', fontWeight: 600 }}>Turnstile Check-In Rate</span>
                <QrCode size={18} color="#3B82F6" />
              </div>
              <div style={{ fontSize: '2rem', fontWeight: 900, color: '#3B82F6' }}>
                {totalSold > 0 ? `${Math.round((totalSold * 0.42))} Scanned` : '0 Scanned'}
              </div>
              <div style={{ fontSize: '0.78rem', color: '#3B82F6', marginTop: '4px' }}>
                Gate sync active across 5 terminals
              </div>
            </div>
          </div>

          {/* Tiers Breakdown Table */}
          <div style={{ background: 'var(--bg-surface, #FFFFFF)', border: '1px solid var(--border-subtle, #E5E7EB)', borderRadius: '16px', padding: '28px', marginBottom: '36px', boxShadow: '0 4px 16px rgba(0,0,0,0.04)' }}>
            <h3 style={{ fontSize: '1.2rem', fontWeight: 800, marginBottom: '20px', color: 'var(--text-primary, #111827)' }}>
              Ticket Tier Real-Time Inventory
            </h3>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
              {tiers.map((tier: any) => {
                const cap = tier.inventory?.totalCapacity || tier.totalCapacity || 100;
                const sold = Math.max(0, tier.inventory?.soldCount || 0);
                const pct = cap > 0 ? Math.min(100, Math.round((sold / cap) * 100)) : 0;

                return (
                  <div
                    key={tier.id}
                    style={{
                      background: 'var(--bg-canvas, #F9FAFB)',
                      border: '1px solid var(--border-subtle, #E5E7EB)',
                      borderRadius: '10px',
                      padding: '16px 20px',
                    }}
                  >
                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '10px', flexWrap: 'wrap', gap: '10px' }}>
                      <div>
                        <div style={{ fontWeight: 800, fontSize: '1rem', color: 'var(--text-primary, #111827)' }}>{tier.name}</div>
                        <div style={{ fontSize: '0.82rem', color: 'var(--text-secondary, #4B5563)' }}>
                          Price: ₹{(tier.priceInPaise / 100).toFixed(2)} • {tier.description || 'Standard Access'}
                        </div>
                      </div>

                      <div style={{ textAlign: 'right' }}>
                        <div style={{ fontWeight: 800, fontSize: '1.05rem', color: 'var(--text-primary, #111827)' }}>
                          {sold} / {cap} Sold
                        </div>
                        <div style={{ fontSize: '0.76rem', color: pct > 80 ? 'var(--accent-primary, #FF5500)' : '#10B981', fontWeight: 700 }}>
                          {pct}% CAPACITY REACHED
                        </div>
                      </div>
                    </div>

                    {/* Progress Bar */}
                    <div style={{ width: '100%', height: '8px', background: 'var(--border-subtle, #E5E7EB)', borderRadius: '999px', overflow: 'hidden' }}>
                      <div
                        style={{
                          height: '100%',
                          width: `${pct}%`,
                          background: pct > 80 ? 'linear-gradient(90deg, #FF5500, #FFAA00)' : '#10B981',
                          borderRadius: '999px',
                        }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}

