'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import {
  Search,
  MapPin,
  Calendar,
  Sparkles,
  ArrowRight,
  Filter,
  SlidersHorizontal,
  Flame,
  Music,
  Tent,
  GraduationCap,
  Trophy,
  Smile,
  Tv,
} from 'lucide-react';
import { getSavedCity, setSavedCity, isGpsDetected, MAJOR_CITIES } from '@/lib/location';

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
  venue: { name: string; city: string };
  organizer: { companyName: string; isVerified: boolean };
  ticketTypes: { id: string; name: string; priceInPaise: number; originalPriceInPaise: number | null }[];
}

export default function EventsPage() {
  const [events, setEvents] = useState<EventItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCity, setSelectedCity] = useState('ALL');
  const [isGps, setIsGps] = useState(false);
  const [selectedCategory, setSelectedCategory] = useState('ALL');
  const [sortBy, setSortBy] = useState<'DATE' | 'PRICE_ASC' | 'PRICE_DESC'>('DATE');

  useEffect(() => {
    if (typeof window !== 'undefined') {
      const initial = getSavedCity();
      setSelectedCity(initial === 'All India' ? 'ALL' : initial.toUpperCase());
      setIsGps(isGpsDetected());

      const handleCitySync = (e: any) => {
        if (e.detail?.city) {
          const c = e.detail.city;
          setSelectedCity(c === 'All India' ? 'ALL' : c.toUpperCase());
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

  const cities = [
    { id: 'ALL', label: 'All Cities' },
    ...MAJOR_CITIES.map((c) => ({ id: c.name.toUpperCase(), label: c.name })),
  ];

  const categories = [
    { id: 'ALL', label: 'All Categories' },
    { id: 'FESTIVAL', label: 'Festivals & Garba' },
    { id: 'MUSIC', label: 'Concerts & Music' },
    { id: 'COLLEGE', label: 'College Fests' },
    { id: 'SPORTS', label: 'Sports & Matches' },
    { id: 'COMEDY', label: 'Comedy & Shows' },
  ];

  // Filtering & Sorting
  const filteredEvents = events
    .filter((ev) => {
      const cityMatch = selectedCity === 'ALL' || (ev.city || ev.venue?.city || '').toUpperCase() === selectedCity.toUpperCase();
      const catMatch = selectedCategory === 'ALL' || (ev.category || '').toUpperCase() === selectedCategory.toUpperCase();
      const searchMatch =
        !searchQuery.trim() ||
        ev.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
        ev.tagline?.toLowerCase().includes(searchQuery.toLowerCase()) ||
        ev.venue?.name?.toLowerCase().includes(searchQuery.toLowerCase()) ||
        ev.city?.toLowerCase().includes(searchQuery.toLowerCase());
      return cityMatch && catMatch && searchMatch;
    })
    .sort((a, b) => {
      if (sortBy === 'PRICE_ASC') {
        const minA = Math.min(...a.ticketTypes.map((t) => t.priceInPaise), 999999);
        const minB = Math.min(...b.ticketTypes.map((t) => t.priceInPaise), 999999);
        return minA - minB;
      }
      if (sortBy === 'PRICE_DESC') {
        const minA = Math.min(...a.ticketTypes.map((t) => t.priceInPaise), 0);
        const minB = Math.min(...b.ticketTypes.map((t) => t.priceInPaise), 0);
        return minB - minA;
      }
      return new Date(a.startDate).getTime() - new Date(b.startDate).getTime();
    });

  return (
    <div style={{ background: 'var(--bg-canvas)', color: 'var(--text-primary)', minHeight: '100vh', paddingBottom: '100px' }}>
      {/* Editorial Header */}
      <section style={{ padding: '56px 0 36px', borderBottom: '1px solid var(--border-hairline)', background: 'var(--bg-surface)' }}>
        <div className="editorial-container" style={{ position: 'relative', zIndex: 1 }}>
          <div style={{ maxWidth: '800px' }}>
            <div style={{ display: 'inline-flex', alignItems: 'center', gap: '8px', marginBottom: '14px' }}>
              <span className="ta-badge ta-badge-orange">EXPLORE EXPERIENCES</span>
              <span style={{ fontSize: '0.85rem', color: 'var(--text-muted)' }}>Live Verified Tickets</span>
            </div>
            <h1
              style={{
                fontSize: 'clamp(2.2rem, 5vw, 3.6rem)',
                lineHeight: 1.1,
                letterSpacing: '-0.03em',
                fontWeight: 800,
                textTransform: 'uppercase',
                marginBottom: '16px',
                color: 'var(--text-primary)',
              }}
            >
              DISCOVER LIVE EVENTS <br />
              <span style={{ color: 'var(--accent-primary)' }}>WORTH SHOWING UP FOR.</span>
            </h1>
            <p style={{ fontSize: '1.05rem', color: 'var(--text-secondary)', lineHeight: 1.6 }}>
              Browse upcoming Dandiya nights, electronic concerts, cultural festivals, college gatherings, and signature nightlife.
            </p>
          </div>

          {/* Search & Filter Controls */}
          <div style={{ marginTop: '36px', display: 'flex', flexDirection: 'column', gap: '18px' }}>
            {/* Search Input Bar */}
            <div style={{ display: 'flex', gap: '12px', flexWrap: 'wrap' }}>
              <div style={{ position: 'relative', flex: '1 1 340px' }}>
                <Search size={18} color="var(--text-muted)" style={{ position: 'absolute', left: '16px', top: '50%', transform: 'translateY(-50%)' }} />
                <input
                  type="text"
                  placeholder="Search events, artists, venues or cities..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="ta-input"
                  style={{ paddingLeft: '44px', height: '48px', fontSize: '0.95rem' }}
                />
              </div>

              {/* Sort Selector */}
              <div style={{ minWidth: '180px' }}>
                <select
                  value={sortBy}
                  onChange={(e) => setSortBy(e.target.value as any)}
                  className="ta-select"
                  style={{ height: '48px' }}
                >
                  <option value="DATE">Sort: Date (Upcoming)</option>
                  <option value="PRICE_ASC">Sort: Price (Low to High)</option>
                  <option value="PRICE_DESC">Sort: Price (High to Low)</option>
                </select>
              </div>
            </div>

            {/* City Filter Pills */}
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
              <span style={{ fontSize: '0.82rem', fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.05em', marginRight: '6px' }}>
                City:
              </span>
              {cities.map((city) => {
                const isActive = selectedCity === city.id;
                return (
                  <button
                    key={city.id}
                    onClick={() => {
                      setSelectedCity(city.id);
                      setSavedCity(city.label, false);
                    }}
                    style={{
                      background: isActive ? 'var(--accent-primary)' : 'var(--bg-surface)',
                      color: isActive ? '#FFFFFF' : 'var(--text-secondary)',
                      border: `1px solid ${isActive ? 'var(--accent-primary)' : 'var(--border-hairline)'}`,
                      borderRadius: '8px',
                      padding: '6px 14px',
                      fontSize: '0.84rem',
                      fontWeight: isActive ? 700 : 500,
                      cursor: 'pointer',
                      transition: 'all 0.18s ease',
                      boxShadow: isActive ? '0 2px 8px rgba(255, 85, 0, 0.25)' : 'var(--shadow-subtle)',
                    }}
                  >
                    {city.label}
                  </button>
                );
              })}
            </div>

            {/* Category Filter Pills */}
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
              <span style={{ fontSize: '0.82rem', fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.05em', marginRight: '6px' }}>
                Category:
              </span>
              {categories.map((cat) => {
                const isActive = selectedCategory === cat.id;
                return (
                  <button
                    key={cat.id}
                    onClick={() => setSelectedCategory(cat.id)}
                    style={{
                      background: isActive ? 'var(--accent-soft)' : 'var(--bg-surface)',
                      color: isActive ? 'var(--accent-primary)' : 'var(--text-secondary)',
                      border: `1px solid ${isActive ? 'rgba(255, 85, 0, 0.3)' : 'var(--border-hairline)'}`,
                      borderRadius: '8px',
                      padding: '6px 12px',
                      fontSize: '0.84rem',
                      fontWeight: isActive ? 700 : 500,
                      cursor: 'pointer',
                      transition: 'all 0.18s ease',
                      boxShadow: 'var(--shadow-subtle)',
                    }}
                  >
                    {cat.label}
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </section>

      {/* Events Grid Section */}
      <section style={{ padding: '48px 0' }}>
        <div className="editorial-container">
          {/* Results Summary */}
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '28px' }}>
            <div style={{ fontSize: '0.9rem', color: 'var(--text-muted)' }}>
              Showing <strong style={{ color: 'var(--text-primary)' }}>{filteredEvents.length}</strong> live experiences
            </div>
            {(selectedCity !== 'ALL' || selectedCategory !== 'ALL' || searchQuery) && (
              <button
                onClick={() => {
                  setSelectedCity('ALL');
                  setSelectedCategory('ALL');
                  setSearchQuery('');
                }}
                className="ta-btn-outline ta-btn-sm"
              >
                Reset Filters
              </button>
            )}
          </div>

          {/* Loading State */}
          {loading ? (
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(min(100%, 300px), 1fr))', gap: '20px' }}>
              {[1, 2, 3, 4, 5, 6].map((i) => (
                <div key={i} className="ta-card" style={{ height: '380px', opacity: 0.6 }}>
                  <div style={{ height: '200px', background: 'rgba(255, 255, 255, 0.05)', borderRadius: '4px', marginBottom: '16px' }} />
                  <div style={{ height: '20px', width: '60%', background: 'rgba(255, 255, 255, 0.08)', marginBottom: '10px' }} />
                  <div style={{ height: '14px', width: '80%', background: 'rgba(255, 255, 255, 0.04)' }} />
                </div>
              ))}
            </div>
          ) : filteredEvents.length === 0 ? (
            /* Empty State */
            <div className="ta-empty-state">
              <Search size={36} color="var(--accent-primary)" style={{ margin: '0 auto 16px' }} />
              <h3>No events found matching your search</h3>
              <p>Try clearing your filters or search for another city, artist, or festival.</p>
              <button
                onClick={() => {
                  setSelectedCity('ALL');
                  setSelectedCategory('ALL');
                  setSearchQuery('');
                }}
                className="ta-btn-primary"
              >
                View All Experiences
              </button>
            </div>
          ) : (
            /* Event Cards Grid */
            <div
              style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fill, minmax(min(100%, 300px), 1fr))',
                gap: '20px',
              }}
            >
              {filteredEvents.map((ev) => {
                const minPrice = ev.ticketTypes?.length
                  ? Math.min(...ev.ticketTypes.map((t) => t.priceInPaise)) / 100
                  : 299;

                const eventDate = new Date(ev.startDate).toLocaleDateString('en-US', {
                  month: 'short',
                  day: 'numeric',
                  weekday: 'short',
                });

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
                      textDecoration: 'none',
                    }}
                  >
                    {/* Event Artwork Image */}
                    <div style={{ position: 'relative', height: '200px', width: '100%', overflow: 'hidden' }}>
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={ev.bannerUrl || ev.posterUrl}
                        alt={ev.title}
                        style={{
                          width: '100%',
                          height: '100%',
                          objectFit: 'cover',
                          transition: 'transform 0.4s ease',
                        }}
                      />
                      <div
                        style={{
                          position: 'absolute',
                          inset: 0,
                          background: 'linear-gradient(180deg, transparent 40%, rgba(16, 18, 26, 0.95) 100%)',
                        }}
                      />

                      {/* Category Tag */}
                      <div style={{ position: 'absolute', top: '14px', left: '14px' }}>
                        <span className="ta-badge ta-badge-orange">{ev.category || 'FESTIVAL'}</span>
                      </div>

                      {/* City Badge */}
                      <div style={{ position: 'absolute', top: '14px', right: '14px' }}>
                        <span className="ta-badge ta-badge-gray" style={{ background: 'rgba(0, 0, 0, 0.65)' }}>
                          <MapPin size={11} color="var(--accent-primary)" />
                          <span>{ev.city || ev.venue?.city || 'Bengaluru'}</span>
                        </span>
                      </div>
                    </div>

                    {/* Content Details */}
                    <div style={{ padding: '20px', flex: 1, display: 'flex', flexDirection: 'column' }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '0.82rem', color: 'var(--text-secondary)', marginBottom: '8px' }}>
                        <Calendar size={13} color="var(--accent-primary)" />
                        <span>{eventDate}</span>
                        <span>•</span>
                        <span>{ev.venue?.name || 'Grand Arena'}</span>
                      </div>

                      <h3
                        style={{
                          fontSize: '1.2rem',
                          fontWeight: 700,
                          lineHeight: 1.3,
                          marginBottom: '8px',
                          color: 'var(--text-primary)',
                        }}
                      >
                        {ev.title}
                      </h3>

                      <p
                        style={{
                          fontSize: '0.86rem',
                          color: 'var(--text-secondary)',
                          lineHeight: 1.5,
                          marginBottom: '18px',
                          display: '-webkit-box',
                          WebkitLineClamp: 2,
                          WebkitBoxOrient: 'vertical',
                          overflow: 'hidden',
                          flex: 1,
                        }}
                      >
                        {ev.tagline || 'Experience high-energy festive dance, live music, and electrifying performances.'}
                      </p>

                      {/* Bottom Footer: Price & CTA */}
                      <div
                        style={{
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'space-between',
                          borderTop: '1px solid var(--border-hairline)',
                          paddingTop: '14px',
                          marginTop: 'auto',
                        }}
                      >
                        <div>
                          <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.04em' }}>
                            Tickets From
                          </div>
                          <div style={{ fontSize: '1.2rem', fontWeight: 800, color: 'var(--text-primary)' }}>
                            ₹{minPrice}
                          </div>
                        </div>

                        <span className="ta-btn-primary ta-btn-sm">
                          <span>Get Tickets</span>
                          <ArrowRight size={13} />
                        </span>
                      </div>
                    </div>
                  </Link>
                );
              })}
            </div>
          )}
        </div>
      </section>
    </div>
  );
}
