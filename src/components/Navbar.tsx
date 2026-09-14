'use client';

import React, { useState, useEffect, useRef } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
  Search,
  MapPin,
  Menu,
  X,
  User,
  LogOut,
  Ticket,
  ChevronDown,
  Sparkles,
  QrCode,
  ShieldCheck,
  Building2,
  Package,
  Layers,
  ShoppingBag,
  Navigation,
  Loader2,
  Heart,
} from 'lucide-react';
import {
  getSavedCity,
  setSavedCity,
  requestUserLocation,
  isGpsDetected,
  MAJOR_CITIES,
} from '@/lib/location';
import { getCachedUser, broadcastAuthChange, CachedUser } from '@/lib/auth-events';

type AuthUser = CachedUser;

export default function Navbar() {
  const pathname = usePathname();
  const [scrolled, setScrolled] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [selectedCity, setSelectedCity] = useState('Delhi NCR');
  const [isGps, setIsGps] = useState(false);
  const [isLocating, setIsLocating] = useState(false);
  const [locationStatusText, setLocationStatusText] = useState<string | null>(null);
  const [cityDropdownOpen, setCityDropdownOpen] = useState(false);
  const [userDropdownOpen, setUserDropdownOpen] = useState(false);
  const [user, setUser] = useState<AuthUser | null>(() => getCachedUser());
  const userMenuRef = useRef<HTMLDivElement>(null);
  const cityMenuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleScroll = () => {
      setScrolled(window.scrollY > 20);
    };
    window.addEventListener('scroll', handleScroll);
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  // Sync and auto-detect location on load
  useEffect(() => {
    if (typeof window !== 'undefined') {
      const initialCity = getSavedCity();
      setSelectedCity(initialCity);
      setIsGps(isGpsDetected());

      // If user hasn't explicitly chosen a city yet, prompt GPS automatically for nearby discovery
      const hasExplicitChoice = localStorage.getItem('ticketadda_selected_city');
      if (!hasExplicitChoice && navigator?.geolocation) {
        requestUserLocation()
          .then((res) => {
            setSelectedCity(res.city);
            setIsGps(true);
          })
          .catch(() => {
            // Gracefully retain default
          });
      }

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

  // Immediate real-time auth sync across logins, soft-navigations, and logouts
  useEffect(() => {
    const cached = getCachedUser();
    if (cached) setUser(cached);

    fetch('/api/auth/me')
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (data?.user) {
          setUser(data.user);
          // Keep local storage fresh
          try {
            localStorage.setItem('ticketadda_auth_user', JSON.stringify(data.user));
          } catch {}
        } else {
          setUser(null);
          try {
            localStorage.removeItem('ticketadda_auth_user');
          } catch {}
        }
      })
      .catch(() => {});

    const handleAuthChange = (e: any) => {
      setUser(e.detail?.user || null);
    };

    window.addEventListener('ticketadda:authChange', handleAuthChange);
    return () => window.removeEventListener('ticketadda:authChange', handleAuthChange);
  }, [pathname]);

  // Close dropdowns on outside click
  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (userMenuRef.current && !userMenuRef.current.contains(e.target as Node)) {
        setUserDropdownOpen(false);
      }
      if (cityMenuRef.current && !cityMenuRef.current.contains(e.target as Node)) {
        setCityDropdownOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleDetectLocation = async () => {
    try {
      setIsLocating(true);
      setLocationStatusText(null);
      const res = await requestUserLocation();
      setSelectedCity(res.city);
      setIsGps(true);
      setCityDropdownOpen(false);
    } catch (err: any) {
      setLocationStatusText(err.message || 'Permission denied');
      setTimeout(() => setLocationStatusText(null), 3500);
    } finally {
      setIsLocating(false);
    }
  };

  const handleSelectCity = (city: string) => {
    setSelectedCity(city);
    setIsGps(false);
    setSavedCity(city, false);
    setCityDropdownOpen(false);
  };

  const handleLogout = async () => {
    await fetch('/api/auth/logout', { method: 'POST' });
    setUser(null);
    window.location.href = '/';
  };

  const isStaffOrAdmin = user && ['GATE_STAFF', 'ORGANIZER', 'ADMIN', 'SUPER_ADMIN'].includes(user.role);
  const isOrganizerOrAdmin = user && ['ORGANIZER', 'ADMIN', 'SUPER_ADMIN'].includes(user.role);
  const isAdmin = user && ['ADMIN', 'SUPER_ADMIN'].includes(user.role);

  return (
    <header
      style={{
        position: 'sticky',
        top: 0,
        zIndex: 1000,
        width: '100%',
        transition: 'all 0.25s cubic-bezier(0.16, 1, 0.3, 1)',
        background: scrolled ? 'rgba(255, 255, 255, 0.98)' : 'rgba(255, 255, 255, 0.92)',
        backdropFilter: 'blur(20px)',
        WebkitBackdropFilter: 'blur(20px)',
        borderBottom: `1px solid ${scrolled ? '#E5E7EB' : '#EFEFEA'}`,
        boxShadow: scrolled ? '0 4px 24px rgba(0, 0, 0, 0.08)' : 'none',
      }}
    >
      <div
        className="editorial-container"
        style={{
          height: '76px',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: '20px',
        }}
      >
        {/* Left: Official Logo & City Selector Pill */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
          {/* Official Ticket Adda Logo */}
          <Link
            href="/"
            style={{
              display: 'flex',
              alignItems: 'center',
              textDecoration: 'none',
              lineHeight: 0,
            }}
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src="/ticketadda-logo.png"
              alt="Ticket Adda"
              style={{
                height: '44px',
                width: 'auto',
                maxWidth: '180px',
                objectFit: 'contain',
                display: 'block',
              }}
            />
          </Link>

          <div style={{ width: '1px', height: '24px', background: '#E5E7EB' }} className="desktop-only" />

          {/* City Selector Pill */}
          <div ref={cityMenuRef} style={{ position: 'relative', flexShrink: 0 }}>
            <button
              type="button"
              onClick={() => setCityDropdownOpen(!cityDropdownOpen)}
              style={{
                background: '#FFFFFF',
                border: '1px solid #E5E7EB',
                borderRadius: '9999px',
                color: '#111827',
                fontSize: '0.84rem',
                fontWeight: 600,
                display: 'flex',
                alignItems: 'center',
                gap: '6px',
                cursor: 'pointer',
                padding: '6px 13px',
                transition: 'all 0.18s ease',
                boxShadow: '0 1px 3px rgba(0, 0, 0, 0.04)',
                whiteSpace: 'nowrap',
              }}
            >
              <MapPin size={13} color="var(--accent-primary)" />
              <span style={{ color: '#111827', fontWeight: 600, whiteSpace: 'nowrap' }}>{selectedCity}</span>
              {isGps && (
                <span
                  style={{
                    fontSize: '0.62rem',
                    background: 'rgba(16, 185, 129, 0.1)',
                    color: '#059669',
                    fontWeight: 700,
                    padding: '1px 5px',
                    borderRadius: '9999px',
                    textTransform: 'uppercase',
                    whiteSpace: 'nowrap',
                  }}
                >
                  Nearby
                </span>
              )}
              <ChevronDown size={12} color="#6B7280" />
            </button>

            {cityDropdownOpen && (
              <div
                style={{
                  position: 'absolute',
                  top: 'calc(100% + 10px)',
                  left: 0,
                  background: '#FFFFFF',
                  border: '1px solid #E5E7EB',
                  borderRadius: '12px',
                  padding: '8px',
                  minWidth: '240px',
                  boxShadow: '0 20px 40px rgba(0, 0, 0, 0.12)',
                  zIndex: 90,
                }}
              >
                {/* GPS Auto-Detect Button */}
                <button
                  type="button"
                  onClick={handleDetectLocation}
                  disabled={isLocating}
                  style={{
                    width: '100%',
                    textAlign: 'left',
                    padding: '9px 12px',
                    background: 'var(--accent-soft)',
                    color: 'var(--accent-primary)',
                    border: '1px solid rgba(255, 85, 0, 0.2)',
                    borderRadius: '8px',
                    fontSize: '0.82rem',
                    cursor: 'pointer',
                    fontWeight: 700,
                    display: 'flex',
                    alignItems: 'center',
                    gap: '8px',
                    marginBottom: '8px',
                  }}
                >
                  {isLocating ? (
                    <Loader2 size={14} className="animate-spin" />
                  ) : (
                    <Navigation size={14} color="var(--accent-primary)" />
                  )}
                  <span>{isLocating ? 'Locating Nearby Events...' : 'Detect My Location (GPS)'}</span>
                </button>

                {locationStatusText && (
                  <div style={{ fontSize: '0.74rem', color: '#EF4444', padding: '0 8px 6px' }}>
                    {locationStatusText}
                  </div>
                )}

                <div style={{ fontSize: '0.72rem', color: '#9CA3AF', fontWeight: 700, textTransform: 'uppercase', padding: '4px 8px', letterSpacing: '0.5px' }}>
                  Popular Event Hubs
                </div>

                <button
                  type="button"
                  onClick={() => handleSelectCity('All India')}
                  style={{
                    width: '100%',
                    textAlign: 'left',
                    padding: '8px 12px',
                    background: selectedCity === 'All India' ? 'var(--accent-soft)' : 'transparent',
                    color: selectedCity === 'All India' ? 'var(--accent-primary)' : '#111827',
                    border: 'none',
                    borderRadius: '6px',
                    fontSize: '0.84rem',
                    cursor: 'pointer',
                    fontWeight: selectedCity === 'All India' ? 700 : 500,
                    marginBottom: '2px',
                  }}
                >
                  🌐 All India (Show All Events)
                </button>

                {MAJOR_CITIES.map((c) => (
                  <button
                    key={c.id}
                    type="button"
                    onClick={() => handleSelectCity(c.name)}
                    style={{
                      width: '100%',
                      textAlign: 'left',
                      padding: '8px 12px',
                      background: selectedCity === c.name ? 'var(--accent-soft)' : 'transparent',
                      color: selectedCity === c.name ? 'var(--accent-primary)' : '#111827',
                      border: 'none',
                      borderRadius: '6px',
                      fontSize: '0.84rem',
                      cursor: 'pointer',
                      fontWeight: selectedCity === c.name ? 700 : 500,
                    }}
                  >
                    {c.name}
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>


        {/* Center: Desktop Navigation Links (clean, no-wrap) */}
        <nav
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: '24px',
            flexShrink: 0,
          }}
          className="desktop-nav"
        >
          <Link
            href="/events"
            style={{
              fontSize: '0.9rem',
              fontWeight: 600,
              color: pathname === '/events' ? 'var(--accent-primary)' : '#111827',
              display: 'inline-flex',
              alignItems: 'center',
              gap: '6px',
              whiteSpace: 'nowrap',
            }}
          >
            <span>Explore Events</span>
            <span style={{ width: '4px', height: '4px', borderRadius: '50%', background: 'var(--accent-primary)', display: 'inline-block' }} />
          </Link>

          <Link
            href="/#categories"
            style={{
              fontSize: '0.9rem',
              fontWeight: 500,
              color: '#4B5563',
              whiteSpace: 'nowrap',
            }}
          >
            Categories
          </Link>

          <Link
            href="/#organizers"
            style={{
              fontSize: '0.9rem',
              fontWeight: 500,
              color: '#4B5563',
              whiteSpace: 'nowrap',
            }}
          >
            Organizers
          </Link>
        </nav>

        {/* Right Tools: Quick Search Pill, Wishlist, Role Actions & Sign In (matching mockup) */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flexShrink: 0 }}>
          {/* Quick Search Input Pill */}
          <Link
            href="/events"
            title="Search events, artists, venues..."
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '8px',
              padding: '8px 16px',
              borderRadius: '9999px',
              background: '#F4F4F1',
              border: '1px solid #E5E7EB',
              color: '#6B7280',
              fontSize: '0.84rem',
              textDecoration: 'none',
              whiteSpace: 'nowrap',
              flexShrink: 0,
              transition: 'all 0.18s ease',
            }}
            className="desktop-only"
          >
            <Search size={14} color="#6B7280" />
            <span style={{ color: '#9CA3AF', fontSize: '0.82rem', whiteSpace: 'nowrap' }}>Search events, artists...</span>
          </Link>

          {/* Heart / Wishlist round icon button */}
          <Link
            href="/my-tickets"
            title="Saved Events & Tickets"
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              width: '38px',
              height: '38px',
              borderRadius: '50%',
              background: '#FFFFFF',
              border: '1px solid #E5E7EB',
              color: '#374151',
              boxShadow: '0 1px 3px rgba(0, 0, 0, 0.04)',
              transition: 'all 0.18s ease',
              flexShrink: 0,
            }}
            className="desktop-only"
          >
            <Heart size={16} />
          </Link>

          {/* Role-Protected Actions (ONLY SHOWN IF AUTHENTICATED WITH PROPER ROLE) */}
          {user && (
            <>
              {isStaffOrAdmin && (
                <Link
                  href="/scanner"
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '6px',
                    fontSize: '0.82rem',
                    fontWeight: 600,
                    color: 'var(--accent-primary)',
                    background: 'var(--accent-soft)',
                    border: '1px solid rgba(255, 85, 0, 0.25)',
                    padding: '7px 14px',
                    borderRadius: '9999px',
                    textDecoration: 'none',
                    whiteSpace: 'nowrap',
                    flexShrink: 0,
                  }}
                  className="desktop-only"
                >
                  <QrCode size={14} color="var(--accent-primary)" />
                  <span style={{ whiteSpace: 'nowrap' }}>Gate Scanner</span>
                </Link>
              )}

              {isOrganizerOrAdmin && user.role === 'ORGANIZER' && (
                <Link
                  href="/organizer"
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '6px',
                    fontSize: '0.82rem',
                    fontWeight: 600,
                    color: '#92400E',
                    background: '#FEF3C7',
                    border: '1px solid #FDE68A',
                    padding: '7px 14px',
                    borderRadius: '9999px',
                    textDecoration: 'none',
                    whiteSpace: 'nowrap',
                    flexShrink: 0,
                  }}
                  className="desktop-only"
                >
                  <Building2 size={14} color="#D97706" />
                  <span style={{ whiteSpace: 'nowrap' }}>Organizer Hub</span>
                </Link>
              )}

              {isAdmin && (
                <Link
                  href="/admin"
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '6px',
                    fontSize: '0.82rem',
                    fontWeight: 600,
                    color: '#065F46',
                    background: '#D1FAE5',
                    border: '1px solid #A7F3D0',
                    padding: '7px 14px',
                    borderRadius: '9999px',
                    textDecoration: 'none',
                    whiteSpace: 'nowrap',
                    flexShrink: 0,
                  }}
                  className="desktop-only"
                >
                  <ShieldCheck size={14} color="#059669" />
                  <span style={{ whiteSpace: 'nowrap' }}>Admin Console</span>
                </Link>
              )}
            </>
          )}

          {/* User Account / Sign In State */}
          {user ? (
            <div style={{ position: 'relative' }} ref={userMenuRef}>
              <button
                onClick={() => setUserDropdownOpen(!userDropdownOpen)}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '8px',
                  background: '#FFFFFF',
                  border: '1px solid #E5E7EB',
                  color: '#111827',
                  padding: '6px 14px',
                  borderRadius: '9999px',
                  fontSize: '0.85rem',
                  fontWeight: 600,
                  cursor: 'pointer',
                  boxShadow: '0 1px 3px rgba(0, 0, 0, 0.04)',
                  whiteSpace: 'nowrap',
                  flexShrink: 0,
                }}
              >
                <div
                  style={{
                    width: '24px',
                    height: '24px',
                    borderRadius: '50%',
                    background: 'var(--accent-primary)',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    fontSize: '0.75rem',
                    fontWeight: 800,
                    color: '#FFF',
                    flexShrink: 0,
                  }}
                >
                  {user.name.charAt(0).toUpperCase()}
                </div>
                <span className="desktop-only" style={{ whiteSpace: 'nowrap' }}>{user.name.split(' ')[0]}</span>
                <ChevronDown size={14} color="#6B7280" />
              </button>

              {userDropdownOpen && (
                <div
                  style={{
                    position: 'absolute',
                    top: 'calc(100% + 10px)',
                    right: 0,
                    background: '#FFFFFF',
                    border: '1px solid #E5E7EB',
                    borderRadius: '12px',
                    padding: '10px 0',
                    minWidth: '230px',
                    boxShadow: '0 20px 45px rgba(0, 0, 0, 0.12)',
                    zIndex: 100,
                  }}
                >
                  <div style={{ padding: '10px 16px', borderBottom: '1px solid #F3F4F6' }}>
                    <div style={{ fontSize: '0.88rem', fontWeight: 700, color: '#111827' }}>{user.name}</div>
                    <div style={{ fontSize: '0.78rem', color: '#6B7280' }}>{user.email}</div>
                    <div style={{ marginTop: '6px' }}>
                      <span className={`ta-badge ${isAdmin ? 'ta-badge-green' : user.role === 'ORGANIZER' ? 'ta-badge-yellow' : user.role === 'GATE_STAFF' ? 'ta-badge-orange' : 'ta-badge-gray'}`}>
                        {user.role.replace('_', ' ')}
                      </span>
                    </div>
                  </div>

                  <Link
                    href="/my-tickets"
                    onClick={() => setUserDropdownOpen(false)}
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: '10px',
                      padding: '10px 16px',
                      fontSize: '0.86rem',
                      color: '#374151',
                      textDecoration: 'none',
                    }}
                  >
                    <Ticket size={15} color="var(--accent-primary)" />
                    <span>My Passes & Tickets</span>
                  </Link>

                  <Link
                    href="/account"
                    onClick={() => setUserDropdownOpen(false)}
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: '10px',
                      padding: '10px 16px',
                      fontSize: '0.86rem',
                      color: '#374151',
                      textDecoration: 'none',
                    }}
                  >
                    <User size={15} color="#6B7280" />
                    <span>Account & Orders</span>
                  </Link>

                  <Link
                    href="/my-listings"
                    onClick={() => setUserDropdownOpen(false)}
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      padding: '10px 16px',
                      fontSize: '0.86rem',
                      color: '#374151',
                      textDecoration: 'none',
                    }}
                  >
                    <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                      <ShoppingBag size={15} color="#6B7280" />
                      <span>My Resale Listings</span>
                    </div>
                    <span className="ta-badge ta-badge-orange" style={{ fontSize: '0.68rem', padding: '2px 6px' }}>BETA</span>
                  </Link>

                  <Link
                    href="/my-requests"
                    onClick={() => setUserDropdownOpen(false)}
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      padding: '10px 16px',
                      fontSize: '0.86rem',
                      color: '#374151',
                      textDecoration: 'none',
                    }}
                  >
                    <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                      <Package size={15} color="#6B7280" />
                      <span>My Ticket Requests</span>
                    </div>
                    <span className="ta-badge ta-badge-orange" style={{ fontSize: '0.68rem', padding: '2px 6px' }}>BETA</span>
                  </Link>

                  {isOrganizerOrAdmin && (
                    <Link
                      href="/organizer"
                      onClick={() => setUserDropdownOpen(false)}
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        gap: '10px',
                        padding: '10px 16px',
                        fontSize: '0.86rem',
                        color: '#D97706',
                        textDecoration: 'none',
                      }}
                    >
                      <Building2 size={15} />
                      <span>Organizer Portal</span>
                    </Link>
                  )}

                  {isAdmin && (
                    <Link
                      href="/admin"
                      onClick={() => setUserDropdownOpen(false)}
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        gap: '10px',
                        padding: '10px 16px',
                        fontSize: '0.86rem',
                        color: '#059669',
                        textDecoration: 'none',
                      }}
                    >
                      <ShieldCheck size={15} />
                      <span>Admin Console</span>
                    </Link>
                  )}

                  {isStaffOrAdmin && (
                    <Link
                      href="/scanner"
                      onClick={() => setUserDropdownOpen(false)}
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        gap: '10px',
                        padding: '10px 16px',
                        fontSize: '0.86rem',
                        color: 'var(--accent-primary)',
                        textDecoration: 'none',
                      }}
                    >
                      <QrCode size={15} />
                      <span>Gate Scanner</span>
                    </Link>
                  )}

                  <div style={{ borderTop: '1px solid #F3F4F6', margin: '6px 0' }} />

                  <button
                    onClick={handleLogout}
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: '10px',
                      width: '100%',
                      padding: '10px 16px',
                      background: 'none',
                      border: 'none',
                      color: 'var(--status-danger)',
                      fontSize: '0.86rem',
                      fontWeight: 600,
                      cursor: 'pointer',
                      textAlign: 'left',
                    }}
                  >
                    <LogOut size={15} />
                    <span>Sign Out</span>
                  </button>
                </div>
              )}
            </div>
          ) : (
            <Link
              href="/login"
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                justifyContent: 'center',
                background: '#111827',
                color: '#FFFFFF',
                padding: '9px 22px',
                borderRadius: '9999px',
                fontSize: '0.88rem',
                fontWeight: 700,
                cursor: 'pointer',
                textDecoration: 'none',
                boxShadow: '0 4px 14px rgba(17, 24, 39, 0.15)',
                transition: 'all 0.18s ease',
              }}
            >
              Sign In
            </Link>
          )}

          {/* Mobile Menu Button */}
          <button
            type="button"
            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            style={{
              background: 'none',
              border: 'none',
              color: '#FAF8F5',
              cursor: 'pointer',
              padding: '6px',
              display: 'none',
            }}
            className="mobile-menu-btn"
            aria-label="Toggle navigation menu"
          >
            {mobileMenuOpen ? <X size={24} /> : <Menu size={24} />}
          </button>
        </div>
      </div>

      {/* Mobile Slide-down Drawer */}
      {mobileMenuOpen && (
        <div
          style={{
            background: '#0D0F16',
            borderBottom: '1px solid rgba(255, 255, 255, 0.1)',
            padding: '20px 24px',
            display: 'flex',
            flexDirection: 'column',
            gap: '14px',
          }}
          className="mobile-drawer"
        >
          <Link
            href="/events"
            onClick={() => setMobileMenuOpen(false)}
            style={{ fontSize: '1rem', color: '#FAF8F5', fontWeight: 600 }}
          >
            Explore Events
          </Link>
          <Link
            href="/search"
            onClick={() => setMobileMenuOpen(false)}
            style={{ fontSize: '1rem', color: '#A39E96', fontWeight: 500 }}
          >
            Search Events
          </Link>
          <Link
            href="/#categories"
            onClick={() => setMobileMenuOpen(false)}
            style={{ fontSize: '1rem', color: '#A39E96', fontWeight: 500 }}
          >
            Categories
          </Link>
          <Link
            href="/#organizers"
            onClick={() => setMobileMenuOpen(false)}
            style={{ fontSize: '1rem', color: '#A39E96', fontWeight: 500 }}
          >
            For Organizers
          </Link>

          {/* Role-aware links in mobile drawer */}
          {user ? (
            <div style={{ borderTop: '1px solid rgba(255, 255, 255, 0.08)', paddingTop: '14px', display: 'flex', flexDirection: 'column', gap: '12px' }}>
              <div style={{ fontSize: '0.82rem', color: '#A39E96' }}>
                Signed in as <strong style={{ color: '#FAF8F5' }}>{user.name}</strong> ({user.role})
              </div>
              <Link
                href="/my-tickets"
                onClick={() => setMobileMenuOpen(false)}
                style={{ fontSize: '0.94rem', color: '#FAF8F5', display: 'flex', alignItems: 'center', gap: '8px' }}
              >
                <Ticket size={16} color="var(--accent-primary)" />
                <span>My Passes & Tickets</span>
              </Link>
              <Link
                href="/account"
                onClick={() => setMobileMenuOpen(false)}
                style={{ fontSize: '0.94rem', color: '#FAF8F5', display: 'flex', alignItems: 'center', gap: '8px' }}
              >
                <User size={16} color="#A39E96" />
                <span>Account & Orders</span>
              </Link>
              <Link
                href="/my-listings"
                onClick={() => setMobileMenuOpen(false)}
                style={{ fontSize: '0.94rem', color: '#A39E96', display: 'flex', alignItems: 'center', gap: '8px' }}
              >
                <ShoppingBag size={16} />
                <span>My Resale Listings (Beta)</span>
              </Link>
              <Link
                href="/my-requests"
                onClick={() => setMobileMenuOpen(false)}
                style={{ fontSize: '0.94rem', color: '#A39E96', display: 'flex', alignItems: 'center', gap: '8px' }}
              >
                <Package size={16} />
                <span>My Ticket Requests (Beta)</span>
              </Link>

              {isOrganizerOrAdmin && (
                <Link
                  href="/organizer"
                  onClick={() => setMobileMenuOpen(false)}
                  style={{ fontSize: '0.94rem', color: 'var(--accent-amber)', display: 'flex', alignItems: 'center', gap: '8px' }}
                >
                  <Building2 size={16} />
                  <span>Organizer Hub</span>
                </Link>
              )}

              {isAdmin && (
                <Link
                  href="/admin"
                  onClick={() => setMobileMenuOpen(false)}
                  style={{ fontSize: '0.94rem', color: 'var(--status-success)', display: 'flex', alignItems: 'center', gap: '8px' }}
                >
                  <ShieldCheck size={16} />
                  <span>Admin Console</span>
                </Link>
              )}

              {isStaffOrAdmin && (
                <Link
                  href="/scanner"
                  onClick={() => setMobileMenuOpen(false)}
                  style={{ fontSize: '0.94rem', color: 'var(--accent-primary)', display: 'flex', alignItems: 'center', gap: '8px' }}
                >
                  <QrCode size={16} />
                  <span>Gate Scanner</span>
                </Link>
              )}

              <button
                onClick={handleLogout}
                style={{
                  background: 'none',
                  border: 'none',
                  color: 'var(--status-danger)',
                  fontSize: '0.92rem',
                  fontWeight: 600,
                  cursor: 'pointer',
                  textAlign: 'left',
                  padding: '8px 0 0',
                }}
              >
                Sign Out
              </button>
            </div>
          ) : (
            <Link
              href="/login"
              onClick={() => setMobileMenuOpen(false)}
              className="ta-btn-primary"
              style={{ marginTop: '8px', textAlign: 'center' }}
            >
              Sign In / Register
            </Link>
          )}
        </div>
      )}

      <style jsx global>{`
        @media (max-width: 860px) {
          .desktop-nav {
            display: none !important;
          }
          .desktop-only {
            display: none !important;
          }
          .mobile-menu-btn {
            display: block !important;
          }
        }
      `}</style>
    </header>
  );
}
