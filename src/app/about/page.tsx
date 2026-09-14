import React from 'react';
import Link from 'next/link';
import { Sparkles, ArrowLeft, ShieldCheck, Heart, Users, MapPin, QrCode, ArrowRight } from 'lucide-react';

export const metadata = {
  title: 'About Us | Ticket Adda',
  description: 'Learn about Ticket Adda, India’s next-generation live event discovery, cultural festival, and anti-counterfeit ticketing platform.',
};

export default function AboutPage() {
  return (
    <div style={{ background: '#07080C', color: '#FAF8F5', minHeight: '100vh', paddingBottom: '120px' }}>
      {/* Header */}
      <section
        style={{
          padding: '72px 0 48px',
          borderBottom: '1px solid rgba(255, 255, 255, 0.08)',
          background: 'linear-gradient(180deg, #10121A 0%, #07080C 100%)',
        }}
      >
        <div className="editorial-container">
          <Link
            href="/"
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '6px',
              color: '#A39E96',
              fontSize: '0.86rem',
              marginBottom: '20px',
              textDecoration: 'none',
            }}
          >
            <ArrowLeft size={16} />
            <span>Back to Home</span>
          </Link>

          <div style={{ display: 'inline-flex', alignItems: 'center', gap: '8px', marginBottom: '14px' }}>
            <span className="ta-badge ta-badge-orange">OUR MISSION</span>
            <span style={{ fontSize: '0.84rem', color: '#A39E96' }}>Built for the Indian Live Experience Revolution</span>
          </div>

          <h1 style={{ fontSize: 'clamp(2.4rem, 5vw, 3.8rem)', fontWeight: 900, textTransform: 'uppercase', letterSpacing: '-0.03em', lineHeight: 1.1, marginBottom: '18px' }}>
            ABOUT <span style={{ color: 'var(--accent-primary)' }}>TICKET ADDA</span>
          </h1>

          <p style={{ fontSize: '1.1rem', color: '#A39E96', maxWidth: '760px', lineHeight: 1.7 }}>
            Ticket Adda is India&apos;s premier event-commerce platform dedicated to high-energy cultural festivals, grand dandiya spectacles, live concerts, and college celebrations.
          </p>
        </div>
      </section>

      {/* Main Narrative */}
      <section style={{ padding: '56px 0' }}>
        <div className="editorial-container">
          <div style={{ maxWidth: '840px', margin: '0 auto', display: 'flex', flexDirection: 'column', gap: '48px' }}>
            {/* Mission Section */}
            <div style={{ background: '#10121A', border: '1px solid rgba(255, 255, 255, 0.08)', borderRadius: '16px', padding: '40px 36px' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginBottom: '16px' }}>
                <div style={{ width: '44px', height: '44px', borderRadius: '10px', background: 'rgba(255, 85, 0, 0.12)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                  <Sparkles size={22} color="var(--accent-primary)" />
                </div>
                <h2 style={{ fontSize: '1.6rem', fontWeight: 800, margin: 0 }}>The Ticket Adda Story</h2>
              </div>
              <p style={{ fontSize: '1rem', color: '#D1D5DB', lineHeight: 1.8, marginBottom: '18px' }}>
                For decades, booking tickets to India&apos;s most cherished live celebrations was plagued by counterfeit paper passes, chaotic entrance lines, aggressive black-market markups, and clunky legacy software.
              </p>
              <p style={{ fontSize: '1rem', color: '#D1D5DB', lineHeight: 1.8 }}>
                We founded <strong>Ticket Adda</strong> with a bold vision: build a world-class, design-led event ticketing platform engineered specifically for Indian youth culture. From massive 10,000-person Navratri Dandiya arenas to intimate acoustic gigs, Ticket Adda empowers both attendees and organizers with cutting-edge ticketing technology.
              </p>
            </div>

            {/* Core Pillars */}
            <div>
              <h3 style={{ fontSize: '1.4rem', fontWeight: 800, textAlign: 'center', marginBottom: '32px' }}>
                Our Core Pillars
              </h3>

              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(250px, 1fr))', gap: '20px' }}>
                <div style={{ background: '#10121A', border: '1px solid rgba(255, 255, 255, 0.08)', borderRadius: '12px', padding: '24px' }}>
                  <ShieldCheck size={26} color="var(--accent-primary)" style={{ marginBottom: '14px' }} />
                  <h4 style={{ fontSize: '1.1rem', fontWeight: 700, marginBottom: '8px' }}>Anti-Counterfeit Security</h4>
                  <p style={{ fontSize: '0.88rem', color: '#A39E96', lineHeight: 1.6, margin: 0 }}>
                    HMAC-SHA256 cryptographic QR passes that cannot be forged, screenshotted, or reused.
                  </p>
                </div>

                <div style={{ background: '#10121A', border: '1px solid rgba(255, 255, 255, 0.08)', borderRadius: '12px', padding: '24px' }}>
                  <QrCode size={26} color="#10B981" style={{ marginBottom: '14px' }} />
                  <h4 style={{ fontSize: '1.1rem', fontWeight: 700, marginBottom: '8px' }}>Rapid Gate Check-In</h4>
                  <p style={{ fontSize: '0.88rem', color: '#A39E96', lineHeight: 1.6, margin: 0 }}>
                    Our camera scanner turns any smartphone into an acoustic turnstile reader admitting attendees in seconds.
                  </p>
                </div>

                <div style={{ background: '#10121A', border: '1px solid rgba(255, 255, 255, 0.08)', borderRadius: '12px', padding: '24px' }}>
                  <Heart size={26} color="#EC4899" style={{ marginBottom: '14px' }} />
                  <h4 style={{ fontSize: '1.1rem', fontWeight: 700, marginBottom: '8px' }}>Culture &amp; Nightlife</h4>
                  <p style={{ fontSize: '0.88rem', color: '#A39E96', lineHeight: 1.6, margin: 0 }}>
                    Celebrating Indian festivals, folk dance, college spectacles, and independent music talent.
                  </p>
                </div>
              </div>
            </div>

            {/* City Footprint */}
            <div style={{ background: '#10121A', border: '1px solid rgba(255, 255, 255, 0.08)', borderRadius: '16px', padding: '36px', textAlign: 'center' }}>
              <h3 style={{ fontSize: '1.4rem', fontWeight: 800, marginBottom: '12px' }}>
                Active Across India
              </h3>
              <p style={{ color: '#A39E96', fontSize: '0.94rem', maxWidth: '600px', margin: '0 auto 24px', lineHeight: 1.6 }}>
                Currently powering live festivals, college fests, and cultural arenas in Bengaluru, Mumbai, Ahmedabad, Pune, Delhi NCR, and Jaipur.
              </p>
              <div style={{ display: 'flex', justifyContent: 'center', gap: '16px', flexWrap: 'wrap' }}>
                <Link href="/events" className="ta-btn-primary">
                  <span>Explore Live Events</span>
                  <ArrowRight size={16} />
                </Link>
                <Link href="/organizer" className="ta-btn-secondary">
                  <span>Partner as an Organiser</span>
                </Link>
              </div>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
