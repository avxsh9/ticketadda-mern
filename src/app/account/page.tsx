'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  User,
  Ticket,
  Clock,
  ShieldCheck,
  MapPin,
  Calendar,
  ArrowRight,
  LogOut,
  Sparkles,
  ShoppingBag,
  Package,
  CheckCircle2,
  ExternalLink,
} from 'lucide-react';

interface OrderItem {
  id: string;
  orderNumber: string;
  totalAmountInPaise: number;
  status: string;
  createdAt: string;
  event: {
    id: string;
    title: string;
    slug: string;
    bannerUrl: string;
    startDate: string;
    venue: { name: string; city: string };
  };
  tickets: {
    id: string;
    ticketCode: string;
    attendeeName: string;
    status: string;
    ticketType: { name: string };
  }[];
}

interface UserProfile {
  id: string;
  name: string;
  email: string;
  phone?: string;
  role: string;
  isEmailVerified: boolean;
  isPhoneVerified: boolean;
  createdAt: string;
  orders: OrderItem[];
}

export default function AccountPage() {
  const router = useRouter();
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<'ORDERS' | 'PROFILE' | 'MARKETPLACE'>('ORDERS');

  useEffect(() => {
    fetch('/api/auth/me')
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (data?.user) {
          setProfile(data.user);
        } else {
          router.push('/login?redirect=/account');
        }
      })
      .catch(() => router.push('/login?redirect=/account'))
      .finally(() => setLoading(false));
  }, [router]);

  const handleLogout = async () => {
    await fetch('/api/auth/logout', { method: 'POST' });
    window.location.href = '/';
  };

  if (loading) {
    return (
      <div style={{ background: 'var(--bg-canvas, #FAFAF8)', color: 'var(--text-primary, #111827)', minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
        <div style={{ textAlign: 'center', color: 'var(--text-secondary, #4B5563)' }}>Loading your Ticket Adda profile...</div>
      </div>
    );
  }

  if (!profile) return null;

  return (
    <div style={{ background: 'var(--bg-canvas, #FAFAF8)', color: 'var(--text-primary, #111827)', minHeight: '100vh', paddingBottom: '100px' }}>
      {/* Account Hero Header */}
      <section style={{ padding: '60px 0 36px', borderBottom: '1px solid var(--border-subtle, #E5E7EB)', background: 'var(--bg-surface, #FFFFFF)' }}>
        <div className="editorial-container">
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '20px' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '20px' }}>
              <div
                style={{
                  width: '64px',
                  height: '64px',
                  borderRadius: '50%',
                  background: 'linear-gradient(135deg, var(--accent-primary, #FF5500) 0%, #CC4400 100%)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  fontSize: '1.6rem',
                  fontWeight: 800,
                  color: '#FFFFFF',
                  boxShadow: '0 8px 24px rgba(255, 85, 0, 0.25)',
                }}
              >
                {profile.name.charAt(0).toUpperCase()}
              </div>

              <div>
                <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '4px' }}>
                  <h1 style={{ fontSize: '1.6rem', fontWeight: 800, letterSpacing: '-0.02em', color: 'var(--text-primary, #111827)' }}>
                    {profile.name}
                  </h1>
                  <span className="ta-badge ta-badge-orange">
                    {profile.role.replace('_', ' ')}
                  </span>
                </div>
                <div style={{ fontSize: '0.88rem', color: 'var(--text-secondary, #4B5563)' }}>
                  {profile.email} {profile.phone && `• ${profile.phone}`}
                </div>
              </div>
            </div>

            <button onClick={handleLogout} className="ta-btn-secondary ta-btn-sm" style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
              <LogOut size={14} />
              <span>Sign Out</span>
            </button>
          </div>

          {/* Navigation Tabs */}
          <div style={{ display: 'flex', gap: '8px', marginTop: '36px', borderBottom: '1px solid var(--border-subtle, #E5E7EB)', overflowX: 'auto', WebkitOverflowScrolling: 'touch' }}>
            <button
              onClick={() => setActiveTab('ORDERS')}
              style={{
                background: 'none',
                border: 'none',
                borderBottom: `2px solid ${activeTab === 'ORDERS' ? 'var(--accent-primary, #FF5500)' : 'transparent'}`,
                padding: '12px 16px',
                color: activeTab === 'ORDERS' ? 'var(--text-primary, #111827)' : 'var(--text-secondary, #4B5563)',
                fontWeight: activeTab === 'ORDERS' ? 700 : 500,
                fontSize: '0.92rem',
                cursor: 'pointer',
                display: 'flex',
                alignItems: 'center',
                gap: '8px',
              }}
            >
              <Ticket size={16} color={activeTab === 'ORDERS' ? 'var(--accent-primary, #FF5500)' : '#9CA3AF'} />
              <span>My Orders & Passes ({profile.orders.length})</span>
            </button>

            <button
              onClick={() => setActiveTab('PROFILE')}
              style={{
                background: 'none',
                border: 'none',
                borderBottom: `2px solid ${activeTab === 'PROFILE' ? 'var(--accent-primary, #FF5500)' : 'transparent'}`,
                padding: '12px 16px',
                color: activeTab === 'PROFILE' ? 'var(--text-primary, #111827)' : 'var(--text-secondary, #4B5563)',
                fontWeight: activeTab === 'PROFILE' ? 700 : 500,
                fontSize: '0.92rem',
                cursor: 'pointer',
                display: 'flex',
                alignItems: 'center',
                gap: '8px',
              }}
            >
              <User size={16} color={activeTab === 'PROFILE' ? 'var(--accent-primary, #FF5500)' : '#9CA3AF'} />
              <span>Profile & Security</span>
            </button>

            <button
              onClick={() => setActiveTab('MARKETPLACE')}
              style={{
                background: 'none',
                border: 'none',
                borderBottom: `2px solid ${activeTab === 'MARKETPLACE' ? 'var(--accent-primary, #FF5500)' : 'transparent'}`,
                padding: '12px 16px',
                color: activeTab === 'MARKETPLACE' ? 'var(--text-primary, #111827)' : 'var(--text-secondary, #4B5563)',
                fontWeight: activeTab === 'MARKETPLACE' ? 700 : 500,
                fontSize: '0.92rem',
                cursor: 'pointer',
                display: 'flex',
                alignItems: 'center',
                gap: '8px',
              }}
            >
              <ShoppingBag size={16} color={activeTab === 'MARKETPLACE' ? 'var(--accent-primary, #FF5500)' : '#9CA3AF'} />
              <span>Resale & Requests</span>
              <span className="ta-badge ta-badge-orange" style={{ fontSize: '0.65rem', padding: '1px 5px' }}>BETA</span>
            </button>
          </div>
        </div>
      </section>

      {/* Main Content Area */}
      <section style={{ padding: '48px 0' }}>
        <div className="editorial-container">
          {/* TAB 1: ORDERS & PASSES */}
          {activeTab === 'ORDERS' && (
            <div>
              <div style={{ marginBottom: '24px' }}>
                <h2 style={{ fontSize: '1.4rem', fontWeight: 800, marginBottom: '6px', color: 'var(--text-primary, #111827)' }}>Your Booked Experiences</h2>
                <p style={{ fontSize: '0.9rem', color: 'var(--text-secondary, #4B5563)' }}>All confirmed festival bookings, digital passes, and gate QR credentials.</p>
              </div>

              {profile.orders.length === 0 ? (
                <div className="ta-empty-state" style={{ background: 'var(--bg-surface, #FFFFFF)', border: '1px solid var(--border-subtle, #E5E7EB)', borderRadius: '16px', padding: '40px 24px' }}>
                  <Ticket size={40} color="var(--accent-primary, #FF5500)" style={{ margin: '0 auto 16px' }} />
                  <h3 style={{ color: 'var(--text-primary, #111827)' }}>No bookings found</h3>
                  <p style={{ color: 'var(--text-secondary, #4B5563)' }}>You haven&apos;t booked any tickets yet. Explore upcoming festivals and grab your pass!</p>
                  <Link href="/events" className="ta-btn-primary">
                    Explore Events
                  </Link>
                </div>
              ) : (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
                  {profile.orders.map((order) => {
                    const eventDate = new Date(order.event.startDate).toLocaleDateString('en-US', {
                      weekday: 'short',
                      month: 'short',
                      day: 'numeric',
                      year: 'numeric',
                    });

                    return (
                      <div key={order.id} className="ta-card" style={{ padding: '24px', background: 'var(--bg-surface, #FFFFFF)', border: '1px solid var(--border-subtle, #E5E7EB)', borderRadius: '16px', boxShadow: '0 4px 16px rgba(0,0,0,0.04)' }}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: '16px', borderBottom: '1px solid var(--border-subtle, #E5E7EB)', paddingBottom: '18px', marginBottom: '18px' }}>
                          <div>
                            <div style={{ fontSize: '0.78rem', color: 'var(--text-muted, #6B7280)', textTransform: 'uppercase', letterSpacing: '0.04em', marginBottom: '4px' }}>
                              Order #{order.orderNumber} • {new Date(order.createdAt).toLocaleDateString('en-US')}
                            </div>
                            <h3 style={{ fontSize: '1.25rem', fontWeight: 700, color: 'var(--text-primary, #111827)' }}>
                              {order.event.title}
                            </h3>
                            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '0.84rem', color: 'var(--text-secondary, #4B5563)', marginTop: '6px' }}>
                              <Calendar size={13} color="var(--accent-primary, #FF5500)" />
                              <span>{eventDate}</span>
                              <span>•</span>
                              <MapPin size={13} color="var(--accent-primary, #FF5500)" />
                              <span>{order.event.venue?.name}, {order.event.venue?.city}</span>
                            </div>
                          </div>

                          <div style={{ textAlign: 'right' }}>
                            <div style={{ fontSize: '1.3rem', fontWeight: 800, color: 'var(--text-primary, #111827)' }}>
                              ₹{(order.totalAmountInPaise / 100).toFixed(2)}
                            </div>
                            <span className="ta-badge ta-badge-green" style={{ marginTop: '4px' }}>
                              {order.status}
                            </span>
                          </div>
                        </div>

                        {/* Individual Tickets */}
                        <div>
                          <div style={{ fontSize: '0.82rem', fontWeight: 700, textTransform: 'uppercase', color: 'var(--text-secondary, #4B5563)', letterSpacing: '0.05em', marginBottom: '12px' }}>
                            Issued Gate Passes ({order.tickets.length})
                          </div>
                          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(min(100%, 260px), 1fr))', gap: '14px' }}>
                            {order.tickets.map((t) => (
                              <div
                                key={t.id}
                                style={{
                                  background: 'var(--bg-canvas, #F9FAFB)',
                                  border: '1px solid var(--border-subtle, #E5E7EB)',
                                  borderRadius: '8px',
                                  padding: '14px 16px',
                                  display: 'flex',
                                  alignItems: 'center',
                                  justifyContent: 'space-between',
                                }}
                              >
                                <div>
                                  <div style={{ fontSize: '0.88rem', fontWeight: 700, color: 'var(--text-primary, #111827)' }}>
                                    {t.ticketType.name}
                                  </div>
                                  <div style={{ fontSize: '0.78rem', color: 'var(--text-secondary, #4B5563)' }}>
                                    Attendee: {t.attendeeName}
                                  </div>
                                  <div style={{ fontSize: '0.74rem', color: 'var(--accent-primary, #FF5500)', fontFamily: 'var(--font-mono)', marginTop: '2px', fontWeight: 600 }}>
                                    {t.ticketCode}
                                  </div>
                                </div>

                                <Link
                                  href={`/tickets/${t.ticketCode}`}
                                  className="ta-btn-outline ta-btn-sm"
                                  style={{ padding: '6px 10px', fontSize: '0.78rem' }}
                                >
                                  <span>View Pass</span>
                                  <ExternalLink size={11} />
                                </Link>
                              </div>
                            ))}
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}

          {/* TAB 2: PROFILE & SECURITY */}
          {activeTab === 'PROFILE' && (
            <div style={{ maxWidth: '680px' }}>
              <div style={{ marginBottom: '24px' }}>
                <h2 style={{ fontSize: '1.4rem', fontWeight: 800, marginBottom: '6px', color: 'var(--text-primary, #111827)' }}>Profile Information</h2>
                <p style={{ fontSize: '0.9rem', color: 'var(--text-secondary, #4B5563)' }}>Manage your verified customer details and authentication state.</p>
              </div>

              <div className="ta-card" style={{ display: 'flex', flexDirection: 'column', gap: '20px', background: 'var(--bg-surface, #FFFFFF)', border: '1px solid var(--border-subtle, #E5E7EB)', borderRadius: '16px', padding: '28px' }}>
                <div>
                  <label style={{ fontSize: '0.82rem', fontWeight: 700, color: 'var(--text-secondary, #4B5563)', textTransform: 'uppercase', display: 'block', marginBottom: '6px' }}>
                    Full Legal Name
                  </label>
                  <input type="text" value={profile.name} readOnly className="ta-input" style={{ background: 'var(--bg-canvas, #F9FAFB)', border: '1px solid var(--border-subtle, #E5E7EB)', color: 'var(--text-primary, #111827)' }} />
                </div>

                <div>
                  <label style={{ fontSize: '0.82rem', fontWeight: 700, color: 'var(--text-secondary, #4B5563)', textTransform: 'uppercase', display: 'block', marginBottom: '6px' }}>
                    Email Address
                  </label>
                  <div style={{ display: 'flex', gap: '10px', alignItems: 'center' }}>
                    <input type="email" value={profile.email} readOnly className="ta-input" style={{ background: 'var(--bg-canvas, #F9FAFB)', border: '1px solid var(--border-subtle, #E5E7EB)', color: 'var(--text-primary, #111827)' }} />
                    <span className="ta-badge ta-badge-green" style={{ flexShrink: 0 }}>
                      <CheckCircle2 size={12} /> Verified
                    </span>
                  </div>
                </div>

                <div>
                  <label style={{ fontSize: '0.82rem', fontWeight: 700, color: 'var(--text-secondary, #4B5563)', textTransform: 'uppercase', display: 'block', marginBottom: '6px' }}>
                    Registered Mobile / WhatsApp
                  </label>
                  <input type="text" value={profile.phone || 'Not provided'} readOnly className="ta-input" style={{ background: 'var(--bg-canvas, #F9FAFB)', border: '1px solid var(--border-subtle, #E5E7EB)', color: 'var(--text-primary, #111827)' }} />
                </div>

                <div>
                  <label style={{ fontSize: '0.82rem', fontWeight: 700, color: 'var(--text-secondary, #4B5563)', textTransform: 'uppercase', display: 'block', marginBottom: '6px' }}>
                    Account Role
                  </label>
                  <div>
                    <span className="ta-badge ta-badge-orange">
                      {profile.role.replace('_', ' ')}
                    </span>
                  </div>
                </div>

                <div style={{ borderTop: '1px solid var(--border-subtle, #E5E7EB)', paddingTop: '20px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <span style={{ fontSize: '0.84rem', color: 'var(--text-muted, #6B7280)' }}>
                    Member since {new Date(profile.createdAt).toLocaleDateString('en-US', { month: 'long', year: 'numeric' })}
                  </span>
                  <button onClick={handleLogout} className="ta-btn-danger ta-btn-sm">
                    Sign Out of Ticket Adda
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* TAB 3: RESALE & REQUESTS MARKETPLACE */}
          {activeTab === 'MARKETPLACE' && (
            <div style={{ maxWidth: '800px' }}>
              <div style={{ marginBottom: '24px' }}>
                <div style={{ display: 'inline-flex', alignItems: 'center', gap: '8px', marginBottom: '10px' }}>
                  <span className="ta-badge ta-badge-orange">MARKETPLACE ROADMAP</span>
                  <span style={{ fontSize: '0.84rem', color: 'var(--text-secondary, #4B5563)' }}>Dandiya First, Marketplace Future</span>
                </div>
                <h2 style={{ fontSize: '1.4rem', fontWeight: 800, marginBottom: '6px', color: 'var(--text-primary, #111827)' }}>Secondary Ticket Adda</h2>
                <p style={{ fontSize: '0.9rem', color: 'var(--text-secondary, #4B5563)' }}>
                  In accordance with Ticket Adda&apos;s product vision, users will soon be able to legally resell unused passes and request sold-out tickets with escrow guarantees.
                </p>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 280px), 1fr))', gap: '20px' }}>
                {/* Resale Card */}
                <div className="ta-card" style={{ display: 'flex', flexDirection: 'column', background: 'var(--bg-surface, #FFFFFF)', border: '1px solid var(--border-subtle, #E5E7EB)', borderRadius: '16px', padding: '24px' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '14px' }}>
                    <ShoppingBag size={20} color="var(--accent-primary, #FF5500)" />
                    <h3 style={{ fontSize: '1.15rem', fontWeight: 700, color: 'var(--text-primary, #111827)' }}>Sell Tickets You Can&apos;t Use</h3>
                  </div>
                  <p style={{ fontSize: '0.88rem', color: 'var(--text-secondary, #4B5563)', lineHeight: 1.55, marginBottom: '20px', flex: 1 }}>
                    Got surplus passes or cannot attend an event? List your verified passes at face value without scalping. Secure payout directly to your bank account.
                  </p>
                  <Link href="/my-listings" className="ta-btn-primary ta-btn-sm">
                    <span>Explore Resale Listings (Beta)</span>
                    <ArrowRight size={13} />
                  </Link>
                </div>

                {/* Request Card */}
                <div className="ta-card" style={{ display: 'flex', flexDirection: 'column', background: 'var(--bg-surface, #FFFFFF)', border: '1px solid var(--border-subtle, #E5E7EB)', borderRadius: '16px', padding: '24px' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '14px' }}>
                    <Package size={20} color="#F59E0B" />
                    <h3 style={{ fontSize: '1.15rem', fontWeight: 700, color: 'var(--text-primary, #111827)' }}>Request Sold-Out Tickets</h3>
                  </div>
                  <p style={{ fontSize: '0.88rem', color: 'var(--text-secondary, #4B5563)', lineHeight: 1.55, marginBottom: '20px', flex: 1 }}>
                    Did an arena concert or festival sell out before you could book? Post a buyer request and get notified instantly when another fan lists a ticket.
                  </p>
                  <Link href="/my-requests" className="ta-btn-secondary ta-btn-sm">
                    <span>Explore Ticket Requests (Beta)</span>
                    <ArrowRight size={13} />
                  </Link>
                </div>
              </div>
            </div>
          )}
        </div>
      </section>
    </div>
  );
}

