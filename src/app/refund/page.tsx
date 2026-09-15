import React from 'react';
import Link from 'next/link';
import { RefreshCw, ArrowLeft, ShieldCheck, Clock, CheckCircle2 } from 'lucide-react';

export const metadata = {
  title: 'Cancellation & Refund Policy | Ticket Adda',
  description: 'Official Cancellation, Rescheduling & Refund Policy for event tickets booked on Ticket Adda.',
};

export default function RefundPolicyPage() {
  return (
    <div style={{ background: 'var(--bg-canvas)', color: 'var(--text-primary)', minHeight: '100vh', paddingBottom: '120px' }}>
      {/* Header */}
      <section
        style={{
          padding: '56px 0 36px',
          borderBottom: '1px solid var(--border-hairline)',
          background: 'var(--bg-surface)',
        }}
      >
        <div className="editorial-container">
          <Link
            href="/"
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '6px',
              color: 'var(--text-secondary)',
              fontSize: '0.86rem',
              marginBottom: '20px',
              textDecoration: 'none',
            }}
          >
            <ArrowLeft size={16} />
            <span>Back to Home</span>
          </Link>

          <div style={{ display: 'inline-flex', alignItems: 'center', gap: '8px', marginBottom: '12px' }}>
            <span className="ta-badge ta-badge-orange">BUYER PROTECTION</span>
            <span style={{ fontSize: '0.82rem', color: 'var(--text-muted)' }}>Cashfree Automated Gateway Reversals</span>
          </div>

          <h1 style={{ fontSize: 'clamp(2.2rem, 4vw, 3.2rem)', fontWeight: 800, textTransform: 'uppercase', letterSpacing: '-0.02em', marginBottom: '12px', color: 'var(--text-primary)' }}>
            CANCELLATION &amp; <span style={{ color: 'var(--accent-primary)' }}>REFUND POLICY</span>
          </h1>

          <p style={{ fontSize: '1rem', color: 'var(--text-secondary)', maxWidth: '720px', lineHeight: 1.6 }}>
            Transparent rules and timelines regarding event ticket cancellations, postponements, and refund processing.
          </p>
        </div>
      </section>

      {/* Content */}
      <section style={{ padding: '48px 0' }}>
        <div className="editorial-container">
          <div
            style={{
              maxWidth: '820px',
              margin: '0 auto',
              background: 'var(--bg-surface)',
              border: '1px solid var(--border-hairline)',
              borderRadius: '16px',
              padding: '36px 20px',
              lineHeight: 1.7,
              fontSize: '0.94rem',
              color: 'var(--text-secondary)',
              boxShadow: 'var(--shadow-subtle)',
            }}
          >
            {/* 1. General Policy */}
            <h2 style={{ fontSize: '1.4rem', fontWeight: 800, color: 'var(--text-primary)', marginBottom: '12px' }}>
              1. General Event Ticket Sales
            </h2>
            <p style={{ marginBottom: '24px' }}>
              Tickets purchased on Ticket Adda represent confirmed reservations for time-sensitive, limited-capacity live events. In accordance with standard entertainment industry standards, <strong>all ticket sales are final and non-refundable once confirmed</strong>, except under the circumstances explicitly detailed below.
            </p>

            {/* 2. Event Cancellation by Organizer */}
            <h2 style={{ fontSize: '1.4rem', fontWeight: 800, color: 'var(--text-primary)', marginBottom: '12px' }}>
              2. Event Cancellation by Organizers
            </h2>
            <p style={{ marginBottom: '16px' }}>
              If an event is cancelled in its entirety by the organizer or venue management (due to weather, artist unavailability, government directives, etc.):
            </p>
            <ul style={{ paddingLeft: '20px', marginBottom: '24px', display: 'flex', flexDirection: 'column', gap: '8px' }}>
              <li><strong style={{ color: 'var(--text-primary)' }}>100% Face Value Refund:</strong> You will receive a complete refund of the ticket face value amount paid for the cancelled event.</li>
              <li><strong style={{ color: 'var(--text-primary)' }}>Automatic Processing:</strong> Refunds are initiated automatically back to your original source of payment (UPI ID, Debit/Credit Card, or Net Banking) via Cashfree.</li>
              <li><strong style={{ color: 'var(--text-primary)' }}>Timeline:</strong> Refunds typically reflect in your bank account within <strong>5 to 7 business days</strong> depending on your issuing bank.</li>
            </ul>

            {/* 3. Event Rescheduling or Postponement */}
            <h2 style={{ fontSize: '1.4rem', fontWeight: 800, color: 'var(--text-primary)', marginBottom: '12px' }}>
              3. Event Postponement or Date Changes
            </h2>
            <p style={{ marginBottom: '24px' }}>
              If an event is rescheduled or postponed to a new date, your existing Ticket Adda passes remain automatically valid for the rescheduled date. If you cannot attend the revised date, you must notify our Concierge team within <strong>48 hours</strong> of the official reschedule announcement to request a face-value refund.
            </p>

            {/* 4. Convenience Fees */}
            <h2 style={{ fontSize: '1.4rem', fontWeight: 800, color: 'var(--text-primary)', marginBottom: '12px' }}>
              4. Convenience Fees &amp; Taxes
            </h2>
            <p style={{ marginBottom: '24px' }}>
              Internet convenience fees, platform booking charges, and associated GST represent technology hosting, payment processing gateway fees, and SMS/WhatsApp telecommunication costs already incurred at the time of transaction. In the event of organizer cancellations, refund policies regarding convenience fees are determined according to the organizer&apos;s contractual settlement agreement.
            </p>

            {/* 5. Duplicate or Double Deductions */}
            <h2 style={{ fontSize: '1.4rem', fontWeight: 800, color: 'var(--text-primary)', marginBottom: '12px' }}>
              5. Duplicate Debits or Payment Gateway Failures
            </h2>
            <p style={{ marginBottom: '24px' }}>
              If money was debited from your bank account or UPI app but you did not receive a Ticket Adda booking confirmation due to a network timeout, Cashfree automatically detects the unconfirmed order and initiates an auto-reversal. The debited amount will be credited back to your bank account within <strong>24 to 48 hours</strong>.
            </p>

            {/* 6. How to Request a Refund */}
            <h2 style={{ fontSize: '1.4rem', fontWeight: 800, color: 'var(--text-primary)', marginBottom: '12px' }}>
              6. How to Contact the Refund Desk
            </h2>
            <p style={{ marginBottom: '16px' }}>
              For any refund status inquiries or assistance:
            </p>
            <div style={{ background: 'var(--bg-elevated)', padding: '20px', borderRadius: '10px', border: '1px solid var(--border-hairline)', display: 'flex', flexDirection: 'column', gap: '10px', fontSize: '0.9rem', color: 'var(--text-primary)' }}>
              <div><strong>Email:</strong> refunds@ticketadda.in / contact@ticketadda.in</div>
              <div><strong>WhatsApp Concierge:</strong> +91 9310429158 (Fastest Support)</div>
              <div><strong>Required Details:</strong> Order Number (e.g. TA-2026-...) + Registered Mobile Number</div>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
