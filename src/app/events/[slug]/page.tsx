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

  useEffect(() => {
    fetch('/api/auth/me')
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (data?.user) {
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
   * Main checkout handler:
   * 1. Calls /api/checkout/initiate → gets paymentSessionId from server
   * 2. Opens Cashfree JS SDK payment sheet
   * 3. Cashfree handles payment + redirects to /api/checkout/cashfree/return
   */
  const handleInitiateCheckout = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!event || totalTickets === 0) return;

    if (!customerName.trim() || !customerEmail.trim() || !customerPhone.trim()) {
      setCheckoutError('Please provide your full name, email and mobile number.');
      return;
    }

    setProcessingOrder(true);
    setCheckoutError(null);
    setPaymentStep('Preparing your order...');

    try {
      const items = selectedTiers.map((t) => ({
        ticketTypeId: t.id,
        quantity: quantities[t.id],
      }));

      // Step 1: Create order + get Cashfree session
      const res = await fetch('/api/checkout/initiate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          eventId: event.id,
          items,
          customerName: customerName.trim(),
          customerEmail: customerEmail.trim(),
          customerPhone: customerPhone.trim(),
          couponCode: couponDiscount?.code || null,
        }),
      });

      const data = await res.json();
      if (!res.ok) {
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
      // Cashfree will redirect to the returnUrl defined server-side
      const checkoutResult = await cashfreeInstance.checkout({
        paymentSessionId: cfData.paymentSessionId,
        redirectTarget: '_self', // Redirect current tab
      });

      // If checkout returns without redirect (rare), handle error
      if (checkoutResult?.error) {
        throw new Error(checkoutResult.error.message || 'Payment was not completed');
      }

      // For popup mode or early return — redirect to return page
      if (checkoutResult?.paymentDetails) {
        router.push(`/payment/return?status=pending&orderId=${data.order.id}&orderNumber=${data.order.orderNumber}`);
      }

    } catch (err: any) {
      console.error('[Checkout] Error:', err);
      setCheckoutError(err.message || 'Something went wrong. Please try again.');
      setProcessingOrder(false);
      setPaymentStep(null);
    }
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
    </div>
  );
}
