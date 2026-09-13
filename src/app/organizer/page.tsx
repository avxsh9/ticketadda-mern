'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  Building2,
  Calendar,
  Ticket,
  TrendingUp,
  Users,
  QrCode,
  ShieldCheck,
  CheckCircle2,
  Clock,
  ArrowRight,
  Sparkles,
  Search,
  ExternalLink,
} from 'lucide-react';

export default function OrganizerPortalPage() {
  const router = useRouter();
  const [loading, setLoading] = useState(true);
  const [eventData, setEventData] = useState<any>(null);
  const [orders, setOrders] = useState<any[]>([]);
  const [searchAttendee, setSearchAttendee] = useState('');

  useEffect(() => {
    // Verify user role
    fetch('/api/auth/me')
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (!data?.user) {
          router.push('/login?redirect=/organizer');
          return;
        }
        if (!['ORGANIZER', 'ADMIN', 'SUPER_ADMIN'].includes(data.user.role)) {
          router.push('/forbidden?reason=organizer_access_required');
          return;
        }

        // Fetch Dandiya event details
        fetch('/api/events/the-eventbash-dandiya-night-2026')
          .then((res) => (res.ok ? res.json() : null))
          .then((eData) => {
            if (eData?.event) setEventData(eData.event);
          })
          .finally(() => setLoading(false));
      })
      .catch(() => router.push('/login?redirect=/organizer'));
  }, [router]);

  if (loading) {
    return (
      <div style={{ background: '#07080C', color: '#FAF8F5', minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
        <div style={{ color: '#A39E96' }}>Loading Organizer Hub...</div>
      </div>
    );
  }

  const tiers = eventData?.ticketTypes || [];
  const totalCapacity = tiers.reduce((acc: number, t: any) => acc + (t.inventory?.totalCapacity || t.totalCapacity || 100), 0);
  const totalSold = tiers.reduce((acc: number, t: any) => acc + (t.inventory?.soldCount || 0), 0);
  const totalReserved = tiers.reduce((acc: number, t: any) => acc + (t.inventory?.reservedCount || 0), 0);
  const totalAvailable = totalCapacity - totalSold - totalReserved;

  return (
    <div style={{ background: '#07080C', color: '#FAF8F5', minHeight: '100vh', paddingBottom: '100px' }}>
      {/* Header */}
      <section style={{ padding: '60px 0 36px', borderBottom: '1px solid rgba(255, 255, 255, 0.08)', background: '#0B0D13' }}>
        <div className="editorial-container">
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '20px' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '18px' }}>
              <div
                style={{
                  width: '56px',
                  height: '56px',
                  borderRadius: '10px',
                  background: 'rgba(255, 158, 44, 0.14)',
                  border: '1px solid rgba(255, 158, 44, 0.3)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                <Building2 size={28} color="var(--accent-amber)" />
              </div>
              <div>
                <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '4px' }}>
                  <h1 style={{ fontSize: '1.6rem', fontWeight: 800, color: '#FAF8F5' }}>The Eventbash Organizer Hub</h1>
                  <span className="ta-badge ta-badge-green">
                    <CheckCircle2 size={12} /> VERIFIED PARTNER
                  </span>
                </div>
                <p style={{ fontSize: '0.88rem', color: '#A39E96' }}>
                  Dedicated box office, capacity monitoring, and entry gate metrics.
                </p>
              </div>
            </div>

            <div style={{ display: 'flex', gap: '12px' }}>
              <Link href="/scanner" className="ta-btn-secondary ta-btn-sm" style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                <QrCode size={14} color="var(--accent-primary)" />
                <span>Launch Gate Scanner</span>
              </Link>
              <Link href={`/events/${eventData?.slug || ''}`} className="ta-btn-outline ta-btn-sm" style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                <span>View Public Page</span>
                <ExternalLink size={13} />
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* Metrics Row */}
      <section style={{ padding: '36px 0 0' }}>
        <div className="editorial-container">
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))', gap: '20px', marginBottom: '36px' }}>
            <div className="ta-card">
              <div style={{ fontSize: '0.78rem', color: '#68645E', textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: '8px' }}>
                Total Allocated Capacity
              </div>
              <div style={{ fontSize: '2rem', fontWeight: 800, color: '#FAF8F5' }}>
                {totalCapacity}
              </div>
              <div style={{ fontSize: '0.82rem', color: '#A39E96', marginTop: '4px' }}>
                Palace Grounds Gate 4 Quota
              </div>
            </div>

            <div className="ta-card">
              <div style={{ fontSize: '0.78rem', color: '#68645E', textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: '8px' }}>
                Confirmed Ticket Sales
              </div>
              <div style={{ fontSize: '2rem', fontWeight: 800, color: 'var(--status-success)' }}>
                {totalSold} passes
              </div>
              <div style={{ fontSize: '0.82rem', color: '#A39E96', marginTop: '4px' }}>
                Real-time verified payments
              </div>
            </div>

            <div className="ta-card">
              <div style={{ fontSize: '0.78rem', color: '#68645E', textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: '8px' }}>
                Active In-Cart Holds (10m TTL)
              </div>
              <div style={{ fontSize: '2rem', fontWeight: 800, color: 'var(--accent-amber)' }}>
                {totalReserved} passes
              </div>
              <div style={{ fontSize: '0.82rem', color: '#A39E96', marginTop: '4px' }}>
                Temporarily reserved at checkout
              </div>
            </div>

            <div className="ta-card">
              <div style={{ fontSize: '0.78rem', color: '#68645E', textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: '8px' }}>
                Remaining Available Box Office
              </div>
              <div style={{ fontSize: '2rem', fontWeight: 800, color: 'var(--accent-primary)' }}>
                {totalAvailable} passes
              </div>
              <div style={{ fontSize: '0.82rem', color: '#A39E96', marginTop: '4px' }}>
                Open for purchase
              </div>
            </div>
          </div>

          {/* Ticket Tier Breakdown */}
          <div className="ta-card" style={{ marginBottom: '36px' }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '20px' }}>
              <div>
                <h3 style={{ fontSize: '1.25rem', fontWeight: 800, color: '#FAF8F5' }}>
                  {eventData?.title || 'Dandiya Night 2026'} — Tier Allocation
                </h3>
                <p style={{ fontSize: '0.86rem', color: '#A39E96' }}>
                  Real-time ticket tier performance and dynamic inventory tracking.
                </p>
              </div>
              <span className="ta-badge ta-badge-orange">LIVE BOX OFFICE</span>
            </div>

            <div className="ta-table-container">
              <table className="ta-table">
                <thead>
                  <tr>
                    <th>Tier Name</th>
                    <th>Category</th>
                    <th>Ticket Price</th>
                    <th>Total Quota</th>
                    <th>Sold</th>
                    <th>Reserved</th>
                    <th>Remaining</th>
                    <th>Status</th>
                  </tr>
                </thead>
                <tbody>
                  {tiers.map((t: any) => {
                    const inv = t.inventory || {};
                    const cap = inv.totalCapacity || t.totalCapacity || 100;
                    const sold = inv.soldCount || 0;
                    const res = inv.reservedCount || 0;
                    const rem = cap - sold - res;

                    return (
                      <tr key={t.id}>
                        <td style={{ fontWeight: 700, color: '#FAF8F5' }}>{t.name}</td>
                        <td>
                          <span className="ta-badge ta-badge-gray">{t.category}</span>
                        </td>
                        <td style={{ fontWeight: 800 }}>₹{t.priceInPaise / 100}</td>
                        <td>{cap}</td>
                        <td style={{ color: 'var(--status-success)', fontWeight: 700 }}>{sold}</td>
                        <td style={{ color: 'var(--accent-amber)' }}>{res}</td>
                        <td style={{ color: rem > 0 ? '#FAF8F5' : 'var(--status-danger)', fontWeight: 700 }}>
                          {rem}
                        </td>
                        <td>
                          <span className={`ta-badge ${rem > 10 ? 'ta-badge-green' : rem > 0 ? 'ta-badge-yellow' : 'ta-badge-red'}`}>
                            {rem > 0 ? 'SELLING FAST' : 'SOLD OUT'}
                          </span>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
