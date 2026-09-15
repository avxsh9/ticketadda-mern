'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import {
  Package,
  Sparkles,
  Bell,
  CheckCircle2,
  Plus,
  ArrowRight,
  AlertCircle,
  Clock,
  MapPin,
} from 'lucide-react';

interface MockRequest {
  id: string;
  eventName: string;
  city: string;
  ticketTier: string;
  quantity: number;
  maxBudgetPerTicket: number;
  status: 'PENDING_MATCH' | 'MATCH_FOUND';
  dateRequested: string;
}

export default function MyRequestsPage() {
  const [showModal, setShowModal] = useState(false);
  const [eventName, setEventName] = useState('The Eventbash Dandiya Night 2026');
  const [ticketTier, setTicketTier] = useState('VIP Garba Arena');
  const [quantity, setQuantity] = useState('2');
  const [maxBudget, setMaxBudget] = useState('999');
  const [requests, setRequests] = useState<MockRequest[]>([
    {
      id: 'REQ-44019',
      eventName: 'The Eventbash Dandiya Night 2026',
      city: 'Bengaluru',
      ticketTier: 'VIP Garba Arena',
      quantity: 2,
      maxBudgetPerTicket: 999,
      status: 'PENDING_MATCH',
      dateRequested: '2026-09-12',
    },
  ]);
  const [submitted, setSubmitted] = useState(false);

  const handleCreateRequest = (e: React.FormEvent) => {
    e.preventDefault();
    const newR: MockRequest = {
      id: `REQ-${Math.floor(10000 + Math.random() * 90000)}`,
      eventName,
      city: 'Bengaluru',
      ticketTier,
      quantity: parseInt(quantity) || 1,
      maxBudgetPerTicket: parseInt(maxBudget) || 999,
      status: 'PENDING_MATCH',
      dateRequested: new Date().toISOString().split('T')[0],
    };
    setRequests([newR, ...requests]);
    setSubmitted(true);
    setTimeout(() => {
      setSubmitted(false);
      setShowModal(false);
    }, 1500);
  };

  return (
    <div style={{ background: 'var(--bg-canvas, #FAFAF8)', color: 'var(--text-primary, #111827)', minHeight: '100vh', paddingBottom: '100px' }}>
      {/* Header */}
      <section style={{ padding: '60px 0 36px', borderBottom: '1px solid var(--border-subtle, #E5E7EB)', background: 'var(--bg-surface, #FFFFFF)' }}>
        <div className="editorial-container">
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '20px' }}>
            <div>
              <div style={{ display: 'inline-flex', alignItems: 'center', gap: '8px', marginBottom: '12px' }}>
                <span className="ta-badge ta-badge-orange">COMING SOON</span>
                <span style={{ fontSize: '0.84rem', color: 'var(--text-secondary, #4B5563)' }}>Waitlist &amp; Demand Aggregator</span>
              </div>
              <h1 style={{ fontSize: 'clamp(2rem, 4vw, 3rem)', fontWeight: 800, textTransform: 'uppercase', letterSpacing: '-0.03em', marginBottom: '12px', color: 'var(--text-primary, #111827)' }}>
                REQUEST <span style={{ color: 'var(--accent-primary, #FF5500)' }}>SOLD-OUT TICKETS</span>
              </h1>
              <p style={{ fontSize: '1rem', color: 'var(--text-secondary, #4B5563)', maxWidth: '680px', lineHeight: 1.6 }}>
                Missed out on tickets before an event sold out? Create a verified buyer request. As soon as another ticket holder lists their pass, our matching engine locks it for you.
              </p>
            </div>

            <button onClick={() => setShowModal(true)} className="ta-btn-primary">
              <Plus size={16} />
              <span>Post Request (Preview)</span>
            </button>
          </div>
        </div>
      </section>

      {/* Main Content */}
      <section style={{ padding: '48px 0' }}>
        <div className="editorial-container">
          {/* Phase 1 Banner */}
          <div
            className="ta-card"
            style={{
              background: 'rgba(245, 158, 11, 0.06)',
              border: '1px solid rgba(245, 158, 11, 0.25)',
              borderRadius: '16px',
              padding: '24px',
              marginBottom: '36px',
              display: 'flex',
              alignItems: 'flex-start',
              gap: '16px',
            }}
          >
            <AlertCircle size={22} color="#F59E0B" style={{ flexShrink: 0, marginTop: '2px' }} />
            <div>
              <h3 style={{ fontSize: '1.05rem', fontWeight: 700, color: 'var(--text-primary, #111827)', marginBottom: '6px' }}>
                Automated Fair-Match Protocol
              </h3>
              <p style={{ fontSize: '0.88rem', color: 'var(--text-secondary, #4B5563)', lineHeight: 1.6 }}>
                Requests are matched on a strictly first-come, first-served basis. Verified sellers are prohibited from auctioning or charging premiums above face value.
              </p>
            </div>
          </div>

          {/* Three Steps */}
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 260px), 1fr))', gap: '20px', marginBottom: '48px' }}>
            <div className="ta-card" style={{ background: 'var(--bg-surface, #FFFFFF)', border: '1px solid var(--border-subtle, #E5E7EB)', borderRadius: '16px', padding: '24px' }}>
              <div style={{ width: '40px', height: '40px', borderRadius: '8px', background: 'rgba(255, 85, 0, 0.1)', display: 'flex', alignItems: 'center', justifyContent: 'center', marginBottom: '14px' }}>
                <Package size={20} color="var(--accent-primary, #FF5500)" />
              </div>
              <h4 style={{ fontSize: '1.05rem', fontWeight: 700, marginBottom: '8px', color: 'var(--text-primary, #111827)' }}>1. Post Your Request</h4>
              <p style={{ fontSize: '0.86rem', color: 'var(--text-secondary, #4B5563)', lineHeight: 1.5 }}>
                Specify which event, pass tier, and quantity you need. Set your budget limit up to face value.
              </p>
            </div>

            <div className="ta-card" style={{ background: 'var(--bg-surface, #FFFFFF)', border: '1px solid var(--border-subtle, #E5E7EB)', borderRadius: '16px', padding: '24px' }}>
              <div style={{ width: '40px', height: '40px', borderRadius: '8px', background: 'rgba(16, 185, 129, 0.1)', display: 'flex', alignItems: 'center', justifyContent: 'center', marginBottom: '14px' }}>
                <Bell size={20} color="#10B981" />
              </div>
              <h4 style={{ fontSize: '1.05rem', fontWeight: 700, marginBottom: '8px', color: 'var(--text-primary, #111827)' }}>2. Instant Notification</h4>
              <p style={{ fontSize: '0.86rem', color: 'var(--text-secondary, #4B5563)', lineHeight: 1.5 }}>
                When another attendee lists an unused pass that matches your criteria, you get an immediate alert via Email &amp; SMS.
              </p>
            </div>

            <div className="ta-card" style={{ background: 'var(--bg-surface, #FFFFFF)', border: '1px solid var(--border-subtle, #E5E7EB)', borderRadius: '16px', padding: '24px' }}>
              <div style={{ width: '40px', height: '40px', borderRadius: '8px', background: 'rgba(245, 158, 11, 0.1)', display: 'flex', alignItems: 'center', justifyContent: 'center', marginBottom: '14px' }}>
                <CheckCircle2 size={20} color="#F59E0B" />
              </div>
              <h4 style={{ fontSize: '1.05rem', fontWeight: 700, marginBottom: '8px', color: 'var(--text-primary, #111827)' }}>3. Guaranteed Re-issuance</h4>
              <p style={{ fontSize: '0.86rem', color: 'var(--text-secondary, #4B5563)', lineHeight: 1.5 }}>
                Payment is held in escrow until the old pass is invalidated and your new unique digital pass with HMAC QR is delivered.
              </p>
            </div>
          </div>

          {/* Table */}
          <div>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '20px' }}>
              <h3 style={{ fontSize: '1.3rem', fontWeight: 800, color: 'var(--text-primary, #111827)' }}>Your Active Ticket Requests</h3>
              <span style={{ fontSize: '0.85rem', color: 'var(--text-secondary, #4B5563)' }}>{requests.length} active preview requests</span>
            </div>

            <div className="ta-table-container" style={{ background: 'var(--bg-surface, #FFFFFF)', border: '1px solid var(--border-subtle, #E5E7EB)', borderRadius: '12px', overflow: 'hidden' }}>
              <table className="ta-table" style={{ width: '100%', borderCollapse: 'collapse' }}>
                <thead>
                  <tr style={{ background: 'var(--bg-canvas, #F9FAFB)', borderBottom: '1px solid var(--border-subtle, #E5E7EB)' }}>
                    <th style={{ padding: '12px 16px', textAlign: 'left', fontSize: '0.82rem', color: 'var(--text-secondary, #4B5563)' }}>Request ID</th>
                    <th style={{ padding: '12px 16px', textAlign: 'left', fontSize: '0.82rem', color: 'var(--text-secondary, #4B5563)' }}>Event</th>
                    <th style={{ padding: '12px 16px', textAlign: 'left', fontSize: '0.82rem', color: 'var(--text-secondary, #4B5563)' }}>City</th>
                    <th style={{ padding: '12px 16px', textAlign: 'left', fontSize: '0.82rem', color: 'var(--text-secondary, #4B5563)' }}>Tier Wanted</th>
                    <th style={{ padding: '12px 16px', textAlign: 'left', fontSize: '0.82rem', color: 'var(--text-secondary, #4B5563)' }}>Quantity</th>
                    <th style={{ padding: '12px 16px', textAlign: 'left', fontSize: '0.82rem', color: 'var(--text-secondary, #4B5563)' }}>Max Budget</th>
                    <th style={{ padding: '12px 16px', textAlign: 'left', fontSize: '0.82rem', color: 'var(--text-secondary, #4B5563)' }}>Status</th>
                    <th style={{ padding: '12px 16px', textAlign: 'left', fontSize: '0.82rem', color: 'var(--text-secondary, #4B5563)' }}>Date Posted</th>
                  </tr>
                </thead>
                <tbody>
                  {requests.map((r) => (
                    <tr key={r.id} style={{ borderBottom: '1px solid var(--border-subtle, #E5E7EB)' }}>
                      <td style={{ padding: '12px 16px', fontFamily: 'var(--font-mono)', color: 'var(--accent-primary, #FF5500)', fontWeight: 600 }}>
                        {r.id}
                      </td>
                      <td style={{ padding: '12px 16px', fontWeight: 700, color: 'var(--text-primary, #111827)' }}>{r.eventName}</td>
                      <td style={{ padding: '12px 16px', color: 'var(--text-secondary, #4B5563)' }}>{r.city}</td>
                      <td style={{ padding: '12px 16px', color: 'var(--text-secondary, #4B5563)' }}>{r.ticketTier}</td>
                      <td style={{ padding: '12px 16px', fontWeight: 700, color: 'var(--text-primary, #111827)' }}>{r.quantity}</td>
                      <td style={{ padding: '12px 16px', fontWeight: 800, color: 'var(--text-primary, #111827)' }}>₹{r.maxBudgetPerTicket}</td>
                      <td style={{ padding: '12px 16px' }}>
                        <span className="ta-badge ta-badge-yellow">LISTENING FOR SELLER</span>
                      </td>
                      <td style={{ padding: '12px 16px', color: 'var(--text-secondary, #4B5563)', fontSize: '0.82rem' }}>{r.dateRequested}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </section>

      {/* Modal */}
      {showModal && (
        <div className="ta-modal-overlay">
          <div className="ta-modal-content" style={{ padding: '28px', background: 'var(--bg-surface, #FFFFFF)', border: '1px solid var(--border-subtle, #E5E7EB)', borderRadius: '16px' }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '20px' }}>
              <h3 style={{ fontSize: '1.25rem', fontWeight: 800, color: 'var(--text-primary, #111827)' }}>Post Ticket Request (Preview)</h3>
              <button onClick={() => setShowModal(false)} className="ta-btn-ghost" style={{ background: 'none', border: 'none', color: 'var(--text-secondary, #4B5563)', cursor: 'pointer', fontSize: '1.2rem' }}>
                ✕
              </button>
            </div>

            {submitted ? (
              <div style={{ textAlign: 'center', padding: '30px 0' }}>
                <CheckCircle2 size={44} color="#10B981" style={{ margin: '0 auto 16px' }} />
                <h4 style={{ fontSize: '1.15rem', fontWeight: 700, marginBottom: '8px', color: 'var(--text-primary, #111827)' }}>Request Logged!</h4>
                <p style={{ fontSize: '0.88rem', color: 'var(--text-secondary, #4B5563)' }}>
                  Your ticket request has been registered in the beta queue. You will receive an instant alert when a seller is found.
                </p>
              </div>
            ) : (
              <form onSubmit={handleCreateRequest} style={{ display: 'flex', flexDirection: 'column', gap: '18px' }}>
                <div>
                  <label style={{ fontSize: '0.8rem', fontWeight: 700, color: 'var(--text-secondary, #4B5563)', textTransform: 'uppercase', display: 'block', marginBottom: '6px' }}>
                    Event Name
                  </label>
                  <select
                    value={eventName}
                    onChange={(e) => setEventName(e.target.value)}
                    className="ta-select"
                    style={{ background: 'var(--bg-canvas, #F9FAFB)', border: '1px solid var(--border-subtle, #E5E7EB)', color: 'var(--text-primary, #111827)' }}
                  >
                    <option value="The Eventbash Dandiya Night 2026">The Eventbash Dandiya Night 2026</option>
                    <option value="Ahmedabad Mega Garba Mahotsav 2026">Ahmedabad Mega Garba Mahotsav 2026</option>
                    <option value="Mumbai Bollywood Fusion Fest 2026">Mumbai Bollywood Fusion Fest 2026</option>
                  </select>
                </div>

                <div>
                  <label style={{ fontSize: '0.8rem', fontWeight: 700, color: 'var(--text-secondary, #4B5563)', textTransform: 'uppercase', display: 'block', marginBottom: '6px' }}>
                    Tier Requested
                  </label>
                  <select
                    value={ticketTier}
                    onChange={(e) => setTicketTier(e.target.value)}
                    className="ta-select"
                    style={{ background: 'var(--bg-canvas, #F9FAFB)', border: '1px solid var(--border-subtle, #E5E7EB)', color: 'var(--text-primary, #111827)' }}
                  >
                    <option value="VIP Garba Arena">VIP Garba Arena (₹999)</option>
                    <option value="Couple Pass (All Access)">Couple Pass (All Access) (₹699)</option>
                    <option value="Female Stags (Early Bird)">Female Stags (Early Bird) (₹299)</option>
                  </select>
                </div>

                <div>
                  <label style={{ fontSize: '0.8rem', fontWeight: 700, color: 'var(--text-secondary, #4B5563)', textTransform: 'uppercase', display: 'block', marginBottom: '6px' }}>
                    Number of Tickets
                  </label>
                  <input
                    type="number"
                    min="1"
                    max="6"
                    value={quantity}
                    onChange={(e) => setQuantity(e.target.value)}
                    className="ta-input"
                    style={{ background: 'var(--bg-canvas, #F9FAFB)', border: '1px solid var(--border-subtle, #E5E7EB)', color: 'var(--text-primary, #111827)' }}
                    required
                  />
                </div>

                <div>
                  <label style={{ fontSize: '0.8rem', fontWeight: 700, color: 'var(--text-secondary, #4B5563)', textTransform: 'uppercase', display: 'block', marginBottom: '6px' }}>
                    Maximum Budget Per Pass (₹)
                  </label>
                  <input
                    type="number"
                    value={maxBudget}
                    onChange={(e) => setMaxBudget(e.target.value)}
                    className="ta-input"
                    style={{ background: 'var(--bg-canvas, #F9FAFB)', border: '1px solid var(--border-subtle, #E5E7EB)', color: 'var(--text-primary, #111827)' }}
                    required
                  />
                </div>

                <div style={{ display: 'flex', gap: '12px', marginTop: '10px' }}>
                  <button type="button" onClick={() => setShowModal(false)} className="ta-btn-secondary" style={{ flex: 1, justifyContent: 'center' }}>
                    Cancel
                  </button>
                  <button type="submit" className="ta-btn-primary" style={{ flex: 1, justifyContent: 'center' }}>
                    Post Request
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

