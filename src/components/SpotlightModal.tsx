'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { X, Calendar, MapPin, Sparkles, ArrowRight, ShieldCheck, Ticket, Flame } from 'lucide-react';

interface SpotlightEventData {
  id: string;
  title: string;
  slug: string;
  city: string;
  tagline: string;
  bannerUrl: string;
  startDate: string;
  venueName: string;
  minPrice: number;
}

export default function SpotlightModal() {
  const router = useRouter();
  const [isOpen, setIsOpen] = useState(false);
  const [eventData, setEventData] = useState<SpotlightEventData>({
    id: 'dandiya-2026',
    title: 'The Eventbash Dandiya Night 2026 — Grand Navratri Utsav',
    slug: 'the-eventbash-dandiya-night-2026-5024',
    city: 'Bengaluru',
    tagline: 'Experience Bangalore’s biggest, most electrifying festive Dandiya & Garba celebration',
    bannerUrl: 'https://images.unsplash.com/photo-1514525253161-7a46d19cd819?w=1600&q=85',
    startDate: 'Sunday, 18 Oct 2026 • 06:00 PM',
    venueName: 'Grand Royal Palace Grounds, Bengaluru',
    minPrice: 200,
  });

  useEffect(() => {
    // Check if dismissed in this browser session
    const hasDismissed = typeof window !== 'undefined' ? sessionStorage.getItem('ta_spotlight_dismissed') : null;
    
    // Fetch latest events from DB to get the live featured / dandiya event slug and prices
    fetch('/api/events')
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (data?.events?.length) {
          const featured =
            data.events.find((e: any) => e.isFeatured || e.slug.includes('dandiya')) || data.events[0];
          if (featured) {
            const minPrice = featured.ticketTypes?.length
              ? Math.min(
                  ...featured.ticketTypes.map((t: any) =>
                    Number(t.price ?? (t.priceInPaise ? t.priceInPaise / 100 : 200))
                  )
                )
              : 200;

            setEventData({
              id: featured.id,
              title: featured.title || 'The Eventbash Dandiya Night 2026 — Grand Navratri Utsav',
              slug: featured.slug,
              city: featured.city || 'Bengaluru',
              tagline:
                featured.tagline ||
                'Experience Bangalore’s biggest, most electrifying festive Dandiya & Garba celebration',
              bannerUrl:
                featured.bannerUrl ||
                'https://images.unsplash.com/photo-1514525253161-7a46d19cd819?w=1600&q=85',
              startDate: 'Sunday, 18 Oct 2026 • 06:00 PM',
              venueName: featured.venue?.name
                ? `${featured.venue.name}, ${featured.venue.city || featured.city}`
                : 'Grand Royal Palace Grounds, Bengaluru',
              minPrice,
            });
          }
        }
      })
      .catch(() => {})
      .finally(() => {
        // Trigger popup smoothly after a slight delay
        if (!hasDismissed) {
          const timer = setTimeout(() => {
            setIsOpen(true);
          }, 450);
          return () => clearTimeout(timer);
        }
      });
  }, []);

  const handleClose = () => {
    setIsOpen(false);
    if (typeof window !== 'undefined') {
      sessionStorage.setItem('ta_spotlight_dismissed', 'true');
    }
  };

  const handleBookNow = () => {
    handleClose();
    router.push(`/events/${eventData.slug}#book`);
  };

  if (!isOpen) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: 99999,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: '16px',
        background: 'rgba(8, 10, 16, 0.78)',
        backdropFilter: 'blur(8px)',
        WebkitBackdropFilter: 'blur(8px)',
        animation: 'fadeIn 0.25s ease-out forwards',
      }}
      onClick={(e) => {
        if (e.target === e.currentTarget) handleClose();
      }}
    >
      <div
        style={{
          position: 'relative',
          width: '100%',
          maxWidth: 'min(560px, calc(100vw - 28px))',
          maxHeight: '92vh',
          overflowY: 'auto',
          background: '#FFFFFF',
          borderRadius: '24px',
          boxShadow:
            '0 25px 60px -12px rgba(255, 85, 0, 0.35), 0 20px 45px -8px rgba(0, 0, 0, 0.4)',
          border: '1px solid rgba(255, 85, 0, 0.35)',
          animation: 'scaleUp 0.28s cubic-bezier(0.16, 1, 0.3, 1) forwards',
        }}
      >
        {/* Floating Close Button */}
        <button
          onClick={handleClose}
          aria-label="Close spotlight popup"
          style={{
            position: 'absolute',
            top: '14px',
            right: '14px',
            zIndex: 10,
            background: 'rgba(17, 24, 39, 0.7)',
            backdropFilter: 'blur(10px)',
            border: '1px solid rgba(255, 255, 255, 0.25)',
            color: '#FFFFFF',
            width: '36px',
            height: '36px',
            borderRadius: '50%',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            cursor: 'pointer',
            transition: 'all 0.18s ease',
            boxShadow: '0 4px 12px rgba(0,0,0,0.3)',
          }}
          onMouseEnter={(e) => {
            e.currentTarget.style.transform = 'scale(1.08)';
            e.currentTarget.style.background = 'rgba(239, 68, 68, 0.9)';
          }}
          onMouseLeave={(e) => {
            e.currentTarget.style.transform = 'scale(1)';
            e.currentTarget.style.background = 'rgba(17, 24, 39, 0.7)';
          }}
        >
          <X size={18} strokeWidth={2.5} />
        </button>

        {/* Visual Hero Header with Festival Banner */}
        <div
          style={{
            position: 'relative',
            height: '240px',
            backgroundImage: `url(${eventData.bannerUrl})`,
            backgroundSize: 'cover',
            backgroundPosition: 'center',
            display: 'flex',
            flexDirection: 'column',
            justifyContent: 'flex-end',
            padding: '20px 24px',
          }}
        >
          {/* Rich Gradient Overlay for High Contrast */}
          <div
            style={{
              position: 'absolute',
              inset: 0,
              background:
                'linear-gradient(180deg, rgba(12, 14, 20, 0.25) 0%, rgba(12, 14, 20, 0.75) 55%, rgba(12, 14, 20, 0.96) 100%)',
            }}
          />

          {/* Badges Overlay */}
          <div style={{ position: 'relative', zIndex: 2, display: 'flex', gap: '8px', flexWrap: 'wrap', marginBottom: '10px' }}>
            <span
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '5px',
                padding: '4px 10px',
                borderRadius: '9999px',
                background: '#FF5500',
                color: '#FFFFFF',
                fontSize: '0.72rem',
                fontWeight: 800,
                letterSpacing: '0.04em',
                textTransform: 'uppercase',
                boxShadow: '0 2px 10px rgba(255, 85, 0, 0.45)',
              }}
            >
              <Flame size={12} fill="#FFFFFF" />
              SPOTLIGHT FESTIVAL
            </span>
            <span
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '4px',
                padding: '4px 10px',
                borderRadius: '9999px',
                background: 'rgba(255, 255, 255, 0.18)',
                backdropFilter: 'blur(8px)',
                color: '#FFFFFF',
                border: '1px solid rgba(255, 255, 255, 0.3)',
                fontSize: '0.72rem',
                fontWeight: 700,
              }}
            >
              <Sparkles size={11} color="#FBBF24" />
              BANGALORE&apos;S BIGGEST DANDIYA
            </span>
          </div>

          {/* Title on Hero */}
          <h3
            style={{
              position: 'relative',
              zIndex: 2,
              color: '#FFFFFF',
              fontSize: '1.45rem',
              fontWeight: 900,
              lineHeight: 1.2,
              letterSpacing: '-0.02em',
              textShadow: '0 2px 14px rgba(0, 0, 0, 0.85), 0 1px 3px rgba(0,0,0,0.9)',
            }}
          >
            {eventData.title}
          </h3>
        </div>

        {/* Modal Content Body */}
        <div style={{ padding: '24px', display: 'flex', flexDirection: 'column', gap: '18px' }}>
          <p style={{ fontSize: '0.94rem', color: '#4B5563', lineHeight: 1.5, margin: 0 }}>
            {eventData.tagline}
          </p>

          {/* Event Details Grid */}
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))',
              gap: '12px',
              padding: '14px 16px',
              background: '#F9FAFB',
              borderRadius: '14px',
              border: '1px solid #E5E7EB',
            }}
          >
            <div style={{ display: 'flex', alignItems: 'flex-start', gap: '8px' }}>
              <Calendar size={18} color="#FF5500" style={{ flexShrink: 0, marginTop: '2px' }} />
              <div>
                <div style={{ fontSize: '0.72rem', color: '#6B7280', fontWeight: 600, textTransform: 'uppercase' }}>
                  Date &amp; Schedule
                </div>
                <div style={{ fontSize: '0.84rem', color: '#111827', fontWeight: 700, marginTop: '2px' }}>
                  {eventData.startDate}
                </div>
              </div>
            </div>

            <div style={{ display: 'flex', alignItems: 'flex-start', gap: '8px' }}>
              <MapPin size={18} color="#FF5500" style={{ flexShrink: 0, marginTop: '2px' }} />
              <div>
                <div style={{ fontSize: '0.72rem', color: '#6B7280', fontWeight: 600, textTransform: 'uppercase' }}>
                  Venue Location
                </div>
                <div style={{ fontSize: '0.84rem', color: '#111827', fontWeight: 700, marginTop: '2px' }}>
                  {eventData.venueName}
                </div>
              </div>
            </div>
          </div>

          {/* Highlights Row */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '0.84rem', color: '#374151' }}>
              <span style={{ color: '#FF5500', fontWeight: 800 }}>✓</span>
              <span>50+ Live High-Energy Dhol Tasha artists &amp; Gujarati Folk Troupe</span>
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '0.84rem', color: '#374151' }}>
              <span style={{ color: '#FF5500', fontWeight: 800 }}>✓</span>
              <span>Massive 40,000 sq.ft. open-air wooden dance arena under festive lights</span>
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '0.84rem', color: '#374151' }}>
              <span style={{ color: '#10B981', fontWeight: 800 }}>✓</span>
              <span style={{ fontWeight: 600, color: '#047857' }}>
                Instant M-Ticket QR confirmation sent straight to your phone
              </span>
            </div>
          </div>

          {/* Pricing Banner & Direct CTA */}
          <div
            style={{
              paddingTop: '16px',
              borderTop: '1px solid #F3F4F6',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: '16px',
              flexWrap: 'wrap',
            }}
          >
            <div>
              <div style={{ fontSize: '0.75rem', color: '#6B7280', fontWeight: 600, textTransform: 'uppercase' }}>
                Official Passes From
              </div>
              <div style={{ display: 'flex', alignItems: 'baseline', gap: '6px' }}>
                <span style={{ fontSize: '1.6rem', fontWeight: 900, color: '#111827' }}>
                  ₹{eventData.minPrice}
                </span>
                <span style={{ fontSize: '0.88rem', color: '#9CA3AF', textDecoration: 'line-through' }}>
                  ₹599
                </span>
              </div>
            </div>

            <button
              onClick={handleBookNow}
              style={{
                flex: '1 1 180px',
                minWidth: 'min(100%, 180px)',
                padding: '14px 20px',
                background: 'linear-gradient(135deg, #FF5500 0%, #E04B00 100%)',
                color: '#FFFFFF',
                border: 'none',
                borderRadius: '12px',
                fontSize: '1rem',
                fontWeight: 800,
                letterSpacing: '0.02em',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: '8px',
                cursor: 'pointer',
                boxShadow: '0 8px 24px rgba(255, 85, 0, 0.4)',
                transition: 'all 0.2s ease',
              }}
              onMouseEnter={(e) => {
                e.currentTarget.style.transform = 'translateY(-2px)';
                e.currentTarget.style.boxShadow = '0 12px 30px rgba(255, 85, 0, 0.55)';
              }}
              onMouseLeave={(e) => {
                e.currentTarget.style.transform = 'translateY(0)';
                e.currentTarget.style.boxShadow = '0 8px 24px rgba(255, 85, 0, 0.4)';
              }}
            >
              <Ticket size={18} />
              <span>Book Passes Now</span>
              <ArrowRight size={18} />
            </button>
          </div>
        </div>
      </div>

      <style jsx>{`
        @keyframes fadeIn {
          from {
            opacity: 0;
          }
          to {
            opacity: 1;
          }
        }
        @keyframes scaleUp {
          from {
            opacity: 0;
            transform: scale(0.92) translateY(12px);
          }
          to {
            opacity: 1;
            transform: scale(1) translateY(0);
          }
        }
      `}</style>
    </div>
  );
}
