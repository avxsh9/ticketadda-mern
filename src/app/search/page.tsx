'use client';

import React, { useState, useEffect, Suspense } from 'react';
import { useSearchParams } from 'next/navigation';
import Link from 'next/link';
import {
  Search,
  MapPin,
  Calendar,
  ArrowRight,
  Sparkles,
  X,
  Compass,
} from 'lucide-react';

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
  ticketTypes: { id: string; name: string; priceInPaise: number }[];
}

function SearchContent() {
  const searchParams = useSearchParams();
  const initialQuery = searchParams.get('q') || '';

  const [query, setQuery] = useState(initialQuery);
  const [events, setEvents] = useState<EventItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedCity, setSelectedCity] = useState<string>('ALL');

  useEffect(() => {
    fetch('/api/events')
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (data?.events) setEvents(data.events);
      })
      .finally(() => setLoading(false));
  }, []);

  const cities = ['ALL', 'Bengaluru', 'Ahmedabad', 'Mumbai'];

  const results = events.filter((ev) => {
    const cityMatch = selectedCity === 'ALL' || (ev.city || ev.venue?.city || '').toUpperCase() === selectedCity.toUpperCase();
    const textMatch =
      !query.trim() ||
      ev.title.toLowerCase().includes(query.toLowerCase()) ||
      ev.tagline?.toLowerCase().includes(query.toLowerCase()) ||
      ev.venue?.name?.toLowerCase().includes(query.toLowerCase()) ||
      ev.city?.toLowerCase().includes(query.toLowerCase()) ||
      ev.category?.toLowerCase().includes(query.toLowerCase());
    return cityMatch && textMatch;
  });

  return (
    <div style={{ background: '#07080C', color: '#FAF8F5', minHeight: '100vh', paddingBottom: '100px' }}>
      <section style={{ padding: '60px 0 40px', borderBottom: '1px solid rgba(255, 255, 255, 0.06)' }}>
        <div className="editorial-container">
          <div style={{ maxWidth: '800px', margin: '0 auto', textAlign: 'center' }}>
            <h1
              style={{
                fontSize: 'clamp(2rem, 4vw, 3.2rem)',
                fontWeight: 800,
                textTransform: 'uppercase',
                letterSpacing: '-0.03em',
                marginBottom: '16px',
              }}
            >
              SEARCH <span style={{ color: 'var(--accent-primary)' }}>EXPERIENCES</span>
            </h1>
            <p style={{ color: '#A39E96', fontSize: '1rem', marginBottom: '32px' }}>
              Find live festivals, arena concerts, comedy gigs, college fests and verified tickets.
            </p>

            {/* Large Search Input */}
            <div style={{ position: 'relative', maxWidth: '640px', margin: '0 auto 24px' }}>
              <Search size={22} color="#7A7E89" style={{ position: 'absolute', left: '20px', top: '50%', transform: 'translateY(-50%)' }} />
              <input
                type="text"
                placeholder="Search by event, artist, venue or city..."
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                autoFocus
                className="ta-input"
                style={{
                  height: '56px',
                  paddingLeft: '56px',
                  paddingRight: '48px',
                  fontSize: '1.05rem',
                  borderRadius: '10px',
                  background: '#10121A',
                  border: '1px solid rgba(255, 255, 255, 0.16)',
                }}
              />
              {query && (
                <button
                  onClick={() => setQuery('')}
                  style={{
                    position: 'absolute',
                    right: '16px',
                    top: '50%',
                    transform: 'translateY(-50%)',
                    background: 'none',
                    border: 'none',
                    color: '#A39E96',
                    cursor: 'pointer',
                  }}
                >
                  <X size={18} />
                </button>
              )}
            </div>

            {/* Quick City Filters */}
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '8px', flexWrap: 'wrap' }}>
              <span style={{ fontSize: '0.82rem', color: '#68645E', fontWeight: 700, textTransform: 'uppercase' }}>City:</span>
              {cities.map((city) => (
                <button
                  key={city}
                  onClick={() => setSelectedCity(city)}
                  style={{
                    background: selectedCity === city ? 'var(--accent-primary)' : 'rgba(255, 255, 255, 0.05)',
                    color: selectedCity === city ? '#FFF' : '#A39E96',
                    border: `1px solid ${selectedCity === city ? 'var(--accent-primary)' : 'rgba(255, 255, 255, 0.1)'}`,
                    borderRadius: '4px',
                    padding: '5px 12px',
                    fontSize: '0.82rem',
                    fontWeight: selectedCity === city ? 700 : 500,
                    cursor: 'pointer',
                  }}
                >
                  {city === 'ALL' ? 'All Cities' : city}
                </button>
              ))}
            </div>
          </div>
        </div>
      </section>

      <section style={{ padding: '48px 0' }}>
        <div className="editorial-container">
          <div style={{ marginBottom: '24px', fontSize: '0.9rem', color: '#A39E96' }}>
            {query ? (
              <span>
                Found <strong style={{ color: '#FAF8F5' }}>{results.length}</strong> results for &ldquo;{query}&rdquo;
              </span>
            ) : (
              <span>
                Displaying all <strong style={{ color: '#FAF8F5' }}>{results.length}</strong> available experiences
              </span>
            )}
          </div>

          {loading ? (
            <div style={{ textAlign: 'center', padding: '60px 0', color: '#A39E96' }}>
              Searching active experiences...
            </div>
          ) : results.length === 0 ? (
            <div className="ta-empty-state" style={{ maxWidth: '600px', margin: '0 auto' }}>
              <Compass size={42} color="var(--accent-primary)" style={{ margin: '0 auto 16px' }} />
              <h3>No matching events found</h3>
              <p>We couldn&apos;t find any events matching your search. Check your spelling or browse our full festival collection.</p>
              <Link href="/events" className="ta-btn-primary">
                Browse All Events
              </Link>
            </div>
          ) : (
            <div
              style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fill, minmax(320px, 1fr))',
                gap: '28px',
              }}
            >
              {results.map((ev) => {
                const minPrice = ev.ticketTypes?.length
                  ? Math.min(...ev.ticketTypes.map((t) => t.priceInPaise)) / 100
                  : 299;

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
                    <div style={{ position: 'relative', height: '190px' }}>
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={ev.bannerUrl || ev.posterUrl}
                        alt={ev.title}
                        style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                      />
                      <div style={{ position: 'absolute', top: '12px', left: '12px' }}>
                        <span className="ta-badge ta-badge-orange">{ev.category || 'FESTIVAL'}</span>
                      </div>
                      <div style={{ position: 'absolute', top: '12px', right: '12px' }}>
                        <span className="ta-badge ta-badge-gray" style={{ background: 'rgba(0, 0, 0, 0.7)' }}>
                          <MapPin size={11} color="var(--accent-primary)" />
                          <span>{ev.city}</span>
                        </span>
                      </div>
                    </div>

                    <div style={{ padding: '20px', flex: 1, display: 'flex', flexDirection: 'column' }}>
                      <div style={{ fontSize: '0.8rem', color: '#A39E96', marginBottom: '8px' }}>
                        {new Date(ev.startDate).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })} • {ev.venue?.name}
                      </div>
                      <h3 style={{ fontSize: '1.15rem', fontWeight: 700, marginBottom: '8px', color: '#FAF8F5' }}>
                        {ev.title}
                      </h3>
                      <p style={{ fontSize: '0.85rem', color: '#A39E96', marginBottom: '16px', flex: 1 }}>
                        {ev.tagline}
                      </p>
                      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', borderTop: '1px solid rgba(255, 255, 255, 0.08)', paddingTop: '12px' }}>
                        <span style={{ fontSize: '1.1rem', fontWeight: 800, color: '#FAF8F5' }}>
                          ₹{minPrice}
                        </span>
                        <span className="ta-btn-primary ta-btn-sm">
                          <span>Get Tickets</span>
                          <ArrowRight size={12} />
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

export default function SearchPage() {
  return (
    <Suspense fallback={<div style={{ background: '#07080C', color: '#FAF8F5', minHeight: '100vh', padding: '60px 20px', textAlign: 'center' }}>Loading search...</div>}>
      <SearchContent />
    </Suspense>
  );
}
