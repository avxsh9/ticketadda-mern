'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import {
  ShoppingBag,
  Sparkles,
  ShieldCheck,
  AlertCircle,
  Plus,
  ArrowRight,
  Clock,
  CheckCircle2,
  Lock,
  Tag,
} from 'lucide-react';

interface MockListing {
  id: string;
  eventName: string;
  ticketTier: string;
  originalPrice: number;
  listingPrice: number;
  status: 'DRAFT_PREVIEW' | 'PENDING_APPROVAL';
  dateListed: string;
}

export default function MyListingsPage() {
  const [showModal, setShowModal] = useState(false);
  const [selectedEvent, setSelectedEvent] = useState('The Eventbash Dandiya Night 2026');
  const [ticketTier, setTicketTier] = useState('Couple Pass (All Access)');
  const [listingPrice, setListingPrice] = useState('699');
  const [listings, setListings] = useState<MockListing[]>([
    {
      id: 'LST-89021',
      eventName: 'The Eventbash Dandiya Night 2026',
      ticketTier: 'Couple Pass (All Access)',
      originalPrice: 699,
      listingPrice: 650,
      status: 'DRAFT_PREVIEW',
      dateListed: '2026-09-12',
    },
  ]);
  const [submitted, setSubmitted] = useState(false);

  const handleCreateListing = (e: React.FormEvent) => {
    e.preventDefault();
    const newL: MockListing = {
      id: `LST-${Math.floor(10000 + Math.random() * 90000)}`,
      eventName: selectedEvent,
      ticketTier,
      originalPrice: parseInt(listingPrice) || 699,
      listingPrice: parseInt(listingPrice) || 699,
      status: 'DRAFT_PREVIEW',
      dateListed: new Date().toISOString().split('T')[0],
    };
    setListings([newL, ...listings]);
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
                <span style={{ fontSize: '0.84rem', color: 'var(--text-secondary, #4B5563)' }}>Secondary Market Architecture</span>
              </div>
              <h1 style={{ fontSize: 'clamp(2rem, 4vw, 3rem)', fontWeight: 800, textTransform: 'uppercase', letterSpacing: '-0.03em', marginBottom: '12px', color: 'var(--text-primary, #111827)' }}>
                SELL TICKETS <span style={{ color: 'var(--accent-primary, #FF5500)' }}>YOU CAN&apos;T USE</span>
              </h1>
              <p style={{ fontSize: '1rem', color: 'var(--text-secondary, #4B5563)', maxWidth: '680px', lineHeight: 1.6 }}>
                Plans changed? The Ticket Adda Resale Marketplace allows attendees to safely resell unused verified passes to other fans at face value with cryptographic anti-fraud transfer.
              </p>
            </div>

            <button onClick={() => setShowModal(true)} className="ta-btn-primary">
              <Plus size={16} />
              <span>Create Listing (Preview)</span>
            </button>
          </div>
        </div>
      </section>

      {/* Main Content */}
      <section style={{ padding: '48px 0' }}>
        <div className="editorial-container">
          {/* Important Architecture Banner */}
          <div
            className="ta-card"
            style={{
              background: 'rgba(255, 85, 0, 0.05)',
              border: '1px solid rgba(255, 85, 0, 0.2)',
              borderRadius: '16px',
              padding: '24px',
              marginBottom: '36px',
              display: 'flex',
              alignItems: 'flex-start',
              gap: '16px',
            }}
          >
            <AlertCircle size={22} color="var(--accent-primary, #FF5500)" style={{ flexShrink: 0, marginTop: '2px' }} />
            <div>
              <h3 style={{ fontSize: '1.05rem', fontWeight: 700, color: 'var(--text-primary, #111827)', marginBottom: '6px' }}>
                Phase 1 Production Focus: The Eventbash Dandiya Night 2026
              </h3>
              <p style={{ fontSize: '0.88rem', color: 'var(--text-secondary, #4B5563)', lineHeight: 1.6 }}>
                Primary ticketing, payments, digital passes, and gate QR check-ins are fully live. The user-to-user resale marketplace is currently in draft preview mode and will activate after the primary festival box office window.
              </p>
            </div>
          </div>

          {/* Value Pillars of Resale */}
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 260px), 1fr))', gap: '20px', marginBottom: '48px' }}>
            <div className="ta-card" style={{ background: 'var(--bg-surface, #FFFFFF)', border: '1px solid var(--border-subtle, #E5E7EB)', borderRadius: '16px', padding: '24px' }}>
              <div style={{ width: '40px', height: '40px', borderRadius: '8px', background: 'rgba(255, 85, 0, 0.1)', display: 'flex', alignItems: 'center', justifyContent: 'center', marginBottom: '14px' }}>
                <ShieldCheck size={20} color="var(--accent-primary, #FF5500)" />
              </div>
              <h4 style={{ fontSize: '1.05rem', fontWeight: 700, marginBottom: '8px', color: 'var(--text-primary, #111827)' }}>Zero Scalping Guarantee</h4>
              <p style={{ fontSize: '0.86rem', color: 'var(--text-secondary, #4B5563)', lineHeight: 1.5 }}>
                Ticket prices are capped strictly at original face value to prevent predatory bot scalping and protect genuine festival lovers.
              </p>
            </div>

            <div className="ta-card" style={{ background: 'var(--bg-surface, #FFFFFF)', border: '1px solid var(--border-subtle, #E5E7EB)', borderRadius: '16px', padding: '24px' }}>
              <div style={{ width: '40px', height: '40px', borderRadius: '8px', background: 'rgba(16, 185, 129, 0.1)', display: 'flex', alignItems: 'center', justifyContent: 'center', marginBottom: '14px' }}>
                <Lock size={20} color="#10B981" />
              </div>
              <h4 style={{ fontSize: '1.05rem', fontWeight: 700, marginBottom: '8px', color: 'var(--text-primary, #111827)' }}>Instant Dynamic Re-issuance</h4>
              <p style={{ fontSize: '0.86rem', color: 'var(--text-secondary, #4B5563)', lineHeight: 1.5 }}>
                When your ticket sells, your old barcode is automatically deactivated at the gate server, and a fresh HMAC-signed QR is minted for the buyer.
              </p>
            </div>

            <div className="ta-card" style={{ background: 'var(--bg-surface, #FFFFFF)', border: '1px solid var(--border-subtle, #E5E7EB)', borderRadius: '16px', padding: '24px' }}>
              <div style={{ width: '40px', height: '40px', borderRadius: '8px', background: 'rgba(245, 158, 11, 0.1)', display: 'flex', alignItems: 'center', justifyContent: 'center', marginBottom: '14px' }}>
                <CheckCircle2 size={20} color="#F59E0B" />
              </div>
              <h4 style={{ fontSize: '1.05rem', fontWeight: 700, marginBottom: '8px', color: 'var(--text-primary, #111827)' }}>Direct UPI / Bank Payout</h4>
              <p style={{ fontSize: '0.86rem', color: 'var(--text-secondary, #4B5563)', lineHeight: 1.5 }}>
                Funds are credited safely to your designated bank account or UPI VPA immediately upon successful transfer.
              </p>
            </div>
          </div>

          {/* Active / Draft Listings */}
          <div>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '20px' }}>
              <h3 style={{ fontSize: '1.3rem', fontWeight: 800, color: 'var(--text-primary, #111827)' }}>Your Resale Listings</h3>
              <span style={{ fontSize: '0.85rem', color: 'var(--text-secondary, #4B5563)' }}>{listings.length} draft preview listings</span>
            </div>

            <div className="ta-table-container" style={{ background: 'var(--bg-surface, #FFFFFF)', border: '1px solid var(--border-subtle, #E5E7EB)', borderRadius: '12px', overflow: 'hidden' }}>
              <table className="ta-table" style={{ width: '100%', borderCollapse: 'collapse' }}>
                <thead>
                  <tr style={{ background: 'var(--bg-canvas, #F9FAFB)', borderBottom: '1px solid var(--border-subtle, #E5E7EB)' }}>
                    <th style={{ padding: '12px 16px', textAlign: 'left', fontSize: '0.82rem', color: 'var(--text-secondary, #4B5563)' }}>Listing ID</th>
                    <th style={{ padding: '12px 16px', textAlign: 'left', fontSize: '0.82rem', color: 'var(--text-secondary, #4B5563)' }}>Event</th>
                    <th style={{ padding: '12px 16px', textAlign: 'left', fontSize: '0.82rem', color: 'var(--text-secondary, #4B5563)' }}>Ticket Tier</th>
                    <th style={{ padding: '12px 16px', textAlign: 'left', fontSize: '0.82rem', color: 'var(--text-secondary, #4B5563)' }}>Original Price</th>
                    <th style={{ padding: '12px 16px', textAlign: 'left', fontSize: '0.82rem', color: 'var(--text-secondary, #4B5563)' }}>Your Listing Price</th>
                    <th style={{ padding: '12px 16px', textAlign: 'left', fontSize: '0.82rem', color: 'var(--text-secondary, #4B5563)' }}>Status</th>
                    <th style={{ padding: '12px 16px', textAlign: 'left', fontSize: '0.82rem', color: 'var(--text-secondary, #4B5563)' }}>Date Listed</th>
                  </tr>
                </thead>
                <tbody>
                  {listings.map((l) => (
                    <tr key={l.id} style={{ borderBottom: '1px solid var(--border-subtle, #E5E7EB)' }}>
                      <td style={{ padding: '12px 16px', fontFamily: 'var(--font-mono)', color: 'var(--accent-primary, #FF5500)', fontWeight: 600 }}>
                        {l.id}
                      </td>
                      <td style={{ padding: '12px 16px', fontWeight: 700, color: 'var(--text-primary, #111827)' }}>{l.eventName}</td>
                      <td style={{ padding: '12px 16px', color: 'var(--text-secondary, #4B5563)' }}>{l.ticketTier}</td>
                      <td style={{ padding: '12px 16px', color: 'var(--text-secondary, #4B5563)' }}>₹{l.originalPrice}</td>
                      <td style={{ padding: '12px 16px', fontWeight: 800, color: 'var(--text-primary, #111827)' }}>₹{l.listingPrice}</td>
                      <td style={{ padding: '12px 16px' }}>
                        <span className="ta-badge ta-badge-orange">COMING SOON PREVIEW</span>
                      </td>
                      <td style={{ padding: '12px 16px', color: 'var(--text-secondary, #4B5563)', fontSize: '0.82rem' }}>{l.dateListed}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </section>

      {/* Draft Listing Creation Modal */}
      {showModal && (
        <div className="ta-modal-overlay">
          <div className="ta-modal-content" style={{ padding: '28px', background: 'var(--bg-surface, #FFFFFF)', border: '1px solid var(--border-subtle, #E5E7EB)', borderRadius: '16px' }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '20px' }}>
              <h3 style={{ fontSize: '1.25rem', fontWeight: 800, color: 'var(--text-primary, #111827)' }}>List a Ticket (Beta Preview)</h3>
              <button onClick={() => setShowModal(false)} className="ta-btn-ghost" style={{ background: 'none', border: 'none', color: 'var(--text-secondary, #4B5563)', cursor: 'pointer', fontSize: '1.2rem' }}>
                ✕
              </button>
            </div>

            {submitted ? (
              <div style={{ textAlign: 'center', padding: '30px 0' }}>
                <CheckCircle2 size={44} color="#10B981" style={{ margin: '0 auto 16px' }} />
                <h4 style={{ fontSize: '1.15rem', fontWeight: 700, marginBottom: '8px', color: 'var(--text-primary, #111827)' }}>Draft Listing Saved!</h4>
                <p style={{ fontSize: '0.88rem', color: 'var(--text-secondary, #4B5563)' }}>
                  Your listing has been drafted for preview. You will be notified when public marketplace trading opens.
                </p>
              </div>
            ) : (
              <form onSubmit={handleCreateListing} style={{ display: 'flex', flexDirection: 'column', gap: '18px' }}>
                <div>
                  <label style={{ fontSize: '0.8rem', fontWeight: 700, color: 'var(--text-secondary, #4B5563)', textTransform: 'uppercase', display: 'block', marginBottom: '6px' }}>
                    Select Event
                  </label>
                  <select
                    value={selectedEvent}
                    onChange={(e) => setSelectedEvent(e.target.value)}
                    className="ta-select"
                    style={{ background: 'var(--bg-canvas, #F9FAFB)', border: '1px solid var(--border-subtle, #E5E7EB)', color: 'var(--text-primary, #111827)' }}
                  >
                    <option value="The Eventbash Dandiya Night 2026">The Eventbash Dandiya Night 2026 (Bengaluru)</option>
                    <option value="Ahmedabad Mega Garba Mahotsav 2026">Ahmedabad Mega Garba Mahotsav 2026</option>
                    <option value="Mumbai Bollywood Fusion Fest 2026">Mumbai Bollywood Fusion Fest 2026</option>
                  </select>
                </div>

                <div>
                  <label style={{ fontSize: '0.8rem', fontWeight: 700, color: 'var(--text-secondary, #4B5563)', textTransform: 'uppercase', display: 'block', marginBottom: '6px' }}>
                    Ticket Tier
                  </label>
                  <select
                    value={ticketTier}
                    onChange={(e) => setTicketTier(e.target.value)}
                    className="ta-select"
                    style={{ background: 'var(--bg-canvas, #F9FAFB)', border: '1px solid var(--border-subtle, #E5E7EB)', color: 'var(--text-primary, #111827)' }}
                  >
                    <option value="Couple Pass (All Access)">Couple Pass (All Access) — Face Value ₹699</option>
                    <option value="Female Stags (Early Bird)">Female Stags (Early Bird) — Face Value ₹299</option>
                    <option value="VIP Garba Arena">VIP Garba Arena — Face Value ₹999</option>
                  </select>
                </div>

                <div>
                  <label style={{ fontSize: '0.8rem', fontWeight: 700, color: 'var(--text-secondary, #4B5563)', textTransform: 'uppercase', display: 'block', marginBottom: '6px' }}>
                    Listing Price (₹) — Capped at Face Value
                  </label>
                  <input
                    type="number"
                    max="699"
                    value={listingPrice}
                    onChange={(e) => setListingPrice(e.target.value)}
                    className="ta-input"
                    style={{ background: 'var(--bg-canvas, #F9FAFB)', border: '1px solid var(--border-subtle, #E5E7EB)', color: 'var(--text-primary, #111827)' }}
                    required
                  />
                  <div style={{ fontSize: '0.78rem', color: 'var(--text-muted, #6B7280)', marginTop: '4px' }}>
                    Anti-scalping rule: Maximum allowed price is ₹699.
                  </div>
                </div>

                <div style={{ background: 'var(--bg-canvas, #F9FAFB)', padding: '14px', borderRadius: '8px', fontSize: '0.84rem', color: 'var(--text-secondary, #4B5563)', border: '1px solid var(--border-subtle, #E5E7EB)' }}>
                  Estimated payout: <strong style={{ color: '#10B981' }}>₹{listingPrice}</strong> (0% platform commission during beta).
                </div>

                <div style={{ display: 'flex', gap: '12px', marginTop: '10px' }}>
                  <button type="button" onClick={() => setShowModal(false)} className="ta-btn-secondary" style={{ flex: 1, justifyContent: 'center' }}>
                    Cancel
                  </button>
                  <button type="submit" className="ta-btn-primary" style={{ flex: 1, justifyContent: 'center' }}>
                    Save Draft Listing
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

