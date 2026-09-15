'use client';

import React, { useState, useEffect, useRef } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import {
  Search,
  MapPin,
  Menu,
  X,
  User,
  LogOut,
  Ticket,
  ChevronDown,
  ChevronRight,
  ArrowRight,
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
  const router = useRouter();
  const pathname = usePathname();
  const [scrolled, setScrolled] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [mobileSearchQuery, setMobileSearchQuery] = useState('');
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
      className="ta-navbar-header"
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
        className="editorial-container navbar-inner-container"
        style={{
          height: '72px',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: '12px',
        }}
      >
        {/* Left: Official Logo & City Selector Pill */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '10px', minWidth: 0, flexShrink: 1 }}>
          {/* Official Ticket Adda Logo */}
          <Link
            href="/"
            style={{
              display: 'flex',
              alignItems: 'center',
              textDecoration: 'none',
              lineHeight: 0,
              flexShrink: 0,
            }}
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src="/ticketadda-logo.png"
              alt="Ticket Adda"
              className="navbar-brand-logo"
              style={{
                height: '40px',
                width: 'auto',
                maxWidth: '160px',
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
                fontSize: '0.82rem',
                fontWeight: 600,
                display: 'flex',
                alignItems: 'center',
                gap: '5px',
                cursor: 'pointer',
                padding: '5px 10px',
                transition: 'all 0.18s ease',
                boxShadow: '0 1px 3px rgba(0, 0, 0, 0.04)',
                whiteSpace: 'nowrap',
                maxWidth: '140px',
              }}
            >
              <MapPin size={13} color="var(--accent-primary)" style={{ flexShrink: 0 }} />
              <span style={{ color: '#111827', fontWeight: 600, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis', maxWidth: '85px' }}>{selectedCity}</span>
              {isGps && (
                <span
                  style={{
                    fontSize: '0.6rem',
                    background: 'rgba(16, 185, 129, 0.1)',
                    color: '#059669',
                    fontWeight: 700,
                    padding: '1px 4px',
                    borderRadius: '9999px',
                    textTransform: 'uppercase',
                    whiteSpace: 'nowrap',
                  }}
                  className="desktop-only"
                >
                  Nearby
                </span>
              )}
              <ChevronDown size={11} color="#6B7280" style={{ flexShrink: 0 }} />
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
              className="desktop-only"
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
              background: mobileMenuOpen ? '#FEE2E2' : '#F4F4F1',
              border: mobileMenuOpen ? '1.5px solid #FCA5A5' : '1px solid #E5E7EB',
              color: mobileMenuOpen ? '#DC2626' : '#111827',
              borderRadius: '10px',
              cursor: 'pointer',
              padding: '6px',
              width: '40px',
              height: '40px',
              alignItems: 'center',
              justifyContent: 'center',
              flexShrink: 0,
              transition: 'all 0.2s cubic-bezier(0.16, 1, 0.3, 1)',
            }}
            className="mobile-menu-btn"
            aria-label="Toggle navigation menu"
          >
            {mobileMenuOpen ? <X size={20} /> : <Menu size={20} />}
          </button>
        </div>
      </div>

      {/* Mobile Animated Backdrop & Slide-down Drawer */}
      {mobileMenuOpen && (
        <>
          <div
            className="mobile-drawer-backdrop"
            onClick={() => setMobileMenuOpen(false)}
            aria-hidden="true"
          />
          <div className="mobile-drawer-panel">
            {/* Drawer Header with Title & Dismiss Button */}
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', paddingBottom: '2px' }}>
              <div style={{ fontSize: '0.84rem', fontWeight: 800, color: '#111827', display: 'flex', alignItems: 'center', gap: '6px' }}>
                <Sparkles size={14} color="var(--accent-primary)" />
                <span>Quick Menu</span>
              </div>
              <button
                type="button"
                onClick={() => setMobileMenuOpen(false)}
                style={{
                  background: '#FEE2E2',
                  border: '1px solid #FECACA',
                  borderRadius: '9999px',
                  padding: '5px 12px',
                  fontSize: '0.78rem',
                  fontWeight: 700,
                  color: '#DC2626',
                  cursor: 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '4px',
                  boxShadow: '0 1px 2px rgba(0, 0, 0, 0.04)',
                }}
                aria-label="Close navigation menu"
              >
                <X size={14} />
                <span>Close</span>
              </button>
            </div>

            {/* Drawer Top Row: Quick Search Pill */}
            <form
              onSubmit={(e) => {
                e.preventDefault();
                setMobileMenuOpen(false);
                if (mobileSearchQuery.trim()) {
                  router.push(`/events?search=${encodeURIComponent(mobileSearchQuery.trim())}`);
                } else {
                  router.push('/events');
                }
              }}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '10px',
                background: '#F4F4F5',
                border: '1px solid #E4E4E7',
                borderRadius: '14px',
                padding: '10px 14px',
              }}
            >
              <Search size={18} color="#71717A" />
              <input
                type="text"
                placeholder="Search concerts, festivals, artists..."
                value={mobileSearchQuery}
                onChange={(e) => setMobileSearchQuery(e.target.value)}
                style={{
                  border: 'none',
                  background: 'transparent',
                  outline: 'none',
                  fontSize: '0.92rem',
                  color: '#18181B',
                  width: '100%',
                }}
              />
              {mobileSearchQuery && (
                <button
                  type="button"
                  onClick={() => setMobileSearchQuery('')}
                  style={{ background: 'none', border: 'none', cursor: 'pointer', padding: 0 }}
                >
                  <X size={16} color="#A1A1AA" />
                </button>
              )}
            </form>

            {/* Quick City Strip */}
            <div>
              <div style={{ fontSize: '0.74rem', fontWeight: 700, color: '#9CA3AF', letterSpacing: '0.05em', textTransform: 'uppercase', marginBottom: '8px' }}>
                Select City / Region
              </div>
              <div style={{ display: 'flex', gap: '8px', overflowX: 'auto', paddingBottom: '4px', scrollbarWidth: 'none' }}>
                {['Delhi NCR', 'Mumbai', 'Bengaluru', 'Ahmedabad', 'Pune', 'Jaipur', 'Goa'].map((city) => (
                  <button
                    key={city}
                    type="button"
                    onClick={() => handleSelectCity(city)}
                    style={{
                      padding: '6px 12px',
                      borderRadius: '9999px',
                      fontSize: '0.78rem',
                      fontWeight: 600,
                      whiteSpace: 'nowrap',
                      border: selectedCity === city ? '1.5px solid var(--accent-primary)' : '1px solid #E5E7EB',
                      background: selectedCity === city ? 'var(--accent-soft)' : '#FFFFFF',
                      color: selectedCity === city ? 'var(--accent-primary)' : '#4B5563',
                      cursor: 'pointer',
                      display: 'flex',
                      alignItems: 'center',
                      gap: '4px',
                      flexShrink: 0,
                      transition: 'all 0.15s ease',
                    }}
                  >
                    {selectedCity === city && <span style={{ width: '6px', height: '6px', borderRadius: '50%', background: 'var(--accent-primary)' }} />}
                    {city}
                  </button>
                ))}
              </div>
            </div>

            {/* Primary Navigation Cards */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
              <Link
                href="/events"
                onClick={() => setMobileMenuOpen(false)}
                className="mobile-nav-tile"
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                  <div className="mobile-nav-icon-box" style={{ background: '#FFF0EB' }}>
                    <Sparkles size={18} color="var(--accent-primary)" />
                  </div>
                  <div>
                    <div style={{ fontSize: '0.94rem', fontWeight: 700, color: '#111827' }}>Explore Events</div>
                    <div style={{ fontSize: '0.76rem', color: '#6B7280' }}>Concerts, Dandiya nights, live festivals</div>
                  </div>
                </div>
                <ChevronRight size={18} color="#9CA3AF" />
              </Link>

              <Link
                href="/#categories"
                onClick={() => setMobileMenuOpen(false)}
                className="mobile-nav-tile"
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                  <div className="mobile-nav-icon-box" style={{ background: '#EFF6FF' }}>
                    <Layers size={18} color="#2563EB" />
                  </div>
                  <div>
                    <div style={{ fontSize: '0.94rem', fontWeight: 700, color: '#111827' }}>Browse Categories</div>
                    <div style={{ fontSize: '0.76rem', color: '#6B7280' }}>Music, comedy, festivals, sports</div>
                  </div>
                </div>
                <ChevronRight size={18} color="#9CA3AF" />
              </Link>

              <Link
                href="/my-tickets"
                onClick={() => setMobileMenuOpen(false)}
                className="mobile-nav-tile"
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                  <div className="mobile-nav-icon-box" style={{ background: '#ECFDF5' }}>
                    <Ticket size={18} color="#059669" />
                  </div>
                  <div>
                    <div style={{ fontSize: '0.94rem', fontWeight: 700, color: '#111827' }}>My Passes & Tickets</div>
                    <div style={{ fontSize: '0.76rem', color: '#6B7280' }}>Instant QR entry & digital ticket wallet</div>
                  </div>
                </div>
                <ChevronRight size={18} color="#9CA3AF" />
              </Link>

              <Link
                href="/organizer"
                onClick={() => setMobileMenuOpen(false)}
                className="mobile-nav-tile"
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                  <div className="mobile-nav-icon-box" style={{ background: '#FEF3C7' }}>
                    <Building2 size={18} color="#D97706" />
                  </div>
                  <div>
                    <div style={{ fontSize: '0.94rem', fontWeight: 700, color: '#111827' }}>For Organizers</div>
                    <div style={{ fontSize: '0.76rem', color: '#6B7280' }}>Host events, manage passes & fast payouts</div>
                  </div>
                </div>
                <ChevronRight size={18} color="#9CA3AF" />
              </Link>
            </div>

            {/* Auth Section: Logged-in profile card OR Sign In Promo card */}
            {user ? (
              <div
                style={{
                  background: '#F9FAFB',
                  border: '1px solid #E5E7EB',
                  borderRadius: '16px',
                  padding: '14px',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '12px',
                }}
              >
                {/* User Info Header */}
                <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                  <div
                    style={{
                      width: '40px',
                      height: '40px',
                      borderRadius: '50%',
                      background: 'var(--accent-primary)',
                      color: '#FFF',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      fontWeight: 800,
                      fontSize: '1rem',
                      flexShrink: 0,
                    }}
                  >
                    {user.name.charAt(0).toUpperCase()}
                  </div>
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div style={{ fontSize: '0.92rem', fontWeight: 700, color: '#111827', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                      {user.name}
                    </div>
                    <div style={{ fontSize: '0.76rem', color: '#6B7280', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                      {user.email}
                    </div>
                  </div>
                  <span className={`ta-badge ${isAdmin ? 'ta-badge-green' : user.role === 'ORGANIZER' ? 'ta-badge-yellow' : 'ta-badge-gray'}`} style={{ fontSize: '0.7rem' }}>
                    {user.role}
                  </span>
                </div>

                <div style={{ height: '1px', background: '#E5E7EB' }} />

                {/* Account Links */}
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px' }}>
                  <Link
                    href="/account"
                    onClick={() => setMobileMenuOpen(false)}
                    style={{
                      padding: '8px 10px',
                      borderRadius: '10px',
                      background: '#FFFFFF',
                      border: '1px solid #E5E7EB',
                      display: 'flex',
                      alignItems: 'center',
                      gap: '6px',
                      fontSize: '0.8rem',
                      fontWeight: 600,
                      color: '#374151',
                      textDecoration: 'none',
                    }}
                  >
                    <User size={14} color="#6B7280" />
                    <span>My Account</span>
                  </Link>

                  <Link
                    href="/my-listings"
                    onClick={() => setMobileMenuOpen(false)}
                    style={{
                      padding: '8px 10px',
                      borderRadius: '10px',
                      background: '#FFFFFF',
                      border: '1px solid #E5E7EB',
                      display: 'flex',
                      alignItems: 'center',
                      gap: '6px',
                      fontSize: '0.8rem',
                      fontWeight: 600,
                      color: '#374151',
                      textDecoration: 'none',
                    }}
                  >
                    <ShoppingBag size={14} color="#6B7280" />
                    <span>Resale (Beta)</span>
                  </Link>

                  {isAdmin && (
                    <Link
                      href="/admin"
                      onClick={() => setMobileMenuOpen(false)}
                      style={{
                        padding: '8px 10px',
                        borderRadius: '10px',
                        background: '#ECFDF5',
                        border: '1px solid #A7F3D0',
                        display: 'flex',
                        alignItems: 'center',
                        gap: '6px',
                        fontSize: '0.8rem',
                        fontWeight: 700,
                        color: '#065F46',
                        textDecoration: 'none',
                      }}
                    >
                      <ShieldCheck size={14} color="#059669" />
                      <span>Admin Portal</span>
                    </Link>
                  )}

                  {isStaffOrAdmin && (
                    <Link
                      href="/scanner"
                      onClick={() => setMobileMenuOpen(false)}
                      style={{
                        padding: '8px 10px',
                        borderRadius: '10px',
                        background: '#FFF0EB',
                        border: '1px solid #FED7AA',
                        display: 'flex',
                        alignItems: 'center',
                        gap: '6px',
                        fontSize: '0.8rem',
                        fontWeight: 700,
                        color: 'var(--accent-primary)',
                        textDecoration: 'none',
                      }}
                    >
                      <QrCode size={14} color="var(--accent-primary)" />
                      <span>Gate Scanner</span>
                    </Link>
                  )}
                </div>

                <button
                  type="button"
                  onClick={handleLogout}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    gap: '6px',
                    padding: '8px 14px',
                    borderRadius: '10px',
                    border: '1px solid #FCA5A5',
                    background: '#FEF2F2',
                    color: '#DC2626',
                    fontSize: '0.82rem',
                    fontWeight: 600,
                    cursor: 'pointer',
                    transition: 'all 0.15s ease',
                  }}
                >
                  <LogOut size={14} />
                  <span>Sign Out</span>
                </button>
              </div>
            ) : (
              <div
                style={{
                  background: 'linear-gradient(135deg, #FFF7ED 0%, #FFFFFF 100%)',
                  border: '1px solid #FFEDD5',
                  borderRadius: '18px',
                  padding: '16px',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '12px',
                  boxShadow: '0 4px 15px -3px rgba(255, 85, 0, 0.08)',
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                  <div
                    style={{
                      width: '36px',
                      height: '36px',
                      borderRadius: '50%',
                      background: 'var(--accent-primary)',
                      color: '#FFF',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      flexShrink: 0,
                    }}
                  >
                    <User size={18} />
                  </div>
                  <div>
                    <div style={{ fontSize: '0.9rem', fontWeight: 800, color: '#111827' }}>
                      Ready to experience live?
                    </div>
                    <div style={{ fontSize: '0.74rem', color: '#6B7280' }}>
                      Sign in for instant QR passes & WhatsApp updates
                    </div>
                  </div>
                </div>

                <Link
                  href="/login"
                  onClick={() => setMobileMenuOpen(false)}
                  className="ta-btn-primary"
                  style={{
                    width: '100%',
                    padding: '11px 18px',
                    fontSize: '0.92rem',
                    fontWeight: 700,
                    borderRadius: '12px',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    gap: '8px',
                    textDecoration: 'none',
                  }}
                >
                  <span>Sign In / Register</span>
                  <ArrowRight size={16} />
                </Link>
              </div>
            )}

            {/* Bottom Trust Badge */}
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: '6px',
                fontSize: '0.74rem',
                color: '#9CA3AF',
                paddingTop: '6px',
              }}
            >
              <ShieldCheck size={14} color="#10B981" />
              <span>100% Verified Entry • Instant HMAC Passes</span>
            </div>
          </div>
        </>
      )}

    </header>
  );
}
