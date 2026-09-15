'use client';

import React, { useState, useEffect, Suspense } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import Link from 'next/link';
import {
  Lock,
  Mail,
  Phone,
  User,
  Eye,
  EyeOff,
  ArrowRight,
  RefreshCw,
  ShieldCheck,
  CheckCircle2,
  AlertCircle,
  Sparkles,
} from 'lucide-react';
import { broadcastAuthChange } from '@/lib/auth-events';

type AuthMode = 'SIGN_IN' | 'SIGN_UP' | 'VERIFY_OTP';

function LoginContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const redirectUrl = searchParams.get('redirect');

  // Mode: Sign In vs Sign Up vs OTP Verification
  const [mode, setMode] = useState<AuthMode>('SIGN_IN');

  // Form Fields — All strictly empty defaults
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [otp, setOtp] = useState('');
  const [accountType, setAccountType] = useState<'BUYER' | 'ORGANIZER'>('BUYER');

  // UI States
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [info, setInfo] = useState<string | null>(null);
  const [cooldown, setCooldown] = useState(0);

  // 60-second cooldown timer
  useEffect(() => {
    if (cooldown <= 0) return;
    const timer = setInterval(() => {
      setCooldown((prev) => Math.max(0, prev - 1));
    }, 1000);
    return () => clearInterval(timer);
  }, [cooldown]);

  const getDestination = (role: string) => {
    if (redirectUrl) return redirectUrl;
    if (role === 'SUPER_ADMIN' || role === 'ADMIN') return '/admin';
    if (role === 'ORGANIZER') return '/organizer';
    if (role === 'GATE_STAFF') return '/scanner';
    return '/my-tickets';
  };

  // If already logged in, redirect user away from login page immediately
  useEffect(() => {
    fetch('/api/auth/me')
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (data?.user) {
          const dest = getDestination(data.user.role || 'CUSTOMER');
          router.replace(dest);
        }
      })
      .catch(() => {});
  }, []);

  // ---------------------------------------------------------------------------
  // ACTION 1: SIGN IN (Email + Password)
  // ---------------------------------------------------------------------------
  const handleSignIn = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setInfo(null);

    const cleanEmail = email.trim().toLowerCase();
    if (!cleanEmail || !cleanEmail.includes('@')) {
      setError('Please enter a valid email address.');
      return;
    }

    if (!password) {
      setError('Please enter your account password.');
      return;
    }

    setLoading(true);

    try {
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: cleanEmail, password }),
      });

      const data = await res.json();

      if (!res.ok) {
        throw new Error(data.error || 'Sign in failed. Please check your credentials.');
      }

      // If email is not yet verified, backend dispatches OTP and requests verification
      if (data.requiresVerification) {
        setMode('VERIFY_OTP');
        setCooldown(60);
        setInfo(data.message || 'Please verify your email address to continue.');
        return;
      }

      // Success — Broadcast state immediately for Navbar and redirect
      if (data.user) {
        broadcastAuthChange(data.user);
      }
      const dest = getDestination(data.user?.role || 'CUSTOMER');
      router.push(dest);
      router.refresh();
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  // ---------------------------------------------------------------------------
  // ACTION 2: SIGN UP (Name + Email + Mobile + Password x2)
  // ---------------------------------------------------------------------------
  const handleSignUp = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setInfo(null);

    if (!name.trim() || name.trim().length < 2) {
      setError('Please enter your full name.');
      return;
    }

    const cleanEmail = email.trim().toLowerCase();
    if (!cleanEmail || !cleanEmail.includes('@')) {
      setError('Please enter a valid email address.');
      return;
    }

    const cleanPhone = phone.replace(/[^\d]/g, '');
    if (cleanPhone.length < 10) {
      setError('Please enter a valid 10-digit mobile number.');
      return;
    }

    if (!password || password.length < 6) {
      setError('Password must be at least 6 characters.');
      return;
    }

    if (password !== confirmPassword) {
      setError('Passwords do not match. Please re-enter.');
      return;
    }

    setLoading(true);

    try {
      const res = await fetch('/api/auth/signup', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: name.trim(),
          email: cleanEmail,
          phone: cleanPhone,
          password,
          confirmPassword,
          accountType,
        }),
      });

      const data = await res.json();

      if (!res.ok) {
        throw new Error(data.error || 'Registration failed.');
      }

      // Success: Transition to OTP verification step
      setMode('VERIFY_OTP');
      setCooldown(data.cooldownSeconds || 60);
      setInfo(`We have sent a 6-digit verification code to ${cleanEmail}`);
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  // ---------------------------------------------------------------------------
  // ACTION 3: VERIFY OTP
  // ---------------------------------------------------------------------------
  const handleVerifyOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setInfo(null);

    const cleanOtp = otp.trim();
    if (cleanOtp.length !== 6 || !/^\d{6}$/.test(cleanOtp)) {
      setError('Please enter the complete 6-digit numeric verification code.');
      return;
    }

    setLoading(true);

    try {
      const res = await fetch('/api/auth/verify-otp', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: email.trim().toLowerCase(), otp: cleanOtp }),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Invalid verification code.');
      }

      if (data.user) {
        broadcastAuthChange(data.user);
      }
      const dest = getDestination(data.user?.role || 'CUSTOMER');
      router.push(dest);
      router.refresh();
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  // ---------------------------------------------------------------------------
  // ACTION 4: RESEND OTP
  // ---------------------------------------------------------------------------
  const handleResendOtp = async () => {
    if (cooldown > 0 || loading) return;
    setError(null);
    setInfo(null);
    setLoading(true);

    try {
      const res = await fetch('/api/auth/resend-otp', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: email.trim().toLowerCase() }),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Failed to resend verification code.');
      }

      setCooldown(data.cooldownSeconds || 60);
      setInfo(`A fresh 6-digit verification code has been dispatched to ${email.trim()}`);
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div
      style={{
        minHeight: '100vh',
        background: '#FAFAF8',
        color: '#111827',
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'center',
        padding: '40px 20px',
        position: 'relative',
        overflow: 'hidden',
      }}
    >
      {/* Background Ambience */}
      <div
        style={{
          position: 'absolute',
          top: '-15%',
          left: '50%',
          transform: 'translateX(-50%)',
          width: '700px',
          height: '500px',
          background: 'radial-gradient(circle, rgba(255, 85, 0, 0.06) 0%, rgba(250, 250, 248, 0) 70%)',
          pointerEvents: 'none',
        }}
      />

      <div style={{ maxWidth: '460px', width: '100%', margin: '0 auto', position: 'relative', zIndex: 1 }}>
        {/* Brand Header */}
        <div style={{ textAlign: 'center', marginBottom: '28px' }}>
          <Link
            href="/"
            style={{
              textDecoration: 'none',
              display: 'inline-flex',
              alignItems: 'center',
              gap: '8px',
              fontSize: '1.75rem',
              fontWeight: 900,
              letterSpacing: '-0.03em',
              color: '#111827',
            }}
          >
            TICKET <span style={{ color: 'var(--accent-primary, #FF5500)' }}>ADDA</span>
          </Link>
          <p style={{ color: '#6B7280', fontSize: '0.88rem', marginTop: '6px' }}>
            Official passes, secure bookings &amp; gate check-ins
          </p>
        </div>

        {/* Card Container */}
        <div
          style={{
            background: '#FFFFFF',
            border: '1px solid #EBE9E4',
            borderRadius: '20px',
            padding: '28px 20px',
            boxShadow: '0 20px 40px -15px rgba(0, 0, 0, 0.06), 0 1px 3px rgba(0, 0, 0, 0.04)',
          }}
        >
          {/* TABS: SIGN IN vs SIGN UP (only visible when not in OTP mode) */}
          {mode !== 'VERIFY_OTP' && (
            <div
              style={{
                display: 'flex',
                background: '#F4F4F1',
                borderRadius: '12px',
                padding: '4px',
                marginBottom: '24px',
                border: '1px solid #E5E7EB',
              }}
            >
              <button
                type="button"
                onClick={() => {
                  setMode('SIGN_IN');
                  setError(null);
                  setInfo(null);
                }}
                style={{
                  flex: 1,
                  padding: '10px 0',
                  borderRadius: '9px',
                  border: 'none',
                  background: mode === 'SIGN_IN' ? 'var(--accent-primary, #FF5500)' : 'transparent',
                  color: mode === 'SIGN_IN' ? '#FFFFFF' : '#4B5563',
                  fontWeight: 700,
                  fontSize: '0.9rem',
                  cursor: 'pointer',
                  transition: 'all 0.2s ease',
                  boxShadow: mode === 'SIGN_IN' ? '0 2px 8px rgba(255, 85, 0, 0.25)' : 'none',
                }}
              >
                Sign In
              </button>
              <button
                type="button"
                onClick={() => {
                  setMode('SIGN_UP');
                  setError(null);
                  setInfo(null);
                }}
                style={{
                  flex: 1,
                  padding: '10px 0',
                  borderRadius: '9px',
                  border: 'none',
                  background: mode === 'SIGN_UP' ? 'var(--accent-primary, #FF5500)' : 'transparent',
                  color: mode === 'SIGN_UP' ? '#FFFFFF' : '#4B5563',
                  fontWeight: 700,
                  fontSize: '0.9rem',
                  cursor: 'pointer',
                  transition: 'all 0.2s ease',
                  boxShadow: mode === 'SIGN_UP' ? '0 2px 8px rgba(255, 85, 0, 0.25)' : 'none',
                }}
              >
                Sign Up
              </button>
            </div>
          )}

          {/* Feedback Alerts */}
          {error && (
            <div
              style={{
                padding: '12px 14px',
                borderRadius: '10px',
                background: '#FEF2F2',
                border: '1px solid #FCA5A5',
                color: '#DC2626',
                fontSize: '0.86rem',
                display: 'flex',
                alignItems: 'center',
                gap: '8px',
                marginBottom: '18px',
              }}
            >
              <AlertCircle size={16} style={{ flexShrink: 0 }} />
              <span>{error}</span>
            </div>
          )}

          {info && (
            <div
              style={{
                padding: '12px 14px',
                borderRadius: '10px',
                background: '#F0FDF4',
                border: '1px solid #86EFAC',
                color: '#16A34A',
                fontSize: '0.86rem',
                display: 'flex',
                alignItems: 'center',
                gap: '8px',
                marginBottom: '18px',
              }}
            >
              <CheckCircle2 size={16} style={{ flexShrink: 0 }} />
              <span>{info}</span>
            </div>
          )}

          {/* =============================================================== */}
          {/* VIEW 1: SIGN IN FORM */}
          {/* =============================================================== */}
          {mode === 'SIGN_IN' && (
            <form onSubmit={handleSignIn}>
              <div style={{ marginBottom: '18px' }}>
                <label style={{ display: 'block', fontSize: '0.82rem', color: '#374151', fontWeight: 600, marginBottom: '6px' }}>
                  Email Address
                </label>
                <div style={{ position: 'relative' }}>
                  <Mail size={16} color="#9CA3AF" style={{ position: 'absolute', left: '14px', top: '50%', transform: 'translateY(-50%)' }} />
                  <input
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="Enter your registered email"
                    required
                    autoComplete="off"
                    name="ticketadda-signin-email"
                    style={{
                      width: '100%',
                      padding: '12px 14px 12px 42px',
                      background: '#FFFFFF',
                      border: '1px solid #D1D5DB',
                      borderRadius: '10px',
                      color: '#111827',
                      fontSize: '0.94rem',
                      outline: 'none',
                      boxSizing: 'border-box',
                      transition: 'border-color 0.2s',
                    }}
                  />
                </div>
              </div>

              <div style={{ marginBottom: '22px' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '6px' }}>
                  <label style={{ fontSize: '0.82rem', color: '#374151', fontWeight: 600 }}>
                    Password
                  </label>
                </div>
                <div style={{ position: 'relative' }}>
                  <Lock size={16} color="#9CA3AF" style={{ position: 'absolute', left: '14px', top: '50%', transform: 'translateY(-50%)' }} />
                  <input
                    type={showPassword ? 'text' : 'password'}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Enter your password"
                    required
                    autoComplete="current-password"
                    name="ticketadda-signin-password"
                    style={{
                      width: '100%',
                      padding: '12px 42px 12px 42px',
                      background: '#FFFFFF',
                      border: '1px solid #D1D5DB',
                      borderRadius: '10px',
                      color: '#111827',
                      fontSize: '0.94rem',
                      outline: 'none',
                      boxSizing: 'border-box',
                    }}
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    style={{
                      position: 'absolute',
                      right: '12px',
                      top: '50%',
                      transform: 'translateY(-50%)',
                      background: 'none',
                      border: 'none',
                      color: '#9CA3AF',
                      cursor: 'pointer',
                      padding: '4px',
                    }}
                  >
                    {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                  </button>
                </div>
              </div>

              <button
                type="submit"
                disabled={loading}
                style={{
                  width: '100%',
                  padding: '14px',
                  background: 'var(--accent-primary, #FF5500)',
                  color: '#FFFFFF',
                  fontWeight: 800,
                  fontSize: '0.96rem',
                  border: 'none',
                  borderRadius: '10px',
                  cursor: loading ? 'not-allowed' : 'pointer',
                  opacity: loading ? 0.7 : 1,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: '8px',
                  boxShadow: '0 4px 16px rgba(255, 85, 0, 0.25)',
                  transition: 'all 0.2s ease',
                }}
              >
                {loading ? 'Signing in...' : 'Sign In'}
                {!loading && <ArrowRight size={16} />}
              </button>

              <div style={{ marginTop: '20px', textAlign: 'center', fontSize: '0.84rem', color: '#6B7280' }}>
                Don&apos;t have an account?{' '}
                <button
                  type="button"
                  onClick={() => {
                    setMode('SIGN_UP');
                    setError(null);
                    setInfo(null);
                  }}
                  style={{
                    background: 'none',
                    border: 'none',
                    color: 'var(--accent-primary, #FF5500)',
                    fontWeight: 700,
                    cursor: 'pointer',
                    padding: 0,
                    textDecoration: 'underline',
                  }}
                >
                  Create one now
                </button>
              </div>
            </form>
          )}

          {/* =============================================================== */}
          {/* VIEW 2: SIGN UP FORM */}
          {/* =============================================================== */}
          {mode === 'SIGN_UP' && (
            <form onSubmit={handleSignUp}>
              {/* Account Type Selector (Organiser vs Buyer) */}
              <div style={{ marginBottom: '18px' }}>
                <label style={{ display: 'block', fontSize: '0.82rem', color: '#374151', fontWeight: 700, marginBottom: '8px' }}>
                  I am registering as:
                </label>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(130px, 1fr))', gap: '10px' }}>
                  <button
                    type="button"
                    onClick={() => setAccountType('BUYER')}
                    style={{
                      padding: '12px 10px',
                      borderRadius: '8px',
                      border: accountType === 'BUYER' ? '2px solid #FF5500' : '1px solid #D1D5DB',
                      background: accountType === 'BUYER' ? '#FFF5F0' : '#FFFFFF',
                      textAlign: 'left',
                      cursor: 'pointer',
                      transition: 'all 0.15s ease',
                    }}
                  >
                    <div style={{ display: 'flex', alignItems: 'center', gap: '6px', marginBottom: '4px' }}>
                      <span style={{ fontSize: '1.1rem' }}>🎟️</span>
                      <strong style={{ fontSize: '0.86rem', color: accountType === 'BUYER' ? '#FF5500' : '#111827' }}>
                        Ticket Buyer
                      </strong>
                    </div>
                    <div style={{ fontSize: '0.72rem', color: '#6B7280', lineHeight: 1.3 }}>
                      Discover festivals &amp; attend events
                    </div>
                  </button>

                  <button
                    type="button"
                    onClick={() => setAccountType('ORGANIZER')}
                    style={{
                      padding: '12px 10px',
                      borderRadius: '8px',
                      border: accountType === 'ORGANIZER' ? '2px solid #FF5500' : '1px solid #D1D5DB',
                      background: accountType === 'ORGANIZER' ? '#FFF5F0' : '#FFFFFF',
                      textAlign: 'left',
                      cursor: 'pointer',
                      transition: 'all 0.15s ease',
                    }}
                  >
                    <div style={{ display: 'flex', alignItems: 'center', gap: '6px', marginBottom: '4px' }}>
                      <span style={{ fontSize: '1.1rem' }}>🎪</span>
                      <strong style={{ fontSize: '0.86rem', color: accountType === 'ORGANIZER' ? '#FF5500' : '#111827' }}>
                        Event Organiser
                      </strong>
                    </div>
                    <div style={{ fontSize: '0.72rem', color: '#6B7280', lineHeight: 1.3 }}>
                      Publish events &amp; manage box office
                    </div>
                  </button>
                </div>
              </div>

              {/* Full Name */}
              <div style={{ marginBottom: '14px' }}>
                <label style={{ display: 'block', fontSize: '0.82rem', color: '#374151', fontWeight: 600, marginBottom: '6px' }}>
                  Full Name
                </label>
                <div style={{ position: 'relative' }}>
                  <User size={16} color="#9CA3AF" style={{ position: 'absolute', left: '14px', top: '50%', transform: 'translateY(-50%)' }} />
                  <input
                    type="text"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Enter your full name"
                    required
                    autoComplete="off"
                    name="ticketadda-signup-name"
                    style={{
                      width: '100%',
                      padding: '12px 14px 12px 42px',
                      background: '#FFFFFF',
                      border: '1px solid #D1D5DB',
                      borderRadius: '10px',
                      color: '#111827',
                      fontSize: '0.94rem',
                      outline: 'none',
                      boxSizing: 'border-box',
                    }}
                  />
                </div>
              </div>

              {/* Email Address */}
              <div style={{ marginBottom: '14px' }}>
                <label style={{ display: 'block', fontSize: '0.82rem', color: '#374151', fontWeight: 600, marginBottom: '6px' }}>
                  Email Address
                </label>
                <div style={{ position: 'relative' }}>
                  <Mail size={16} color="#9CA3AF" style={{ position: 'absolute', left: '14px', top: '50%', transform: 'translateY(-50%)' }} />
                  <input
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="name@example.com"
                    required
                    autoComplete="off"
                    name="ticketadda-signup-email"
                    style={{
                      width: '100%',
                      padding: '12px 14px 12px 42px',
                      background: '#FFFFFF',
                      border: '1px solid #D1D5DB',
                      borderRadius: '10px',
                      color: '#111827',
                      fontSize: '0.94rem',
                      outline: 'none',
                      boxSizing: 'border-box',
                    }}
                  />
                </div>
              </div>

              {/* Mobile Number */}
              <div style={{ marginBottom: '14px' }}>
                <label style={{ display: 'block', fontSize: '0.82rem', color: '#374151', fontWeight: 600, marginBottom: '6px' }}>
                  Mobile Number
                </label>
                <div style={{ display: 'flex', gap: '8px' }}>
                  <div
                    style={{
                      padding: '12px 14px',
                      background: '#F9FAFB',
                      border: '1px solid #D1D5DB',
                      borderRadius: '10px',
                      color: '#111827',
                      fontSize: '0.9rem',
                      fontWeight: 700,
                      display: 'flex',
                      alignItems: 'center',
                      gap: '4px',
                    }}
                  >
                    <span>🇮🇳</span>
                    <span>+91</span>
                  </div>
                  <div style={{ position: 'relative', flex: 1 }}>
                    <Phone size={16} color="#9CA3AF" style={{ position: 'absolute', left: '14px', top: '50%', transform: 'translateY(-50%)' }} />
                    <input
                      type="tel"
                      value={phone}
                      onChange={(e) => setPhone(e.target.value.replace(/[^\d]/g, '').slice(0, 10))}
                      placeholder="98765 43210"
                      required
                      autoComplete="off"
                      name="ticketadda-signup-phone"
                      style={{
                        width: '100%',
                        padding: '12px 14px 12px 42px',
                        background: '#FFFFFF',
                        border: '1px solid #D1D5DB',
                        borderRadius: '10px',
                        color: '#111827',
                        fontSize: '0.94rem',
                        outline: 'none',
                        boxSizing: 'border-box',
                      }}
                    />
                  </div>
                </div>
              </div>

              {/* Password 1 */}
              <div style={{ marginBottom: '14px' }}>
                <label style={{ display: 'block', fontSize: '0.82rem', color: '#374151', fontWeight: 600, marginBottom: '6px' }}>
                  Create Password
                </label>
                <div style={{ position: 'relative' }}>
                  <Lock size={16} color="#9CA3AF" style={{ position: 'absolute', left: '14px', top: '50%', transform: 'translateY(-50%)' }} />
                  <input
                    type={showPassword ? 'text' : 'password'}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Min 6 characters"
                    required
                    autoComplete="new-password"
                    name="ticketadda-signup-password"
                    style={{
                      width: '100%',
                      padding: '12px 42px 12px 42px',
                      background: '#FFFFFF',
                      border: '1px solid #D1D5DB',
                      borderRadius: '10px',
                      color: '#111827',
                      fontSize: '0.94rem',
                      outline: 'none',
                      boxSizing: 'border-box',
                    }}
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    style={{
                      position: 'absolute',
                      right: '12px',
                      top: '50%',
                      transform: 'translateY(-50%)',
                      background: 'none',
                      border: 'none',
                      color: '#9CA3AF',
                      cursor: 'pointer',
                      padding: '4px',
                    }}
                  >
                    {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                  </button>
                </div>
              </div>

              {/* Password 2 (Confirm Password) */}
              <div style={{ marginBottom: '22px' }}>
                <label style={{ display: 'block', fontSize: '0.82rem', color: '#374151', fontWeight: 600, marginBottom: '6px' }}>
                  Confirm Password
                </label>
                <div style={{ position: 'relative' }}>
                  <Lock size={16} color="#9CA3AF" style={{ position: 'absolute', left: '14px', top: '50%', transform: 'translateY(-50%)' }} />
                  <input
                    type={showConfirmPassword ? 'text' : 'password'}
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    placeholder="Re-enter your password"
                    required
                    autoComplete="new-password"
                    name="ticketadda-signup-confirm"
                    style={{
                      width: '100%',
                      padding: '12px 42px 12px 42px',
                      background: '#FFFFFF',
                      border: '1px solid #D1D5DB',
                      borderRadius: '10px',
                      color: '#111827',
                      fontSize: '0.94rem',
                      outline: 'none',
                      boxSizing: 'border-box',
                    }}
                  />
                  <button
                    type="button"
                    onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                    style={{
                      position: 'absolute',
                      right: '12px',
                      top: '50%',
                      transform: 'translateY(-50%)',
                      background: 'none',
                      border: 'none',
                      color: '#9CA3AF',
                      cursor: 'pointer',
                      padding: '4px',
                    }}
                  >
                    {showConfirmPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                  </button>
                </div>
              </div>

              <button
                type="submit"
                disabled={loading}
                style={{
                  width: '100%',
                  padding: '14px',
                  background: 'var(--accent-primary, #FF5500)',
                  color: '#FFFFFF',
                  fontWeight: 800,
                  fontSize: '0.96rem',
                  border: 'none',
                  borderRadius: '10px',
                  cursor: loading ? 'not-allowed' : 'pointer',
                  opacity: loading ? 0.7 : 1,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: '8px',
                  boxShadow: '0 4px 16px rgba(255, 85, 0, 0.25)',
                  transition: 'all 0.2s ease',
                }}
              >
                {loading ? 'Sending verification code...' : 'Sign Up & Verify Email'}
                {!loading && <ArrowRight size={16} />}
              </button>

              <div style={{ marginTop: '20px', textAlign: 'center', fontSize: '0.84rem', color: '#6B7280' }}>
                Already have an account?{' '}
                <button
                  type="button"
                  onClick={() => {
                    setMode('SIGN_IN');
                    setError(null);
                    setInfo(null);
                  }}
                  style={{
                    background: 'none',
                    border: 'none',
                    color: 'var(--accent-primary, #FF5500)',
                    fontWeight: 700,
                    cursor: 'pointer',
                    padding: 0,
                    textDecoration: 'underline',
                  }}
                >
                  Sign In
                </button>
              </div>
            </form>
          )}

          {/* =============================================================== */}
          {/* VIEW 3: OTP VERIFICATION (First-time signup verification) */}
          {/* =============================================================== */}
          {mode === 'VERIFY_OTP' && (
            <form onSubmit={handleVerifyOtp}>
              <div style={{ textAlign: 'center', marginBottom: '20px' }}>
                <div
                  style={{
                    width: '52px',
                    height: '52px',
                    borderRadius: '50%',
                    background: '#FFF0EB',
                    border: '1px solid rgba(255, 85, 0, 0.25)',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    margin: '0 auto 12px',
                  }}
                >
                  <ShieldCheck size={26} color="var(--accent-primary, #FF5500)" />
                </div>
                <h3 style={{ fontSize: '1.25rem', fontWeight: 800, marginBottom: '6px', color: '#111827' }}>
                  Verify Your Email
                </h3>
                <p style={{ color: '#6B7280', fontSize: '0.86rem', lineHeight: 1.5 }}>
                  Enter the 6-digit code sent to <strong style={{ color: '#111827' }}>{email}</strong>
                </p>
              </div>

              <div style={{ marginBottom: '22px' }}>
                <input
                  type="text"
                  maxLength={6}
                  value={otp}
                  onChange={(e) => setOtp(e.target.value.replace(/[^\d]/g, ''))}
                  placeholder="&bull; &bull; &bull; &bull; &bull; &bull;"
                  autoFocus
                  required
                  style={{
                    width: '100%',
                    padding: '16px',
                    textAlign: 'center',
                    fontSize: '1.8rem',
                    letterSpacing: '12px',
                    fontWeight: 900,
                    fontFamily: 'monospace',
                    background: '#FAFAF8',
                    border: '2px solid var(--accent-primary, #FF5500)',
                    borderRadius: '12px',
                    color: '#111827',
                    outline: 'none',
                    boxSizing: 'border-box',
                  }}
                />
              </div>

              <button
                type="submit"
                disabled={loading || otp.length !== 6}
                style={{
                  width: '100%',
                  padding: '14px',
                  background: 'var(--accent-primary, #FF5500)',
                  color: '#FFFFFF',
                  fontWeight: 800,
                  fontSize: '0.96rem',
                  border: 'none',
                  borderRadius: '10px',
                  cursor: loading || otp.length !== 6 ? 'not-allowed' : 'pointer',
                  opacity: loading || otp.length !== 6 ? 0.6 : 1,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: '8px',
                  boxShadow: '0 4px 16px rgba(255, 85, 0, 0.25)',
                  marginBottom: '16px',
                }}
              >
                {loading ? 'Verifying...' : 'Verify & Continue'}
                {!loading && <ArrowRight size={16} />}
              </button>

              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: '0.84rem' }}>
                <button
                  type="button"
                  onClick={() => {
                    setMode('SIGN_IN');
                    setOtp('');
                    setError(null);
                    setInfo(null);
                  }}
                  style={{
                    background: 'none',
                    border: 'none',
                    color: '#6B7280',
                    cursor: 'pointer',
                    padding: 0,
                  }}
                >
                  &larr; Change email
                </button>

                <button
                  type="button"
                  disabled={cooldown > 0 || loading}
                  onClick={handleResendOtp}
                  style={{
                    background: 'none',
                    border: 'none',
                    color: cooldown > 0 ? '#9CA3AF' : 'var(--accent-primary, #FF5500)',
                    fontWeight: 700,
                    cursor: cooldown > 0 ? 'not-allowed' : 'pointer',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '4px',
                    padding: 0,
                  }}
                >
                  <RefreshCw size={13} className={loading ? 'ta-spin' : ''} />
                  <span>{cooldown > 0 ? `Resend in ${cooldown}s` : 'Resend Code'}</span>
                </button>
              </div>
            </form>
          )}

          {/* WhatsApp OTP Status Note (Feature-flagged) */}
          {mode !== 'VERIFY_OTP' && (
            <div
              style={{
                marginTop: '22px',
                paddingTop: '18px',
                borderTop: '1px solid #E5E7EB',
                textAlign: 'center',
              }}
            >
              <div
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '6px',
                  padding: '6px 14px',
                  borderRadius: '20px',
                  background: '#F4F4F1',
                  border: '1px solid #E5E7EB',
                  fontSize: '0.78rem',
                  color: '#6B7280',
                }}
              >
                <span>💬 WhatsApp OTP &bull; Coming Soon</span>
              </div>
            </div>
          )}
        </div>

        {/* Security Trust Badges */}
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            gap: '16px',
            marginTop: '20px',
            fontSize: '0.78rem',
            color: '#6B7280',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
            <Lock size={12} />
            <span>256-Bit SSL Encrypted</span>
          </div>
          <span>&bull;</span>
          <div style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
            <ShieldCheck size={12} />
            <span>Hostinger Verified Mailer</span>
          </div>
        </div>
      </div>
    </div>
  );
}

export default function LoginPage() {
  return (
    <Suspense
      fallback={
        <div style={{ minHeight: '100vh', background: '#FAFAF8', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#4B5563' }}>
          Loading Ticket Adda Portal...
        </div>
      }
    >
      <LoginContent />
    </Suspense>
  );
}

