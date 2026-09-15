import React from 'react';
import Link from 'next/link';
import { ShieldCheck, Lock, ArrowLeft, Mail, CheckCircle2 } from 'lucide-react';

export const metadata = {
  title: 'Privacy Policy | Ticket Adda',
  description: 'Official Privacy Policy detailing how Ticket Adda collects, uses, protects, and handles personal data and payment security.',
};

export default function PrivacyPolicyPage() {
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
            <span className="ta-badge ta-badge-orange">DATA PROTECTION</span>
            <span style={{ fontSize: '0.82rem', color: 'var(--text-muted)', display: 'flex', alignItems: 'center', gap: '4px' }}>
              <ShieldCheck size={14} color="#10B981" /> 256-Bit SSL Encrypted • DPDP Compliant
            </span>
          </div>

          <h1 style={{ fontSize: 'clamp(2.2rem, 4vw, 3.2rem)', fontWeight: 800, textTransform: 'uppercase', letterSpacing: '-0.02em', marginBottom: '12px', color: 'var(--text-primary)' }}>
            PRIVACY <span style={{ color: 'var(--accent-primary)' }}>POLICY</span>
          </h1>

          <p style={{ fontSize: '1rem', color: 'var(--text-secondary)', maxWidth: '720px', lineHeight: 1.6 }}>
            At Ticket Adda (ticketadda.in), we respect your personal privacy. This Privacy Policy describes what information we collect, how we protect it, and your rights under Indian data protection laws.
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
            {/* 1. What We Collect */}
            <h2 style={{ fontSize: '1.4rem', fontWeight: 800, color: 'var(--text-primary)', marginBottom: '12px' }}>
              1. Information We Collect
            </h2>
            <p style={{ marginBottom: '16px' }}>
              To issue digital event passes and confirm transactions, Ticket Adda collects:
            </p>
            <ul style={{ paddingLeft: '20px', marginBottom: '24px', display: 'flex', flexDirection: 'column', gap: '8px' }}>
              <li><strong style={{ color: 'var(--text-primary)' }}>Contact Information:</strong> Full name, mobile phone number, and email address provided during booking or account creation.</li>
              <li><strong style={{ color: 'var(--text-primary)' }}>Pass Attendee Data:</strong> Names of primary and secondary attendees assigned to couple, VIP, or group passes.</li>
              <li><strong style={{ color: 'var(--text-primary)' }}>Transaction Data:</strong> Booking reference numbers, ticket tier purchased, total amount paid, and gateway transaction IDs (via Cashfree).</li>
              <li><strong style={{ color: 'var(--text-primary)' }}>Gate Admission Data:</strong> Timestamps and turnstile gate identifiers recorded when your pass is checked in at event gates.</li>
              <li><strong style={{ color: 'var(--text-primary)' }}>Device &amp; Technical Logs:</strong> IP addresses, browser user agent, and security cookies used strictly for rate-limiting and preventing fraudulent bots.</li>
            </ul>

            {/* 2. How We Use It */}
            <h2 style={{ fontSize: '1.4rem', fontWeight: 800, color: 'var(--text-primary)', marginBottom: '12px' }}>
              2. How Your Information Is Used
            </h2>
            <p style={{ marginBottom: '16px' }}>
              Your personal data is used solely for the following legitimate purposes:
            </p>
            <ul style={{ paddingLeft: '20px', marginBottom: '24px', display: 'flex', flexDirection: 'column', gap: '8px' }}>
              <li><strong style={{ color: 'var(--text-primary)' }}>Pass Delivery:</strong> Generating your unique HMAC-SHA256 digital entry pass and dispatching it via Email and WhatsApp.</li>
              <li><strong style={{ color: 'var(--text-primary)' }}>Gate Verification:</strong> Enabling event security and gate staff to verify your booking at the venue turnstiles.</li>
              <li><strong style={{ color: 'var(--text-primary)' }}>Customer Support:</strong> Assisting you with booking inquiries, ticket re-issuances, or venue directions via WhatsApp or email.</li>
              <li><strong style={{ color: 'var(--text-primary)' }}>Security &amp; Fraud Prevention:</strong> Detecting duplicate ticket scans, preventing scalping, and securing financial transactions.</li>
            </ul>

            {/* 3. Payment Security */}
            <h2 style={{ fontSize: '1.4rem', fontWeight: 800, color: 'var(--text-primary)', marginBottom: '12px' }}>
              3. Payment Security &amp; Banking Details
            </h2>
            <p style={{ marginBottom: '24px' }}>
              All online financial payments on Ticket Adda are processed directly through <strong>Cashfree Payments</strong>, a PCI-DSS Level 1 compliant payment aggregator certified by the Reserve Bank of India. <strong>Ticket Adda does NOT store, handle, or have access to your full debit/credit card numbers, CVVs, net-banking passwords, or UPI MPINs.</strong> All communication occurs over secure 256-bit TLS encryption.
            </p>

            {/* 4. WhatsApp & Email Communications */}
            <h2 style={{ fontSize: '1.4rem', fontWeight: 800, color: 'var(--text-primary)', marginBottom: '12px' }}>
              4. WhatsApp &amp; Email Communications
            </h2>
            <p style={{ marginBottom: '24px' }}>
              When you purchase a ticket, you consent to receive transactional messages related to your booking. These include: booking receipts, digital QR passes, venue timing updates, and security check-in codes. We do not sell your mobile number or email address to third-party telemarketers.
            </p>

            {/* 5. Sharing with Event Organizers */}
            <h2 style={{ fontSize: '1.4rem', fontWeight: 800, color: 'var(--text-primary)', marginBottom: '12px' }}>
              5. Sharing with Verified Event Organizers
            </h2>
            <p style={{ marginBottom: '24px' }}>
              Ticket Adda shares relevant attendee names, pass tier categories, and emergency contact details with the verified organizer of the specific event you booked. This is strictly necessary for crowd safety, venue capacity management, and issuing physical wristbands at the gates. Organizers are contractually bound to use this data solely for event coordination.
            </p>

            {/* 6. Data Retention & Deletion */}
            <h2 style={{ fontSize: '1.4rem', fontWeight: 800, color: 'var(--text-primary)', marginBottom: '12px' }}>
              6. Data Retention &amp; User Rights
            </h2>
            <p style={{ marginBottom: '24px' }}>
              We retain transactional booking records for the period required by Indian taxation and audit regulations (GST and corporate filing laws). You have the right to review your personal profile, request corrections, or request deletion of unneeded marketing records by contacting our Privacy Officer.
            </p>

            {/* 7. Contact DPO */}
            <h2 style={{ fontSize: '1.4rem', fontWeight: 800, color: 'var(--text-primary)', marginBottom: '12px' }}>
              7. Data Protection Officer (DPO) Contact
            </h2>
            <div style={{ background: 'var(--bg-elevated)', padding: '16px 20px', borderRadius: '10px', border: '1px solid var(--border-hairline)', display: 'flex', flexDirection: 'column', gap: '8px', fontSize: '0.88rem', color: 'var(--text-primary)' }}>
              <div><strong>Grievance &amp; Privacy Officer:</strong> Ticket Adda Technologies Private Limited</div>
              <div><strong>Email:</strong> privacy@ticketadda.in / contact@ticketadda.in</div>
              <div><strong>WhatsApp Concierge:</strong> +91 9310429158</div>
              <div><strong>Registered Office:</strong> Bengaluru, Karnataka, India</div>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
