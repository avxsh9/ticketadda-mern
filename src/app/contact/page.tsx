'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { Mail, Phone, MessageSquare, MapPin, Send, CheckCircle2, ArrowLeft, Clock, ShieldCheck } from 'lucide-react';

export default function ContactPage() {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [subject, setSubject] = useState('Booking Inquiry / Pass Issue');
  const [message, setMessage] = useState('');
  const [submitted, setSubmitted] = useState(false);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitted(true);
  };

  return (
    <div style={{ background: 'var(--bg-canvas)', color: 'var(--text-primary)', minHeight: '100vh', paddingBottom: '120px' }}>
      {/* Header */}
      <section
        style={{
          padding: '56px 0 36px',
          borderBottom: '1px solid var(--border-hairline)',
          background: 'var(--bg-surface)',
        }}
      >
        <div className="editorial-container">
          <Link
            href="/"
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '6px',
              color: 'var(--text-secondary)',
              fontSize: '0.86rem',
              marginBottom: '20px',
              textDecoration: 'none',
            }}
          >
            <ArrowLeft size={16} />
            <span>Back to Home</span>
          </Link>

          <div style={{ display: 'inline-flex', alignItems: 'center', gap: '8px', marginBottom: '12px' }}>
            <span className="ta-badge ta-badge-orange">CUSTOMER CONCIERGE</span>
            <span style={{ fontSize: '0.82rem', color: 'var(--text-muted)' }}>7 Days a Week • 10:00 AM – 10:00 PM IST</span>
          </div>

          <h1 style={{ fontSize: 'clamp(2.2rem, 4vw, 3.2rem)', fontWeight: 800, textTransform: 'uppercase', letterSpacing: '-0.02em', marginBottom: '12px', color: 'var(--text-primary)' }}>
            CONTACT &amp; <span style={{ color: 'var(--accent-primary)' }}>SUPPORT</span>
          </h1>

          <p style={{ fontSize: '1rem', color: 'var(--text-secondary)', maxWidth: '720px', lineHeight: 1.6 }}>
            Have a question about your booking, venue entry, or event partnership? Our concierge desk is here to help.
          </p>
        </div>
      </section>

      {/* Main Grid */}
      <section style={{ padding: '48px 0' }}>
        <div className="editorial-container">
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 280px), 1fr))', gap: '32px', maxWidth: '1000px', margin: '0 auto' }}>
            {/* Direct Channels Column */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
              {/* WhatsApp Fast Channel */}
              <div
                style={{
                  background: 'var(--bg-surface)',
                  border: '1.5px solid #25D366',
                  borderRadius: '16px',
                  padding: '28px',
                  boxShadow: 'var(--shadow-subtle)',
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginBottom: '12px' }}>
                  <div style={{ width: '44px', height: '44px', borderRadius: '50%', background: '#25D366', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#FFFFFF' }}>
                    <MessageSquare size={24} />
                  </div>
                  <div>
                    <div style={{ fontSize: '1.15rem', fontWeight: 800, color: 'var(--text-primary)' }}>WhatsApp Concierge</div>
                    <div style={{ fontSize: '0.82rem', color: '#059669', fontWeight: 700 }}>⚡ Fastest Response Time</div>
                  </div>
                </div>
                <p style={{ fontSize: '0.88rem', color: 'var(--text-secondary)', marginBottom: '18px', lineHeight: 1.5 }}>
                  Chat directly with our support team on WhatsApp for instant ticket pass re-issuances, directions, and box office queries.
                </p>
                <a
                  href="https://wa.me/919310429158?text=Hi%20Ticket%20Adda%20Concierge%2C%20I%20need%20assistance%20with%20my%20booking"
                  target="_blank"
                  rel="noreferrer"
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '8px',
                    background: '#25D366',
                    color: '#FFFFFF',
                    fontWeight: 800,
                    fontSize: '0.9rem',
                    padding: '12px 20px',
                    borderRadius: '8px',
                    textDecoration: 'none',
                    width: '100%',
                    justifyContent: 'center',
                    boxShadow: '0 4px 14px rgba(37, 211, 102, 0.3)',
                  }}
                >
                  <MessageSquare size={16} />
                  <span>Chat on WhatsApp: +91 9310429158</span>
                </a>
              </div>

              {/* Email Support Card */}
              <div style={{ background: 'var(--bg-surface)', border: '1px solid var(--border-hairline)', borderRadius: '16px', padding: '24px', boxShadow: 'var(--shadow-subtle)' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginBottom: '12px' }}>
                  <div style={{ width: '40px', height: '40px', borderRadius: '8px', background: 'var(--accent-soft)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                    <Mail size={20} color="var(--accent-primary)" />
                  </div>
                  <div>
                    <h3 style={{ fontSize: '1rem', fontWeight: 700, margin: 0, color: 'var(--text-primary)' }}>Email Support</h3>
                    <div style={{ fontSize: '0.82rem', color: 'var(--text-secondary)' }}>contact@ticketadda.in</div>
                  </div>
                </div>
                <p style={{ fontSize: '0.84rem', color: 'var(--text-secondary)', margin: 0, lineHeight: 1.5 }}>
                  For corporate bookings, organizer sponsorships, and official press inquiries.
                </p>
              </div>

              {/* Offices & Hubs */}
              <div style={{ background: 'var(--bg-surface)', border: '1px solid var(--border-hairline)', borderRadius: '16px', padding: '24px', boxShadow: 'var(--shadow-subtle)' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginBottom: '12px' }}>
                  <div style={{ width: '40px', height: '40px', borderRadius: '8px', background: 'rgba(59, 130, 246, 0.12)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                    <MapPin size={20} color="#3B82F6" />
                  </div>
                  <div>
                    <h3 style={{ fontSize: '1rem', fontWeight: 700, margin: 0, color: 'var(--text-primary)' }}>Hub Cities</h3>
                    <div style={{ fontSize: '0.82rem', color: 'var(--text-secondary)' }}>Bengaluru • Mumbai • Ahmedabad</div>
                  </div>
                </div>
                <p style={{ fontSize: '0.84rem', color: 'var(--text-secondary)', margin: 0, lineHeight: 1.5 }}>
                  Ticket Adda operates field box offices and on-ground gate coordination across India&apos;s leading festival hubs.
                </p>
              </div>
            </div>

            {/* Contact Message Form */}
            <div
              style={{
                background: 'var(--bg-surface)',
                border: '1px solid var(--border-hairline)',
                borderRadius: '16px',
                padding: '28px 20px',
                boxShadow: 'var(--shadow-subtle)',
              }}
            >
              <h2 style={{ fontSize: '1.4rem', fontWeight: 800, marginBottom: '6px', color: 'var(--text-primary)' }}>Send Us a Message</h2>
              <p style={{ color: 'var(--text-secondary)', fontSize: '0.88rem', marginBottom: '24px' }}>
                Fill in your details below and our team will get back to you within 2 to 4 hours.
              </p>

              {submitted ? (
                <div style={{ textAlign: 'center', padding: '40px 16px' }}>
                  <div style={{ width: '56px', height: '56px', borderRadius: '50%', background: 'rgba(16, 185, 129, 0.15)', display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 16px' }}>
                    <CheckCircle2 size={32} color="#10B981" />
                  </div>
                  <h3 style={{ fontSize: '1.3rem', fontWeight: 800, color: '#10B981', marginBottom: '8px' }}>
                    Message Dispatched!
                  </h3>
                  <p style={{ color: 'var(--text-secondary)', fontSize: '0.9rem', lineHeight: 1.5, marginBottom: '24px' }}>
                    Thank you, <strong>{name}</strong>. Our concierge desk has received your ticket inquiry and will reply to <strong>{email}</strong> shortly.
                  </p>
                  <button
                    type="button"
                    onClick={() => setSubmitted(false)}
                    className="ta-btn-secondary"
                    style={{ padding: '10px 20px', fontSize: '0.86rem' }}
                  >
                    Send Another Note
                  </button>
                </div>
              ) : (
                <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
                  <div>
                    <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 700, color: 'var(--text-secondary)', textTransform: 'uppercase', marginBottom: '6px' }}>
                      Your Full Name *
                    </label>
                    <input
                      type="text"
                      required
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      placeholder="e.g. Priya Patel"
                      className="ta-input"
                    />
                  </div>

                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 180px), 1fr))', gap: '14px' }}>
                    <div>
                      <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 700, color: 'var(--text-secondary)', textTransform: 'uppercase', marginBottom: '6px' }}>
                        Email Address *
                      </label>
                      <input
                        type="email"
                        required
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        placeholder="name@example.com"
                        className="ta-input"
                      />
                    </div>

                    <div>
                      <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 700, color: 'var(--text-secondary)', textTransform: 'uppercase', marginBottom: '6px' }}>
                        Mobile Number
                      </label>
                      <input
                        type="tel"
                        value={phone}
                        onChange={(e) => setPhone(e.target.value)}
                        placeholder="+91 98765 43210"
                        className="ta-input"
                      />
                    </div>
                  </div>

                  <div>
                    <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 700, color: 'var(--text-secondary)', textTransform: 'uppercase', marginBottom: '6px' }}>
                      Inquiry Topic
                    </label>
                    <select
                      value={subject}
                      onChange={(e) => setSubject(e.target.value)}
                      className="ta-select"
                    >
                      <option value="Booking Inquiry / Pass Issue">Booking Inquiry / Pass Issue</option>
                      <option value="Event Organizer / Host Listing">Event Organizer / Host Listing</option>
                      <option value="Payment Gateway / Refund Status">Payment Gateway / Refund Status</option>
                      <option value="Corporate & Bulk Passes">Corporate &amp; Bulk Passes</option>
                      <option value="Other Assistance">Other Assistance</option>
                    </select>
                  </div>

                  <div>
                    <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 700, color: 'var(--text-secondary)', textTransform: 'uppercase', marginBottom: '6px' }}>
                      Message *
                    </label>
                    <textarea
                      required
                      rows={4}
                      value={message}
                      onChange={(e) => setMessage(e.target.value)}
                      placeholder="Please include your Order Number (e.g. TA-2026-...) if referencing a booking..."
                      className="ta-textarea"
                    />
                  </div>

                  <button
                    type="submit"
                    className="ta-btn-primary"
                    style={{
                      width: '100%',
                      padding: '14px',
                      fontSize: '0.95rem',
                      fontWeight: 800,
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      gap: '8px',
                      marginTop: '6px',
                    }}
                  >
                    <Send size={16} />
                    <span>Send Message to Concierge</span>
                  </button>
                </form>
              )}
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
