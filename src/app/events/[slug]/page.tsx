'use client';

import React, { useState, useEffect } from 'react';
import { useParams, useRouter } from 'next/navigation';
import Link from 'next/link';
import {
  Calendar,
  Clock,
  MapPin,
  Sparkles,
  ShieldCheck,
  Plus,
  Minus,
  CheckCircle2,
  AlertCircle,
  Lock,
  ArrowRight,
  Info,
  ChevronRight,
  Share2,
  ExternalLink,
  Flame,
  Ticket,
  QrCode,
  Check,
  Mail,
  AlertTriangle,
  X,
} from 'lucide-react';


interface TicketTier {
  id: string;
  name: string;
  category: string;
  description: string;
  priceInPaise: number;
  originalPriceInPaise: number | null;
  maxPerOrder: number;
  remaining: number;
  isSoldOut: boolean;
  isFastFilling: boolean;
}

interface EventData {
  id: string;
  title: string;
  slug: string;
  city: string;
  tagline: string;
  description: string;
  category: string;
  tags: string[];
  bannerUrl: string;
  posterUrl: string;
  galleryUrls: string[];
  startDate: string;
  endDate: string;
  gatesOpenTime: string;
  ageRestriction: string;
  dressCode: string;
  termsConditions: string;
  organizer: {
    companyName: string;
    slug: string;
    logoUrl: string;
    isVerified: boolean;
  };
  venue: {
    name: string;
    address: string;
    city: string;
    state: string;
    googleMapsUrl: string;
  };
  ticketTypes: TicketTier[];
}

