'use client';

import React, { useState, useEffect, useRef } from 'react';
import Link from 'next/link';
import {
  Search,
  Calendar,
  MapPin,
  Heart,
  ChevronLeft,
  ChevronRight,
  Sparkles,
  ArrowRight,
  ShieldCheck,
  Zap,
  Lock,
  QrCode,
  Layers,
  Flame,
  Music,
  Tent,
  GraduationCap,
  Trophy,
  Smile,
  Tv,
  Film,
  Compass,
  CheckCircle2,
  Clock,
  ExternalLink,
  Ticket,
} from 'lucide-react';
import { getSavedCity, setSavedCity, isGpsDetected } from '@/lib/location';
import SpotlightModal from '@/components/SpotlightModal';

interface EventItem {
  id: string;
  title: string;
  slug: string;
  city: string;
  tagline: string;
  category: string;
  bannerUrl: string;
  posterUrl: string;
  startDate: string;
  isFeatured?: boolean;
  venue: { name: string; city: string };
  organizer: { companyName: string; isVerified: boolean };
  ticketTypes: { id: string; name: string; priceInPaise: number; originalPriceInPaise: number | null; price?: number }[];
}


export default function HomePage() {
  const [events, setEvents] = useState<EventItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string>('ALL');
  const [selectedCity, setSelectedCity] = useState<string>('Delhi NCR');
  const [isGps, setIsGps] = useState<boolean>(false);
  const [wishlist, setWishlist] = useState<Record<string, boolean>>({});

  // Carousel controls
  const carouselRef = useRef<HTMLDivElement>(null);
  const [currentSlide, setCurrentSlide] = useState(1);

  // Countdown timer for flagship event (Dandiya Night 2026)
  const [timeLeft, setTimeLeft] = useState({ days: 35, hours: 14, minutes: 22, seconds: 40 });

  // Sync city selection and GPS updates from Navbar or location detection
  useEffect(() => {
    if (typeof window !== 'undefined') {
      setSelectedCity(getSavedCity());
      setIsGps(isGpsDetected());

      const handleCitySync = (e: any) => {
        if (e.detail?.city) {
          setSelectedCity(e.detail.city);
          setIsGps(Boolean(e.detail.isGps));
        }
      };
      window.addEventListener('ticketadda:cityChange', handleCitySync);
      return () => window.removeEventListener('ticketadda:cityChange', handleCitySync);
    }
  }, []);

  useEffect(() => {
    fetch('/api/events')
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (data?.events) setEvents(data.events);
      })
      .finally(() => setLoading(false));
  }, []);

  const flagshipEvent = events.find((e) => Boolean(e.isFeatured)) || null;
  const trendingEvents = flagshipEvent ? events.filter((e) => e.id !== flagshipEvent.id) : events;
  const totalSlides = Math.max(1, Math.ceil(trendingEvents.length / 2) || 1);

  const flagshipMinPrice = flagshipEvent?.ticketTypes?.length
    ? Math.min(
        ...flagshipEvent.ticketTypes.map((t: any) =>
          Number(t.price ?? (t.priceInPaise ? t.priceInPaise / 100 : 200))
        )
      )
    : 200;


  useEffect(() => {
    if (!flagshipEvent) return;
    const target = flagshipEvent.startDate
      ? new Date(flagshipEvent.startDate).getTime()
      : new Date('2026-10-18T18:30:00+05:30').getTime();

    const updateTimer = () => {
      const now = new Date().getTime();
      const diff = Math.max(0, target - now);
      setTimeLeft({
        days: Math.floor(diff / (1000 * 60 * 60 * 24)),
        hours: Math.floor((diff % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60)),
        minutes: Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60)),
        seconds: Math.floor((diff % (1000 * 60)) / 1000),
      });
    };

    updateTimer();
    const timer = setInterval(updateTimer, 1000);
    return () => clearInterval(timer);
  }, [flagshipEvent]);

  const toggleWishlist = (e: React.MouseEvent, eventId: string) => {
    e.preventDefault();
    e.stopPropagation();
    setWishlist((prev) => ({ ...prev, [eventId]: !prev[eventId] }));
  };

  const categoryScrollRef = useRef<HTMLDivElement>(null);

  const scrollCategories = (direction: 'left' | 'right') => {
    if (categoryScrollRef.current) {
      const scrollAmount = direction === 'left' ? -280 : 280;
      categoryScrollRef.current.scrollBy({ left: scrollAmount, behavior: 'smooth' });
    }
  };

  const scrollCarousel = (direction: 'left' | 'right') => {
    if (carouselRef.current) {
      const cardWidth = 320;
      const scrollAmount = direction === 'left' ? -cardWidth * 1.5 : cardWidth * 1.5;
      carouselRef.current.scrollBy({ left: scrollAmount, behavior: 'smooth' });

      if (direction === 'right') {
        setCurrentSlide((prev) => (prev < totalSlides ? prev + 1 : 1));
      } else {
        setCurrentSlide((prev) => (prev > 1 ? prev - 1 : totalSlides));
      }
    }
  };

  const categories = [
    { id: 'FESTIVAL', label: 'Festivals & Garba', icon: Tent, image: 'https://images.unsplash.com/photo-1533174072545-7a4b6ad7a6c3?w=600&q=80', count: '1 Live', locked: false },
    { id: 'MUSIC', label: 'Music & Concerts', icon: Music, image: 'https://images.unsplash.com/photo-1470225620780-dba8ba36b745?w=600&q=80', count: 'Soon', locked: true },
    { id: 'COLLEGE', label: 'College Fests', icon: GraduationCap, image: 'https://images.unsplash.com/photo-1523580494863-6f3031224c94?w=600&q=80', count: 'Soon', locked: true },
    { id: 'SPORTS', label: 'Sports & Arenas', icon: Trophy, image: 'https://images.unsplash.com/photo-1461896836934-ffe607ba8211?w=600&q=80', count: 'Soon', locked: true },
    { id: 'COMEDY', label: 'Comedy & Standup', icon: Smile, image: 'https://images.unsplash.com/photo-1585699324551-f6c309eedeca?w=600&q=80', count: 'Soon', locked: true },
    { id: 'SHOWS', label: 'Theatre & Shows', icon: Tv, image: 'https://images.unsplash.com/photo-1460723237483-7a6dc9d0b212?w=600&q=80', count: 'Soon', locked: true },
    { id: 'MOVIES', label: 'Cinema & Premieres', icon: Film, image: 'https://images.unsplash.com/photo-1489599849927-2ee91cede3ba?w=600&q=80', count: 'Soon', locked: true },
    { id: 'EXPERIENCES', label: 'Nightlife & Gatherings', icon: Compass, image: 'https://images.unsplash.com/photo-1492684223066-81342ee5ff30?w=600&q=80', count: 'Soon', locked: true },
  ];


  const filteredEvents = events.filter((ev) => {
    const eventCity = (ev.city || ev.venue?.city || '').toUpperCase();
    const eventCategory = (ev.category || 'FESTIVAL').toUpperCase();
    const isAll = selectedCity === 'ALL' || selectedCity.toUpperCase() === 'ALL INDIA';
    const matchesCity =
      isAll ||
      eventCity.includes(selectedCity.toUpperCase()) ||
      selectedCity.toUpperCase().includes(eventCity);
    const matchesCategory = selectedCategory === 'ALL' || eventCategory === selectedCategory.toUpperCase();
    const matchesSearch =
      !searchQuery.trim() ||
      (ev.title && ev.title.toLowerCase().includes(searchQuery.toLowerCase())) ||
      (ev.venue?.name && ev.venue.name.toLowerCase().includes(searchQuery.toLowerCase())) ||
      eventCity.toLowerCase().includes(searchQuery.toLowerCase());
    return matchesCity && matchesCategory && matchesSearch;
  });

  return (
    <div style={{ background: 'var(--bg-canvas)', color: 'var(--text-primary)', minHeight: '100vh', overflowX: 'clip' }}>
      {/* Spotlight Pop-up Modal Banner for Flagship Dandiya Night */}
      <SpotlightModal />

      {/* ========================================================
          1. HERO SECTION (MODERN LIGHT EDITORIAL WITH FLOATING CARDS)
          ======================================================== */}
      <section className="hero-atmosphere" style={{ padding: '64px 0 54px', borderBottom: '1px solid #EBE9E4', position: 'relative' }}>
        {/* Playful Handwriting Stamp / Flourish in top right (matching mockup) */}
        <div
          style={{
            position: 'absolute',
            top: '24px',
            right: '48px',
            fontFamily: 'var(--font-hand), cursive',
            fontSize: '1.45rem',
            fontWeight: 700,
            color: '#374151',
            transform: 'rotate(8deg)',
            lineHeight: 1.1,
            pointerEvents: 'none',
            zIndex: 10,
          }}
          className="desktop-only"
        >
          Good Events,<br />
          <span style={{ color: 'var(--accent-primary)' }}>Better People.</span>
        </div>

        <div className="editorial-container" style={{ position: 'relative', zIndex: 2 }}>
          {/* Main Hero Container with Left & Right Floating Experience Cards */}
          <div style={{ position: 'relative', maxWidth: '1280px', margin: '0 auto' }}>
            
            {/* LEFT FLOATING TILTED CARDS (MATCHING MOCKUP) */}
            <div
              style={{
                position: 'absolute',
                left: '-10px',
                top: '20px',
                display: 'flex',
                flexDirection: 'column',
                gap: '24px',
                zIndex: 5,
                pointerEvents: 'auto',
              }}
              className="desktop-only"
            >
              {/* Card 1: Live Concerts (Tilt -7deg) */}
              <div
                style={{
                  position: 'relative',
                  width: '215px',
                  height: '148px',
                  transform: 'rotate(-7deg)',
                  transition: 'transform 0.25s ease',
                }}
              >
                <Link
                  href="/events?category=MUSIC"
                  style={{
                    position: 'relative',
                    width: '100%',
                    height: '100%',
                    borderRadius: '18px',
                    overflow: 'hidden',
                    boxShadow: '0 16px 35px -8px rgba(0, 0, 0, 0.22)',
                    border: '3px solid #FFFFFF',
                    display: 'block',
                  }}
                >
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src="https://images.unsplash.com/photo-1470225620780-dba8ba36b745?w=600&q=80"
                    alt="Live Concerts"
                    style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                  />
                  <div style={{ position: 'absolute', inset: 0, background: 'linear-gradient(180deg, transparent 30%, rgba(17, 24, 39, 0.85) 100%)' }} />

                  <div style={{ position: 'absolute', bottom: '12px', left: '14px', right: '14px', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                    <span style={{ color: '#FFFFFF', fontWeight: 800, fontSize: '0.88rem' }}>Live Concerts</span>
                    <div style={{ width: '22px', height: '22px', borderRadius: '50%', background: '#FFFFFF', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                      <ArrowRight size={11} color="#111827" />
                    </div>
                  </div>
                </Link>

                {/* Speech Bubble Badge - Outside overflow:hidden */}
                <div
                  className="ta-speech-bubble"
                  style={{
                    top: '-14px',
                    right: '-14px',
                    transform: 'rotate(7deg)',
                    zIndex: 20,
                  }}
                >
                  Music hits different live. 🎧
                </div>
              </div>

              {/* Card 2: Epic Festivals (Tilt 4deg) with Handwriting Caption */}
              <div style={{ position: 'relative', marginTop: '10px' }}>
                <div
                  style={{
                    position: 'relative',
                    width: '225px',
                    height: '150px',
                    transform: 'rotate(5deg)',
                    transition: 'transform 0.25s ease',
                  }}
                >
                  <Link
                    href="/events?category=FESTIVAL"
                    style={{
                      position: 'relative',
                      width: '100%',
                      height: '100%',
                      borderRadius: '18px',
                      overflow: 'hidden',
                      boxShadow: '0 16px 35px -8px rgba(0, 0, 0, 0.22)',
                      border: '3px solid #FFFFFF',
                      display: 'block',
                    }}
                  >
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src="https://images.unsplash.com/photo-1533174072545-7a4b6ad7a6c3?w=600&q=80"
                      alt="Epic Festivals"
                      style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                    />
                    <div style={{ position: 'absolute', inset: 0, background: 'linear-gradient(180deg, transparent 30%, rgba(17, 24, 39, 0.85) 100%)' }} />

                    <div style={{ position: 'absolute', bottom: '12px', left: '14px', right: '14px', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                      <span style={{ color: '#FFFFFF', fontWeight: 800, fontSize: '0.88rem' }}>Epic Festivals</span>
                      <div style={{ width: '22px', height: '22px', borderRadius: '50%', background: '#FFFFFF', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                        <ArrowRight size={11} color="#111827" />
                      </div>
                    </div>
                  </Link>
                </div>

                {/* Script caption next to festivals */}
                <div
                  style={{
                    position: 'absolute',
                    top: '20px',
                    left: '-70px',
                    fontFamily: 'var(--font-hand), cursive',
                    fontSize: '1.25rem',
                    fontWeight: 700,
                    color: '#4B5563',
                    transform: 'rotate(-14deg)',
                    lineHeight: 1.1,
                    pointerEvents: 'none',
                  }}
                >
                  Same People,<br />
                  <span style={{ color: '#FF5500' }}>New Stories.</span>
                </div>
              </div>
            </div>

            {/* RIGHT FLOATING TILTED CARDS (MATCHING MOCKUP) */}
            <div
              style={{
                position: 'absolute',
                right: '-10px',
                top: '20px',
                display: 'flex',
                flexDirection: 'column',
                gap: '24px',
                zIndex: 5,
                pointerEvents: 'auto',
              }}
              className="desktop-only"
            >
              {/* Card 3: Sports & More (Tilt 7deg) */}
              <div
                style={{
                  position: 'relative',
                  width: '215px',
                  height: '148px',
                  transform: 'rotate(7deg)',
                  transition: 'transform 0.25s ease',
                }}
              >
                <Link
                  href="/events?category=SPORTS"
                  style={{
                    position: 'relative',
                    width: '100%',
                    height: '100%',
                    borderRadius: '18px',
                    overflow: 'hidden',
                    boxShadow: '0 16px 35px -8px rgba(0, 0, 0, 0.22)',
                    border: '3px solid #FFFFFF',
                    display: 'block',
                  }}
                >
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src="https://images.unsplash.com/photo-1461896836934-ffe607ba8211?w=600&q=80"
                    alt="Sports & More"
                    style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                  />
                  <div style={{ position: 'absolute', inset: 0, background: 'linear-gradient(180deg, transparent 30%, rgba(17, 24, 39, 0.85) 100%)' }} />

                  <div style={{ position: 'absolute', bottom: '12px', left: '14px', right: '14px', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                    <span style={{ color: '#FFFFFF', fontWeight: 800, fontSize: '0.88rem' }}>Sports &amp; More</span>
                    <div style={{ width: '22px', height: '22px', borderRadius: '50%', background: '#FFFFFF', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                      <ArrowRight size={11} color="#111827" />
                    </div>
                  </div>
                </Link>

                {/* Speech Bubble Badge - Outside overflow:hidden */}
                <div
                  className="ta-speech-bubble"
                  style={{
                    top: '-14px',
                    right: '-10px',
                    transform: 'rotate(-7deg)',
                    zIndex: 20,
                  }}
                >
                  Bigger Together. 🏃‍♂️
                </div>
              </div>

              {/* Card 4: Stand-up Nights (Tilt -4deg) */}
              <div
                style={{
                  position: 'relative',
                  width: '220px',
                  height: '150px',
                  transform: 'rotate(-4deg)',
                  transition: 'transform 0.25s ease',
                  marginTop: '10px',
                }}
              >
                <Link
                  href="/events?category=COMEDY"
                  style={{
                    position: 'relative',
                    width: '100%',
                    height: '100%',
                    borderRadius: '18px',
                    overflow: 'hidden',
                    boxShadow: '0 16px 35px -8px rgba(0, 0, 0, 0.22)',
                    border: '3px solid #FFFFFF',
                    display: 'block',
                  }}
                >
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src="https://images.unsplash.com/photo-1585699324551-f6c309eedeca?w=600&q=80"
                    alt="Stand-up Nights"
                    style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                  />
                  <div style={{ position: 'absolute', inset: 0, background: 'linear-gradient(180deg, transparent 30%, rgba(17, 24, 39, 0.85) 100%)' }} />

                  <div style={{ position: 'absolute', bottom: '12px', left: '14px', right: '14px', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                    <span style={{ color: '#FFFFFF', fontWeight: 800, fontSize: '0.88rem' }}>Stand-up Nights</span>
                    <div style={{ width: '22px', height: '22px', borderRadius: '50%', background: '#FFFFFF', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                      <ArrowRight size={11} color="#111827" />
                    </div>
                  </div>
                </Link>

                {/* Speech Bubble Badge - Outside overflow:hidden */}
                <div
                  className="ta-speech-bubble"
                  style={{
                    top: '-14px',
                    right: '-14px',
                    transform: 'rotate(4deg)',
                    zIndex: 20,
                  }}
                >
                  Laughter Lives Here. 😂
                </div>
              </div>
            </div>


            {/* CENTER HERO COPY & ACTIONS */}
            <div style={{ maxWidth: '780px', margin: '0 auto', textAlign: 'center', padding: '10px 0' }}>
              {/* Platform Status Badge */}
              <div style={{ display: 'inline-flex', alignItems: 'center', gap: '8px', marginBottom: '22px' }}>
                <span
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '6px',
                    background: '#FFFFFF',
                    border: '1px solid #E5E7EB',
                    borderRadius: '9999px',
                    padding: '6px 16px',
                    fontSize: '0.84rem',
                    fontWeight: 600,
                    color: '#374151',
                    boxShadow: '0 2px 6px rgba(0, 0, 0, 0.03)',
                  }}
                >
                  <span style={{ color: '#F59E0B' }}>⭐</span>
                  <span>India&apos;s growing live experiences platform</span>
                  <span style={{ color: '#9CA3AF' }}>&gt;</span>
                </span>
              </div>

              {/* High-Impact Mockup Headline */}
              <h1
                style={{
                  fontSize: 'clamp(2.5rem, 5.8vw, 4.2rem)',
                  lineHeight: 1.1,
                  letterSpacing: '-0.03em',
                  fontWeight: 900,
                  color: '#111827',
                  marginBottom: '18px',
                }}
              >
                Your next <br />
                big experience <br />
                <span
                  style={{
                    display: 'inline-block',
                    background: '#FFF0EB',
                    color: '#FF5500',
                    padding: '2px 22px',
                    borderRadius: '9999px',
                    marginTop: '4px',
                  }}
                >
                  is a few clicks away.
                </span>
              </h1>

              {/* Supporting Subtitle */}
              <p
                style={{
                  fontSize: '1.05rem',
                  color: '#6B7280',
                  lineHeight: 1.6,
                  maxWidth: '580px',
                  margin: '0 auto 32px',
                }}
              >
                Concerts, festivals, sports, comedy, college events and more &mdash; all in one place.
              </p>

              {/* Wide Floating Search Bar with Integrated Orange Action Button */}
              <div style={{ maxWidth: '620px', margin: '0 auto 28px' }}>
                <div
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    background: '#FFFFFF',
                    border: '1px solid #E5E7EB',
                    borderRadius: '9999px',
                    padding: '6px 8px 6px 20px',
                    boxShadow: '0 10px 30px -6px rgba(0, 0, 0, 0.07)',
                    transition: 'all 0.2s ease',
                  }}
                >
                  <Search size={18} color="#9CA3AF" style={{ marginRight: '12px', flexShrink: 0 }} />
                  <input
                    type="text"
                    placeholder="Search events, artists, venues or cities..."
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    style={{
                      width: '100%',
                      background: 'transparent',
                      border: 'none',
                      color: '#111827',
                      fontSize: '0.94rem',
                      outline: 'none',
                      fontFamily: 'inherit',
                    }}
                  />
                  <button
                    type="button"
                    onClick={() => {
                      if (searchQuery) {
                        const el = document.getElementById('events-section');
                        if (el) el.scrollIntoView({ behavior: 'smooth' });
                      }
                    }}
                    className="ta-btn-primary"
                    style={{
                      borderRadius: '9999px',
                      padding: '10px 22px',
                      display: 'flex',
                      alignItems: 'center',
                      gap: '6px',
                      flexShrink: 0,
                    }}
                  >
                    <span>Search</span>
                    <ArrowRight size={14} />
                  </button>
                </div>
              </div>

              {/* Category Filter Pills (matching mockup) */}
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: '8px',
                  flexWrap: 'wrap',
                  maxWidth: '820px',
                  margin: '0 auto',
                }}
              >
                {[
                  { id: 'MUSIC', label: 'Music', icon: '🎵' },
                  { id: 'FESTIVAL', label: 'Festivals', icon: '🎪' },
                  { id: 'SPORTS', label: 'Sports', icon: '⚽' },
                  { id: 'COMEDY', label: 'Comedy', icon: '😄' },
                  { id: 'SHOWS', label: 'Theatre', icon: '🎭' },
                  { id: 'COLLEGE', label: 'College Events', icon: '🎓' },
                  { id: 'WORKSHOPS', label: 'Workshops', icon: '💡' },
                  { id: 'LIFESTYLE', label: 'Lifestyle', icon: '✨' },
                ].map((c) => {
                  const isActive = selectedCategory === c.id;
                  return (
                    <button
                      key={c.id}
                      type="button"
                      onClick={() => {
                        setSelectedCategory(selectedCategory === c.id ? 'ALL' : c.id);
                        const el = document.getElementById('events-section');
                        if (el) el.scrollIntoView({ behavior: 'smooth' });
                      }}
                      className={`ta-category-pill ${isActive ? 'active' : ''}`}
                      style={{
                        background: isActive ? '#111827' : '#FFFFFF',
                        color: isActive ? '#FFFFFF' : '#374151',
                        border: `1px solid ${isActive ? '#111827' : '#E5E7EB'}`,
                      }}
                    >
                      <span>{c.icon}</span>
                      <span>{c.label}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ========================================================
          AUTHENTIC DIRECT TICKETING TRUST & VALUE STRIP (SINGLE LINE)
          ======================================================== */}
      <section style={{ borderBottom: '1px solid #EBE9E4', background: '#FFFFFF', padding: '16px 0' }}>
        <div className="editorial-container">
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 200px), 1fr))',
              gap: '16px',
              alignItems: 'center',
            }}
          >
            {/* 1: 100% Verified Entry */}
            <div style={{ display: 'flex', alignItems: 'center', gap: '10px', minWidth: 0 }}>
              <div style={{ width: '36px', height: '36px', borderRadius: '10px', background: '#FFF0EB', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                <ShieldCheck size={18} color="var(--accent-primary)" />
              </div>
              <div style={{ minWidth: 0 }}>
                <div style={{ fontSize: '0.86rem', fontWeight: 800, color: '#111827', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>100% Verified Entry</div>
                <div style={{ fontSize: '0.73rem', color: '#6B7280', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>Anti-counterfeit QR passes</div>
              </div>
            </div>

            {/* 2: Instant Digital Passes */}
            <div style={{ display: 'flex', alignItems: 'center', gap: '10px', minWidth: 0 }}>
              <div style={{ width: '36px', height: '36px', borderRadius: '10px', background: '#F0FDF4', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                <Zap size={18} color="#16A34A" />
              </div>
              <div style={{ minWidth: 0 }}>
                <div style={{ fontSize: '0.86rem', fontWeight: 800, color: '#111827', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>Instant Digital Passes</div>
                <div style={{ fontSize: '0.73rem', color: '#6B7280', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>Email &amp; WhatsApp delivery</div>
              </div>
            </div>

            {/* 3: Cashfree Verified Payments */}
            <div style={{ display: 'flex', alignItems: 'center', gap: '10px', minWidth: 0 }}>
              <div style={{ width: '36px', height: '36px', borderRadius: '10px', background: '#EFF6FF', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                <Lock size={18} color="#2563EB" />
              </div>
              <div style={{ minWidth: 0 }}>
                <div style={{ fontSize: '0.86rem', fontWeight: 800, color: '#111827', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>Cashfree Payments</div>
                <div style={{ fontSize: '0.73rem', color: '#6B7280', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>UPI, Cards &amp; NetBanking</div>
              </div>
            </div>

            {/* 4: Fair & Transparent */}
            <div style={{ display: 'flex', alignItems: 'center', gap: '10px', minWidth: 0 }}>
              <div style={{ width: '36px', height: '36px', borderRadius: '10px', background: '#FEF3C7', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                <Ticket size={18} color="#D97706" />
              </div>
              <div style={{ minWidth: 0 }}>
                <div style={{ fontSize: '0.86rem', fontWeight: 800, color: '#111827', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>Fair &amp; Transparent</div>
                <div style={{ fontSize: '0.73rem', color: '#6B7280', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>Zero hidden fees &bull; Official</div>
              </div>
            </div>
          </div>
        </div>
      </section>


      {/* ========================================================
          2. EVENTS YOU'LL LOVE / TRENDING NOW (MATCHING MOCKUP)
          ======================================================== */}
      <section style={{ padding: '64px 0 54px', borderBottom: '1px solid #EBE9E4', background: 'var(--bg-canvas)' }}>
        <div className="editorial-container">
          {/* Section Header */}
          <div style={{ display: 'flex', alignItems: 'flex-end', justifyContent: 'space-between', marginBottom: '28px', flexWrap: 'wrap', gap: '16px' }}>
            <div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '6px', marginBottom: '6px' }}>
                <span style={{ fontSize: '0.85rem' }}>⚡</span>
                <span style={{ fontSize: '0.75rem', fontWeight: 800, color: 'var(--accent-primary)', textTransform: 'uppercase', letterSpacing: '1px' }}>
                  TRENDING NOW
                </span>
              </div>
              <h2 style={{ fontSize: 'clamp(1.8rem, 3.2vw, 2.4rem)', fontWeight: 900, color: '#111827', letterSpacing: '-0.02em' }}>
                Events you&apos;ll love
              </h2>
            </div>

            {/* Carousel Navigation Controls & View All Button */}
            <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
              <button
                type="button"
                onClick={() => scrollCarousel('left')}
                style={{
                  width: '38px',
                  height: '38px',
                  borderRadius: '50%',
                  background: '#FFFFFF',
                  border: '1px solid #E5E7EB',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  cursor: 'pointer',
                  color: '#374151',
                  boxShadow: '0 1px 3px rgba(0, 0, 0, 0.04)',
                }}
                title="Previous events"
              >
                <ChevronLeft size={18} />
              </button>
              <button
                type="button"
                onClick={() => scrollCarousel('right')}
                style={{
                  width: '38px',
                  height: '38px',
                  borderRadius: '50%',
                  background: '#FFFFFF',
                  border: '1px solid #E5E7EB',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  cursor: 'pointer',
                  color: '#374151',
                  boxShadow: '0 1px 3px rgba(0, 0, 0, 0.04)',
                }}
                title="Next events"
              >
                <ChevronRight size={18} />
              </button>

              <Link
                href="/events"
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '6px',
                  background: '#FFFFFF',
                  border: '1px solid #E5E7EB',
                  borderRadius: '9999px',
                  padding: '9px 18px',
                  fontSize: '0.86rem',
                  fontWeight: 700,
                  color: '#111827',
                  boxShadow: '0 1px 3px rgba(0, 0, 0, 0.04)',
                }}
              >
                <span>View All Events</span>
                <ArrowRight size={14} />
              </Link>
            </div>
          </div>

          {/* Cards Carousel (matching mockup format) */}
          <div
            ref={carouselRef}
            className="trending-carousel"
            style={{
              display: 'flex',
              gap: '20px',
              overflowX: 'auto',
              paddingBottom: '12px',
            }}
          >
            {events.slice(0, 8).map((ev) => {
              const minPrice = ev.ticketTypes?.length
                ? Math.min(...ev.ticketTypes.map((t) => t.priceInPaise)) / 100
                : 199;

              const dateObj = new Date(ev.startDate);
              const dayNum = dateObj.getDate();
              const monthStr = dateObj.toLocaleDateString('en-US', { month: 'short' }).toUpperCase();

              return (
                <Link
                  key={ev.id}
                  href={`/events/${ev.slug}`}
                  style={{
                    minWidth: 'min(280px, 85vw)',
                    maxWidth: '295px',
                    flexShrink: 0,
                    background: '#FFFFFF',
                    border: '1px solid #E5E7EB',
                    borderRadius: '18px',
                    overflow: 'hidden',
                    textDecoration: 'none',
                    display: 'flex',
                    flexDirection: 'column',
                    boxShadow: '0 4px 18px rgba(0, 0, 0, 0.04)',
                    transition: 'all 0.2s ease',
                  }}
                >
                  {/* Event Cover Image with Badges */}
                  <div style={{ position: 'relative', height: '175px', width: '100%', overflow: 'hidden' }}>
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={ev.bannerUrl || ev.posterUrl}
                      alt={ev.title}
                      style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                    />
                    <div style={{ position: 'absolute', inset: 0, background: 'linear-gradient(180deg, rgba(0, 0, 0, 0.15) 0%, rgba(0, 0, 0, 0.5) 100%)' }} />

                    {/* Category Tag (matching mockup) */}
                    <div style={{ position: 'absolute', top: '12px', left: '12px' }}>
                      <span
                        style={{
                          background: ev.slug?.includes('dandiya') ? '#FF5500' : '#111827',
                          color: '#FFFFFF',
                          fontSize: '0.68rem',
                          fontWeight: 800,
                          padding: '3px 8px',
                          borderRadius: '6px',
                          textTransform: 'uppercase',
                          letterSpacing: '0.5px',
                        }}
                      >
                        {ev.category || 'FEATURED'}
                      </span>
                    </div>

                    {/* Wishlist Heart Button */}
                    <button
                      type="button"
                      onClick={(e) => toggleWishlist(e, ev.id)}
                      className="wishlist-btn"
                      style={{ position: 'absolute', top: '12px', right: '12px' }}
                      title="Save to wishlist"
                    >
                      <Heart
                        size={15}
                        color={wishlist[ev.id] ? 'var(--accent-primary)' : '#374151'}
                        fill={wishlist[ev.id] ? 'var(--accent-primary)' : 'none'}
                      />
                    </button>
                  </div>

                  {/* Card Details: Date Box + Title & Venue */}
                  <div style={{ padding: '16px', display: 'flex', gap: '14px', alignItems: 'flex-start', flex: 1 }}>
                    {/* Date Block (Stacked Large Number + Month) */}
                    <div
                      style={{
                        display: 'flex',
                        flexDirection: 'column',
                        alignItems: 'center',
                        justifyContent: 'center',
                        minWidth: '42px',
                        padding: '4px 0',
                        borderRight: '1px solid #E5E7EB',
                        paddingRight: '12px',
                      }}
                    >
                      <span style={{ fontSize: '1.3rem', fontWeight: 900, color: '#111827', lineHeight: 1 }}>
                        {dayNum}
                      </span>
                      <span style={{ fontSize: '0.7rem', fontWeight: 800, color: '#6B7280', textTransform: 'uppercase', marginTop: '2px' }}>
                        {monthStr}
                      </span>
                    </div>

                    {/* Content Column */}
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <h3
                        style={{
                          fontSize: '0.98rem',
                          fontWeight: 800,
                          color: '#111827',
                          lineHeight: 1.3,
                          marginBottom: '4px',
                          whiteSpace: 'nowrap',
                          overflow: 'hidden',
                          textOverflow: 'ellipsis',
                        }}
                      >
                        {ev.title}
                      </h3>

                      <div
                        style={{
                          display: 'flex',
                          alignItems: 'center',
                          gap: '4px',
                          fontSize: '0.8rem',
                          color: '#6B7280',
                          marginBottom: '8px',
                          whiteSpace: 'nowrap',
                          overflow: 'hidden',
                          textOverflow: 'ellipsis',
                        }}
                      >
                        <MapPin size={12} color="var(--accent-primary)" style={{ flexShrink: 0 }} />
                        <span style={{ overflow: 'hidden', textOverflow: 'ellipsis' }}>
                          {ev.venue?.name || ev.city || 'Delhi NCR'}
                        </span>
                      </div>

                      <div style={{ fontSize: '0.88rem', fontWeight: 800, color: '#111827' }}>
                        <span style={{ fontSize: '0.78rem', color: '#6B7280', fontWeight: 500 }}>From </span>
                        ₹{minPrice.toLocaleString('en-IN')}
                      </div>
                    </div>
                  </div>
                </Link>
              );
            })}
          </div>
        </div>
      </section>

      {/* ========================================================
          3. CATEGORIES — FIXED HERO + SCROLLING MARQUEE
          ======================================================== */}
      <section style={{ padding: '72px 0', borderBottom: '1px solid #EBE9E4', background: '#FFFFFF' }}>
        <div className="editorial-container">
          <div style={{ marginBottom: '32px', textAlign: 'center' }}>
            <span className="ta-badge ta-badge-orange" style={{ marginBottom: '8px' }}>CURATED VERTICALS</span>
            <h2 style={{ fontSize: 'clamp(1.8rem, 3.2vw, 2.4rem)', fontWeight: 900, color: '#111827' }}>
              Explore by Category
            </h2>
            <p style={{ color: '#6B7280', fontSize: '0.92rem', marginTop: '8px' }}>More verticals launching soon — stay tuned!</p>
          </div>

          {/* Smooth Touch Carousel with Visible Peek Cards */}
          <div
            style={{
              display: 'flex',
              gap: '16px',
              overflowX: 'auto',
              WebkitOverflowScrolling: 'touch',
              scrollSnapType: 'x mandatory',
              paddingBottom: '12px',
              scrollbarWidth: 'none',
            }}
          >
            {/* FEATURED / LIVE: Festivals & Garba */}
            <Link
              href={`/events?category=${categories[0].id}`}
              className="ta-card ta-card-interactive"
              style={{
                flex: '0 0 clamp(210px, 58vw, 260px)',
                height: '200px',
                padding: 0,
                overflow: 'hidden',
                position: 'relative',
                borderRadius: '16px',
                textDecoration: 'none',
                border: '2px solid var(--accent-primary)',
                boxShadow: '0 8px 24px rgba(255, 85, 0, 0.18)',
                cursor: 'pointer',
                flexShrink: 0,
                scrollSnapAlign: 'start',
              }}
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={categories[0].image} alt={categories[0].label} style={{ width: '100%', height: '100%', objectFit: 'cover', transition: 'transform 0.4s ease' }} />
              <div style={{ position: 'absolute', inset: 0, background: 'linear-gradient(180deg, rgba(0,0,0,0.1) 0%, rgba(17,24,39,0.88) 100%)' }} />
              <div style={{ position: 'absolute', inset: 0, padding: '16px', display: 'flex', flexDirection: 'column', justifyContent: 'space-between', zIndex: 2 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <div style={{ width: '34px', height: '34px', borderRadius: '8px', background: '#FFF', display: 'flex', alignItems: 'center', justifyContent: 'center', boxShadow: '0 2px 6px rgba(0,0,0,0.1)' }}>
                    <Tent size={17} color="var(--accent-primary)" />
                  </div>
                  <span className="ta-badge ta-badge-orange" style={{ fontSize: '0.72rem', fontWeight: 800 }}>1 Live</span>
                </div>
                <div>
                  <h3 style={{ fontSize: '1.1rem', fontWeight: 800, color: '#FFF' }}>Festivals &amp; Garba</h3>
                  <div style={{ fontSize: '0.78rem', color: '#FF9E2C', fontWeight: 700, display: 'flex', alignItems: 'center', gap: '4px', marginTop: '4px' }}>
                    <span>Explore vertical</span>
                    <ArrowRight size={12} />
                  </div>
                </div>
              </div>
            </Link>

            {/* UPCOMING CATEGORIES */}
            {categories.slice(1).map((cat) => {
              const Icon = cat.icon;
              return (
                <div
                  key={cat.id}
                  className="ta-card"
                  style={{
                    flex: '0 0 clamp(180px, 50vw, 230px)',
                    height: '200px',
                    padding: 0,
                    overflow: 'hidden',
                    position: 'relative',
                    borderRadius: '16px',
                    border: '1px solid #E5E7EB',
                    boxShadow: '0 4px 16px rgba(0,0,0,0.04)',
                    cursor: 'default',
                    flexShrink: 0,
                    scrollSnapAlign: 'start',
                  }}
                >
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={cat.image} alt={cat.label} style={{ width: '100%', height: '100%', objectFit: 'cover', filter: 'grayscale(25%) brightness(0.72)', transition: 'transform 0.4s ease' }} />
                  <div style={{ position: 'absolute', inset: 0, background: 'linear-gradient(180deg, rgba(0,0,0,0.15) 0%, rgba(17,24,39,0.85) 100%)' }} />
                  <div style={{ position: 'absolute', inset: 0, padding: '16px', display: 'flex', flexDirection: 'column', justifyContent: 'space-between', zIndex: 2 }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                      <div style={{ width: '34px', height: '34px', borderRadius: '8px', background: '#FFF', display: 'flex', alignItems: 'center', justifyContent: 'center', boxShadow: '0 2px 6px rgba(0,0,0,0.1)' }}>
                        <Icon size={17} color="#6B7280" />
                      </div>
                      <span className="ta-badge" style={{ fontSize: '0.7rem', background: 'rgba(17,24,39,0.8)', color: '#F9FAFB', border: '1px solid rgba(255,255,255,0.2)', fontWeight: 700, display: 'inline-flex', alignItems: 'center', gap: '4px' }}>
                        <Lock size={10} /><span>Soon</span>
                      </span>
                    </div>
                    <div>
                      <h3 style={{ fontSize: '1rem', fontWeight: 800, color: '#FFF' }}>{cat.label}</h3>
                      <div style={{ fontSize: '0.76rem', color: '#9CA3AF', fontWeight: 700, marginTop: '4px' }}>Opening Soon</div>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </section>


      {/* ========================================================
          4. FEATURED EXPERIENCE (FULL-WIDTH CINEMATIC CAMPAIGN)
          ======================================================== */}
      {flagshipEvent && (
        <section
          style={{
            position: 'relative',
            padding: '90px 0',
            overflow: 'hidden',
            borderBottom: '1px solid #EBE9E4',
          }}
        >
          {/* Background Artwork */}
          <div
            style={{
              position: 'absolute',
              inset: 0,
              backgroundImage: `url(${flagshipEvent.bannerUrl})`,
              backgroundSize: 'cover',
              backgroundPosition: 'center',
              filter: 'brightness(0.35)',
              zIndex: 0,
            }}
          />
          <div
            style={{
              position: 'absolute',
              inset: 0,
              background: 'radial-gradient(ellipse at center, rgba(255, 85, 0, 0.15) 0%, rgba(17, 24, 39, 0.88) 80%)',
              zIndex: 1,
            }}
          />

          <div className="editorial-container" style={{ position: 'relative', zIndex: 2 }}>
            <div style={{ maxWidth: '840px', margin: '0 auto', textAlign: 'center' }}>
              <div style={{ display: 'inline-flex', alignItems: 'center', gap: '8px', marginBottom: '16px' }}>
                <span className="ta-badge ta-badge-orange">OFFICIAL SPOTLIGHT</span>
                <span style={{ fontSize: '0.86rem', color: '#FEF3C7', fontWeight: 700 }}>The Eventbash Presents</span>
              </div>

              <h2
                style={{
                  fontSize: 'clamp(2.4rem, 5.2vw, 3.8rem)',
                  fontWeight: 900,
                  lineHeight: 1.08,
                  letterSpacing: '-0.03em',
                  marginBottom: '18px',
                  color: '#FFFFFF',
                }}
              >
                {flagshipEvent.title}
              </h2>

              <p style={{ fontSize: '1.05rem', color: '#E5E7EB', lineHeight: 1.6, marginBottom: '32px' }}>
                Bengaluru&apos;s grandest Navratri spectacle featuring legendary live orchestral Garba troupes, royal Palace Grounds ambiance, and authentic traditional food arenas.
              </p>

              {/* Countdown Clock */}
              <div
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '16px',
                  background: 'rgba(255, 255, 255, 0.95)',
                  backdropFilter: 'blur(10px)',
                  border: '1px solid rgba(255, 255, 255, 0.4)',
                  borderRadius: '16px',
                  padding: '14px 28px',
                  marginBottom: '36px',
                  boxShadow: '0 16px 40px rgba(0, 0, 0, 0.25)',
                }}
              >
                <div style={{ textAlign: 'center' }}>
                  <div style={{ fontSize: '1.8rem', fontWeight: 900, color: 'var(--accent-primary)', fontFamily: 'var(--font-mono)' }}>
                    {String(timeLeft.days).padStart(2, '0')}
                  </div>
                  <div style={{ fontSize: '0.7rem', color: '#6B7280', fontWeight: 700, textTransform: 'uppercase' }}>Days</div>
                </div>
                <span style={{ fontSize: '1.4rem', color: '#9CA3AF' }}>:</span>
                <div style={{ textAlign: 'center' }}>
                  <div style={{ fontSize: '1.8rem', fontWeight: 900, color: 'var(--accent-primary)', fontFamily: 'var(--font-mono)' }}>
                    {String(timeLeft.hours).padStart(2, '0')}
                  </div>
                  <div style={{ fontSize: '0.7rem', color: '#6B7280', fontWeight: 700, textTransform: 'uppercase' }}>Hours</div>
                </div>
                <span style={{ fontSize: '1.4rem', color: '#9CA3AF' }}>:</span>
                <div style={{ textAlign: 'center' }}>
                  <div style={{ fontSize: '1.8rem', fontWeight: 900, color: 'var(--accent-primary)', fontFamily: 'var(--font-mono)' }}>
                    {String(timeLeft.minutes).padStart(2, '0')}
                  </div>
                  <div style={{ fontSize: '0.7rem', color: '#6B7280', fontWeight: 700, textTransform: 'uppercase' }}>Mins</div>
                </div>
                <span style={{ fontSize: '1.4rem', color: '#9CA3AF' }}>:</span>
                <div style={{ textAlign: 'center' }}>
                  <div style={{ fontSize: '1.8rem', fontWeight: 900, color: 'var(--accent-primary)', fontFamily: 'var(--font-mono)' }}>
                    {String(timeLeft.seconds).padStart(2, '0')}
                  </div>
                  <div style={{ fontSize: '0.7rem', color: '#6B7280', fontWeight: 700, textTransform: 'uppercase' }}>Secs</div>
                </div>
              </div>

              {/* Action Buttons */}
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '16px', flexWrap: 'wrap' }}>
                <Link
                  href={`/events/${flagshipEvent.slug}`}
                  className="ta-btn-primary"
                  style={{ padding: '14px 32px', fontSize: '1rem', borderRadius: '9999px' }}
                >
                  <span>GET TICKETS — FROM ₹{flagshipMinPrice}</span>
                  <ArrowRight size={16} />
                </Link>


                <Link
                  href={`/events/${flagshipEvent.slug}#details`}
                  className="ta-btn-secondary"
                  style={{ padding: '14px 24px', borderRadius: '9999px' }}
                >
                  <span>View Full Lineup &bull; Venue Map</span>
                </Link>
              </div>
            </div>
          </div>
        </section>
      )}

      {/* ========================================================
          5. UPCOMING EVENTS (WORKING MULTI-FILTER DISCOVERY GRID)
          ======================================================== */}
      <section id="events-section" style={{ padding: '72px 0', borderBottom: '1px solid #EBE9E4', background: 'var(--bg-canvas)' }}>
        <div className="editorial-container">
          <div style={{ display: 'flex', alignItems: 'flex-end', justifyContent: 'space-between', flexWrap: 'wrap', gap: '20px', marginBottom: '32px' }}>
            <div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '8px', flexWrap: 'wrap' }}>
                <span className="ta-badge ta-badge-orange">ALL LIVE TICKETS</span>
                {selectedCity !== 'ALL' && selectedCity !== 'All India' && (
                  <span
                    style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: '5px',
                      background: isGps ? 'rgba(16, 185, 129, 0.1)' : 'var(--accent-soft)',
                      border: `1px solid ${isGps ? 'rgba(16, 185, 129, 0.25)' : 'rgba(255, 85, 0, 0.25)'}`,
                      borderRadius: '9999px',
                      padding: '3px 12px',
                      fontSize: '0.74rem',
                      color: isGps ? '#059669' : 'var(--accent-primary)',
                      fontWeight: 700,
                    }}
                  >
                    <MapPin size={11} />
                    <span>Nearby in {selectedCity} {isGps ? '(GPS)' : ''}</span>
                  </span>
                )}
              </div>
              <h2 style={{ fontSize: 'clamp(1.8rem, 3.2vw, 2.4rem)', fontWeight: 900, color: '#111827' }}>
                Upcoming Events
              </h2>
            </div>

            {/* City Filters */}
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
              {['ALL', 'Delhi NCR', 'Bengaluru', 'Mumbai', 'Pune', 'Hyderabad'].map((city) => {
                const isActive =
                  (city === 'ALL' && (selectedCity === 'ALL' || selectedCity === 'All India')) ||
                  selectedCity.toUpperCase() === city.toUpperCase();
                return (
                  <button
                    key={city}
                    onClick={() => {
                      const newCity = city === 'ALL' ? 'All India' : city;
                      setSelectedCity(newCity);
                      setSavedCity(newCity, false);
                    }}
                    style={{
                      background: isActive ? '#111827' : '#FFFFFF',
                      color: isActive ? '#FFFFFF' : '#4B5563',
                      border: `1px solid ${isActive ? '#111827' : '#E5E7EB'}`,
                      borderRadius: '9999px',
                      padding: '7px 18px',
                      fontSize: '0.85rem',
                      fontWeight: isActive ? 700 : 500,
                      cursor: 'pointer',
                      transition: 'all 0.18s ease',
                      boxShadow: '0 1px 3px rgba(0, 0, 0, 0.04)',
                    }}
                  >
                    {city === 'ALL' ? 'All Cities' : city}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Grid */}
          {loading ? (
            <div style={{ textAlign: 'center', padding: '60px 0', color: '#6B7280' }}>Loading experiences...</div>
          ) : filteredEvents.length === 0 ? (
            <div className="ta-empty-state" style={{ maxWidth: '600px', margin: '0 auto', textAlign: 'center', padding: '48px 24px', background: '#FFFFFF', borderRadius: '18px', border: '1px solid #E5E7EB', boxShadow: '0 4px 18px rgba(0, 0, 0, 0.04)' }}>
              <MapPin size={38} color="var(--accent-primary)" style={{ margin: '0 auto 16px' }} />
              <h3 style={{ fontSize: '1.25rem', fontWeight: 800, marginBottom: '8px', color: '#111827' }}>
                No events currently scheduled in {selectedCity}
              </h3>
              <p style={{ color: '#6B7280', fontSize: '0.9rem', marginBottom: '20px', lineHeight: 1.5 }}>
                We are rapidly adding festivals &amp; concerts to your city! In the meantime, explore our verified headline events across India:
              </p>
              <button
                onClick={() => {
                  setSelectedCity('All India');
                  setSavedCity('All India', false);
                  setSelectedCategory('ALL');
                  setSearchQuery('');
                }}
                className="ta-btn-primary"
                style={{ margin: '0 auto', borderRadius: '9999px' }}
              >
                Browse All India Events
              </button>
            </div>
          ) : (
            <div
              style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fill, minmax(min(100%, 300px), 1fr))',
                gap: '24px',
              }}
            >
              {filteredEvents.map((ev) => {
                const minPrice = ev.ticketTypes?.length
                  ? Math.min(...ev.ticketTypes.map((t) => t.priceInPaise)) / 100
                  : 199;

                const dateObj = new Date(ev.startDate);
                const dayNum = dateObj.getDate();
                const monthStr = dateObj.toLocaleDateString('en-US', { month: 'short' }).toUpperCase();

                return (
                  <Link
                    key={ev.id}
                    href={`/events/${ev.slug}`}
                    className="ta-card ta-card-interactive"
                    style={{
                      padding: 0,
                      overflow: 'hidden',
                      display: 'flex',
                      flexDirection: 'column',
                      background: '#FFFFFF',
                      border: '1px solid #E5E7EB',
                      borderRadius: '18px',
                      textDecoration: 'none',
                      boxShadow: '0 4px 18px rgba(0, 0, 0, 0.04)',
                    }}
                  >
                    <div style={{ position: 'relative', height: '190px', width: '100%', overflow: 'hidden' }}>
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={ev.bannerUrl || ev.posterUrl}
                        alt={ev.title}
                        style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                      />
                      <div style={{ position: 'absolute', inset: 0, background: 'linear-gradient(180deg, rgba(0, 0, 0, 0.1) 0%, rgba(0, 0, 0, 0.45) 100%)' }} />

                      <div style={{ position: 'absolute', top: '14px', left: '14px' }}>
                        <span className="ta-badge ta-badge-orange">{ev.category || 'FESTIVAL'}</span>
                      </div>

                      <button
                        type="button"
                        onClick={(e) => toggleWishlist(e, ev.id)}
                        className="wishlist-btn"
                        style={{ position: 'absolute', top: '14px', right: '14px' }}
                      >
                        <Heart
                          size={16}
                          color={wishlist[ev.id] ? 'var(--accent-primary)' : '#374151'}
                          fill={wishlist[ev.id] ? 'var(--accent-primary)' : 'none'}
                        />
                      </button>
                    </div>

                    <div style={{ padding: '18px 20px', flex: 1, display: 'flex', gap: '14px', alignItems: 'flex-start' }}>
                      {/* Date block */}
                      <div
                        style={{
                          display: 'flex',
                          flexDirection: 'column',
                          alignItems: 'center',
                          justifyContent: 'center',
                          minWidth: '44px',
                          borderRight: '1px solid #E5E7EB',
                          paddingRight: '12px',
                        }}
                      >
                        <span style={{ fontSize: '1.35rem', fontWeight: 900, color: '#111827', lineHeight: 1 }}>
                          {dayNum}
                        </span>
                        <span style={{ fontSize: '0.72rem', fontWeight: 800, color: '#6B7280', textTransform: 'uppercase', marginTop: '2px' }}>
                          {monthStr}
                        </span>
                      </div>

                      <div style={{ flex: 1, minWidth: 0 }}>
                        <h3 style={{ fontSize: '1.05rem', fontWeight: 800, lineHeight: 1.3, marginBottom: '6px', color: '#111827', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                          {ev.title}
                        </h3>

                        <div style={{ display: 'flex', alignItems: 'center', gap: '4px', fontSize: '0.8rem', color: '#6B7280', marginBottom: '10px', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                          <MapPin size={12} color="var(--accent-primary)" style={{ flexShrink: 0 }} />
                          <span style={{ overflow: 'hidden', textOverflow: 'ellipsis' }}>{ev.venue?.name || ev.city}</span>
                        </div>

                        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', borderTop: '1px solid #F3F4F6', paddingTop: '10px' }}>
                          <div>
                            <div style={{ fontSize: '0.7rem', color: '#9CA3AF', textTransform: 'uppercase' }}>From</div>
                            <div style={{ fontSize: '1.15rem', fontWeight: 900, color: '#111827' }}>₹{minPrice.toLocaleString('en-IN')}</div>
                          </div>

                          <span className="ta-btn-primary ta-btn-sm" style={{ borderRadius: '9999px' }}>
                            <span>Get Tickets</span>
                            <ArrowRight size={12} />
                          </span>
                        </div>
                      </div>
                    </div>
                  </Link>
                );
              })}
            </div>
          )}
        </div>
      </section>

      {/* ========================================================
          6. COMING SOON EXPANSION ROADMAP
          ======================================================== */}
      <section style={{ padding: '72px 0', borderBottom: '1px solid #EBE9E4', background: '#FFFFFF' }}>
        <div className="editorial-container">
          <div style={{ maxWidth: '680px', marginBottom: '36px' }}>
            <span className="ta-badge ta-badge-orange" style={{ marginBottom: '8px' }}>PLATFORM EXPANSION</span>
            <h2 style={{ fontSize: 'clamp(1.8rem, 3.2vw, 2.4rem)', fontWeight: 900, color: '#111827' }}>
              Coming Soon to Ticket Adda
            </h2>
            <p style={{ fontSize: '0.94rem', color: '#6B7280', lineHeight: 1.6, marginTop: '8px' }}>
              Our engineering team is actively building the future verticals of Indian live entertainment with fair pricing and verified digital transfers.
            </p>
          </div>

          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 220px), 1fr))',
              gap: '20px',
            }}
          >
            {[
              { title: 'Concerts & Arena Tours', icon: Music, desc: 'Stadium tours with dynamic seat maps' },
              { title: 'Cricket & Stadium Sports', icon: Trophy, desc: 'Official stadium ticketing for IPL & leagues' },
              { title: 'Cinema & Premieres', icon: Film, desc: 'First-day-first-show reserved bookings' },
              { title: 'Football & Leagues', icon: Flame, desc: 'ISL & collegiate championship passes' },
              { title: 'Verified Ticket Resale Adda', icon: ShieldCheck, desc: 'Zero-scalping fan-to-fan escrow transfers' },
            ].map((item) => {
              const Icon = item.icon;
              return (
                <div key={item.title} className="ta-card" style={{ background: '#FAFAF8', border: '1px solid #E5E7EB', borderRadius: '16px' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '14px' }}>
                    <div style={{ width: '36px', height: '36px', borderRadius: '8px', background: 'var(--accent-soft)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                      <Icon size={18} color="var(--accent-primary)" />
                    </div>
                    <span className="ta-badge ta-badge-orange" style={{ fontSize: '0.68rem' }}>COMING SOON</span>
                  </div>
                  <h4 style={{ fontSize: '1.05rem', fontWeight: 800, marginBottom: '6px', color: '#111827' }}>
                    {item.title}
                  </h4>
                  <p style={{ fontSize: '0.84rem', color: '#6B7280', lineHeight: 1.5 }}>
                    {item.desc}
                  </p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* ========================================================
          7. ORGANIZER SECTION
          ======================================================== */}
      <section id="organizers" style={{ padding: '80px 0', borderBottom: '1px solid #EBE9E4', background: 'var(--bg-canvas)' }}>
        <div className="editorial-container">
          <div
            className="ta-card"
            style={{
              padding: '56px 48px',
              background: '#FFF0EB',
              border: '1px solid rgba(255, 85, 0, 0.25)',
              borderRadius: '24px',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              flexWrap: 'wrap',
              gap: '32px',
              boxShadow: '0 10px 30px -10px rgba(255, 85, 0, 0.1)',
            }}
          >
            <div style={{ maxWidth: '640px' }}>
              <span className="ta-badge ta-badge-orange" style={{ marginBottom: '12px' }}>FOR EVENT ORGANIZERS</span>
              <h2 style={{ fontSize: 'clamp(2rem, 3.8vw, 2.8rem)', fontWeight: 900, marginBottom: '14px', color: '#111827' }}>
                Have an event to sell?
              </h2>
              <p style={{ fontSize: '1.1rem', color: '#111827', fontWeight: 700, marginBottom: '8px' }}>
                Put your event in front of the right audience.
              </p>
              <p style={{ fontSize: '0.94rem', color: '#6B7280', lineHeight: 1.6 }}>
                Partner with Ticket Adda for sub-second gate scanning, zero scalping, atomic inventory holds, and real-time box office analytics.
              </p>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
              <Link href="/login?redirect=/organizer" className="ta-btn-primary" style={{ padding: '14px 32px', fontSize: '1rem', borderRadius: '9999px' }}>
                <span>List Your Event</span>
                <ArrowRight size={16} />
              </Link>
              <span style={{ fontSize: '0.8rem', color: '#6B7280', textAlign: 'center' }}>
                Instant onboarding &bull; Dedicated concierge
              </span>
            </div>
          </div>
        </div>
      </section>

      {/* ========================================================
          8. TRUST & PLATFORM INFRASTRUCTURE PILLARS
          ======================================================== */}
      <section style={{ padding: '80px 0 90px', background: 'var(--bg-canvas, #FAFAF8)', borderTop: '1px solid var(--border-subtle, #E5E7EB)' }}>
        <div className="editorial-container">
          <div style={{ textAlign: 'center', maxWidth: '680px', margin: '0 auto 52px' }}>
            <span
              className="ta-badge"
              style={{
                marginBottom: '12px',
                background: 'rgba(255, 85, 0, 0.1)',
                color: 'var(--accent-primary, #FF5500)',
                border: '1px solid rgba(255, 85, 0, 0.25)',
                fontWeight: 800,
              }}
            >
              PLATFORM ARCHITECTURE
            </span>
            <h2 style={{ fontSize: 'clamp(2rem, 3.4vw, 2.6rem)', fontWeight: 900, color: 'var(--text-primary, #111827)', letterSpacing: '-0.02em' }}>
              Built for Serious Event Operations
            </h2>
            <p style={{ fontSize: '0.96rem', color: 'var(--text-secondary, #4B5563)', marginTop: '10px', lineHeight: 1.6 }}>
              Ticket Adda handles mission-critical ticketing infrastructure so organizers and attendees enjoy flawless, real-time live event experiences.
            </p>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 220px), 1fr))', gap: '20px' }}>
            {[
              { title: 'Secure Payments', desc: '256-bit encrypted checkout via Cashfree with instant refunds and fraud detection', icon: Lock },
              { title: 'Digital Tickets', desc: 'Cryptographic HMAC-SHA256 Apple Wallet-style pass generation', icon: QrCode },
              { title: 'QR Check-In', desc: 'Sub-second offline-tolerant gate validation preventing duplicates', icon: Zap },
              { title: 'Real-Time Inventory', desc: 'Atomic seat holds with 10-minute TTL to prevent overselling', icon: Layers },
              { title: 'Event Management', desc: 'Comprehensive enterprise console for organizers and box office managers', icon: ShieldCheck },
            ].map((pillar) => {
              const Icon = pillar.icon;
              return (
                <div
                  key={pillar.title}
                  style={{
                    background: 'var(--bg-surface, #FFFFFF)',
                    border: '1px solid var(--border-subtle, #E5E7EB)',
                    borderRadius: '18px',
                    padding: '24px',
                    textAlign: 'left',
                    boxShadow: '0 4px 18px rgba(0, 0, 0, 0.04)',
                    transition: 'all 0.25s ease',
                  }}
                >
                  <div
                    style={{
                      width: '42px',
                      height: '42px',
                      borderRadius: '10px',
                      background: 'rgba(255, 85, 0, 0.1)',
                      border: '1px solid rgba(255, 85, 0, 0.2)',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      marginBottom: '16px',
                    }}
                  >
                    <Icon size={20} color="var(--accent-primary, #FF5500)" />
                  </div>
                  <h4 style={{ fontSize: '1.05rem', fontWeight: 800, marginBottom: '8px', color: 'var(--text-primary, #111827)' }}>
                    {pillar.title}
                  </h4>
                  <p style={{ fontSize: '0.86rem', color: 'var(--text-secondary, #4B5563)', lineHeight: 1.55 }}>
                    {pillar.desc}
                  </p>
                </div>
              );
            })}
          </div>
        </div>
      </section>
    </div>
  );
}

