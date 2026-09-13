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
    <div style={{ background: '#07080C', color: '#FAF8F5', minHeight: '100vh', paddingBottom: '100px' }}>
      {/* Header */}
      <section style={{ padding: '60px 0 36px', borderBottom: '1px solid rgba(255, 255, 255, 0.08)', background: '#0B0D13' }}>
        <div className="editorial-container">
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '20px' }}>
            <div>
              <div style={{ display: 'inline-flex', alignItems: 'center', gap: '8px', marginBottom: '12px' }}>
                <span className="ta-badge ta-badge-orange">COMING SOON</span>
                <span style={{ fontSize: '0.84rem', color: '#A39E96' }}>Secondary Market Architecture</span>
              </div>
              <h1 style={{ fontSize: 'clamp(2rem, 4vw, 3rem)', fontWeight: 800, textTransform: 'uppercase', letterSpacing: '-0.03em', marginBottom: '12px' }}>
                SELL TICKETS <span style={{ color: 'var(--accent-primary)' }}>YOU CAN&apos;T USE</span>
              </h1>
              <p style={{ fontSize: '1rem', color: '#A39E96', maxWidth: '680px', lineHeight: 1.6 }}>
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
              background: 'rgba(255, 85, 0, 0.07)',
              border: '1px solid rgba(255, 85, 0, 0.25)',
              marginBottom: '36px',
              display: 'flex',
              alignItems: 'flex-start',
              gap: '16px',
            }}
          >
            <AlertCircle size={22} color="var(--accent-primary)" style={{ flexShrink: 0, marginTop: '2px' }} />
            <div>
              <h3 style={{ fontSize: '1.05rem', fontWeight: 700, color: '#FAF8F5', marginBottom: '6px' }}>
                Phase 1 Production Focus: The Eventbash Dandiya Night 2026
              </h3>
              <p style={{ fontSize: '0.88rem', color: '#A39E96', lineHeight: 1.6 }}>
                Primary ticketing, payments, digital passes, and gate QR check-ins are fully live. The user-to-user resale marketplace is currently in draft preview mode and will activate after the primary festival box office window.
              </p>
            </div>
          </div>

          {/* Value Pillars of Resale */}
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: '20px', marginBottom: '48px' }}>
            <div className="ta-card">
              <div style={{ width: '40px', height: '40px', borderRadius: '8px', background: 'rgba(255, 85, 0, 0.12)', display: 'flex', alignItems: 'center', justifyContent: 'center', marginBottom: '14px' }}>
                <ShieldCheck size={20} color="var(--accent-primary)" />
              </div>
              <h4 style={{ fontSize: '1.05rem', fontWeight: 700, marginBottom: '8px' }}>Zero Scalping Guarantee</h4>
              <p style={{ fontSize: '0.86rem', color: '#A39E96', lineHeight: 1.5 }}>
                Ticket prices are capped strictly at original face value to prevent predatory bot scalping and protect genuine festival lovers.
              </p>
            </div>

            <div className="ta-card">
              <div style={{ width: '40px', height: '40px', borderRadius: '8px', background: 'rgba(29, 185, 84, 0.12)', display: 'flex', alignItems: 'center', justifyContent: 'center', marginBottom: '14px' }}>
                <Lock size={20} color="var(--status-success)" />
              </div>
              <h4 style={{ fontSize: '1.05rem', fontWeight: 700, marginBottom: '8px' }}>Instant Dynamic Re-issuance</h4>
              <p style={{ fontSize: '0.86rem', color: '#A39E96', lineHeight: 1.5 }}>
                When your ticket sells, your old barcode is automatically deactivated at the gate server, and a fresh HMAC-signed QR is minted for the buyer.
              </p>
            </div>

            <div className="ta-card">
              <div style={{ width: '40px', height: '40px', borderRadius: '8px', background: 'rgba(229, 169, 60, 0.12)', display: 'flex', alignItems: 'center', justifyContent: 'center', marginBottom: '14px' }}>
                <CheckCircle2 size={20} color="var(--status-warning)" />
              </div>
              <h4 style={{ fontSize: '1.05rem', fontWeight: 700, marginBottom: '8px' }}>Direct UPI / Bank Payout</h4>
              <p style={{ fontSize: '0.86rem', color: '#A39E96', lineHeight: 1.5 }}>
                Funds are credited safely to your designated bank account or UPI VPA immediately upon successful transfer.
              </p>
            </div>
          </div>

          {/* Active / Draft Listings */}
          <div>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '20px' }}>
              <h3 style={{ fontSize: '1.3rem', fontWeight: 800 }}>Your Resale Listings</h3>
              <span style={{ fontSize: '0.85rem', color: '#A39E96' }}>{listings.length} draft preview listings</span>
            </div>

            <div className="ta-table-container">
              <table className="ta-table">
                <thead>
                  <tr>
                    <th>Listing ID</th>
                    <th>Event</th>
                    <th>Ticket Tier</th>
                    <th>Original Price</th>
                    <th>Your Listing Price</th>
                    <th>Status</th>
                    <th>Date Listed</th>
                  </tr>
                </thead>
                <tbody>
                  {listings.map((l) => (
                    <tr key={l.id}>
                      <td style={{ fontFamily: 'var(--font-mono)', color: 'var(--accent-primary)', fontWeight: 600 }}>
                        {l.id}
                      </td>
                      <td style={{ fontWeight: 700 }}>{l.eventName}</td>
                      <td>{l.ticketTier}</td>
                      <td style={{ color: '#A39E96' }}>₹{l.originalPrice}</td>
                      <td style={{ fontWeight: 800, color: '#FAF8F5' }}>₹{l.listingPrice}</td>
                      <td>
                        <span className="ta-badge ta-badge-orange">COMING SOON PREVIEW</span>
                      </td>
                      <td style={{ color: '#A39E96', fontSize: '0.82rem' }}>{l.dateListed}</td>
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
          <div className="ta-modal-content" style={{ padding: '28px' }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '20px' }}>
              <h3 style={{ fontSize: '1.25rem', fontWeight: 800 }}>List a Ticket (Beta Preview)</h3>
              <button onClick={() => setShowModal(false)} className="ta-btn-ghost" style={{ background: 'none', border: 'none', color: '#A39E96', cursor: 'pointer' }}>
                ✕
              </button>
            </div>

            {submitted ? (
              <div style={{ textAlign: 'center', padding: '30px 0' }}>
                <CheckCircle2 size={44} color="var(--status-success)" style={{ margin: '0 auto 16px' }} />
                <h4 style={{ fontSize: '1.15rem', fontWeight: 700, marginBottom: '8px' }}>Draft Listing Saved!</h4>
                <p style={{ fontSize: '0.88rem', color: '#A39E96' }}>
                  Your listing has been drafted for preview. You will be notified when public marketplace trading opens.
                </p>
              </div>
            ) : (
              <form onSubmit={handleCreateListing} style={{ display: 'flex', flexDirection: 'column', gap: '18px' }}>
                <div>
                  <label style={{ fontSize: '0.8rem', fontWeight: 700, color: '#A39E96', textTransform: 'uppercase', display: 'block', marginBottom: '6px' }}>
                    Select Event
                  </label>
                  <select
                    value={selectedEvent}
                    onChange={(e) => setSelectedEvent(e.target.value)}
                    className="ta-select"
                  >
                    <option value="The Eventbash Dandiya Night 2026">The Eventbash Dandiya Night 2026 (Bengaluru)</option>
                    <option value="Ahmedabad Mega Garba Mahotsav 2026">Ahmedabad Mega Garba Mahotsav 2026</option>
                    <option value="Mumbai Bollywood Fusion Fest 2026">Mumbai Bollywood Fusion Fest 2026</option>
                  </select>
                </div>

                <div>
                  <label style={{ fontSize: '0.8rem', fontWeight: 700, color: '#A39E96', textTransform: 'uppercase', display: 'block', marginBottom: '6px' }}>
                    Ticket Tier
                  </label>
                  <select
                    value={ticketTier}
                    onChange={(e) => setTicketTier(e.target.value)}
                    className="ta-select"
                  >
                    <option value="Couple Pass (All Access)">Couple Pass (All Access) — Face Value ₹699</option>
                    <option value="Female Stags (Early Bird)">Female Stags (Early Bird) — Face Value ₹299</option>
                    <option value="VIP Garba Arena">VIP Garba Arena — Face Value ₹999</option>
                  </select>
                </div>

                <div>
                  <label style={{ fontSize: '0.8rem', fontWeight: 700, color: '#A39E96', textTransform: 'uppercase', display: 'block', marginBottom: '6px' }}>
                    Listing Price (₹) — Capped at Face Value
                  </label>
                  <input
                    type="number"
                    max="699"
                    value={listingPrice}
                    onChange={(e) => setListingPrice(e.target.value)}
                    className="ta-input"
                    required
                  />
                  <div style={{ fontSize: '0.78rem', color: '#68645E', marginTop: '4px' }}>
                    Anti-scalping rule: Maximum allowed price is ₹699.
                  </div>
                </div>

                <div style={{ background: '#0E1017', padding: '14px', borderRadius: '6px', fontSize: '0.84rem', color: '#A39E96' }}>
                  Estimated payout: <strong style={{ color: 'var(--status-success)' }}>₹{listingPrice}</strong> (0% platform commission during beta).
                </div>

                <div style={{ display: 'flex', gap: '12px', marginTop: '10px' }}>
                  <button type="button" onClick={() => setShowModal(false)} className="ta-btn-secondary" style={{ flex: 1 }}>
                    Cancel
                  </button>
                  <button type="submit" className="ta-btn-primary" style={{ flex: 1 }}>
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
