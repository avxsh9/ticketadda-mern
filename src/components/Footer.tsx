import React from 'react';
import Link from 'next/link';
import { Mail, Phone, Heart, Shield, ArrowRight } from 'lucide-react';

export default function Footer() {
  return (
    <footer
      style={{
        borderTop: '1px solid #EBE9E4',
        background: '#FFFFFF',
        paddingTop: '80px',
        paddingBottom: '48px',
      }}
    >
      <div className="editorial-container">
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 180px), 1fr))',
            gap: '32px',
            marginBottom: '64px',
          }}
        >
          {/* Column 1: Brand & Logo */}
          <div style={{ maxWidth: '300px' }}>
            <div style={{ marginBottom: '20px' }}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src="/ticketadda-logo.png"
                alt="Ticket Adda"
                style={{
                  height: '40px',
                  width: 'auto',
                  objectFit: 'contain',
                  display: 'block',
                }}
              />
            </div>

            <p style={{ color: '#4B5563', fontSize: '0.88rem', lineHeight: 1.65, marginBottom: '24px' }}>
              India&apos;s premier event-commerce platform for grand festivals, live concerts, college spectacles and cultural nightlife.
            </p>

            <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
              <a
                href="https://www.instagram.com/ticketadda.in"
                target="_blank"
                rel="noreferrer"
                title="Instagram @ticketadda.in"
                style={{
                  width: '36px',
                  height: '36px',
                  borderRadius: '8px',
                  background: '#F4F4F1',
                  border: '1px solid #E5E7EB',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  color: 'var(--accent-primary)',
                  textDecoration: 'none',
                  transition: 'all 0.2s ease',
                }}
              >
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <rect width="20" height="20" x="2" y="2" rx="5" ry="5"/>
                  <path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z"/>
                  <line x1="17.5" x2="17.51" y1="6.5" y2="6.5"/>
                </svg>
              </a>

              <a
                href="https://wa.me/919310429158?text=Hi%20Ticket%20Adda%20Team%2C%20I%20need%20assistance"
                target="_blank"
                rel="noreferrer"
                title="WhatsApp +91 9310429158"
                style={{
                  width: '36px',
                  height: '36px',
                  borderRadius: '8px',
                  background: '#F4F4F1',
                  border: '1px solid #E5E7EB',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  color: '#059669',
                  textDecoration: 'none',
                  transition: 'all 0.2s ease',
                }}
              >
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M21 11.5a8.38 8.38 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.38 8.38 0 0 1-3.8-.9L3 21l1.9-5.7a8.38 8.38 0 0 1-.9-3.8 8.5 8.5 0 0 1 4.7-7.6 8.38 8.38 0 0 1 3.8-.9h.5a8.48 8.48 0 0 1 8 8v.5z"/>
                </svg>
              </a>

              <a
                href="mailto:contact@ticketadda.in"
                style={{
                  width: '36px',
                  height: '36px',
                  borderRadius: '8px',
                  background: '#F4F4F1',
                  border: '1px solid #E5E7EB',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  color: '#4B5563',
                  textDecoration: 'none',
                  transition: 'all 0.2s ease',
                }}
              >
                <Mail size={16} />
              </a>
            </div>

          </div>

          {/* Column 2: Explore */}
          <div>
            <h4 style={{ fontSize: '0.82rem', fontWeight: 800, textTransform: 'uppercase', letterSpacing: '0.08em', color: '#111827', marginBottom: '20px' }}>
              Explore
            </h4>
            <ul style={{ listStyle: 'none', display: 'flex', flexDirection: 'column', gap: '12px', fontSize: '0.88rem' }}>
              <li>
                <Link href="/#trending" style={{ color: '#4B5563', textDecoration: 'none' }}>
                  Trending Events
                </Link>
              </li>
              <li>
                <Link href="/events/the-eventbash-dandiya-night-2026" style={{ color: '#4B5563', textDecoration: 'none' }}>
                  Dandiya Night 2026
                </Link>
              </li>
              <li>
                <Link href="/#upcoming" style={{ color: '#4B5563', textDecoration: 'none' }}>
                  Upcoming Festivals
                </Link>
              </li>
              <li>
                <Link href="/#cities" style={{ color: '#4B5563', textDecoration: 'none' }}>
                  City Guides
                </Link>
              </li>
            </ul>
          </div>

          {/* Column 3: Categories */}
          <div>
            <h4 style={{ fontSize: '0.82rem', fontWeight: 800, textTransform: 'uppercase', letterSpacing: '0.08em', color: '#111827', marginBottom: '20px' }}>
              Categories
            </h4>
            <ul style={{ listStyle: 'none', display: 'flex', flexDirection: 'column', gap: '12px', fontSize: '0.88rem' }}>
              <li>
                <Link href="/#categories" style={{ color: '#4B5563', textDecoration: 'none' }}>
                  Festivals &amp; Garba
                </Link>
              </li>
              <li>
                <Link href="/#categories" style={{ color: '#4B5563', textDecoration: 'none' }}>
                  Music Concerts
                </Link>
              </li>
              <li>
                <Link href="/#categories" style={{ color: '#4B5563', textDecoration: 'none' }}>
                  College Fests
                </Link>
              </li>
              <li>
                <Link href="/#categories" style={{ color: '#4B5563', textDecoration: 'none' }}>
                  Sports &amp; Arenas
                </Link>
              </li>
              <li>
                <Link href="/#categories" style={{ color: '#4B5563', textDecoration: 'none' }}>
                  Comedy &amp; Shows
                </Link>
              </li>
            </ul>
          </div>

          {/* Column 4: For Organizers */}
          <div>
            <h4 style={{ fontSize: '0.82rem', fontWeight: 800, textTransform: 'uppercase', letterSpacing: '0.08em', color: '#111827', marginBottom: '20px' }}>
              For Organizers
            </h4>
            <ul style={{ listStyle: 'none', display: 'flex', flexDirection: 'column', gap: '12px', fontSize: '0.88rem' }}>
              <li>
                <Link href="/#organizers" style={{ color: '#4B5563', textDecoration: 'none' }}>
                  List Your Event
                </Link>
              </li>
              <li>
                <Link href="/organizer" style={{ color: '#4B5563', textDecoration: 'none' }}>
                  Organizer Portal
                </Link>
              </li>
              <li>
                <Link href="/scanner" style={{ color: '#4B5563', textDecoration: 'none' }}>
                  Gate Check-In
                </Link>
              </li>
              <li>
                <Link href="/#trust" style={{ color: '#4B5563', textDecoration: 'none' }}>
                  Anti-Counterfeit QR
                </Link>
              </li>
            </ul>
          </div>

          {/* Column 5: Support & Contact */}
          <div>
            <h4 style={{ fontSize: '0.82rem', fontWeight: 800, textTransform: 'uppercase', letterSpacing: '0.08em', color: '#111827', marginBottom: '20px' }}>
              Support &amp; Trust
            </h4>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '10px', fontSize: '0.84rem', color: '#4B5563' }}>
              <Link href="/contact" style={{ color: '#4B5563', textDecoration: 'none' }}>
                Concierge Helpdesk: contact@ticketadda.in
              </Link>
              <Link href="/refund" style={{ color: '#4B5563', textDecoration: 'none' }}>
                Cancellation &amp; Refund Policy
              </Link>
              <Link href="/about" style={{ color: '#4B5563', textDecoration: 'none' }}>
                About Ticket Adda
              </Link>
              <a
                href="https://wa.me/919310429158?text=Hi%20Ticket%20Adda%20Team%2C%20I%20need%20assistance"
                target="_blank"
                rel="noreferrer"
                style={{
                  color: '#059669',
                  fontWeight: 700,
                  textDecoration: 'none',
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '6px',
                }}
              >
                <span>💬 Contact on WhatsApp: +91 9310429158</span>
              </a>
              <div>Bengaluru • Mumbai • Ahmedabad</div>
              <div style={{ marginTop: '8px' }}>
                <span className="tag-badge-live" style={{ fontSize: '0.72rem' }}>
                  256-Bit SSL Encrypted
                </span>
              </div>
            </div>

          </div>
        </div>

        {/* Bottom Legal Strip */}
        <div
          style={{
            borderTop: '1px solid #EBE9E4',
            paddingTop: '28px',
            display: 'flex',
            flexWrap: 'wrap',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: '16px',
            fontSize: '0.8rem',
            color: '#6B7280',
          }}
        >
          <div>
            © {new Date().getFullYear()} Ticket Adda Technologies (ticketadda.in). All rights reserved.
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '16px', flexWrap: 'wrap' }}>
            <Link href="/privacy" style={{ color: '#4B5563', textDecoration: 'none' }}>
              Privacy Policy
            </Link>
            <span>•</span>
            <Link href="/terms" style={{ color: '#4B5563', textDecoration: 'none' }}>
              Terms of Service
            </Link>
            <span>•</span>
            <Link href="/refund" style={{ color: '#4B5563', textDecoration: 'none' }}>
              Refund Policy
            </Link>
            <span>•</span>
            <Link href="/contact" style={{ color: '#4B5563', textDecoration: 'none' }}>
              Contact Us
            </Link>
            <span>•</span>
            <Link href="/about" style={{ color: '#4B5563', textDecoration: 'none' }}>
              About
            </Link>
            <span>•</span>

            <span style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
              Crafted with <Heart size={11} color="var(--accent-primary)" fill="var(--accent-primary)" /> in India
            </span>
          </div>
        </div>
      </div>
    </footer>

  );
}