export default function EventDetailPage() {
  const params = useParams();
  const router = useRouter();
  const slug = params?.slug as string;

  const [event, setEvent] = useState<EventData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Cart quantities: { [ticketTypeId]: number }
  const [quantities, setQuantities] = useState<Record<string, number>>({});

  // Customer contact details
  const [customerName, setCustomerName] = useState('');
  const [customerEmail, setCustomerEmail] = useState('');
  const [customerPhone, setCustomerPhone] = useState('');

  // Coupon state
  const [couponCode, setCouponCode] = useState('');
  const [couponDiscount, setCouponDiscount] = useState<{ code: string; discountInPaise: number; message: string } | null>(null);
  const [couponError, setCouponError] = useState<string | null>(null);
  const [validatingCoupon, setValidatingCoupon] = useState(false);

  // Payment states
  const [processingOrder, setProcessingOrder] = useState(false);
  const [checkoutError, setCheckoutError] = useState<string | null>(null);
  const [paymentStep, setPaymentStep] = useState<string | null>(null);

  // Auth & OTP verification states
  const [currentUser, setCurrentUser] = useState<any>(null);
  const [otpModalOpen, setOtpModalOpen] = useState(false);
  const [otpCode, setOtpCode] = useState('');
  const [otpSending, setOtpSending] = useState(false);
  const [otpVerifying, setOtpVerifying] = useState(false);
  const [otpError, setOtpError] = useState<string | null>(null);
  const [otpCooldown, setOtpCooldown] = useState(0);

  useEffect(() => {
    if (otpCooldown <= 0) return;
    const timer = setInterval(() => {
      setOtpCooldown((prev) => Math.max(0, prev - 1));
    }, 1000);
    return () => clearInterval(timer);
  }, [otpCooldown]);

  const getNetworkErrorMessage = (err: any) => {
    if (typeof navigator !== 'undefined' && !navigator.onLine) {
      return 'Internet Connection Issue: Aapka network connection disconnect ho gaya hai. Please apna WiFi ya mobile data check karein.';
    }
    const msg = err?.message || '';
    if (msg.includes('Failed to fetch') || msg.includes('NetworkError') || msg.includes('Load failed') || msg.toLowerCase().includes('network')) {
      return 'Internet Connection Issue: Network communication failed ya internet unstable hai. Please internet check karke dobara try karein.';
    }
    return msg || 'Something went wrong. Please try again.';
  };

  useEffect(() => {
    fetch('/api/auth/me')
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (data?.user) {
          setCurrentUser(data.user);
          if (data.user.name) setCustomerName((prev) => prev || data.user.name);
          if (data.user.email) setCustomerEmail((prev) => prev || data.user.email);
          if (data.user.phone) setCustomerPhone((prev) => prev || data.user.phone);
        }
      })
      .catch(() => {});
  }, []);

  useEffect(() => {
    if (!slug) return;
    fetch(`/api/events/${slug}`)
      .then((res) => {
        if (!res.ok) throw new Error('Event not found');
        return res.json();
      })
      .then((data) => {
        setEvent(data.event);
      })
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
  }, [slug]);

  const updateQuantity = (tierId: string, delta: number, maxAllowed: number) => {
    setQuantities((prev) => {
      const current = prev[tierId] || 0;
      const updated = Math.max(0, Math.min(maxAllowed, current + delta));
      const next = { ...prev };
      if (updated === 0) {
        delete next[tierId];
      } else {
        next[tierId] = updated;
      }
      return next;
    });
  };

  const selectedTiers = event?.ticketTypes.filter((t) => (quantities[t.id] || 0) > 0) || [];
  const totalTickets = Object.values(quantities).reduce((acc, q) => acc + q, 0);

  const subtotalInPaise = selectedTiers.reduce((acc, tier) => {
    const qty = quantities[tier.id] || 0;
    return acc + tier.priceInPaise * qty;
  }, 0);

  const discountInPaise = couponDiscount ? couponDiscount.discountInPaise : 0;
  const platformFeeInPaise = subtotalInPaise > 0 ? Math.round(subtotalInPaise * 0.02) : 0;
  const gstInPaise = platformFeeInPaise > 0 ? Math.round(platformFeeInPaise * 0.18) : 0;
  const convenienceFeeInPaise = platformFeeInPaise + gstInPaise;
  const grandTotalInPaise = Math.max(0, subtotalInPaise - discountInPaise + convenienceFeeInPaise);

  const handleApplyCoupon = async () => {
    if (!couponCode.trim() || !event) return;
    setValidatingCoupon(true);
    setCouponError(null);

    try {
      const res = await fetch('/api/coupons/validate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          code: couponCode,
          eventId: event.id,
          orderSubtotalInPaise: subtotalInPaise,
        }),
      });

      const data = await res.json();
      if (!res.ok || !data.valid) {
        setCouponError(data.error || 'Invalid coupon code');
        setCouponDiscount(null);
      } else {
        setCouponDiscount({
          code: data.code,
          discountInPaise: data.discountInPaise,
          message: data.message,
        });
      }
    } catch {
      setCouponError('Failed to validate coupon');
    } finally {
      setValidatingCoupon(false);
    }
  };

  /**
   * Loads the Cashfree JS SDK script dynamically (only once per page load)
   */
  const loadCashfreeSDK = (): Promise<any> => {
    return new Promise((resolve, reject) => {
      // Already loaded
      if ((window as any).Cashfree) {
        resolve((window as any).Cashfree);
        return;
      }
      const script = document.createElement('script');
      script.src = 'https://sdk.cashfree.com/js/v3/cashfree.js';
      script.async = true;
      script.onload = () => resolve((window as any).Cashfree);
      script.onerror = () => reject(new Error('Failed to load Cashfree SDK'));
      document.head.appendChild(script);
    });
  };

  /**
   * Dispatches 6-digit verification code to customer's email before payment
   */
  const sendCheckoutOtp = async () => {
    setOtpSending(true);
    setOtpError(null);
    try {
      if (typeof navigator !== 'undefined' && !navigator.onLine) {
        throw new Error('Internet Connection Issue: Aapka network offline hai. Please check your internet connection.');
      }
      const res = await fetch('/api/checkout/send-otp', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: customerEmail.trim(),
          name: customerName.trim(),
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Failed to send verification code');
      }
      setOtpCooldown(data.cooldownSeconds || 60);
    } catch (err: any) {
      setOtpError(getNetworkErrorMessage(err));
    } finally {
      setOtpSending(false);
    }
  };

  /**
   * Verifies 6-digit OTP, creates session, and immediately executes payment checkout
   */
  const handleVerifyCheckoutOtp = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!otpCode.trim() || otpCode.trim().length !== 6) {
      setOtpError('Please enter the full 6-digit verification code.');
      return;
    }

    setOtpVerifying(true);
    setOtpError(null);

    try {
      if (typeof navigator !== 'undefined' && !navigator.onLine) {
        throw new Error('Internet Connection Issue: Aapka network offline hai. Please check your internet connection.');
      }

      const res = await fetch('/api/checkout/verify-otp', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: customerEmail.trim(),
          otp: otpCode.trim(),
          name: customerName.trim(),
          phone: customerPhone.trim(),
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Invalid verification code');
      }

      // Successfully verified!
      setCurrentUser(data.user);
      setOtpModalOpen(false);
      setOtpCode('');

      // Immediately continue with Cashfree checkout
      await executeCashfreeCheckout();
    } catch (err: any) {
      setOtpError(getNetworkErrorMessage(err));
    } finally {
      setOtpVerifying(false);
    }
  };

  /**
   * Executes Cashfree order creation and launches payment SDK
   */
  const executeCashfreeCheckout = async () => {
    setProcessingOrder(true);
    setCheckoutError(null);
    setPaymentStep('Securing your pass reservation...');

    try {
      if (typeof navigator !== 'undefined' && !navigator.onLine) {
        throw new Error('Internet Connection Issue: Aapka device offline hai. Please check your internet connection.');
      }

      const items = selectedTiers.map((t) => ({
        ticketTypeId: t.id,
        quantity: quantities[t.id],
      }));

      // Step 1: Create order + get Cashfree session
      const res = await fetch('/api/checkout/initiate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          eventId: event!.id,
          items,
          customerName: customerName.trim(),
          customerEmail: customerEmail.trim(),
          customerPhone: customerPhone.trim(),
          couponCode: couponDiscount?.code || null,
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        if (data.requireEmailVerification) {
          setOtpModalOpen(true);
          await sendCheckoutOtp();
          throw new Error('Please verify your email code to confirm pass delivery.');
        }
        throw new Error(data.error || 'Checkout initiation failed');
      }

      const { cashfree: cfData } = data;
      if (!cfData?.paymentSessionId) {
        throw new Error('Invalid payment session received from server');
      }

      setPaymentStep('Opening secure Cashfree payment...');

      // Step 2: Load Cashfree SDK
      const CashfreeSdk = await loadCashfreeSDK();

      // Step 3: Initialize Cashfree with correct environment
      const cashfreeInstance = CashfreeSdk({
        mode: cfData.env === 'production' ? 'production' : 'sandbox',
      });

      // Step 4: Open Cashfree payment checkout
      const checkoutResult = await cashfreeInstance.checkout({
        paymentSessionId: cfData.paymentSessionId,
        redirectTarget: '_self',
      });

      if (checkoutResult?.error) {
        throw new Error(checkoutResult.error.message || 'Payment was not completed');
      }

      if (checkoutResult?.paymentDetails) {
        router.push(`/payment/return?status=pending&orderId=${data.order.id}&orderNumber=${data.order.orderNumber}`);
      }
    } catch (err: any) {
      console.error('[Checkout] Error:', err);
      setCheckoutError(getNetworkErrorMessage(err));
      setProcessingOrder(false);
      setPaymentStep(null);
    }
  };

  /**
   * Main checkout form submission handler:
   * 1. Validates inputs & email format
   * 2. If email is not authenticated, dispatches OTP & prompts verification modal
   * 3. If email is verified, proceeds directly to Cashfree
   */
  const handleInitiateCheckout = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!event || totalTickets === 0) return;

    if (!customerName.trim() || !customerEmail.trim() || !customerPhone.trim()) {
      setCheckoutError('Please provide your full name, email and mobile number.');
      return;
    }

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(customerEmail.trim())) {
      setCheckoutError('Please enter a valid email address.');
      return;
    }

    const cleanPhone = customerPhone.trim().replace(/\D/g, '');
    if (cleanPhone.length < 10) {
      setCheckoutError('Please enter a valid 10-digit mobile number.');
      return;
    }

    // Check if current user is already authenticated with this exact email
    const isEmailVerified = currentUser && currentUser.email?.toLowerCase().trim() === customerEmail.toLowerCase().trim();

    if (!isEmailVerified) {
      // Prompt Email OTP verification modal to prevent tickets going to mistyped emails
      setCheckoutError(null);
      setOtpModalOpen(true);
      await sendCheckoutOtp();
      return;
    }

    // Already authenticated & verified — execute payment directly
    await executeCashfreeCheckout();
  };

  if (loading) {
    return (
      <div style={{ minHeight: '60vh', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
        <Sparkles size={32} color="var(--accent-primary)" style={{ animation: 'spin 2s linear infinite' }} />
      </div>
    );
  }

  if (error || !event) {
    return (
      <div style={{ padding: '80px 24px', textAlign: 'center', maxWidth: '500px', margin: '0 auto' }}>
        <AlertCircle size={48} color="var(--status-danger)" style={{ margin: '0 auto 16px' }} />
        <h2 style={{ fontSize: '1.8rem', marginBottom: '12px' }}>Event Not Found</h2>
        <p style={{ color: 'var(--text-secondary)', marginBottom: '24px' }}>
          {error || 'The requested event is not available.'}
        </p>
        <Link href="/" className="btn-primary">
          Back to Events
        </Link>
      </div>
    );
  }

  return (
    <div style={{ paddingBottom: '120px' }}>
      {/* Editorial Hero Header Banner */}
      <section style={{ borderBottom: '1px solid var(--border-hairline)' }}>
        <div
          style={{
            height: '480px',
            backgroundImage: `url(${event.bannerUrl})`,
            backgroundSize: 'cover',
            backgroundPosition: 'center',
            position: 'relative',
          }}
        >
          <div
            style={{
              position: 'absolute',
              inset: 0,
              background:
                'linear-gradient(180deg, rgba(9, 10, 14, 0.4) 0%, rgba(9, 10, 14, 0.75) 50%, rgba(9, 10, 14, 0.98) 100%)',
            }}
          />

          <div
            className="editorial-container"
            style={{
              height: '100%',
              display: 'flex',
              flexDirection: 'column',
              justifyContent: 'flex-end',
              paddingBottom: '48px',
              position: 'relative',
              zIndex: 1,
            }}
          >
            <div style={{ display: 'flex', gap: '8px', marginBottom: '16px', flexWrap: 'wrap' }}>
              <span className="tag-badge-live">TICKETS LIVE</span>
              <span
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '6px',
                  padding: '5px 12px',
                  borderRadius: '9999px',
                  fontSize: '0.75rem',
                  fontWeight: 700,
                  background: 'rgba(255, 255, 255, 0.15)',
                  backdropFilter: 'blur(10px)',
                  color: '#FFFFFF',
                  border: '1px solid rgba(255, 255, 255, 0.3)',
                  letterSpacing: '0.04em',
                }}
              >
                PARTNER: {event.organizer.companyName.toUpperCase()}
              </span>
              <span
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '6px',
                  padding: '5px 12px',
                  borderRadius: '9999px',
                  fontSize: '0.75rem',
                  fontWeight: 700,
                  background: 'rgba(255, 255, 255, 0.15)',
                  backdropFilter: 'blur(10px)',
                  color: '#FFFFFF',
                  border: '1px solid rgba(255, 255, 255, 0.3)',
                }}
              >
                📍 {event.city}
              </span>
            </div>

            <h1
              style={{
                fontSize: 'clamp(2.2rem, 5vw, 3.8rem)',
                lineHeight: 1.15,
                marginBottom: '16px',
                color: '#FFFFFF',
                fontWeight: 900,
                letterSpacing: '-0.02em',
                textShadow: '0 3px 24px rgba(0, 0, 0, 0.9), 0 1px 4px rgba(0, 0, 0, 0.95)',
              }}
            >
              {event.title}
            </h1>

            <p
              style={{
                fontSize: '1.15rem',
                color: 'rgba(255, 255, 255, 0.94)',
                maxWidth: '820px',
                lineHeight: 1.5,
                textShadow: '0 2px 12px rgba(0, 0, 0, 0.85)',
              }}
            >
              {event.tagline}
            </p>
          </div>
        </div>
      </section>

      {/* Main Two-Column Layout */}
      <div
        className="editorial-container event-page-grid"
        style={{
          marginTop: '36px',
        }}
      >
        {/* Left Column: Event Schedule, Pass Tiers & Details */}
        <div style={{ minWidth: 0, width: '100%' }}>
          {/* Key Event Metadata Row */}
          <div
            className="commerce-card"
            style={{
              padding: '20px 24px',
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))',
              gap: '20px',
              marginBottom: '36px',
            }}
          >
            <div>
              <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
                Date &amp; Schedule
              </div>
              <div style={{ fontSize: '1rem', fontWeight: 600, color: 'var(--text-primary)', marginTop: '4px' }}>
                Sunday, 18 Oct 2026
              </div>
              <div style={{ fontSize: '0.82rem', color: 'var(--text-secondary)' }}>Gates Open: {event.gatesOpenTime}</div>
            </div>

            <div>
              <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
                Venue Location
              </div>
              <div style={{ fontSize: '1rem', fontWeight: 600, color: 'var(--text-primary)', marginTop: '4px' }}>
                {event.venue.name}
              </div>
              <a
                href={event.venue.googleMapsUrl}
                target="_blank"
                rel="noreferrer"
                style={{ fontSize: '0.82rem', color: 'var(--accent-primary)', display: 'inline-flex', alignItems: 'center', gap: '4px' }}
              >
                <span>View on Map</span>
                <ExternalLink size={12} />
              </a>
            </div>

            <div>
              <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
                Dress Code &amp; Entry
              </div>
              <div style={{ fontSize: '1rem', fontWeight: 600, color: 'var(--text-primary)', marginTop: '4px' }}>
                {event.dressCode}
              </div>
              <div style={{ fontSize: '0.82rem', color: 'var(--text-secondary)' }}>{event.ageRestriction}</div>
            </div>
          </div>

          {/* Ticket Selection Area */}
          <div id="book" style={{ marginBottom: '56px' }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '24px' }}>
              <div>
                <span className="tag-badge" style={{ marginBottom: '8px' }}>
                  STEP 1 OF 2
                </span>
                <h2 style={{ fontSize: '1.8rem', marginTop: '4px' }}>Select Official Passes</h2>
              </div>
              <span className="tag-badge tag-badge-accent">Direct Partner Settlements</span>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
              {event.ticketTypes.map((tier) => {
                const qty = quantities[tier.id] || 0;

                return (
                  <div
                    key={tier.id}
                    className="commerce-card"
                    style={{
                      padding: '20px',
                      border: qty > 0 ? '1px solid var(--accent-primary)' : '1px solid var(--border-hairline)',
                      background: qty > 0 ? 'var(--bg-surface-elevated)' : 'var(--bg-surface)',
                      display: 'flex',
                      flexWrap: 'wrap',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      gap: '16px',
                    }}
                  >
                    <div style={{ flex: '1 1 220px', minWidth: 'min(100%, 220px)' }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '6px' }}>
                        <h3 style={{ fontSize: '1.25rem', color: 'var(--text-primary)' }}>{tier.name}</h3>
                        {tier.isFastFilling && (
                          <span
                            style={{
                              fontSize: '0.65rem',
                              fontWeight: 700,
                              background: 'var(--status-danger-bg)',
                              color: 'var(--status-danger)',
                              padding: '2px 8px',
                              borderRadius: 'var(--radius-xs)',
                            }}
                          >
                            FEW LEFT
                          </span>
                        )}
                        {tier.category === 'COUPLE' && (
                          <span
                            style={{
                              fontSize: '0.65rem',
                              fontWeight: 700,
                              background: 'rgba(255, 85, 0, 0.15)',
                              color: 'var(--accent-primary)',
                              padding: '2px 8px',
                              borderRadius: 'var(--radius-xs)',
                            }}
                          >
                            MOST POPULAR
                          </span>
                        )}
                      </div>

                      <p style={{ fontSize: '0.9rem', color: 'var(--text-secondary)', lineHeight: 1.5, marginBottom: '10px' }}>
                        {tier.description}
                      </p>

                      <div style={{ display: 'flex', alignItems: 'center', gap: '12px', fontSize: '0.8rem' }}>
                        <span style={{ color: 'var(--text-muted)' }}>Max {tier.maxPerOrder} per order</span>
                        <span style={{ color: 'var(--border-subtle)' }}>•</span>
                        <span style={{ color: 'var(--status-success)', fontWeight: 600 }}>
                          {tier.remaining} passes remaining
                        </span>
                      </div>
                    </div>

                    {/* Price & Quantity Stepper */}
                    <div style={{ display: 'flex', alignItems: 'center', gap: '28px' }}>
                      <div style={{ textAlign: 'right' }}>
                        <div style={{ fontSize: '1.5rem', fontWeight: 800, color: 'var(--text-primary)' }}>
                          ₹{(tier.priceInPaise / 100).toFixed(0)}
                        </div>
                        {tier.originalPriceInPaise && (
                          <div style={{ fontSize: '0.82rem', color: 'var(--text-muted)', textDecoration: 'line-through' }}>
                            ₹{(tier.originalPriceInPaise / 100).toFixed(0)}
                          </div>
                        )}
                      </div>

                      {tier.isSoldOut ? (
                        <span style={{ color: 'var(--status-danger)', fontWeight: 700, fontSize: '0.88rem' }}>
                          SOLD OUT
                        </span>
                      ) : (
                        <div
                          style={{
                            display: 'flex',
                            alignItems: 'center',
                            gap: '12px',
                            background: 'var(--bg-canvas, #F9FAFB)',
                            padding: '6px 12px',
                            borderRadius: '8px',
                            border: '1.5px solid var(--border-subtle, #E5E7EB)',
                          }}
                        >
                          <button
                            type="button"
                            onClick={() => updateQuantity(tier.id, -1, tier.maxPerOrder)}
                            disabled={qty === 0}
                            style={{
                              width: '28px',
                              height: '28px',
                              borderRadius: '6px',
                              border: '1px solid var(--border-subtle, #E5E7EB)',
                              background: qty > 0 ? 'var(--bg-surface, #FFFFFF)' : 'transparent',
                              color: 'var(--text-primary, #111827)',
                              display: 'flex',
                              alignItems: 'center',
                              justifyContent: 'center',
                              cursor: qty > 0 ? 'pointer' : 'not-allowed',
                              opacity: qty > 0 ? 1 : 0.3,
                            }}
                          >
                            <Minus size={13} />
                          </button>

                          <span style={{ fontWeight: 700, fontSize: '1rem', minWidth: '20px', textAlign: 'center', color: 'var(--text-primary, #111827)' }}>
                            {qty}
                          </span>

                          <button
                            type="button"
                            onClick={() => updateQuantity(tier.id, 1, Math.min(tier.maxPerOrder, tier.remaining))}
                            disabled={qty >= tier.maxPerOrder || qty >= tier.remaining}
                            style={{
                              width: '28px',
                              height: '28px',
                              borderRadius: '6px',
                              border: 'none',
                              background: 'var(--accent-primary, #FF5500)',
                              color: '#FFFFFF',
                              display: 'flex',
                              alignItems: 'center',
                              justifyContent: 'center',
                              cursor: 'pointer',
                            }}
                          >
                            <Plus size={13} />
                          </button>
                        </div>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        {/* Right Column: Checkout Drawer / Order Summary */}
        <div style={{ position: 'relative', width: '100%', minWidth: 0 }}>
          <div
            id="checkout-card"
            className="commerce-card"
            style={{
              padding: '24px',
              border: '1px solid var(--border-subtle)',
              boxShadow: 'var(--shadow-editorial)',
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '20px' }}>
              <h3 style={{ fontSize: '1.25rem', color: 'var(--text-primary)' }}>Order Summary</h3>
              {totalTickets > 0 && (
                <span className="tag-badge tag-badge-accent">
                  {totalTickets} Pass{totalTickets > 1 ? 'es' : ''}
                </span>
              )}
            </div>

            {totalTickets === 0 ? (
              <div style={{ padding: '36px 16px', textAlign: 'center', color: 'var(--text-muted)' }}>
                <Ticket size={32} color="var(--text-muted)" style={{ margin: '0 auto 12px', opacity: 0.4 }} />
                <p style={{ fontSize: '0.88rem' }}>Please select at least 1 pass to continue.</p>
              </div>
            ) : (
              <form onSubmit={handleInitiateCheckout}>
                {/* Selected Passes */}
                <div style={{ display: 'flex', flexDirection: 'column', gap: '10px', marginBottom: '24px' }}>
                  {selectedTiers.map((tier) => {
                    const qty = quantities[tier.id];
                    return (
                      <div
                        key={tier.id}
                        style={{
                          display: 'flex',
                          justifyContent: 'space-between',
                          fontSize: '0.88rem',
                          color: 'var(--text-secondary)',
                        }}
                      >
                        <span>
                          {qty}x {tier.name}
                        </span>
                        <strong style={{ color: 'var(--text-primary)' }}>
                          ₹{((tier.priceInPaise * qty) / 100).toFixed(0)}
                        </strong>
                      </div>
                    );
                  })}
                </div>

                {/* Promo Code Input */}
                <div style={{ marginBottom: '24px' }}>
                  <div style={{ display: 'flex', gap: '8px' }}>
                    <input
                      type="text"
                      placeholder="Enter Promo Code"
                      value={couponCode}
                      onChange={(e) => setCouponCode(e.target.value.toUpperCase())}
                      style={{
                        flex: 1,
                        background: 'var(--bg-canvas, #F9FAFB)',
                        border: '1px solid var(--border-subtle, #E5E7EB)',
                        padding: '10px 14px',
                        borderRadius: '8px',
                        color: 'var(--text-primary, #111827)',
                        fontSize: '0.84rem',
                        textTransform: 'uppercase',
                      }}
                    />
                    <button
                      type="button"
                      onClick={handleApplyCoupon}
                      disabled={validatingCoupon || !couponCode.trim()}
                      className="btn-secondary"
                      style={{ padding: '10px 16px', fontSize: '0.82rem' }}
                    >
                      {validatingCoupon ? '...' : 'Apply'}
                    </button>
                  </div>

                  {couponDiscount && (
                    <div style={{ fontSize: '0.8rem', color: 'var(--status-success)', marginTop: '6px' }}>
                      ✓ {couponDiscount.message}
                    </div>
                  )}

                  {couponError && (
                    <div style={{ fontSize: '0.8rem', color: 'var(--status-danger)', marginTop: '6px' }}>
                      ✗ {couponError}
                    </div>
                  )}
                </div>

                {/* Price Breakdown */}
                <div
                  style={{
                    borderTop: '1px solid var(--border-hairline)',
                    borderBottom: '1px solid var(--border-hairline)',
                    padding: '16px 0',
                    display: 'flex',
                    flexDirection: 'column',
                    gap: '8px',
                    fontSize: '0.86rem',
                    marginBottom: '24px',
                  }}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', color: 'var(--text-secondary)' }}>
                    <span>Pass Subtotal</span>
                    <span>₹{(subtotalInPaise / 100).toFixed(2)}</span>
                  </div>

                  {couponDiscount && couponDiscount.discountInPaise > 0 && (
                    <div style={{ display: 'flex', justifyContent: 'space-between', color: 'var(--status-success)', fontWeight: 600 }}>
                      <span>Promo Discount</span>
                      <span>-₹{(couponDiscount.discountInPaise / 100).toFixed(2)}</span>
                    </div>
                  )}

                  <div style={{ display: 'flex', justifyContent: 'space-between', color: 'var(--text-secondary)' }}>
                    <span>Convenience Fee (incl. GST)</span>
                    <span>₹{(convenienceFeeInPaise / 100).toFixed(2)}</span>
                  </div>

                  <div
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      fontSize: '1.15rem',
                      fontWeight: 800,
                      color: 'var(--text-primary)',
                      marginTop: '8px',
                      paddingTop: '8px',
                      borderTop: '1px dashed var(--border-hairline)',
                    }}
                  >
                    <span>Total Amount</span>
                    <span style={{ color: 'var(--accent-primary)' }}>
                      ₹{(grandTotalInPaise / 100).toFixed(2)}
                    </span>
                  </div>
                </div>

                {/* Customer Details for Pass Delivery */}
                <div style={{ display: 'flex', flexDirection: 'column', gap: '12px', marginBottom: '24px' }}>
                  <div style={{ fontSize: '0.82rem', fontWeight: 700, color: 'var(--text-secondary)', textTransform: 'uppercase', letterSpacing: '0.04em' }}>
                    Primary Attendee Pass Holder
                  </div>

                  <input
                    type="text"
                    required
                    placeholder="Full Name (for entry pass)"
                    value={customerName}
                    onChange={(e) => setCustomerName(e.target.value)}
                    style={{
                      background: 'var(--bg-canvas, #F9FAFB)',
                      border: '1px solid var(--border-subtle, #E5E7EB)',
                      padding: '10px 14px',
                      borderRadius: '8px',
                      color: 'var(--text-primary, #111827)',
                      fontSize: '0.88rem',
                    }}
                  />

                  <input
                    type="email"
                    required
                    placeholder="Email Address (passes sent here)"
                    value={customerEmail}
                    onChange={(e) => setCustomerEmail(e.target.value)}
                    style={{
                      background: 'var(--bg-canvas, #F9FAFB)',
                      border: '1px solid var(--border-subtle, #E5E7EB)',
                      padding: '10px 14px',
                      borderRadius: '8px',
                      color: 'var(--text-primary, #111827)',
                      fontSize: '0.88rem',
                    }}
                  />
                  {customerEmail && (
                    <div style={{ fontSize: '0.74rem', display: 'flex', alignItems: 'center', gap: '6px', marginTop: '-4px' }}>
                      {currentUser && currentUser.email?.toLowerCase().trim() === customerEmail.toLowerCase().trim() ? (
                        <span style={{ color: '#059669', display: 'flex', alignItems: 'center', gap: '4px', fontWeight: 600 }}>
                          <CheckCircle2 size={13} color="#059669" /> Verified Email ({currentUser.name})
                        </span>
                      ) : (
                        <span style={{ color: '#D97706', display: 'flex', alignItems: 'center', gap: '4px', fontWeight: 600 }}>
                          <Lock size={12} color="#D97706" /> 6-digit email OTP verification required before payment
                        </span>
                      )}
                    </div>
                  )}

                  <input
                    type="tel"
                    required
                    placeholder="Mobile Number (+91)"
                    value={customerPhone}
                    onChange={(e) => setCustomerPhone(e.target.value)}
                    style={{
                      background: 'var(--bg-canvas, #F9FAFB)',
                      border: '1px solid var(--border-subtle, #E5E7EB)',
                      padding: '10px 14px',
                      borderRadius: '8px',
                      color: 'var(--text-primary, #111827)',
                      fontSize: '0.88rem',
                    }}
                  />
                </div>

                {checkoutError && (
                  <div
                    style={{
                      padding: '10px 14px',
                      borderRadius: 'var(--radius-xs)',
                      background: 'var(--status-danger-bg)',
                      color: 'var(--status-danger)',
                      fontSize: '0.84rem',
                      marginBottom: '16px',
                    }}
                  >
                    {checkoutError}
                  </div>
                )}

                <button
                  type="submit"
                  disabled={processingOrder}
                  className="btn-primary"
                  style={{ width: '100%', padding: '14px', fontSize: '0.96rem' }}
                >
                  <Lock size={15} />
                  <span>
                    {processingOrder
                      ? (paymentStep || 'Processing...')
                      : `Pay ₹${(grandTotalInPaise / 100).toFixed(0)} via Cashfree`}
                  </span>
                  <ArrowRight size={15} />
                </button>

                <div
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    gap: '6px',
                    marginTop: '12px',
                    fontSize: '0.75rem',
                    color: 'var(--text-muted)',
                  }}
                >
                  <ShieldCheck size={14} color="var(--status-success)" />
                  <span>Secured by Cashfree Payments • 256-bit SSL • Instant QR delivery</span>
                </div>
              </form>
            )}
          </div>
        </div>
      </div>

      {/* Narrative & Policy Sections Below Main Booking Engine */}
      <div className="editorial-container" style={{ marginTop: '40px', maxWidth: '1000px' }}>
        {/* Event Narrative Description */}
        <div className="commerce-card" style={{ padding: '36px', marginBottom: '32px' }}>
          <h3 style={{ fontSize: '1.4rem', marginBottom: '16px' }}>Event Experience</h3>
          <div style={{ color: 'var(--text-secondary)', lineHeight: 1.75, fontSize: '0.98rem', whiteSpace: 'pre-line' }}>
            {event.description}
          </div>

          {event.tags && event.tags.length > 0 && (
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px', marginTop: '28px' }}>
              {event.tags.map((tag, idx) => (
                <span key={idx} className="tag-badge">
                  #{tag}
                </span>
              ))}
            </div>
          )}
        </div>

        {/* Terms & Admission Policy */}
        {event.termsConditions && (
          <div className="commerce-card" style={{ padding: '28px', marginBottom: '40px' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '12px' }}>
              <Info size={16} color="var(--accent-primary)" />
              <h4 style={{ fontSize: '1rem', color: 'var(--text-primary)' }}>Important Admission Terms</h4>
            </div>
            <div style={{ color: 'var(--text-muted)', fontSize: '0.86rem', lineHeight: 1.65, whiteSpace: 'pre-line' }}>
              {event.termsConditions}
            </div>
          </div>
        )}
      </div>

      {/* MOBILE STICKY CHECKOUT BAR (Locked to Bottom on Mobile When Passes Selected) */}
      {totalTickets > 0 && (
        <div
          className="mobile-sticky-checkout-bar"
          style={{
            position: 'fixed',
            bottom: 0,
            left: 0,
            right: 0,
            zIndex: 95,
            background: 'rgba(255, 255, 255, 0.96)',
            backdropFilter: 'blur(16px)',
            WebkitBackdropFilter: 'blur(16px)',
            borderTop: '1px solid #E5E7EB',
            padding: '12px 18px',
            alignItems: 'center',
            justifyContent: 'space-between',
            boxShadow: '0 -4px 20px rgba(0, 0, 0, 0.12)',
          }}
        >
          <div>
            <div style={{ fontSize: '0.76rem', color: '#6B7280', fontWeight: 600 }}>
              {totalTickets} {totalTickets > 1 ? 'Passes' : 'Pass'} Selected
            </div>
            <div style={{ fontSize: '1.25rem', fontWeight: 900, color: '#111827' }}>
              ₹{(grandTotalInPaise / 100).toFixed(0)}
            </div>
          </div>

          <button
            type="button"
            onClick={() => {
              const el = document.getElementById('checkout-card');
              if (el) {
                el.scrollIntoView({ behavior: 'smooth' });
              }
            }}
            className="ta-btn-primary"
            style={{
              padding: '10px 22px',
              fontSize: '0.92rem',
              fontWeight: 800,
              boxShadow: '0 4px 14px rgba(255, 85, 0, 0.35)',
              display: 'inline-flex',
              alignItems: 'center',
              gap: '6px',
            }}
          >
            <span>Complete Order</span>
            <ArrowRight size={15} />
          </button>
        </div>
      )}

      {/* Cashfree Loading Overlay — shown while SDK initializes */}
      {processingOrder && paymentStep && (
        <div
          style={{
            position: 'fixed',
            inset: 0,
            background: 'rgba(0, 0, 0, 0.88)',
            backdropFilter: 'blur(20px)',
            zIndex: 100,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            flexDirection: 'column',
            gap: '20px',
            padding: '24px',
          }}
        >
          {/* Logo */}
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src="/ticketadda-logo.png"
            alt="Ticket Adda"
            style={{ height: '32px', width: 'auto', objectFit: 'contain', marginBottom: '8px' }}
          />

          {/* Spinner */}
          <div
            style={{
              width: '56px',
              height: '56px',
              border: '3px solid rgba(255, 107, 0, 0.2)',
              borderTop: '3px solid var(--accent-primary)',
              borderRadius: '50%',
              animation: 'spin 0.9s linear infinite',
            }}
          />

          <div style={{ textAlign: 'center' }}>
            <div
              style={{
                fontSize: '1.1rem',
                fontWeight: 700,
                color: 'var(--text-primary)',
                marginBottom: '8px',
              }}
            >
              {paymentStep}
            </div>
            <div style={{ fontSize: '0.85rem', color: 'var(--text-muted)' }}>
              Please do not close this tab
            </div>
          </div>

          {/* Security note */}
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '6px',
              fontSize: '0.78rem',
              color: 'var(--text-muted)',
              marginTop: '8px',
            }}
          >
            <ShieldCheck size={14} color="#22c55e" />
            <span>Secured by Cashfree Payments • 256-bit SSL</span>
          </div>
        </div>
      )}

      {/* EMAIL OTP VERIFICATION MODAL (MANDATORY FOR UNVERIFIED GUESTS) */}
      {otpModalOpen && (
        <div
          style={{
            position: 'fixed',
            inset: 0,
            background: 'rgba(15, 23, 42, 0.65)',
            backdropFilter: 'blur(8px)',
            WebkitBackdropFilter: 'blur(8px)',
            zIndex: 99999,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: '16px',
            animation: 'mobileDrawerFadeIn 0.2s ease forwards',
          }}
        >
          <div
            style={{
              background: '#FFFFFF',
              borderRadius: '24px',
              padding: '28px 24px',
              maxWidth: '460px',
              width: '100%',
              boxShadow: '0 25px 50px -12px rgba(0, 0, 0, 0.25)',
              position: 'relative',
              animation: 'mobileDrawerSlideDown 0.25s cubic-bezier(0.16, 1, 0.3, 1) forwards',
            }}
          >
            {/* Close modal */}
            <button
              type="button"
              onClick={() => {
                setOtpModalOpen(false);
                setProcessingOrder(false);
              }}
              style={{
                position: 'absolute',
                top: '16px',
                right: '16px',
                background: '#F4F4F5',
                border: 'none',
                borderRadius: '50%',
                width: '32px',
                height: '32px',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                cursor: 'pointer',
                color: '#71717A',
              }}
              aria-label="Close verification modal"
            >
              <X size={16} />
            </button>

            {/* Icon & Title */}
            <div style={{ textAlign: 'center', marginBottom: '20px' }}>
              <div
                style={{
                  width: '54px',
                  height: '54px',
                  borderRadius: '50%',
                  background: 'var(--accent-soft)',
                  border: '2px solid rgba(255, 85, 0, 0.2)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  margin: '0 auto 14px',
                }}
              >
                <Mail size={26} color="var(--accent-primary)" />
              </div>
              <h3 style={{ fontSize: '1.25rem', fontWeight: 800, color: '#111827', marginBottom: '6px' }}>
                Verify Pass Delivery Email
              </h3>
              <p style={{ fontSize: '0.84rem', color: '#6B7280', lineHeight: 1.5 }}>
                We sent a 6-digit security code to{' '}
                <strong style={{ color: '#111827' }}>{customerEmail}</strong>. Please enter the code below to confirm correct pass delivery.
              </p>
            </div>

            {/* Error Message */}
            {otpError && (
              <div
                style={{
                  background: '#FEF2F2',
                  border: '1px solid #FCA5A5',
                  borderRadius: '12px',
                  padding: '10px 14px',
                  color: '#DC2626',
                  fontSize: '0.82rem',
                  fontWeight: 600,
                  marginBottom: '16px',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '8px',
                }}
              >
                <AlertTriangle size={16} style={{ flexShrink: 0 }} />
                <span>{otpError}</span>
              </div>
            )}

            {/* OTP Input Form */}
            <form onSubmit={handleVerifyCheckoutOtp}>
              <div style={{ marginBottom: '20px' }}>
                <label
                  style={{
                    display: 'block',
                    fontSize: '0.78rem',
                    fontWeight: 700,
                    textTransform: 'uppercase',
                    letterSpacing: '0.04em',
                    color: '#4B5563',
                    marginBottom: '8px',
                    textAlign: 'center',
                  }}
                >
                  Enter 6-Digit Code
                </label>
                <input
                  type="text"
                  maxLength={6}
                  value={otpCode}
                  onChange={(e) => setOtpCode(e.target.value.replace(/\D/g, '').slice(0, 6))}
                  placeholder="• • • • • •"
                  autoFocus
                  style={{
                    width: '100%',
                    textAlign: 'center',
                    fontSize: '1.6rem',
                    fontWeight: 800,
                    letterSpacing: '0.35em',
                    padding: '12px',
                    borderRadius: '14px',
                    border: '2px solid #E5E7EB',
                    outline: 'none',
                    background: '#F9FAFB',
                    color: '#111827',
                    transition: 'border-color 0.2s',
                  }}
                  onFocus={(e) => (e.target.style.borderColor = 'var(--accent-primary)')}
                  onBlur={(e) => (e.target.style.borderColor = '#E5E7EB')}
                />
              </div>

              {/* Submit CTA */}
              <button
                type="submit"
                disabled={otpVerifying || otpCode.length !== 6}
                className="ta-btn-primary"
                style={{
                  width: '100%',
                  padding: '13px',
                  fontSize: '0.94rem',
                  fontWeight: 700,
                  borderRadius: '14px',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: '8px',
                }}
              >
                {otpVerifying ? (
                  <>
                    <Sparkles size={16} style={{ animation: 'spin 1.5s linear infinite' }} />
                    <span>Verifying Code...</span>
                  </>
                ) : (
                  <>
                    <span>Verify & Continue to Payment</span>
                    <ArrowRight size={16} />
                  </>
                )}
              </button>

              {/* Resend Code & Change Email */}
              <div style={{ marginTop: '16px', display: 'flex', alignItems: 'center', justifyContent: 'space-between', fontSize: '0.8rem' }}>
                <button
                  type="button"
                  disabled={otpCooldown > 0 || otpSending}
                  onClick={sendCheckoutOtp}
                  style={{
                    background: 'none',
                    border: 'none',
                    color: otpCooldown > 0 ? '#9CA3AF' : 'var(--accent-primary)',
                    fontWeight: 700,
                    cursor: otpCooldown > 0 ? 'not-allowed' : 'pointer',
                    padding: 0,
                  }}
                >
                  {otpSending
                    ? 'Sending code...'
                    : otpCooldown > 0
                    ? `Resend in ${otpCooldown}s`
                    : 'Resend Code'}
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setOtpModalOpen(false);
                    setProcessingOrder(false);
                  }}
                  style={{
                    background: 'none',
                    border: 'none',
                    color: '#6B7280',
                    fontWeight: 600,
                    cursor: 'pointer',
                    padding: 0,
                  }}
                >
                  Change Email
                </button>
              </div>
            </form>

            {/* Trust Footnote */}
            <div style={{ marginTop: '20px', paddingTop: '14px', borderTop: '1px solid #F3F4F6', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '6px', fontSize: '0.74rem', color: '#9CA3AF' }}>
              <ShieldCheck size={14} color="#10B981" />
              <span>Safe & Secure Checkout • Encrypted Passes</span>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
