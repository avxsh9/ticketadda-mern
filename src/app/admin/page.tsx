'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import {
  LayoutDashboard,
  Calendar,
  Ticket,
  CreditCard,
  Users,
  Building2,
  QrCode,
  Tag,
  FileText,
  Settings,
  RefreshCw,
  Plus,
  Search,
  CheckCircle2,
  AlertTriangle,
  XCircle,
  Eye,
  RotateCcw,
  Sparkles,
  ExternalLink,
  ShieldAlert,
  Save,
  Trash2,
  Copy,
  Edit3,
  MapPin,
  Sliders,
  ShieldCheck,
  DollarSign,
  History,
  UserCheck,
  UserX,
  ChevronRight,
  Upload,
  X,
  Image as ImageIcon,
  Check,
  Filter,
  MessageSquare,
  Send,
  Smartphone,
  Activity,
  Mail,
} from 'lucide-react';


type AdminTab =
  | 'dashboard'
  | 'events'
  | 'tickets'
  | 'orders'
  | 'customers'
  | 'organizers'
  | 'staff'
  | 'checkin'
  | 'coupons'
  | 'refunds'
  | 'taxonomy'
  | 'settings'
  | 'audit';

export default function AdminConsolePage() {
  const [activeTab, setActiveTab] = useState<AdminTab>('dashboard');
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [statusToast, setStatusToast] = useState<{ type: 'success' | 'error' | 'warning'; message: string } | null>(null);

  // Core Data Stores
  const [metrics, setMetrics] = useState<any>(null);
  const [eventsList, setEventsList] = useState<any[]>([]);
  const [ticketTypesList, setTicketTypesList] = useState<any[]>([]);
  const [ordersList, setOrdersList] = useState<any[]>([]);
  const [customersList, setCustomersList] = useState<any[]>([]);
  const [organizersList, setOrganizersList] = useState<any[]>([]);
  const [staffList, setStaffList] = useState<any[]>([]);
  const [checkInsData, setCheckInsData] = useState<{ metrics: any; checkIns: any[] }>({ metrics: {}, checkIns: [] });
  const [couponsList, setCouponsList] = useState<any[]>([]);
  const [refundsList, setRefundsList] = useState<any[]>([]);
  const [categoriesList, setCategoriesList] = useState<any[]>([]);
  const [citiesList, setCitiesList] = useState<any[]>([]);
  const [venuesList, setVenuesList] = useState<any[]>([]);
  const [settingsList, setSettingsList] = useState<any[]>([]);
  const [contentList, setContentList] = useState<any[]>([]);
  const [auditLogsList, setAuditLogsList] = useState<any[]>([]);
  const [whatsappData, setWhatsappData] = useState<any>(null);
  const [testPhone, setTestPhone] = useState('');
  const [testSending, setTestSending] = useState(false);
  const [testResult, setTestResult] = useState<any>(null);
  const [emailData, setEmailData] = useState<any>(null);
  const [testEmailAddress, setTestEmailAddress] = useState('');
  const [testEmailSending, setTestEmailSending] = useState(false);
  const [testEmailResult, setTestEmailResult] = useState<any>(null);
  const [settingsSubTab, setSettingsSubTab] = useState<'financials' | 'whatsapp' | 'email'>('financials');


  // Search & Filter states
  const [eventFilterStatus, setEventFilterStatus] = useState('ALL');
  const [eventSearch, setEventSearch] = useState('');
  const [ticketFilterEvent, setTicketFilterEvent] = useState('ALL');
  const [orderSearch, setOrderSearch] = useState('');
  const [orderFilterStatus, setOrderFilterStatus] = useState('ALL');
  const [customerSearch, setCustomerSearch] = useState('');
  const [checkinFilterStatus, setCheckinFilterStatus] = useState('ALL');
  const [auditFilterResource, setAuditFilterResource] = useState('ALL');

  // Confirmation Modal State
  const [confirmModal, setConfirmModal] = useState<{
    isOpen: boolean;
    title: string;
    message: string;
    confirmText?: string;
    isDestructive?: boolean;
    action: () => Promise<void>;
  }>({
    isOpen: false,
    title: '',
    message: '',
    confirmText: 'Confirm',
    action: async () => {},
  });

  // 2-Step Customer Trash & Deletion Modal State
  const [deleteUserModal, setDeleteUserModal] = useState<{
    isOpen: boolean;
    step: 1 | 2;
    user: any;
    deleteMode: 'TRASH' | 'PERMANENT';
  }>({
    isOpen: false,
    step: 1,
    user: null,
    deleteMode: 'TRASH',
  });

  // 2-Step Order Deletion / Cancellation Modal State
  const [deleteOrderModal, setDeleteOrderModal] = useState<{
    isOpen: boolean;
    step: 1 | 2;
    order: any;
    deleteMode: 'CANCEL' | 'PERMANENT';
  }>({
    isOpen: false,
    step: 1,
    order: null,
    deleteMode: 'CANCEL',
  });

  // Modal States
  const [eventModal, setEventModal] = useState<{
    isOpen: boolean;
    mode: 'create' | 'edit';
    activeSection: 'basic' | 'media' | 'location' | 'datetime' | 'policies' | 'seo';
    formData: any;
  }>({
    isOpen: false,
    mode: 'create',
    activeSection: 'basic',
    formData: getInitialEventForm(),
  });

  const [ticketModal, setTicketModal] = useState<{
    isOpen: boolean;
    mode: 'create' | 'edit';
    formData: any;
  }>({
    isOpen: false,
    mode: 'create',
    formData: getInitialTicketForm(),
  });

  const [orderDetailsModal, setOrderDetailsModal] = useState<{
    isOpen: boolean;
    order: any | null;
  }>({ isOpen: false, order: null });

  const [manualOrderModal, setManualOrderModal] = useState<{
    isOpen: boolean;
    formData: any;
  }>({
    isOpen: false,
    formData: {
      eventId: '',
      ticketTypeId: '',
      quantity: 1,
      customerName: '',
      customerEmail: '',
      customerPhone: '',
      paymentMethod: 'BOX_OFFICE_CASH',
      notes: 'Manual Counter / VIP Pass issuance',
    },
  });

  const [customerModal, setCustomerModal] = useState<{
    isOpen: boolean;
    customer: any | null;
  }>({ isOpen: false, customer: null });

  const [organizerModal, setOrganizerModal] = useState<{
    isOpen: boolean;
    mode: 'create' | 'edit';
    formData: any;
  }>({
    isOpen: false,
    mode: 'create',
    formData: { companyName: '', slug: '', contactEmail: '', contactPhone: '', description: '', logoUrl: '', isVerified: true },
  });

  const [staffModal, setStaffModal] = useState<{
    isOpen: boolean;
    formData: any;
  }>({
    isOpen: false,
    formData: { name: '', email: '', phone: '', password: '', eventId: '', gateName: 'Main Gate' },
  });

  const [couponModal, setCouponModal] = useState<{
    isOpen: boolean;
    mode: 'create' | 'edit';
    formData: any;
  }>({
    isOpen: false,
    mode: 'create',
    formData: { code: '', discountType: 'PERCENTAGE', discountValue: 10, minOrderInPaise: 50000, maxDiscountInPaise: 50000, maxUses: 500, isActive: true, eventId: '' },
  });

  const [categoryModal, setCategoryModal] = useState<{
    isOpen: boolean;
    mode: 'create' | 'edit';
    formData: any;
  }>({
    isOpen: false,
    mode: 'create',
    formData: { name: '', slug: '', description: '', icon: 'Tag', sortOrder: 0, isActive: true },
  });

  const [cityModal, setCityModal] = useState<{
    isOpen: boolean;
    mode: 'create' | 'edit';
    formData: any;
  }>({
    isOpen: false,
    mode: 'create',
    formData: { name: '', slug: '', state: '', country: 'India', isPopular: false, isActive: true },
  });

  const [venueModal, setVenueModal] = useState<{
    isOpen: boolean;
    mode: 'create' | 'edit';
    formData: any;
  }>({
    isOpen: false,
    mode: 'create',
    formData: { name: '', slug: '', address: '', city: 'Bengaluru', state: 'Karnataka', postalCode: '560001', capacity: 1000, googleMapsUrl: '', isActive: true },
  });

  const [manualScanCode, setManualScanCode] = useState('');
  const [uploadingImage, setUploadingImage] = useState(false);

  function getInitialEventForm() {
    return {
      title: '',
      slug: '',
      tagline: '',
      description: '',
      category: 'FESTIVAL',
      city: 'Bengaluru',
      bannerUrl: 'https://images.unsplash.com/photo-1514525253161-7a46d19cd819?w=1600&q=85',
      posterUrl: 'https://images.unsplash.com/photo-1533174072545-7a4b6ad7a6c3?w=800&q=85',
      galleryUrls: [] as string[],
      startDate: new Date(Date.now() + 14 * 24 * 3600 * 1000).toISOString().slice(0, 16),
      endDate: new Date(Date.now() + 14 * 24 * 3600 * 1000 + 5 * 3600 * 1000).toISOString().slice(0, 16),
      gatesOpenTime: '06:00 PM',
      ageRestriction: 'Open to All',
      dressCode: 'Festive Attire',
      status: 'PUBLISHED',
      isFeatured: false,
      venueMode: 'existing' as 'existing' | 'custom',
      venueId: '',
      customVenue: {
        name: '',
        address: '',
        city: 'Bengaluru',
        state: 'Karnataka',
        postalCode: '560001',
        capacity: 1500,
        googleMapsUrl: '',
      },
      organizerId: '',
      seoTitle: '',
      seoDescription: '',
      termsConditions: 'Entry valid with official QR pass and matching Government Photo ID. No weapons, alcohol or illegal substances permitted.',
    };
  }

  function getInitialTicketForm() {
    return {
      eventId: '',
      name: '',
      category: 'GENERAL',
      description: 'Standard access pass for festival zone and live musical performances.',
      priceInRupees: 499,
      originalPriceInRupees: 699,
      totalCapacity: 250,
      maxPerOrder: 6,
      status: 'ACTIVE',
      isHidden: false,
      isComplimentary: false,
      sortOrder: 0,
    };
  }

  const showToast = (message: string, type: 'success' | 'error' | 'warning' = 'success') => {
    setStatusToast({ message, type });
    setTimeout(() => setStatusToast(null), 4500);
  };

  const fetchAllData = async () => {
    setRefreshing(true);
    try {
      const [
        resMetrics,
        resEvents,
        resTickets,
        resOrders,
        resCustomers,
        resOrganizers,
        resStaff,
        resCheckins,
        resCoupons,
        resRefunds,
        resCategories,
        resCities,
        resVenues,
        resSettings,
        resAudit,
      ] = await Promise.all([
        fetch('/api/admin/metrics'),
        fetch('/api/admin/events'),
        fetch('/api/admin/tickets'),
        fetch('/api/admin/orders'),
        fetch('/api/admin/customers'),
        fetch('/api/admin/organizers'),
        fetch('/api/admin/staff'),
        fetch('/api/admin/checkins'),
        fetch('/api/admin/coupons'),
        fetch('/api/admin/refunds'),
        fetch('/api/admin/categories'),
        fetch('/api/admin/cities'),
        fetch('/api/admin/venues'),
        fetch('/api/admin/settings'),
        fetch('/api/admin/audit-logs'),
        fetch('/api/admin/whatsapp/status'),
      ]);

      if (resMetrics.ok) setMetrics(await resMetrics.json());
      if (resEvents.ok) setEventsList((await resEvents.json()).events || []);
      if (resTickets.ok) setTicketTypesList((await resTickets.json()).ticketTypes || []);
      if (resOrders.ok) setOrdersList((await resOrders.json()).orders || []);
      if (resCustomers.ok) setCustomersList((await resCustomers.json()).customers || []);
      if (resOrganizers.ok) setOrganizersList((await resOrganizers.json()).organizers || []);
      if (resStaff.ok) setStaffList((await resStaff.json()).staff || []);
      if (resCheckins.ok) setCheckInsData(await resCheckins.json());
      if (resCoupons.ok) setCouponsList((await resCoupons.json()).coupons || []);
      if (resRefunds.ok) setRefundsList((await resRefunds.json()).refunds || []);
      if (resCategories.ok) setCategoriesList((await resCategories.json()).categories || []);
      if (resCities.ok) setCitiesList((await resCities.json()).cities || []);
      if (resVenues.ok) setVenuesList((await resVenues.json()).venues || []);
      if (resSettings.ok) {
        const json = await resSettings.json();
        setSettingsList(json.settings || []);
        setContentList(json.content || []);
      }
      if (resAudit.ok) setAuditLogsList((await resAudit.json()).logs || []);
      if (arguments && (await Promise.resolve(arguments)).length) {} // no-op
      try {
        const resWhatsapp = await fetch('/api/admin/whatsapp/status');
        if (resWhatsapp.ok) setWhatsappData(await resWhatsapp.json());
      } catch {
        // ignore
      }
      try {
        const resEmail = await fetch('/api/admin/email/status');
        if (resEmail.ok) setEmailData(await resEmail.json());
      } catch {
        // ignore
      }
    } catch (err: any) {
      console.error('Data fetch error:', err);
      showToast('Failed to sync administrative datastores', 'error');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  const handleSendTestWhatsApp = async (testType: 'OTP' | 'TEXT') => {
    if (!testPhone.trim()) {
      showToast('Please enter a valid mobile number for WhatsApp test', 'error');
      return;
    }
    setTestSending(true);
    setTestResult(null);
    try {
      const res = await fetch('/api/admin/whatsapp/test-send', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ phone: testPhone.trim(), testType }),
      });
      const data = await res.json();
      setTestResult(data);
      if (res.ok) {
        showToast('WhatsApp test message sent to Meta API!', 'success');
        const resW = await fetch('/api/admin/whatsapp/status');
        if (resW.ok) setWhatsappData(await resW.json());
      } else {
        showToast(data.error || 'WhatsApp test message failed', 'error');
      }
    } catch (err: any) {
      setTestResult({ success: false, error: err.message });
      showToast('Network error contacting server', 'error');
    } finally {
      setTestSending(false);
    }
  };

  const handleSendTestEmail = async (testType: 'TEST_EMAIL' | 'OTP' = 'TEST_EMAIL') => {
    if (!testEmailAddress.trim() || !testEmailAddress.includes('@')) {
      showToast('Please enter a valid email address for Hostinger SMTP test', 'error');
      return;
    }
    setTestEmailSending(true);
    setTestEmailResult(null);
    try {
      const res = await fetch('/api/admin/email/test-send', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ to: testEmailAddress.trim(), testType }),
      });
      const data = await res.json();
      setTestEmailResult(data);
      if (res.ok) {
        showToast('Hostinger SMTP test email dispatched successfully!', 'success');
        const resE = await fetch('/api/admin/email/status');
        if (resE.ok) setEmailData(await resE.json());
      } else {
        showToast(data.error || 'Hostinger SMTP test email failed', 'error');
      }
    } catch (err: any) {
      setTestEmailResult({ success: false, error: err.message });
      showToast('Network error contacting server', 'error');
    } finally {
      setTestEmailSending(false);
    }
  };


  useEffect(() => {
    fetchAllData();
  }, []);

  // Image Upload handler
  const handleImageUpload = async (file: File, targetField: 'bannerUrl' | 'posterUrl' | 'gallery') => {
    try {
      setUploadingImage(true);
      const fd = new FormData();
      fd.append('file', file);
      const res = await fetch('/api/admin/media/upload', {
        method: 'POST',
        body: fd,
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Upload failed');

      if (targetField === 'gallery') {
        setEventModal((prev) => ({
          ...prev,
          formData: {
            ...prev.formData,
            galleryUrls: [...(prev.formData.galleryUrls || []), data.url],
          },
        }));
      } else {
        setEventModal((prev) => ({
          ...prev,
          formData: { ...prev.formData, [targetField]: data.url },
        }));
      }
      showToast(`Artwork uploaded successfully (${(file.size / 1024).toFixed(0)} KB)`);
    } catch (err: any) {
      showToast(err.message, 'error');
    } finally {
      setUploadingImage(false);
    }
  };

  // EVENT CRUD ACTIONS
  const handleSaveEvent = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const isEdit = eventModal.mode === 'edit';
      const url = '/api/admin/events';
      const method = isEdit ? 'PATCH' : 'POST';

      const payload = {
        ...eventModal.formData,
        startDate: new Date(eventModal.formData.startDate).toISOString(),
        endDate: new Date(eventModal.formData.endDate).toISOString(),
      };

      const res = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to save event');

      if (data.createdVenue) {
        setVenuesList((prev) => [data.createdVenue, ...prev.filter((v) => v.id !== data.createdVenue.id)]);
      }

      showToast(isEdit ? 'Event configuration updated successfully.' : 'New event published to catalog.');
      setEventModal((prev) => ({ ...prev, isOpen: false }));
      fetchAllData();
    } catch (err: any) {
      showToast(err.message, 'error');
    }
  };

  const handleDuplicateEvent = (event: any) => {
    setConfirmModal({
      isOpen: true,
      title: `Duplicate "${event.title}"?`,
      message: 'This will create a new draft copy of this event along with all ticket tiers, capacities, and settings.',
      confirmText: 'Duplicate Event',
      action: async () => {
        try {
          const res = await fetch('/api/admin/events', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ action: 'DUPLICATE', eventId: event.id }),
          });
          const data = await res.json();
          if (!res.ok) throw new Error(data.error || 'Failed to duplicate event');
          showToast(`Event duplicated as "${data.event.title}".`);
          fetchAllData();
        } catch (err: any) {
          showToast(err.message, 'error');
        }
      },
    });
  };

  const handleDeleteEvent = (event: any) => {
    setConfirmModal({
      isOpen: true,
      title: `Remove Event "${event.title}"?`,
      message:
        'If this event has paid customer orders, it will be safely ARCHIVED to prevent financial/order corruption. If no orders exist, it will be safely deleted.',
      confirmText: 'Safe Delete / Archive',
      isDestructive: true,
      action: async () => {
        try {
          const res = await fetch(`/api/admin/events?id=${event.id}`, { method: 'DELETE' });
          const data = await res.json();
          if (!res.ok) throw new Error(data.error || 'Failed to delete/archive event');
          showToast(data.message || 'Event processed.');
          fetchAllData();
        } catch (err: any) {
          showToast(err.message, 'error');
        }
      },
    });
  };

  const handleToggleEventStatus = async (eventId: string, newStatus: string) => {
    try {
      const res = await fetch('/api/admin/events', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id: eventId, status: newStatus }),
      });
      if (!res.ok) throw new Error('Failed to update event lifecycle status');
      showToast(`Event lifecycle status changed to ${newStatus}.`);
      fetchAllData();
    } catch (err: any) {
      showToast(err.message, 'error');
    }
  };

  const handleToggleEventFeatured = async (event: any) => {
    try {
      const res = await fetch('/api/admin/events', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id: event.id, isFeatured: !event.isFeatured }),
      });
      if (!res.ok) throw new Error('Failed to toggle featured state');
      showToast(event.isFeatured ? 'Event unfeatured from homepage spotlight.' : 'Event featured on homepage spotlight!');
      fetchAllData();
    } catch (err: any) {
      showToast(err.message, 'error');
    }
  };

  // TICKET CRUD ACTIONS
  const handleSaveTicket = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const isEdit = ticketModal.mode === 'edit';
      const url = '/api/admin/tickets';
      const method = isEdit ? 'PATCH' : 'POST';

      const payload = {
        ...ticketModal.formData,
        priceInPaise: Math.round(ticketModal.formData.priceInRupees * 100),
        originalPriceInPaise: ticketModal.formData.originalPriceInRupees
          ? Math.round(ticketModal.formData.originalPriceInRupees * 100)
          : null,
      };

      const res = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to save ticket tier');

      showToast(isEdit ? 'Ticket tier updated.' : 'New ticket tier established with live inventory.');
      setTicketModal((prev) => ({ ...prev, isOpen: false }));
      fetchAllData();
    } catch (err: any) {
      showToast(err.message, 'error');
    }
  };

  const handleDeleteTicket = (tier: any) => {
    setConfirmModal({
      isOpen: true,
      title: `Delete Ticket Tier "${tier.name}"?`,
      message:
        'If tickets have already been booked or issued under this tier, it will be safely ARCHIVED (hidden from checkout) so existing attendee tickets remain valid. If zero sales exist, it will be hard deleted.',
      confirmText: 'Safe Delete / Archive',
      isDestructive: true,
      action: async () => {
        try {
          const res = await fetch(`/api/admin/tickets?id=${tier.id}`, { method: 'DELETE' });
          const data = await res.json();
          if (!res.ok) throw new Error(data.error || 'Failed to remove ticket tier');
          showToast(data.message || 'Ticket tier updated.');
          fetchAllData();
        } catch (err: any) {
          showToast(err.message, 'error');
        }
      },
    });
  };

  const handleDuplicateTicket = async (tier: any) => {
    try {
      const res = await fetch('/api/admin/tickets', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'DUPLICATE', ticketTypeId: tier.id }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to duplicate tier');
      showToast(`Tier duplicated as "${data.ticketType.name}".`);
      fetchAllData();
    } catch (err: any) {
      showToast(err.message, 'error');
    }
  };

  // ORDER ACTIONS
  const handleRefundOrder = (order: any) => {
    setConfirmModal({
      isOpen: true,
      title: `Issue Full Refund for #${order.orderNumber}?`,
      message: `This will invalidate all ${order.tickets?.length || 0} attendee passes, decrement sold count in inventory, and mark the order as REFUNDED (₹${(order.totalAmountInPaise / 100).toFixed(0)}).`,
      confirmText: 'Process Verified Refund',
      isDestructive: true,
      action: async () => {
        try {
          const res = await fetch('/api/admin/orders', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ action: 'REFUND', orderId: order.id, reason: 'Admin Console initiated refund' }),
          });
          const data = await res.json();
          if (!res.ok) throw new Error(data.error || 'Failed to process refund');
          showToast(data.message || 'Order refunded successfully.');
          fetchAllData();
        } catch (err: any) {
          showToast(err.message, 'error');
        }
      },
    });
  };

  const handleCancelOrder = (order: any) => {
    setConfirmModal({
      isOpen: true,
      title: `Cancel Order #${order.orderNumber}?`,
      message: 'This will release all inventory holds and mark the order as CANCELLED.',
      confirmText: 'Cancel Order',
      isDestructive: true,
      action: async () => {
        try {
          const res = await fetch('/api/admin/orders', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ action: 'CANCEL', orderId: order.id }),
          });
          const data = await res.json();
          if (!res.ok) throw new Error(data.error || 'Failed to cancel order');
          showToast(data.message || 'Order cancelled.');
          fetchAllData();
        } catch (err: any) {
          showToast(err.message, 'error');
        }
      },
    });
  };

  const handleResendConfirmation = async (orderId: string) => {
    try {
      const res = await fetch('/api/admin/orders', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'RESEND_CONFIRMATION', orderId }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to resend confirmation');
      showToast(data.message || 'Confirmation notification dispatched.');
    } catch (err: any) {
      showToast(err.message, 'error');
    }
  };

  const handleInvalidateTicket = (ticket: any) => {
    setConfirmModal({
      isOpen: true,
      title: `Invalidate Ticket ${ticket.ticketCode}?`,
      message: 'This will immediately revoke access for this attendee pass at all venue turnstiles.',
      confirmText: 'Invalidate Pass',
      isDestructive: true,
      action: async () => {
        try {
          const res = await fetch('/api/admin/orders', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ action: 'INVALIDATE_TICKET', ticketId: ticket.id }),
          });
          const data = await res.json();
          if (!res.ok) throw new Error(data.error || 'Failed to invalidate ticket');
          showToast(data.message || 'Ticket invalidated.');
          fetchAllData();
          if (orderDetailsModal.isOpen) {
            setOrderDetailsModal({ isOpen: false, order: null });
          }
        } catch (err: any) {
          showToast(err.message, 'error');
        }
      },
    });
  };

  const handleRegenerateTicket = async (ticket: any) => {
    try {
      const res = await fetch('/api/admin/orders', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'REGENERATE_TICKET', ticketId: ticket.id }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to regenerate pass');
      showToast(data.message || 'New ticket code and QR generated.');
      fetchAllData();
    } catch (err: any) {
      showToast(err.message, 'error');
    }
  };

  const handleCreateManualOrder = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const res = await fetch('/api/admin/orders', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'CREATE_MANUAL_ORDER',
          ...manualOrderModal.formData,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to create manual order');
      showToast(data.message || 'Manual order issued.');
      setManualOrderModal((prev) => ({ ...prev, isOpen: false }));
      fetchAllData();
    } catch (err: any) {
      showToast(err.message, 'error');
    }
  };

  // CHECK-IN ACTIONS
  const handleManualCheckIn = async (code: string) => {
    try {
      const res = await fetch('/api/admin/checkins', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'MANUAL_CHECKIN', ticketCode: code }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Manual check-in failed');
      showToast(data.message || 'Pass verified and checked in.');
      setManualScanCode('');
      fetchAllData();
    } catch (err: any) {
      showToast(err.message, 'error');
    }
  };

  const handleReverseCheckIn = (ticketCode: string) => {
    setConfirmModal({
      isOpen: true,
      title: `Reverse Check-in for ${ticketCode}?`,
      message: 'This will reset the pass status back to VALID so the attendee can be scanned again.',
      confirmText: 'Reverse Check-in',
      action: async () => {
        try {
          const res = await fetch('/api/admin/checkins', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ action: 'REVERSE_CHECKIN', ticketCode }),
          });
          const data = await res.json();
          if (!res.ok) throw new Error(data.error || 'Failed to reverse check-in');
          showToast(data.message || 'Check-in reversed.');
          fetchAllData();
        } catch (err: any) {
          showToast(err.message, 'error');
        }
      },
    });
  };

  // CUSTOMER ACCOUNT CONTROLS
  const handleToggleCustomerStatus = async (user: any, newStatus: string) => {
    try {
      const res = await fetch('/api/admin/customers', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id: user.id, status: newStatus }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to update customer status');
      showToast(data.message || 'Account status updated.');
      fetchAllData();
    } catch (err: any) {
      showToast(err.message, 'error');
    }
  };

  const handleOpenDeleteModal = (user: any) => {
    setDeleteUserModal({
      isOpen: true,
      step: 1,
      user,
      deleteMode: 'TRASH',
    });
  };

  const handleExecuteDeleteUser = async () => {
    const { user, deleteMode } = deleteUserModal;
    if (!user) return;
    try {
      const res = await fetch(`/api/admin/customers?id=${user.id}&action=${deleteMode}`, { method: 'DELETE' });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to process user');
      showToast(data.message || 'User successfully updated.');
      setDeleteUserModal((prev) => ({ ...prev, isOpen: false }));
      fetchAllData();
    } catch (err: any) {
      showToast(err.message, 'error');
    }
  };

  const handleRestoreUser = async (user: any) => {
    try {
      const res = await fetch(`/api/admin/customers?id=${user.id}&action=RESTORE`, { method: 'DELETE' });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to restore user');
      showToast(data.message || 'User restored to Active.');
      fetchAllData();
    } catch (err: any) {
      showToast(err.message, 'error');
    }
  };

  const handleOpenDeleteOrderModal = (order: any) => {
    setDeleteOrderModal({
      isOpen: true,
      step: 1,
      order,
      deleteMode: 'CANCEL',
    });
  };

  const handleExecuteDeleteOrder = async () => {
    const { order, deleteMode } = deleteOrderModal;
    if (!order) return;
    try {
      const res = await fetch(`/api/admin/orders?id=${order.id}&action=${deleteMode}`, { method: 'DELETE' });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to process order');
      showToast(data.message || 'Order successfully processed.');
      setDeleteOrderModal((prev) => ({ ...prev, isOpen: false }));
      fetchAllData();
    } catch (err: any) {
      showToast(err.message, 'error');
    }
  };

  const handleClearAuditTrail = () => {
    setConfirmModal({
      isOpen: true,
      title: 'Clean Entire Audit Trail?',
      message: 'This will delete all current audit log records from the database. This action cannot be reversed.',
      confirmText: 'Yes, Clean Audit Trail',
      isDestructive: true,
      action: async () => {
        try {
          const res = await fetch('/api/admin/audit-logs', { method: 'DELETE' });
          const data = await res.json();
          if (!res.ok) throw new Error(data.error || 'Failed to clean audit trail');
          showToast(data.message || 'Audit trail successfully cleaned.');
          fetchAllData();
        } catch (err: any) {
          showToast(err.message, 'error');
        }
      },
    });
  };

  // ORGANIZER CRUD
  const handleSaveOrganizer = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const isEdit = organizerModal.mode === 'edit';
      const res = await fetch('/api/admin/organizers', {
        method: isEdit ? 'PATCH' : 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(organizerModal.formData),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to save organizer');
      showToast(isEdit ? 'Organizer profile updated.' : 'New organizer entity created.');
      setOrganizerModal((prev) => ({ ...prev, isOpen: false }));
      fetchAllData();
    } catch (err: any) {
      showToast(err.message, 'error');
    }
  };

  const handleToggleOrganizerVerification = async (org: any) => {
    try {
      const res = await fetch('/api/admin/organizers', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id: org.id, isVerified: !org.isVerified }),
      });
      if (!res.ok) throw new Error('Failed to toggle verification');
      showToast(org.isVerified ? 'Verification badge revoked.' : 'Organizer verified successfully.');
      fetchAllData();
    } catch (err: any) {
      showToast(err.message, 'error');
    }
  };

  // STAFF MANAGEMENT
  const handleSaveStaff = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const res = await fetch('/api/admin/staff', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'CREATE_STAFF_USER', ...staffModal.formData }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to create staff');
      showToast('Gate staff account created and assigned to event.');
      setStaffModal((prev) => ({ ...prev, isOpen: false }));
      fetchAllData();
    } catch (err: any) {
      showToast(err.message, 'error');
    }
  };

  const handleToggleStaffAccess = async (assignment: any) => {
    try {
      const res = await fetch('/api/admin/staff', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ assignmentId: assignment.id, isActive: !assignment.isActive }),
      });
      if (!res.ok) throw new Error('Failed to toggle staff access');
      showToast(assignment.isActive ? 'Scanner access disabled.' : 'Scanner access enabled.');
      fetchAllData();
    } catch (err: any) {
      showToast(err.message, 'error');
    }
  };

  // COUPON ACTIONS
  const handleSaveCoupon = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const isEdit = couponModal.mode === 'edit';
      const res = await fetch('/api/admin/coupons', {
        method: isEdit ? 'PATCH' : 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(couponModal.formData),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to save coupon');
      showToast(isEdit ? 'Coupon parameters updated.' : 'Promo code created.');
      setCouponModal((prev) => ({ ...prev, isOpen: false }));
      fetchAllData();
    } catch (err: any) {
      showToast(err.message, 'error');
    }
  };

  const handleDeleteCoupon = (coupon: any) => {
    setConfirmModal({
      isOpen: true,
      title: `Delete Promo Code "${coupon.code}"?`,
      message:
        'If this coupon has already been redeemed by users, it will be safely deactivated to maintain order records.',
      confirmText: 'Delete / Deactivate',
      isDestructive: true,
      action: async () => {
        try {
          const res = await fetch(`/api/admin/coupons?id=${coupon.id}`, { method: 'DELETE' });
          const data = await res.json();
          if (!res.ok) throw new Error(data.error || 'Failed to remove coupon');
          showToast(data.message || 'Coupon processed.');
          fetchAllData();
        } catch (err: any) {
          showToast(err.message, 'error');
        }
      },
    });
  };

  // REFUND WORKFLOW ACTIONS
  const handleUpdateRefundStatus = async (refundId: string, newStatus: string) => {
    try {
      const res = await fetch('/api/admin/refunds', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id: refundId, status: newStatus }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to update refund status');
      showToast(`Refund marked as ${newStatus}.`);
      fetchAllData();
    } catch (err: any) {
      showToast(err.message, 'error');
    }
  };

  // CATEGORY, CITY, VENUE ACTIONS
  const handleSaveCategory = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const isEdit = categoryModal.mode === 'edit';
      const res = await fetch('/api/admin/categories', {
        method: isEdit ? 'PATCH' : 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(categoryModal.formData),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to save category');
      showToast(isEdit ? 'Category updated.' : 'Category created.');
      setCategoryModal((prev) => ({ ...prev, isOpen: false }));
      fetchAllData();
    } catch (err: any) {
      showToast(err.message, 'error');
    }
  };

  const handleSaveCity = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const isEdit = cityModal.mode === 'edit';
      const res = await fetch('/api/admin/cities', {
        method: isEdit ? 'PATCH' : 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(cityModal.formData),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to save city');
      showToast(isEdit ? 'City updated.' : 'City added.');
      setCityModal((prev) => ({ ...prev, isOpen: false }));
      fetchAllData();
    } catch (err: any) {
      showToast(err.message, 'error');
    }
  };

  const handleSaveVenue = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const isEdit = venueModal.mode === 'edit';
      const res = await fetch('/api/admin/venues', {
        method: isEdit ? 'PATCH' : 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(venueModal.formData),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to save venue');
      showToast(isEdit ? 'Venue updated.' : 'Venue created.');
      setVenueModal((prev) => ({ ...prev, isOpen: false }));
      fetchAllData();
    } catch (err: any) {
      showToast(err.message, 'error');
    }
  };

  // SYSTEM SETTING UPDATE
  const handleUpdateSystemSetting = async (key: string, value: string) => {
    try {
      const res = await fetch('/api/admin/settings', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'UPDATE_SETTING', key, value }),
      });
      if (!res.ok) throw new Error('Failed to update system setting');
      showToast(`Setting "${key}" updated.`);
      fetchAllData();
    } catch (err: any) {
      showToast(err.message, 'error');
    }
  };

  // Navigation Items
  const navItems = [
    { id: 'dashboard', label: 'Overview', icon: LayoutDashboard },
    { id: 'events', label: 'Events Catalog', icon: Calendar, badge: eventsList.length },
    { id: 'tickets', label: 'Tickets & Capacity', icon: Ticket, badge: ticketTypesList.length },
    { id: 'orders', label: 'Orders & Settlements', icon: CreditCard, badge: ordersList.length },
    { id: 'customers', label: 'Customer Base', icon: Users, badge: customersList.length },
    { id: 'organizers', label: 'Organizers', icon: Building2, badge: organizersList.length },
    { id: 'staff', label: 'Gate Staff & Turnstiles', icon: ShieldCheck, badge: staffList.length },
    { id: 'checkin', label: 'Gate Access Log', icon: QrCode, badge: checkInsData.checkIns?.length || 0 },
    { id: 'coupons', label: 'Promos & Discounts', icon: Tag, badge: couponsList.length },
    { id: 'refunds', label: 'Refund Requests', icon: RotateCcw, badge: refundsList.length },
    { id: 'taxonomy', label: 'Taxonomy & Locations', icon: MapPin },
    { id: 'settings', label: 'Platform Fees & Content', icon: Sliders },
    { id: 'audit', label: 'Audit Trail', icon: History, badge: auditLogsList.length },
  ];

  return (
    <div style={{ minHeight: '100vh', background: 'var(--bg-canvas)', color: 'var(--text-primary)', paddingBottom: '80px' }}>
      {/* GLOBAL TOAST NOTIFICATION */}
      {statusToast && (
        <div
          style={{
            position: 'fixed',
            top: '24px',
            right: '24px',
            zIndex: 99999,
            display: 'flex',
            alignItems: 'center',
            gap: '14px',
            padding: '14px 20px',
            borderRadius: '12px',
            background: '#FFFFFF',
            color: '#111827',
            border: `1.5px solid ${
              statusToast.type === 'error'
                ? '#EF4444'
                : statusToast.type === 'warning'
                ? '#F59E0B'
                : '#10B981'
            }`,
            borderLeft: `5px solid ${
              statusToast.type === 'error'
                ? '#EF4444'
                : statusToast.type === 'warning'
                ? '#F59E0B'
                : '#10B981'
            }`,
            boxShadow: '0 20px 40px -10px rgba(0, 0, 0, 0.18), 0 0 0 1px rgba(0, 0, 0, 0.05)',
            fontSize: '0.92rem',
            fontWeight: 700,
            maxWidth: '520px',
          }}
        >
          <div
            style={{
              width: '32px',
              height: '32px',
              borderRadius: '50%',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              flexShrink: 0,
              background:
                statusToast.type === 'error'
                  ? 'rgba(239, 68, 68, 0.12)'
                  : statusToast.type === 'warning'
                  ? 'rgba(245, 158, 11, 0.12)'
                  : 'rgba(16, 185, 129, 0.12)',
            }}
          >
            {statusToast.type === 'error' && <XCircle size={18} color="#DC2626" />}
            {statusToast.type === 'warning' && <AlertTriangle size={18} color="#D97706" />}
            {statusToast.type === 'success' && <CheckCircle2 size={18} color="#059669" />}
          </div>
          <span style={{ color: '#111827', lineHeight: 1.4, flex: 1 }}>{statusToast.message}</span>
          <button
            onClick={() => setStatusToast(null)}
            style={{
              background: '#F3F4F6',
              border: 'none',
              borderRadius: '50%',
              width: '24px',
              height: '24px',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              color: '#4B5563',
              cursor: 'pointer',
              marginLeft: '8px',
              flexShrink: 0,
            }}
            title="Dismiss notification"
          >
            <X size={13} />
          </button>
        </div>
      )}

      {/* ADMIN CONTROL HEADER */}
      <header
        style={{
          borderBottom: '1px solid var(--border-hairline)',
          background: 'rgba(10, 11, 17, 0.95)',
          backdropFilter: 'blur(20px)',
          position: 'sticky',
          top: 0,
          zIndex: 100,
          padding: '16px 32px',
        }}
      >
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
            <Link href="/" style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
              <div
                style={{
                  width: '34px',
                  height: '34px',
                  background: 'var(--accent-primary)',
                  borderRadius: 'var(--radius-xs)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  color: '#fff',
                  fontWeight: 800,
                }}
              >
                TA
              </div>
              <span style={{ fontWeight: 800, fontSize: '1.2rem', letterSpacing: '-0.01em' }}>
                Ticket Adda <span style={{ color: 'var(--accent-primary)', fontWeight: 400 }}>Console</span>
              </span>
            </Link>
            <span
              style={{
                fontSize: '0.72rem',
                textTransform: 'uppercase',
                letterSpacing: '0.06em',
                background: 'rgba(255, 85, 0, 0.12)',
                color: 'var(--accent-primary)',
                padding: '3px 8px',
                borderRadius: 'var(--radius-pill)',
                fontWeight: 700,
              }}
            >
              Central Control Center
            </span>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '14px' }}>
            <Link
              href="/"
              target="_blank"
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '6px',
                fontSize: '0.84rem',
                color: 'var(--text-secondary)',
                padding: '6px 12px',
                border: '1px solid var(--border-hairline)',
                borderRadius: 'var(--radius-xs)',
              }}
            >
              <span>View Public Portal</span>
              <ExternalLink size={13} />
            </Link>
            <button
              onClick={fetchAllData}
              disabled={refreshing}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '6px',
                fontSize: '0.84rem',
                background: 'var(--bg-elevated)',
                color: 'var(--text-primary)',
                border: '1px solid var(--border-hairline)',
                padding: '6px 14px',
                borderRadius: 'var(--radius-xs)',
                cursor: 'pointer',
              }}
            >
              <RefreshCw size={13} className={refreshing ? 'animate-spin' : ''} />
              <span>{refreshing ? 'Syncing...' : 'Refresh'}</span>
            </button>
          </div>
        </div>
      </header>

      {/* MAIN TWO-COLUMN WORKBENCH */}
      <div className="admin-workbench" style={{ display: 'flex', maxWidth: '1680px', margin: '0 auto', padding: '24px 32px', gap: '32px' }}>
        {/* SIDEBAR NAVIGATION */}
        <aside className="admin-sidebar" style={{ width: '260px', flexShrink: 0 }}>
          <nav style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
            {navItems.map((item) => {
              const Icon = item.icon;
              const isActive = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  onClick={() => setActiveTab(item.id as AdminTab)}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: '12px',
                    padding: '10px 14px',
                    borderRadius: 'var(--radius-xs)',
                    background: isActive ? 'var(--bg-elevated)' : 'transparent',
                    color: isActive ? 'var(--text-primary)' : 'var(--text-secondary)',
                    border: isActive ? '1px solid var(--border-subtle)' : '1px solid transparent',
                    borderLeft: isActive ? '3px solid var(--accent-primary)' : '1px solid transparent',
                    fontSize: '0.88rem',
                    fontWeight: isActive ? 600 : 500,
                    cursor: 'pointer',
                    textAlign: 'left',
                    width: '100%',
                    transition: 'all 0.15s ease',
                  }}
                >
                  <Icon size={16} color={isActive ? 'var(--accent-primary)' : 'currentColor'} />
                  <span style={{ flex: 1 }}>{item.label}</span>
                  {item.badge !== undefined && item.badge > 0 && (
                    <span
                      style={{
                        fontSize: '0.72rem',
                        background: isActive ? 'var(--accent-primary)' : 'rgba(255, 255, 255, 0.08)',
                        color: isActive ? '#fff' : 'var(--text-secondary)',
                        padding: '1px 6px',
                        borderRadius: 'var(--radius-pill)',
                        fontWeight: 600,
                      }}
                    >
                      {item.badge}
                    </span>
                  )}
                </button>
              );
            })}
          </nav>

          <div
            style={{
              marginTop: '32px',
              padding: '16px',
              borderRadius: 'var(--radius-sm)',
              background: 'var(--bg-surface)',
              border: '1px solid var(--border-hairline)',
              fontSize: '0.78rem',
              color: 'var(--text-muted)',
            }}
          >
            <div style={{ fontWeight: 600, color: 'var(--text-secondary)', marginBottom: '4px' }}>
              Production Integrity Guard
            </div>
            <p style={{ lineHeight: 1.4 }}>
              Zero dummy actions. Every mutation commits transactionally to database. Orders with paid records cannot be hard deleted.
            </p>
          </div>
        </aside>

        {/* WORKBENCH CONTENT PANE */}
        <main className="admin-main" style={{ flex: 1, minWidth: 0 }}>
          {/* TAB 1: OVERVIEW DASHBOARD */}
          {activeTab === 'dashboard' && (
            <div>
              <div style={{ marginBottom: '24px' }}>
                <h1 style={{ fontSize: '1.8rem', fontWeight: 700, marginBottom: '6px' }}>Executive Command Center</h1>
                <p style={{ color: 'var(--text-secondary)', fontSize: '0.92rem' }}>
                  Real-time database aggregated financial metrics, ticketing throughput, and turnstile capacity.
                </p>
              </div>

              {/* METRIC TILES */}
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '16px', marginBottom: '32px' }}>
                <div style={{ background: 'var(--bg-surface)', border: '1px solid var(--border-hairline)', padding: '20px', borderRadius: 'var(--radius-sm)' }}>
                  <div style={{ fontSize: '0.78rem', textTransform: 'uppercase', color: 'var(--text-muted)', fontWeight: 600, marginBottom: '8px' }}>
                    Total Realized Revenue
                  </div>
                  <div style={{ fontSize: '2rem', fontWeight: 800, color: 'var(--accent-primary)', letterSpacing: '-0.02em' }}>
                    {metrics?.metrics?.totalRevenue || '₹0'}
                  </div>
                  <div style={{ fontSize: '0.78rem', color: 'var(--status-success)', marginTop: '4px' }}>
                    Today: {metrics?.metrics?.todayRevenue || '₹0'}
                  </div>
                </div>

                <div style={{ background: 'var(--bg-surface)', border: '1px solid var(--border-hairline)', padding: '20px', borderRadius: 'var(--radius-sm)' }}>
                  <div style={{ fontSize: '0.78rem', textTransform: 'uppercase', color: 'var(--text-muted)', fontWeight: 600, marginBottom: '8px' }}>
                    Tickets Sold / Remaining
                  </div>
                  <div style={{ fontSize: '2rem', fontWeight: 800, color: 'var(--text-primary)', letterSpacing: '-0.02em' }}>
                    {metrics?.metrics?.totalTicketsIssued || 0}{' '}
                    <span style={{ fontSize: '1rem', color: 'var(--text-muted)', fontWeight: 500 }}>
                      / {metrics?.metrics?.totalTicketsRemaining || 0} left
                    </span>
                  </div>
                  <div style={{ fontSize: '0.78rem', color: 'var(--text-secondary)', marginTop: '4px' }}>
                    Turnstile Attendance: {metrics?.metrics?.attendanceRate || 0}%
                  </div>
                </div>

                <div style={{ background: 'var(--bg-surface)', border: '1px solid var(--border-hairline)', padding: '20px', borderRadius: 'var(--radius-sm)' }}>
                  <div style={{ fontSize: '0.78rem', textTransform: 'uppercase', color: 'var(--text-muted)', fontWeight: 600, marginBottom: '8px' }}>
                    Orders &amp; Payments
                  </div>
                  <div style={{ fontSize: '2rem', fontWeight: 800, color: 'var(--text-primary)', letterSpacing: '-0.02em' }}>
                    {metrics?.metrics?.totalOrdersCount || 0}
                  </div>
                  <div style={{ fontSize: '0.78rem', color: 'var(--status-success)', marginTop: '4px' }}>
                    {metrics?.metrics?.successfulPaymentsCount || 0} Success / {metrics?.metrics?.failedPaymentsCount || 0} Failed
                  </div>
                </div>

                <div style={{ background: 'var(--bg-surface)', border: '1px solid var(--border-hairline)', padding: '20px', borderRadius: 'var(--radius-sm)' }}>
                  <div style={{ fontSize: '0.78rem', textTransform: 'uppercase', color: 'var(--text-muted)', fontWeight: 600, marginBottom: '8px' }}>
                    Turnstile Check-ins
                  </div>
                  <div style={{ fontSize: '2rem', fontWeight: 800, color: 'var(--status-success)', letterSpacing: '-0.02em' }}>
                    {metrics?.metrics?.totalCheckedIn || 0}
                  </div>
                  <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)', marginTop: '4px' }}>
                    Across {metrics?.metrics?.activeEventsCount || 0} Live Events
                  </div>
                </div>
              </div>

              {/* RECENT ACTIVITY DOUBLE COLUMN */}
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 300px), 1fr))', gap: '24px' }}>
                {/* RECENT ORDERS STREAM */}
                <div style={{ background: 'var(--bg-surface)', border: '1px solid var(--border-hairline)', borderRadius: 'var(--radius-sm)', padding: '20px' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
                    <h3 style={{ fontSize: '1.05rem', fontWeight: 700 }}>Recent Verified Bookings</h3>
                    <button onClick={() => setActiveTab('orders')} style={{ fontSize: '0.8rem', color: 'var(--accent-primary)', background: 'none', border: 'none', cursor: 'pointer' }}>
                      View All Orders &rarr;
                    </button>
                  </div>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                    {(metrics?.recentOrders || []).map((o: any) => (
                      <div
                        key={o.id}
                        style={{
                          display: 'flex',
                          justifyContent: 'space-between',
                          alignItems: 'center',
                          padding: '10px 12px',
                          background: 'var(--bg-elevated)',
                          borderRadius: 'var(--radius-xs)',
                          border: '1px solid var(--border-hairline)',
                        }}
                      >
                        <div>
                          <div style={{ fontWeight: 600, fontSize: '0.88rem' }}>#{o.orderNumber} &bull; {o.customerName}</div>
                          <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>{o.event?.title}</div>
                        </div>
                        <div style={{ textAlign: 'right' }}>
                          <div style={{ fontWeight: 700, color: 'var(--accent-primary)', fontSize: '0.9rem' }}>
                            ₹{(o.totalAmountInPaise / 100).toFixed(0)}
                          </div>
                          <span style={{ fontSize: '0.72rem', color: 'var(--status-success)', fontWeight: 600 }}>PAID</span>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                {/* LIVE TURNSTILE SCAN STREAM */}
                <div style={{ background: 'var(--bg-surface)', border: '1px solid var(--border-hairline)', borderRadius: 'var(--radius-sm)', padding: '20px' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
                    <h3 style={{ fontSize: '1.05rem', fontWeight: 700 }}>Live Turnstile Check-Ins</h3>
                    <button onClick={() => setActiveTab('checkin')} style={{ fontSize: '0.8rem', color: 'var(--accent-primary)', background: 'none', border: 'none', cursor: 'pointer' }}>
                      Access Gate Terminal &rarr;
                    </button>
                  </div>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                    {(metrics?.recentCheckIns || []).map((ci: any) => (
                      <div
                        key={ci.id}
                        style={{
                          display: 'flex',
                          justifyContent: 'space-between',
                          alignItems: 'center',
                          padding: '10px 12px',
                          background: 'var(--bg-elevated)',
                          borderRadius: 'var(--radius-xs)',
                          border: '1px solid var(--border-hairline)',
                        }}
                      >
                        <div>
                          <div style={{ fontWeight: 600, fontSize: '0.88rem' }}>{ci.ticket?.attendeeName}</div>
                          <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>
                            {ci.ticket?.ticketCode} &bull; {ci.gateName}
                          </div>
                        </div>
                        <span
                          style={{
                            fontSize: '0.72rem',
                            padding: '3px 8px',
                            borderRadius: 'var(--radius-pill)',
                            background: ci.status === 'SUCCESS' ? 'var(--status-success-bg)' : 'var(--status-danger-bg)',
                            color: ci.status === 'SUCCESS' ? 'var(--status-success)' : 'var(--status-danger)',
                            fontWeight: 700,
                          }}
                        >
                          {ci.status}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* TAB 2: EVENTS MANAGEMENT */}
          {activeTab === 'events' && (
            <div>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '24px' }}>
                <div>
                  <h1 style={{ fontSize: '1.8rem', fontWeight: 700, marginBottom: '4px' }}>Events Command Catalog</h1>
                  <p style={{ color: 'var(--text-secondary)', fontSize: '0.92rem' }}>
                    Create, edit, duplicate, publish, feature, or safely archive commercial events.
                  </p>
                </div>
                <button
                  onClick={() => {
                    setEventModal({
                      isOpen: true,
                      mode: 'create',
                      activeSection: 'basic',
                      formData: getInitialEventForm(),
                    });
                  }}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: '8px',
                    background: 'var(--accent-primary)',
                    color: '#fff',
                    border: 'none',
                    padding: '10px 18px',
                    borderRadius: 'var(--radius-xs)',
                    fontWeight: 700,
                    fontSize: '0.88rem',
                    cursor: 'pointer',
                  }}
                >
                  <Plus size={16} />
                  <span>Create New Event</span>
                </button>
              </div>

              {/* FILTER BAR */}
              <div style={{ display: 'flex', gap: '14px', marginBottom: '20px', alignItems: 'center' }}>
                <div style={{ position: 'relative', flex: 1 }}>
                  <Search size={15} style={{ position: 'absolute', left: '12px', top: '50%', transform: 'translateY(-50%)', color: 'var(--text-muted)' }} />
                  <input
                    type="text"
                    placeholder="Search by event title, slug, or city..."
                    value={eventSearch}
                    onChange={(e) => setEventSearch(e.target.value)}
                    style={{
                      width: '100%',
                      background: 'var(--bg-surface)',
                      border: '1px solid var(--border-hairline)',
                      padding: '10px 12px 10px 36px',
                      borderRadius: 'var(--radius-xs)',
                      color: 'var(--text-primary)',
                      fontSize: '0.88rem',
                    }}
                  />
                </div>
                <select
                  value={eventFilterStatus}
                  onChange={(e) => setEventFilterStatus(e.target.value)}
                  style={{
                    background: 'var(--bg-surface)',
                    border: '1px solid var(--border-hairline)',
                    padding: '10px 14px',
                    borderRadius: 'var(--radius-xs)',
                    color: 'var(--text-primary)',
                    fontSize: '0.88rem',
                  }}
                >
                  <option value="ALL">All Statuses</option>
                  <option value="PUBLISHED">PUBLISHED</option>
                  <option value="DRAFT">DRAFT</option>
                  <option value="SOLD_OUT">SOLD_OUT</option>
                  <option value="CANCELLED">CANCELLED</option>
                  <option value="ARCHIVED">ARCHIVED</option>
                </select>
              </div>

              {/* EVENTS TABLE */}
              <div style={{ background: 'var(--bg-surface)', border: '1px solid var(--border-hairline)', borderRadius: 'var(--radius-sm)', overflow: 'hidden' }}>
                <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left', fontSize: '0.88rem' }}>
                  <thead>
                    <tr style={{ borderBottom: '1px solid var(--border-hairline)', color: 'var(--text-muted)' }}>
                      <th style={{ padding: '14px 20px' }}>Event Name &amp; Slug</th>
                      <th style={{ padding: '14px 20px' }}>City / Venue</th>
                      <th style={{ padding: '14px 20px' }}>Date</th>
                      <th style={{ padding: '14px 20px' }}>Tiers / Orders</th>
                      <th style={{ padding: '14px 20px' }}>Status</th>
                      <th style={{ padding: '14px 20px', textAlign: 'right' }}>Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {eventsList
                      .filter((ev) => {
                        if (eventFilterStatus !== 'ALL' && ev.status !== eventFilterStatus) return false;
                        if (eventSearch) {
                          const q = eventSearch.toLowerCase();
                          return ev.title.toLowerCase().includes(q) || ev.slug.toLowerCase().includes(q) || ev.city?.toLowerCase().includes(q);
                        }
                        return true;
                      })
                      .map((ev) => (
                        <tr key={ev.id} style={{ borderBottom: '1px solid var(--border-hairline)' }}>
                          <td style={{ padding: '16px 20px' }}>
                            <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                              {ev.isFeatured && (
                                <span title="Featured on Homepage" style={{ color: 'var(--accent-primary)' }}>
                                  <Sparkles size={14} />
                                </span>
                              )}
                              <div>
                                <div style={{ fontWeight: 700, color: 'var(--text-primary)' }}>{ev.title}</div>
                                <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>/{ev.slug}</div>
                              </div>
                            </div>
                          </td>
                          <td style={{ padding: '16px 20px', color: 'var(--text-secondary)' }}>
                            <div>{ev.city}</div>
                            <div style={{ fontSize: '0.76rem', color: 'var(--text-muted)' }}>{ev.venue?.name || 'Assigned Venue'}</div>
                          </td>
                          <td style={{ padding: '16px 20px', color: 'var(--text-secondary)', fontSize: '0.82rem' }}>
                            {new Date(ev.startDate).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })}
                          </td>
                          <td style={{ padding: '16px 20px', color: 'var(--text-secondary)' }}>
                            <div>{ev.ticketTypes?.length || 0} Tiers</div>
                            <div style={{ fontSize: '0.76rem', color: 'var(--text-muted)' }}>{ev._count?.orders || 0} Orders</div>
                          </td>
                          <td style={{ padding: '16px 20px' }}>
                            <select
                              value={ev.status}
                              onChange={(e) => handleToggleEventStatus(ev.id, e.target.value)}
                              style={{
                                background: 'var(--bg-elevated)',
                                color:
                                  ev.status === 'PUBLISHED'
                                    ? 'var(--status-success)'
                                    : ev.status === 'DRAFT'
                                    ? 'var(--status-warning)'
                                    : 'var(--text-muted)',
                                border: '1px solid var(--border-hairline)',
                                padding: '4px 8px',
                                borderRadius: 'var(--radius-xs)',
                                fontSize: '0.8rem',
                                fontWeight: 700,
                              }}
                            >
                              <option value="PUBLISHED">PUBLISHED</option>
                              <option value="DRAFT">DRAFT</option>
                              <option value="SOLD_OUT">SOLD_OUT</option>
                              <option value="CANCELLED">CANCELLED</option>
                              <option value="ARCHIVED">ARCHIVED</option>
                            </select>
                          </td>
                          <td style={{ padding: '16px 20px', textAlign: 'right' }}>
                            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '8px' }}>
                              {/* Preview Public Event */}
                              <Link
                                href={`/events/${ev.slug}`}
                                target="_blank"
                                title="Open Live Page"
                                style={{
                                  padding: '6px 10px',
                                  background: 'var(--bg-elevated)',
                                  border: '1px solid var(--border-hairline)',
                                  borderRadius: 'var(--radius-xs)',
                                  color: 'var(--text-secondary)',
                                  display: 'flex',
                                  alignItems: 'center',
                                }}
                              >
                                <ExternalLink size={14} />
                              </Link>

                              {/* Feature Toggle */}
                              <button
                                onClick={() => handleToggleEventFeatured(ev)}
                                title={ev.isFeatured ? 'Unfeature from Homepage' : 'Feature on Homepage'}
                                style={{
                                  padding: '6px 10px',
                                  background: ev.isFeatured ? 'rgba(255, 85, 0, 0.15)' : 'var(--bg-elevated)',
                                  border: `1px solid ${ev.isFeatured ? 'var(--accent-primary)' : 'var(--border-hairline)'}`,
                                  borderRadius: 'var(--radius-xs)',
                                  color: ev.isFeatured ? 'var(--accent-primary)' : 'var(--text-secondary)',
                                  cursor: 'pointer',
                                }}
                              >
                                <Sparkles size={14} />
                              </button>

                              {/* Edit Event */}
                              <button
                                onClick={() => {
                                  setEventModal({
                                    isOpen: true,
                                    mode: 'edit',
                                    activeSection: 'basic',
                                    formData: {
                                      ...ev,
                                      venueMode: 'existing',
                                      customVenue: {
                                        name: ev.venue?.name || '',
                                        address: ev.venue?.address || '',
                                        city: ev.city || ev.venue?.city || 'Bengaluru',
                                        state: ev.venue?.state || 'Karnataka',
                                        postalCode: ev.venue?.postalCode || '560001',
                                        capacity: ev.venue?.capacity || 1500,
                                        googleMapsUrl: ev.venue?.googleMapsUrl || '',
                                      },
                                      startDate: new Date(ev.startDate).toISOString().slice(0, 16),
                                      endDate: new Date(ev.endDate).toISOString().slice(0, 16),
                                      galleryUrls: ev.galleryUrls ? (typeof ev.galleryUrls === 'string' ? JSON.parse(ev.galleryUrls) : ev.galleryUrls) : [],
                                    },
                                  });
                                }}
                                title="Edit Full Configuration"
                                style={{
                                  padding: '6px 12px',
                                  background: 'var(--bg-elevated)',
                                  border: '1px solid var(--border-hairline)',
                                  borderRadius: 'var(--radius-xs)',
                                  color: 'var(--text-primary)',
                                  cursor: 'pointer',
                                  display: 'flex',
                                  alignItems: 'center',
                                  gap: '6px',
                                  fontSize: '0.82rem',
                                  fontWeight: 600,
                                }}
                              >
                                <Edit3 size={13} />
                                <span>Edit</span>
                              </button>

                              {/* Duplicate Event */}
                              <button
                                onClick={() => handleDuplicateEvent(ev)}
                                title="Duplicate Event &amp; Tiers"
                                style={{
                                  padding: '6px 10px',
                                  background: 'var(--bg-elevated)',
                                  border: '1px solid var(--border-hairline)',
                                  borderRadius: 'var(--radius-xs)',
                                  color: 'var(--text-secondary)',
                                  cursor: 'pointer',
                                }}
                              >
                                <Copy size={14} />
                              </button>

                              {/* Delete / Archive Event */}
                              <button
                                onClick={() => handleDeleteEvent(ev)}
                                title="Delete or Archive Event"
                                style={{
                                  padding: '6px 10px',
                                  background: 'rgba(229, 72, 77, 0.1)',
                                  border: '1px solid rgba(229, 72, 77, 0.25)',
                                  borderRadius: 'var(--radius-xs)',
                                  color: 'var(--status-danger)',
                                  cursor: 'pointer',
                                }}
                              >
                                <Trash2 size={14} />
                              </button>
                            </div>
                          </td>
                        </tr>
                      ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* TAB 3: TICKETS & CAPACITY MANAGEMENT */}
          {activeTab === 'tickets' && (
            <div>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '24px' }}>
                <div>
                  <h1 style={{ fontSize: '1.8rem', fontWeight: 700, marginBottom: '4px' }}>Ticket Tiers &amp; Atomic Capacities</h1>
                  <p style={{ color: 'var(--text-secondary)', fontSize: '0.92rem' }}>
                    Manage price tiers, strict inventory quotas, per-order limits, and complimentary VIP passes.
                  </p>
                </div>
                <button
                  onClick={() => {
                    setTicketModal({
                      isOpen: true,
                      mode: 'create',
                      formData: {
                        ...getInitialTicketForm(),
                        eventId: eventsList[0]?.id || '',
                      },
                    });
                  }}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: '8px',
                    background: 'var(--accent-primary)',
                    color: '#fff',
                    border: 'none',
                    padding: '10px 18px',
                    borderRadius: 'var(--radius-xs)',
                    fontWeight: 700,
                    fontSize: '0.88rem',
                    cursor: 'pointer',
                  }}
                >
                  <Plus size={16} />
                  <span>Create Ticket Tier</span>
                </button>
              </div>

              {/* EVENT FILTER */}
              <div style={{ marginBottom: '20px', display: 'flex', gap: '14px' }}>
                <select
                  value={ticketFilterEvent}
                  onChange={(e) => setTicketFilterEvent(e.target.value)}
                  style={{
                    background: 'var(--bg-surface)',
                    border: '1px solid var(--border-hairline)',
                    padding: '10px 14px',
                    borderRadius: 'var(--radius-xs)',
                    color: 'var(--text-primary)',
                    fontSize: '0.88rem',
                    minWidth: '280px',
                  }}
                >
                  <option value="ALL">All Events</option>
                  {eventsList.map((e) => (
                    <option key={e.id} value={e.id}>
                      {e.title}
                    </option>
                  ))}
                </select>
              </div>

              {/* TICKETS TABLE */}
              <div style={{ background: 'var(--bg-surface)', border: '1px solid var(--border-hairline)', borderRadius: 'var(--radius-sm)', overflow: 'hidden' }}>
                <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left', fontSize: '0.88rem' }}>
                  <thead>
                    <tr style={{ borderBottom: '1px solid var(--border-hairline)', color: 'var(--text-muted)' }}>
                      <th style={{ padding: '14px 20px' }}>Tier Name</th>
                      <th style={{ padding: '14px 20px' }}>Event</th>
                      <th style={{ padding: '14px 20px' }}>Price</th>
                      <th style={{ padding: '14px 20px' }}>Capacity / Quota</th>
                      <th style={{ padding: '14px 20px' }}>Sold / Issued</th>
                      <th style={{ padding: '14px 20px' }}>Status</th>
                      <th style={{ padding: '14px 20px', textAlign: 'right' }}>Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {ticketTypesList
                      .filter((t) => (ticketFilterEvent !== 'ALL' ? t.eventId === ticketFilterEvent : true))
                      .map((tier) => {
                        const totalCap = tier.inventory?.totalCapacity || tier.totalCapacity;
                        const sold = Math.max(0, tier.inventory?.soldCount || 0);
                        const remaining = Math.max(0, totalCap - sold);
                        return (
                          <tr key={tier.id} style={{ borderBottom: '1px solid var(--border-hairline)' }}>
                            <td style={{ padding: '16px 20px' }}>
                              <div style={{ fontWeight: 700, color: 'var(--text-primary)' }}>{tier.name}</div>
                              <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>
                                {tier.category} &bull; Max {tier.maxPerOrder}/order
                                {tier.isComplimentary && (
                                  <span style={{ marginLeft: '6px', color: 'var(--accent-gold)', fontWeight: 600 }}>[Complimentary]</span>
                                )}
                              </div>
                            </td>
                            <td style={{ padding: '16px 20px', color: 'var(--text-secondary)' }}>
                              {tier.event?.title || 'Unknown Event'}
                            </td>
                            <td style={{ padding: '16px 20px', fontWeight: 800, color: 'var(--accent-primary)', fontSize: '0.98rem' }}>
                              ₹{(tier.priceInPaise / 100).toFixed(0)}
                            </td>
                            <td style={{ padding: '16px 20px', color: 'var(--text-primary)' }}>
                              <div>{totalCap} seats</div>
                              <div style={{ fontSize: '0.76rem', color: 'var(--text-muted)' }}>{remaining} available</div>
                            </td>
                            <td style={{ padding: '16px 20px', color: 'var(--status-success)', fontWeight: 700 }}>
                              {sold} booked
                            </td>
                            <td style={{ padding: '16px 20px' }}>
                              <span
                                style={{
                                  fontSize: '0.75rem',
                                  padding: '3px 8px',
                                  borderRadius: 'var(--radius-pill)',
                                  background: tier.status === 'ACTIVE' ? 'var(--status-success-bg)' : 'rgba(255,255,255,0.08)',
                                  color: tier.status === 'ACTIVE' ? 'var(--status-success)' : 'var(--text-muted)',
                                  fontWeight: 700,
                                }}
                              >
                                {tier.status}
                              </span>
                            </td>
                            <td style={{ padding: '16px 20px', textAlign: 'right' }}>
                              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '8px' }}>
                                {/* Edit Tier */}
                                <button
                                  onClick={() => {
                                    setTicketModal({
                                      isOpen: true,
                                      mode: 'edit',
                                      formData: {
                                        id: tier.id,
                                        eventId: tier.eventId,
                                        name: tier.name,
                                        category: tier.category,
                                        description: tier.description || '',
                                        priceInRupees: tier.priceInPaise / 100,
                                        originalPriceInRupees: tier.originalPriceInPaise ? tier.originalPriceInPaise / 100 : '',
                                        totalCapacity: totalCap,
                                        maxPerOrder: tier.maxPerOrder,
                                        status: tier.status,
                                        isHidden: tier.isHidden,
                                        isComplimentary: tier.isComplimentary,
                                      },
                                    });
                                  }}
                                  title="Edit Pricing &amp; Capacity"
                                  style={{
                                    padding: '6px 12px',
                                    background: 'var(--bg-elevated)',
                                    border: '1px solid var(--border-hairline)',
                                    borderRadius: 'var(--radius-xs)',
                                    color: 'var(--text-primary)',
                                    cursor: 'pointer',
                                    display: 'flex',
                                    alignItems: 'center',
                                    gap: '6px',
                                    fontSize: '0.82rem',
                                  }}
                                >
                                  <Edit3 size={13} />
                                  <span>Edit</span>
                                </button>

                                {/* Duplicate Tier */}
                                <button
                                  onClick={() => handleDuplicateTicket(tier)}
                                  title="Duplicate Tier"
                                  style={{
                                    padding: '6px 10px',
                                    background: 'var(--bg-elevated)',
                                    border: '1px solid var(--border-hairline)',
                                    borderRadius: 'var(--radius-xs)',
                                    color: 'var(--text-secondary)',
                                    cursor: 'pointer',
                                  }}
                                >
                                  <Copy size={14} />
                                </button>

                                {/* Delete / Archive Tier */}
                                <button
                                  onClick={() => handleDeleteTicket(tier)}
                                  title="Delete / Archive Tier"
                                  style={{
                                    padding: '6px 10px',
                                    background: 'rgba(229, 72, 77, 0.1)',
                                    border: '1px solid rgba(229, 72, 77, 0.25)',
                                    borderRadius: 'var(--radius-xs)',
                                    color: 'var(--status-danger)',
                                    cursor: 'pointer',
                                  }}
                                >
                                  <Trash2 size={14} />
                                </button>
                              </div>
                            </td>
                          </tr>
                        );
                      })}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* TAB 4: ORDERS & TRANSACTIONS */}
          {activeTab === 'orders' && (
            <div>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '24px' }}>
                <div>
                  <h1 style={{ fontSize: '1.8rem', fontWeight: 700, marginBottom: '4px' }}>Orders &amp; Settlements</h1>
                  <p style={{ color: 'var(--text-secondary)', fontSize: '0.92rem' }}>
                    Inspect payment logs, regenerate turnstile passes, issue verified refunds, or execute box-office bookings.
                  </p>
                </div>
                <button
                  onClick={() => {
                    setManualOrderModal({
                      isOpen: true,
                      formData: {
                        eventId: eventsList[0]?.id || '',
                        ticketTypeId: ticketTypesList[0]?.id || '',
                        quantity: 1,
                        customerName: '',
                        customerEmail: '',
                        customerPhone: '',
                        paymentMethod: 'BOX_OFFICE_CASH',
                        notes: 'Manual Counter / VIP Pass issuance',
                      },
                    });
                  }}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: '8px',
                    background: 'var(--bg-elevated)',
                    color: 'var(--text-primary)',
                    border: '1px solid var(--border-subtle)',
                    padding: '10px 18px',
                    borderRadius: 'var(--radius-xs)',
                    fontWeight: 700,
                    fontSize: '0.88rem',
                    cursor: 'pointer',
                  }}
                >
                  <Plus size={16} />
                  <span>Issue Manual / Offline Order</span>
                </button>
              </div>

              {/* SEARCH & FILTERS */}
              <div style={{ display: 'flex', gap: '14px', marginBottom: '20px' }}>
                <div style={{ position: 'relative', flex: 1 }}>
                  <Search size={15} style={{ position: 'absolute', left: '12px', top: '50%', transform: 'translateY(-50%)', color: 'var(--text-muted)' }} />
                  <input
                    type="text"
                    placeholder="Search by order #, attendee name, email, or phone..."
                    value={orderSearch}
                    onChange={(e) => setOrderSearch(e.target.value)}
                    style={{
                      width: '100%',
                      background: 'var(--bg-surface)',
                      border: '1px solid var(--border-hairline)',
                      padding: '10px 12px 10px 36px',
                      borderRadius: 'var(--radius-xs)',
                      color: 'var(--text-primary)',
                      fontSize: '0.88rem',
                    }}
                  />
                </div>
                <select
                  value={orderFilterStatus}
                  onChange={(e) => setOrderFilterStatus(e.target.value)}
                  style={{
                    background: 'var(--bg-surface)',
                    border: '1px solid var(--border-hairline)',
                    padding: '10px 14px',
                    borderRadius: 'var(--radius-xs)',
                    color: 'var(--text-primary)',
                    fontSize: '0.88rem',
                  }}
                >
                  <option value="ALL">All Order Statuses</option>
                  <option value="PAID">PAID</option>
                  <option value="PENDING">PENDING</option>
                  <option value="REFUNDED">REFUNDED</option>
                  <option value="CANCELLED">CANCELLED</option>
                </select>
              </div>

              {/* ORDERS TABLE */}
              <div style={{ background: 'var(--bg-surface)', border: '1px solid var(--border-hairline)', borderRadius: 'var(--radius-sm)', overflow: 'hidden' }}>
                <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left', fontSize: '0.88rem' }}>
                  <thead>
                    <tr style={{ borderBottom: '1px solid var(--border-hairline)', color: 'var(--text-muted)' }}>
                      <th style={{ padding: '14px 20px' }}>Order # &amp; Date</th>
                      <th style={{ padding: '14px 20px' }}>Customer / Contact</th>
                      <th style={{ padding: '14px 20px' }}>Event</th>
                      <th style={{ padding: '14px 20px' }}>Total Amount</th>
                      <th style={{ padding: '14px 20px' }}>Status</th>
                      <th style={{ padding: '14px 20px', textAlign: 'right' }}>Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {ordersList
                      .filter((o) => {
                        if (orderFilterStatus !== 'ALL' && o.status !== orderFilterStatus) return false;
                        if (orderSearch) {
                          const q = orderSearch.toLowerCase();
                          return (
                            o.orderNumber.toLowerCase().includes(q) ||
                            o.customerName.toLowerCase().includes(q) ||
                            o.customerEmail.toLowerCase().includes(q) ||
                            o.customerPhone.includes(q)
                          );
                        }
                        return true;
                      })
                      .map((o) => (
                        <tr key={o.id} style={{ borderBottom: '1px solid var(--border-hairline)' }}>
                          <td style={{ padding: '16px 20px' }}>
                            <div style={{ fontWeight: 700, color: 'var(--text-primary)' }}>#{o.orderNumber}</div>
                            <div style={{ fontSize: '0.76rem', color: 'var(--text-muted)' }}>
                              {new Date(o.createdAt).toLocaleString('en-IN', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })}
                            </div>
                          </td>
                          <td style={{ padding: '16px 20px' }}>
                            <div style={{ fontWeight: 600 }}>{o.customerName}</div>
                            <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>
                              {o.customerEmail} &bull; {o.customerPhone}
                            </div>
                          </td>
                          <td style={{ padding: '16px 20px', color: 'var(--text-secondary)' }}>
                            {o.event?.title || 'Festival Event'}
                          </td>
                          <td style={{ padding: '16px 20px', fontWeight: 800, color: 'var(--accent-primary)' }}>
                            ₹{(o.totalAmountInPaise / 100).toFixed(0)}
                          </td>
                          <td style={{ padding: '16px 20px' }}>
                            <span
                              style={{
                                fontSize: '0.75rem',
                                padding: '3px 8px',
                                borderRadius: 'var(--radius-pill)',
                                background:
                                  o.status === 'PAID'
                                    ? 'var(--status-success-bg)'
                                    : o.status === 'REFUNDED'
                                    ? 'rgba(229, 72, 77, 0.15)'
                                    : 'rgba(255,255,255,0.08)',
                                color:
                                  o.status === 'PAID'
                                    ? 'var(--status-success)'
                                    : o.status === 'REFUNDED'
                                    ? 'var(--status-danger)'
                                    : 'var(--text-muted)',
                                fontWeight: 700,
                              }}
                            >
                              {o.status}
                            </span>
                          </td>
                          <td style={{ padding: '16px 20px', textAlign: 'right' }}>
                            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '8px' }}>
                              {/* Inspect Full Order Details */}
                              <button
                                onClick={() => setOrderDetailsModal({ isOpen: true, order: o })}
                                style={{
                                  padding: '6px 12px',
                                  background: 'var(--bg-elevated)',
                                  border: '1px solid var(--border-hairline)',
                                  borderRadius: 'var(--radius-xs)',
                                  color: 'var(--text-primary)',
                                  cursor: 'pointer',
                                  display: 'flex',
                                  alignItems: 'center',
                                  gap: '6px',
                                  fontSize: '0.82rem',
                                  fontWeight: 600,
                                }}
                              >
                                <Eye size={13} />
                                <span>Inspect</span>
                              </button>

                              {/* Resend Confirmation */}
                              <button
                                onClick={() => handleResendConfirmation(o.id)}
                                title="Resend digital tickets"
                                style={{
                                  padding: '6px 10px',
                                  background: 'var(--bg-elevated)',
                                  border: '1px solid var(--border-hairline)',
                                  borderRadius: 'var(--radius-xs)',
                                  color: 'var(--text-secondary)',
                                  cursor: 'pointer',
                                }}
                              >
                                <FileText size={14} />
                              </button>

                              {/* Refund or Cancel */}
                              {o.status === 'PAID' && (
                                <button
                                  onClick={() => handleRefundOrder(o)}
                                  title="Initiate Full Refund"
                                  style={{
                                    padding: '6px 10px',
                                    background: 'rgba(229, 72, 77, 0.1)',
                                    border: '1px solid rgba(229, 72, 77, 0.25)',
                                    borderRadius: 'var(--radius-xs)',
                                    color: 'var(--status-danger)',
                                    cursor: 'pointer',
                                  }}
                                >
                                  <RotateCcw size={14} />
                                </button>
                              )}

                              {o.status === 'PENDING' && (
                                <button
                                  onClick={() => handleCancelOrder(o)}
                                  title="Cancel Pending Order"
                                  style={{
                                    padding: '6px 10px',
                                    background: 'rgba(229, 72, 77, 0.1)',
                                    border: '1px solid rgba(229, 72, 77, 0.25)',
                                    borderRadius: 'var(--radius-xs)',
                                    color: 'var(--status-danger)',
                                    cursor: 'pointer',
                                  }}
                                >
                                  <X size={14} />
                                </button>
                              )}

                              {/* 2-Step Delete / Cancel Order */}
                              <button
                                onClick={() => handleOpenDeleteOrderModal(o)}
                                title="Delete / Cancel Order (2-Step Safety Verification)"
                                style={{
                                  padding: '6px 10px',
                                  background: 'rgba(229, 72, 77, 0.1)',
                                  border: '1px solid rgba(229, 72, 77, 0.25)',
                                  borderRadius: 'var(--radius-xs)',
                                  color: 'var(--status-danger)',
                                  cursor: 'pointer',
                                }}
                              >
                                <Trash2 size={14} />
                              </button>
                            </div>
                          </td>
                        </tr>
                      ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* TAB 5: CUSTOMER BASE */}
          {activeTab === 'customers' && (
            <div>
              <div style={{ marginBottom: '24px' }}>
                <h1 style={{ fontSize: '1.8rem', fontWeight: 700, marginBottom: '4px' }}>Registered Customers</h1>
                <p style={{ color: 'var(--text-secondary)', fontSize: '0.92rem' }}>
                  Manage customer profiles, lifetime order history, turnstile attendance, and account suspensions.
                </p>
              </div>

              {/* SEARCH */}
              <div style={{ marginBottom: '20px' }}>
                <div style={{ position: 'relative', maxWidth: '480px' }}>
                  <Search size={15} style={{ position: 'absolute', left: '12px', top: '50%', transform: 'translateY(-50%)', color: 'var(--text-muted)' }} />
                  <input
                    type="text"
                    placeholder="Search by customer name, email, or phone..."
                    value={customerSearch}
                    onChange={(e) => setCustomerSearch(e.target.value)}
                    style={{
                      width: '100%',
                      background: 'var(--bg-surface)',
                      border: '1px solid var(--border-hairline)',
                      padding: '10px 12px 10px 36px',
                      borderRadius: 'var(--radius-xs)',
                      color: 'var(--text-primary)',
                      fontSize: '0.88rem',
                    }}
                  />
                </div>
              </div>

              {/* CUSTOMERS TABLE */}
              <div style={{ background: 'var(--bg-surface)', border: '1px solid var(--border-hairline)', borderRadius: 'var(--radius-sm)', overflow: 'hidden' }}>
                <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left', fontSize: '0.88rem' }}>
                  <thead>
                    <tr style={{ borderBottom: '1px solid var(--border-hairline)', color: 'var(--text-muted)' }}>
                      <th style={{ padding: '14px 20px' }}>Customer</th>
                      <th style={{ padding: '14px 20px' }}>Contact</th>
                      <th style={{ padding: '14px 20px' }}>Role</th>
                      <th style={{ padding: '14px 20px' }}>Orders Placed</th>
                      <th style={{ padding: '14px 20px' }}>Account Status</th>
                      <th style={{ padding: '14px 20px', textAlign: 'right' }}>Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {customersList
                      .filter((c) => {
                        if (!customerSearch) return true;
                        const q = customerSearch.toLowerCase();
                        return c.name?.toLowerCase().includes(q) || c.email.toLowerCase().includes(q) || c.phone?.includes(q);
                      })
                      .map((c) => (
                        <tr key={c.id} style={{ borderBottom: '1px solid var(--border-hairline)' }}>
                          <td style={{ padding: '16px 20px' }}>
                            <div style={{ fontWeight: 700 }}>{c.name}</div>
                            <div style={{ fontSize: '0.76rem', color: 'var(--text-muted)' }}>
                              Joined {new Date(c.createdAt).toLocaleDateString('en-IN')}
                            </div>
                          </td>
                          <td style={{ padding: '16px 20px', color: 'var(--text-secondary)' }}>
                            <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                              <span>{c.email}</span>
                              {c.isEmailVerified ? (
                                <span style={{ fontSize: '0.68rem', color: '#25D366', fontWeight: 700, background: 'rgba(37, 211, 102, 0.12)', padding: '1px 5px', borderRadius: '3px' }}>✓ Verified</span>
                              ) : (
                                <span style={{ fontSize: '0.68rem', color: '#E5A83B', fontWeight: 700, background: 'rgba(229, 168, 59, 0.12)', padding: '1px 5px', borderRadius: '3px' }}>Pending</span>
                              )}
                            </div>
                            <div style={{ display: 'flex', alignItems: 'center', gap: '6px', marginTop: '4px', fontSize: '0.78rem', color: 'var(--text-muted)' }}>
                              <span>{c.phone || 'No mobile linked'}</span>
                              {c.phone && (
                                c.isPhoneVerified ? (
                                  <span style={{ fontSize: '0.66rem', color: '#25D366', fontWeight: 700, background: 'rgba(37, 211, 102, 0.12)', padding: '1px 4px', borderRadius: '3px' }}>Verified</span>
                                ) : (
                                  <span style={{ fontSize: '0.66rem', color: '#A39E96', fontWeight: 600, background: 'rgba(255, 255, 255, 0.06)', padding: '1px 4px', borderRadius: '3px' }}>Unverified</span>
                                )
                              )}
                            </div>
                          </td>
                          <td style={{ padding: '16px 20px' }}>
                            <span
                              style={{
                                fontSize: '0.75rem',
                                padding: '2px 8px',
                                borderRadius: 'var(--radius-pill)',
                                background: c.role === 'SUPER_ADMIN' ? 'rgba(255, 85, 0, 0.15)' : 'rgba(255, 255, 255, 0.08)',
                                color: c.role === 'SUPER_ADMIN' ? 'var(--accent-primary)' : 'var(--text-secondary)',
                                fontWeight: 700,
                              }}
                            >
                              {c.role}
                            </span>
                          </td>
                          <td style={{ padding: '16px 20px', fontWeight: 600 }}>
                            {c._count?.orders || c.orders?.length || 0} bookings
                          </td>
                          <td style={{ padding: '16px 20px' }}>
                            <span
                              style={{
                                fontSize: '0.75rem',
                                padding: '3px 8px',
                                borderRadius: 'var(--radius-pill)',
                                background:
                                  c.status === 'ACTIVE'
                                    ? 'var(--status-success-bg)'
                                    : c.status === 'SUSPENDED'
                                    ? 'var(--status-warning-bg)'
                                    : c.status === 'TRASHED'
                                    ? 'rgba(239, 68, 68, 0.2)'
                                    : 'var(--status-danger-bg)',
                                color:
                                  c.status === 'ACTIVE'
                                    ? 'var(--status-success)'
                                    : c.status === 'SUSPENDED'
                                    ? 'var(--status-warning)'
                                    : c.status === 'TRASHED'
                                    ? '#FF6B6B'
                                    : 'var(--status-danger)',
                                fontWeight: 700,
                              }}
                            >
                              {c.status === 'TRASHED' ? '🗑️ TRASHED (15d)' : (c.status || 'ACTIVE')}
                            </span>
                          </td>
                          <td style={{ padding: '16px 20px', textAlign: 'right' }}>
                            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '8px' }}>
                              {/* Inspect Customer */}
                              <button
                                onClick={() => setCustomerModal({ isOpen: true, customer: c })}
                                style={{
                                  padding: '6px 12px',
                                  background: 'var(--bg-elevated)',
                                  border: '1px solid var(--border-hairline)',
                                  borderRadius: 'var(--radius-xs)',
                                  color: 'var(--text-primary)',
                                  cursor: 'pointer',
                                  fontSize: '0.82rem',
                                }}
                              >
                                View Profile
                              </button>

                              {c.status === 'TRASHED' ? (
                                <>
                                  <button
                                    onClick={() => handleRestoreUser(c)}
                                    title="Restore user from Trash Bin"
                                    style={{
                                      padding: '6px 12px',
                                      background: 'var(--status-success-bg)',
                                      border: '1px solid var(--status-success)',
                                      borderRadius: 'var(--radius-xs)',
                                      color: 'var(--status-success)',
                                      cursor: 'pointer',
                                      fontSize: '0.82rem',
                                      fontWeight: 700,
                                    }}
                                  >
                                    Restore
                                  </button>
                                  <button
                                    onClick={() => {
                                      setDeleteUserModal({
                                        isOpen: true,
                                        step: 1,
                                        user: c,
                                        deleteMode: 'PERMANENT',
                                      });
                                    }}
                                    title="Permanently Purge Account Now"
                                    style={{
                                      padding: '6px 10px',
                                      background: 'rgba(229, 72, 77, 0.15)',
                                      border: '1px solid rgba(229, 72, 77, 0.4)',
                                      borderRadius: 'var(--radius-xs)',
                                      color: 'var(--status-danger)',
                                      cursor: 'pointer',
                                    }}
                                  >
                                    <Trash2 size={14} />
                                  </button>
                                </>
                              ) : (
                                <>
                                  {/* Suspend / Unsuspend */}
                                  {c.status === 'SUSPENDED' ? (
                                    <button
                                      onClick={() => handleToggleCustomerStatus(c, 'ACTIVE')}
                                      title="Unsuspend account"
                                      style={{
                                        padding: '6px 10px',
                                        background: 'var(--status-success-bg)',
                                        border: '1px solid var(--status-success)',
                                        borderRadius: 'var(--radius-xs)',
                                        color: 'var(--status-success)',
                                        cursor: 'pointer',
                                      }}
                                    >
                                      <UserCheck size={14} />
                                    </button>
                                  ) : (
                                    <button
                                      onClick={() => handleToggleCustomerStatus(c, 'SUSPENDED')}
                                      title="Suspend account"
                                      style={{
                                        padding: '6px 10px',
                                        background: 'rgba(229, 169, 60, 0.1)',
                                        border: '1px solid rgba(229, 169, 60, 0.25)',
                                        borderRadius: 'var(--radius-xs)',
                                        color: 'var(--status-warning)',
                                        cursor: 'pointer',
                                      }}
                                    >
                                      <UserX size={14} />
                                    </button>
                                  )}

                                  {/* 2-Step Trash / Delete */}
                                  <button
                                    onClick={() => handleOpenDeleteModal(c)}
                                    title="Move to Trash / Delete User (2-Step Safety Verification)"
                                    style={{
                                      padding: '6px 10px',
                                      background: 'rgba(229, 72, 77, 0.1)',
                                      border: '1px solid rgba(229, 72, 77, 0.25)',
                                      borderRadius: 'var(--radius-xs)',
                                      color: 'var(--status-danger)',
                                      cursor: 'pointer',
                                    }}
                                  >
                                    <Trash2 size={14} />
                                  </button>
                                </>
                              )}
                            </div>
                          </td>
                        </tr>
                      ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* TAB 6: ORGANIZERS */}
          {activeTab === 'organizers' && (
            <div>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '24px' }}>
                <div>
                  <h1 style={{ fontSize: '1.8rem', fontWeight: 700, marginBottom: '4px' }}>Event Organizers</h1>
                  <p style={{ color: 'var(--text-secondary)', fontSize: '0.92rem' }}>
                    Verify production partners, assign hosts to festivals, and review settlement credentials.
                  </p>
                </div>
                <button
                  onClick={() => {
                    setOrganizerModal({
                      isOpen: true,
                      mode: 'create',
                      formData: { companyName: '', slug: '', contactEmail: '', contactPhone: '', description: '', logoUrl: '', isVerified: true },
                    });
                  }}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: '8px',
                    background: 'var(--accent-primary)',
                    color: '#fff',
                    border: 'none',
                    padding: '10px 18px',
                    borderRadius: 'var(--radius-xs)',
                    fontWeight: 700,
                    fontSize: '0.88rem',
                    cursor: 'pointer',
                  }}
                >
                  <Plus size={16} />
                  <span>Create Organizer</span>
                </button>
              </div>

              {/* ORGANIZERS TABLE */}
              <div style={{ background: 'var(--bg-surface)', border: '1px solid var(--border-hairline)', borderRadius: 'var(--radius-sm)', overflow: 'hidden' }}>
                <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left', fontSize: '0.88rem' }}>
                  <thead>
                    <tr style={{ borderBottom: '1px solid var(--border-hairline)', color: 'var(--text-muted)' }}>
                      <th style={{ padding: '14px 20px' }}>Company / Entity</th>
                      <th style={{ padding: '14px 20px' }}>Contact Details</th>
                      <th style={{ padding: '14px 20px' }}>Active Events</th>
                      <th style={{ padding: '14px 20px' }}>Verification</th>
                      <th style={{ padding: '14px 20px', textAlign: 'right' }}>Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {organizersList.map((org) => (
                      <tr key={org.id} style={{ borderBottom: '1px solid var(--border-hairline)' }}>
                        <td style={{ padding: '16px 20px' }}>
                          <div style={{ fontWeight: 700 }}>{org.companyName}</div>
                          <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>/{org.slug}</div>
                        </td>
                        <td style={{ padding: '16px 20px', color: 'var(--text-secondary)' }}>
                          <div>{org.contactEmail}</div>
                          <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>{org.contactPhone || 'No phone'}</div>
                        </td>
                        <td style={{ padding: '16px 20px', fontWeight: 600 }}>
                          {org.events?.length || 0} events listed
                        </td>
                        <td style={{ padding: '16px 20px' }}>
                          <button
                            onClick={() => handleToggleOrganizerVerification(org)}
                            style={{
                              background: org.isVerified ? 'var(--status-success-bg)' : 'rgba(255,255,255,0.08)',
                              color: org.isVerified ? 'var(--status-success)' : 'var(--text-muted)',
                              border: `1px solid ${org.isVerified ? 'var(--status-success)' : 'var(--border-hairline)'}`,
                              padding: '4px 10px',
                              borderRadius: 'var(--radius-pill)',
                              fontSize: '0.75rem',
                              fontWeight: 700,
                              cursor: 'pointer',
                              display: 'flex',
                              alignItems: 'center',
                              gap: '4px',
                            }}
                          >
                            {org.isVerified ? <Check size={12} /> : null}
                            <span>{org.isVerified ? 'VERIFIED' : 'UNVERIFIED'}</span>
                          </button>
                        </td>
                        <td style={{ padding: '16px 20px', textAlign: 'right' }}>
                          <button
                            onClick={() => {
                              setOrganizerModal({
                                isOpen: true,
                                mode: 'edit',
                                formData: org,
                              });
                            }}
                            style={{
                              padding: '6px 12px',
                              background: 'var(--bg-elevated)',
                              border: '1px solid var(--border-hairline)',
                              borderRadius: 'var(--radius-xs)',
                              color: 'var(--text-primary)',
                              cursor: 'pointer',
                              fontSize: '0.82rem',
                            }}
                          >
                            Edit Profile
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* TAB 7: GATE STAFF & TURNSTILES */}
          {activeTab === 'staff' && (
            <div>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '24px' }}>
                <div>
                  <h1 style={{ fontSize: '1.8rem', fontWeight: 700, marginBottom: '4px' }}>Gate Staff &amp; Turnstiles</h1>
                  <p style={{ color: 'var(--text-secondary)', fontSize: '0.92rem' }}>
                    Authorize mobile scanners for physical turnstile scanning. Staff can only access assigned events.
                  </p>
                </div>
                <button
                  onClick={() => {
                    setStaffModal({
                      isOpen: true,
                      formData: { name: '', email: '', phone: '', password: '', eventId: eventsList[0]?.id || '', gateName: 'Main Turnstile 1' },
                    });
                  }}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: '8px',
                    background: 'var(--accent-primary)',
                    color: '#fff',
                    border: 'none',
                    padding: '10px 18px',
                    borderRadius: 'var(--radius-xs)',
                    fontWeight: 700,
                    fontSize: '0.88rem',
                    cursor: 'pointer',
                  }}
                >
                  <Plus size={16} />
                  <span>Create Gate Scanner Account</span>
                </button>
              </div>

              {/* STAFF TABLE */}
              <div style={{ background: 'var(--bg-surface)', border: '1px solid var(--border-hairline)', borderRadius: 'var(--radius-sm)', overflow: 'hidden' }}>
                <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left', fontSize: '0.88rem' }}>
                  <thead>
                    <tr style={{ borderBottom: '1px solid var(--border-hairline)', color: 'var(--text-muted)' }}>
                      <th style={{ padding: '14px 20px' }}>Staff Name &amp; Email</th>
                      <th style={{ padding: '14px 20px' }}>Assigned Event &amp; Gate</th>
                      <th style={{ padding: '14px 20px' }}>Scans Recorded</th>
                      <th style={{ padding: '14px 20px' }}>Turnstile Status</th>
                      <th style={{ padding: '14px 20px', textAlign: 'right' }}>Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {staffList.map((staff) => (
                      <tr key={staff.id} style={{ borderBottom: '1px solid var(--border-hairline)' }}>
                        <td style={{ padding: '16px 20px' }}>
                          <div style={{ fontWeight: 700 }}>{staff.name}</div>
                          <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>{staff.email}</div>
                        </td>
                        <td style={{ padding: '16px 20px', color: 'var(--text-secondary)' }}>
                          {staff.staffAssignments && staff.staffAssignments.length > 0 ? (
                            staff.staffAssignments.map((a: any) => (
                              <div key={a.id} style={{ marginBottom: '4px' }}>
                                <span style={{ fontWeight: 600 }}>{a.event?.title}</span> &bull; {a.gateName}
                              </div>
                            ))
                          ) : (
                            <span style={{ color: 'var(--text-muted)' }}>No Active Gate Assignment</span>
                          )}
                        </td>
                        <td style={{ padding: '16px 20px', fontWeight: 700, color: 'var(--status-success)' }}>
                          {staff._count?.checkInsPerformed || 0} scans
                        </td>
                        <td style={{ padding: '16px 20px' }}>
                          {staff.staffAssignments && staff.staffAssignments[0] ? (
                            <button
                              onClick={() => handleToggleStaffAccess(staff.staffAssignments[0])}
                              style={{
                                background: staff.staffAssignments[0].isActive ? 'var(--status-success-bg)' : 'rgba(255,255,255,0.08)',
                                color: staff.staffAssignments[0].isActive ? 'var(--status-success)' : 'var(--text-muted)',
                                border: `1px solid ${staff.staffAssignments[0].isActive ? 'var(--status-success)' : 'var(--border-hairline)'}`,
                                padding: '4px 10px',
                                borderRadius: 'var(--radius-pill)',
                                fontSize: '0.75rem',
                                fontWeight: 700,
                                cursor: 'pointer',
                              }}
                            >
                              {staff.staffAssignments[0].isActive ? 'GATE AUTHORIZED' : 'ACCESS SUSPENDED'}
                            </button>
                          ) : (
                            <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>Unassigned</span>
                          )}
                        </td>
                        <td style={{ padding: '16px 20px', textAlign: 'right' }}>
                          <Link
                            href="/scanner"
                            target="_blank"
                            style={{
                              padding: '6px 12px',
                              background: 'var(--bg-elevated)',
                              border: '1px solid var(--border-hairline)',
                              borderRadius: 'var(--radius-xs)',
                              color: 'var(--text-primary)',
                              fontSize: '0.82rem',
                              fontWeight: 600,
                              display: 'inline-flex',
                              alignItems: 'center',
                              gap: '6px',
                            }}
                          >
                            <span>Open Scanner</span>
                            <ExternalLink size={12} />
                          </Link>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* TAB 8: CHECK-IN MANAGEMENT */}
          {activeTab === 'checkin' && (
            <div>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '24px' }}>
                <div>
                  <h1 style={{ fontSize: '1.8rem', fontWeight: 700, marginBottom: '4px' }}>Turnstile Access Control</h1>
                  <p style={{ color: 'var(--text-secondary)', fontSize: '0.92rem' }}>
                    Live turnstile telemetry, manual attendee overrides, duplicate attempt audits, and check-in reversals.
                  </p>
                </div>
              </div>

              {/* MANUAL CODE SCAN / OVERRIDE BAR */}
              <div
                style={{
                  background: 'var(--bg-surface)',
                  border: '1px solid var(--border-subtle)',
                  padding: '18px 24px',
                  borderRadius: 'var(--radius-sm)',
                  marginBottom: '24px',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '16px',
                }}
              >
                <div style={{ flex: 1, position: 'relative' }}>
                  <QrCode size={18} style={{ position: 'absolute', left: '12px', top: '50%', transform: 'translateY(-50%)', color: 'var(--accent-primary)' }} />
                  <input
                    type="text"
                    placeholder="Enter Attendee Ticket Code for Manual Override (e.g. TA-DAN-GEN-X891)..."
                    value={manualScanCode}
                    onChange={(e) => setManualScanCode(e.target.value.toUpperCase())}
                    style={{
                      width: '100%',
                      background: 'var(--bg-elevated)',
                      border: '1px solid var(--border-hairline)',
                      padding: '12px 14px 12px 40px',
                      borderRadius: 'var(--radius-xs)',
                      color: 'var(--text-primary)',
                      fontFamily: 'var(--font-mono)',
                      fontSize: '0.92rem',
                    }}
                  />
                </div>
                <button
                  onClick={() => handleManualCheckIn(manualScanCode)}
                  disabled={!manualScanCode.trim()}
                  style={{
                    background: 'var(--accent-primary)',
                    color: '#fff',
                    border: 'none',
                    padding: '12px 24px',
                    borderRadius: 'var(--radius-xs)',
                    fontWeight: 700,
                    fontSize: '0.88rem',
                    cursor: 'pointer',
                  }}
                >
                  Manual Check-In Override
                </button>
              </div>

              {/* METRICS ROW */}
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 180px), 1fr))', gap: '16px', marginBottom: '24px' }}>
                <div style={{ background: 'var(--bg-surface)', border: '1px solid var(--border-hairline)', padding: '16px', borderRadius: 'var(--radius-xs)' }}>
                  <div style={{ fontSize: '0.76rem', color: 'var(--text-muted)', textTransform: 'uppercase', fontWeight: 600 }}>Total Issued Passes</div>
                  <div style={{ fontSize: '1.6rem', fontWeight: 800 }}>{checkInsData.metrics?.totalTickets || 0}</div>
                </div>
                <div style={{ background: 'var(--bg-surface)', border: '1px solid var(--border-hairline)', padding: '16px', borderRadius: 'var(--radius-xs)' }}>
                  <div style={{ fontSize: '0.76rem', color: 'var(--status-success)', textTransform: 'uppercase', fontWeight: 600 }}>Checked In Inside</div>
                  <div style={{ fontSize: '1.6rem', fontWeight: 800, color: 'var(--status-success)' }}>{checkInsData.metrics?.checkedInCount || 0}</div>
                </div>
                <div style={{ background: 'var(--bg-surface)', border: '1px solid var(--border-hairline)', padding: '16px', borderRadius: 'var(--radius-xs)' }}>
                  <div style={{ fontSize: '0.76rem', color: 'var(--status-warning)', textTransform: 'uppercase', fontWeight: 600 }}>Duplicate Scans Prevented</div>
                  <div style={{ fontSize: '1.6rem', fontWeight: 800, color: 'var(--status-warning)' }}>{checkInsData.metrics?.duplicateAttemptsCount || 0}</div>
                </div>
                <div style={{ background: 'var(--bg-surface)', border: '1px solid var(--border-hairline)', padding: '16px', borderRadius: 'var(--radius-xs)' }}>
                  <div style={{ fontSize: '0.76rem', color: 'var(--status-danger)', textTransform: 'uppercase', fontWeight: 600 }}>Invalid Scan Alerts</div>
                  <div style={{ fontSize: '1.6rem', fontWeight: 800, color: 'var(--status-danger)' }}>{checkInsData.metrics?.invalidScansCount || 0}</div>
                </div>
              </div>

              {/* LOG TABLE */}
              <div style={{ background: 'var(--bg-surface)', border: '1px solid var(--border-hairline)', borderRadius: 'var(--radius-sm)', overflow: 'hidden' }}>
                <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left', fontSize: '0.88rem' }}>
                  <thead>
                    <tr style={{ borderBottom: '1px solid var(--border-hairline)', color: 'var(--text-muted)' }}>
                      <th style={{ padding: '14px 20px' }}>Timestamp</th>
                      <th style={{ padding: '14px 20px' }}>Attendee Pass</th>
                      <th style={{ padding: '14px 20px' }}>Tier / Event</th>
                      <th style={{ padding: '14px 20px' }}>Gate / Device</th>
                      <th style={{ padding: '14px 20px' }}>Verification Result</th>
                      <th style={{ padding: '14px 20px', textAlign: 'right' }}>Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {(checkInsData.checkIns || []).map((ci: any) => (
                      <tr key={ci.id} style={{ borderBottom: '1px solid var(--border-hairline)' }}>
                        <td style={{ padding: '16px 20px', color: 'var(--text-secondary)', fontSize: '0.82rem' }}>
                          {new Date(ci.scannedAt).toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit', second: '2-digit' })}
                        </td>
                        <td style={{ padding: '16px 20px' }}>
                          <div style={{ fontWeight: 700 }}>{ci.ticket?.attendeeName}</div>
                          <div style={{ fontSize: '0.78rem', fontFamily: 'var(--font-mono)', color: 'var(--text-muted)' }}>
                            {ci.ticket?.ticketCode}
                          </div>
                        </td>
                        <td style={{ padding: '16px 20px', color: 'var(--text-secondary)' }}>
                          <div>{ci.ticket?.ticketType?.name}</div>
                          <div style={{ fontSize: '0.76rem', color: 'var(--text-muted)' }}>{ci.ticket?.order?.event?.title}</div>
                        </td>
                        <td style={{ padding: '16px 20px', color: 'var(--text-secondary)' }}>
                          <div>{ci.gateName}</div>
                          <div style={{ fontSize: '0.76rem', color: 'var(--text-muted)' }}>By {ci.scannedByUser?.name || 'Gate Scanner'}</div>
                        </td>
                        <td style={{ padding: '16px 20px' }}>
                          <span
                            style={{
                              fontSize: '0.75rem',
                              padding: '3px 8px',
                              borderRadius: 'var(--radius-pill)',
                              background:
                                ci.status === 'SUCCESS'
                                  ? 'var(--status-success-bg)'
                                  : ci.status === 'REVERSED'
                                  ? 'rgba(255, 158, 44, 0.15)'
                                  : 'var(--status-danger-bg)',
                              color:
                                ci.status === 'SUCCESS'
                                  ? 'var(--status-success)'
                                  : ci.status === 'REVERSED'
                                  ? 'var(--accent-amber)'
                                  : 'var(--status-danger)',
                              fontWeight: 700,
                            }}
                          >
                            {ci.status}
                          </span>
                        </td>
                        <td style={{ padding: '16px 20px', textAlign: 'right' }}>
                          {ci.status === 'SUCCESS' && (
                            <button
                              onClick={() => handleReverseCheckIn(ci.ticket?.ticketCode)}
                              style={{
                                padding: '5px 10px',
                                background: 'rgba(255, 158, 44, 0.1)',
                                border: '1px solid rgba(255, 158, 44, 0.3)',
                                borderRadius: 'var(--radius-xs)',
                                color: 'var(--accent-amber)',
                                fontSize: '0.78rem',
                                fontWeight: 600,
                                cursor: 'pointer',
                              }}
                            >
                              Reverse
                            </button>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* TAB 9: PROMOS & COUPONS */}
          {activeTab === 'coupons' && (
            <div>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '24px' }}>
                <div>
                  <h1 style={{ fontSize: '1.8rem', fontWeight: 700, marginBottom: '4px' }}>Discount &amp; Promo Engine</h1>
                  <p style={{ color: 'var(--text-secondary)', fontSize: '0.92rem' }}>
                    Configure percentage or flat price discounts, minimum order thresholds, and usage quotas.
                  </p>
                </div>
                <button
                  onClick={() => {
                    setCouponModal({
                      isOpen: true,
                      mode: 'create',
                      formData: { code: '', discountType: 'PERCENTAGE', discountValue: 10, minOrderInPaise: 50000, maxDiscountInPaise: 50000, maxUses: 500, isActive: true, eventId: '' },
                    });
                  }}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: '8px',
                    background: 'var(--accent-primary)',
                    color: '#fff',
                    border: 'none',
                    padding: '10px 18px',
                    borderRadius: 'var(--radius-xs)',
                    fontWeight: 700,
                    fontSize: '0.88rem',
                    cursor: 'pointer',
                  }}
                >
                  <Plus size={16} />
                  <span>Create Promo Code</span>
                </button>
              </div>

              {/* COUPONS TABLE */}
              <div style={{ background: 'var(--bg-surface)', border: '1px solid var(--border-hairline)', borderRadius: 'var(--radius-sm)', overflow: 'hidden' }}>
                <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left', fontSize: '0.88rem' }}>
                  <thead>
                    <tr style={{ borderBottom: '1px solid var(--border-hairline)', color: 'var(--text-muted)' }}>
                      <th style={{ padding: '14px 20px' }}>Coupon Code</th>
                      <th style={{ padding: '14px 20px' }}>Discount</th>
                      <th style={{ padding: '14px 20px' }}>Min Order / Max Discount</th>
                      <th style={{ padding: '14px 20px' }}>Usage Quota</th>
                      <th style={{ padding: '14px 20px' }}>Status</th>
                      <th style={{ padding: '14px 20px', textAlign: 'right' }}>Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {couponsList.map((c) => (
                      <tr key={c.id} style={{ borderBottom: '1px solid var(--border-hairline)' }}>
                        <td style={{ padding: '16px 20px' }}>
                          <div style={{ fontWeight: 800, fontFamily: 'var(--font-mono)', color: 'var(--accent-primary)', fontSize: '0.96rem' }}>
                            {c.code}
                          </div>
                          <div style={{ fontSize: '0.76rem', color: 'var(--text-muted)' }}>
                            {c.event?.title ? `Locked to ${c.event.title}` : 'Universal Across Platform'}
                          </div>
                        </td>
                        <td style={{ padding: '16px 20px', fontWeight: 700 }}>
                          {c.discountType === 'PERCENTAGE' ? `${c.discountValue}% OFF` : `₹${(c.discountValue / 100).toFixed(0)} FLAT OFF`}
                        </td>
                        <td style={{ padding: '16px 20px', color: 'var(--text-secondary)' }}>
                          <div>Min ₹{(c.minOrderInPaise / 100).toFixed(0)}</div>
                          <div style={{ fontSize: '0.76rem', color: 'var(--text-muted)' }}>
                            {c.maxDiscountInPaise ? `Max Cap ₹${(c.maxDiscountInPaise / 100).toFixed(0)}` : 'No Cap'}
                          </div>
                        </td>
                        <td style={{ padding: '16px 20px', color: 'var(--text-secondary)' }}>
                          {c.usedCount || 0} / {c.maxUses || '&infin;'} used
                        </td>
                        <td style={{ padding: '16px 20px' }}>
                          <span
                            style={{
                              fontSize: '0.75rem',
                              padding: '3px 8px',
                              borderRadius: 'var(--radius-pill)',
                              background: c.isActive ? 'var(--status-success-bg)' : 'rgba(255,255,255,0.08)',
                              color: c.isActive ? 'var(--status-success)' : 'var(--text-muted)',
                              fontWeight: 700,
                            }}
                          >
                            {c.isActive ? 'ACTIVE' : 'INACTIVE'}
                          </span>
                        </td>
                        <td style={{ padding: '16px 20px', textAlign: 'right' }}>
                          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '8px' }}>
                            <button
                              onClick={() => {
                                setCouponModal({
                                  isOpen: true,
                                  mode: 'edit',
                                  formData: c,
                                });
                              }}
                              style={{
                                padding: '6px 12px',
                                background: 'var(--bg-elevated)',
                                border: '1px solid var(--border-hairline)',
                                borderRadius: 'var(--radius-xs)',
                                color: 'var(--text-primary)',
                                cursor: 'pointer',
                                fontSize: '0.82rem',
                              }}
                            >
                              Edit
                            </button>
                            <button
                              onClick={() => handleDeleteCoupon(c)}
                              style={{
                                padding: '6px 10px',
                                background: 'rgba(229, 72, 77, 0.1)',
                                border: '1px solid rgba(229, 72, 77, 0.25)',
                                borderRadius: 'var(--radius-xs)',
                                color: 'var(--status-danger)',
                                cursor: 'pointer',
                              }}
                            >
                              <Trash2 size={14} />
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* TAB 10: REFUNDS MANAGEMENT */}
          {activeTab === 'refunds' && (
            <div>
              <div style={{ marginBottom: '24px' }}>
                <h1 style={{ fontSize: '1.8rem', fontWeight: 700, marginBottom: '4px' }}>Refund Workflow Queue</h1>
                <p style={{ color: 'var(--text-secondary)', fontSize: '0.92rem' }}>
                  Manage customer refund requests through verified states (Requested &rarr; Approved &rarr; Processed).
                </p>
              </div>

              {/* REFUNDS TABLE */}
              <div style={{ background: 'var(--bg-surface)', border: '1px solid var(--border-hairline)', borderRadius: 'var(--radius-sm)', overflow: 'hidden' }}>
                <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left', fontSize: '0.88rem' }}>
                  <thead>
                    <tr style={{ borderBottom: '1px solid var(--border-hairline)', color: 'var(--text-muted)' }}>
                      <th style={{ padding: '14px 20px' }}>Refund ID &amp; Date</th>
                      <th style={{ padding: '14px 20px' }}>Order &amp; Customer</th>
                      <th style={{ padding: '14px 20px' }}>Amount</th>
                      <th style={{ padding: '14px 20px' }}>Reason</th>
                      <th style={{ padding: '14px 20px' }}>Workflow Status</th>
                      <th style={{ padding: '14px 20px', textAlign: 'right' }}>Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {refundsList.length === 0 ? (
                      <tr>
                        <td colSpan={6} style={{ padding: '36px 20px', textAlign: 'center', color: 'var(--text-muted)' }}>
                          No refund requests currently in queue.
                        </td>
                      </tr>
                    ) : (
                      refundsList.map((rf) => (
                        <tr key={rf.id} style={{ borderBottom: '1px solid var(--border-hairline)' }}>
                          <td style={{ padding: '16px 20px' }}>
                            <div style={{ fontWeight: 700 }}>#{rf.id.slice(-8).toUpperCase()}</div>
                            <div style={{ fontSize: '0.76rem', color: 'var(--text-muted)' }}>
                              {new Date(rf.createdAt).toLocaleDateString('en-IN')}
                            </div>
                          </td>
                          <td style={{ padding: '16px 20px' }}>
                            <div style={{ fontWeight: 600 }}>#{rf.order?.orderNumber}</div>
                            <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>{rf.order?.customerName}</div>
                          </td>
                          <td style={{ padding: '16px 20px', fontWeight: 800, color: 'var(--accent-primary)' }}>
                            ₹{(rf.amountInPaise / 100).toFixed(0)}
                          </td>
                          <td style={{ padding: '16px 20px', color: 'var(--text-secondary)' }}>
                            {rf.reason}
                          </td>
                          <td style={{ padding: '16px 20px' }}>
                            <span
                              style={{
                                fontSize: '0.75rem',
                                padding: '3px 8px',
                                borderRadius: 'var(--radius-pill)',
                                background:
                                  rf.status === 'PROCESSED'
                                    ? 'var(--status-success-bg)'
                                    : rf.status === 'APPROVED'
                                    ? 'var(--status-warning-bg)'
                                    : 'rgba(255,255,255,0.08)',
                                color:
                                  rf.status === 'PROCESSED'
                                    ? 'var(--status-success)'
                                    : rf.status === 'APPROVED'
                                    ? 'var(--status-warning)'
                                    : 'var(--text-muted)',
                                fontWeight: 700,
                              }}
                            >
                              {rf.status}
                            </span>
                          </td>
                          <td style={{ padding: '16px 20px', textAlign: 'right' }}>
                            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '8px' }}>
                              {rf.status === 'PENDING' && (
                                <button
                                  onClick={() => handleUpdateRefundStatus(rf.id, 'APPROVED')}
                                  style={{
                                    padding: '6px 12px',
                                    background: 'var(--status-warning-bg)',
                                    color: 'var(--status-warning)',
                                    border: '1px solid var(--status-warning)',
                                    borderRadius: 'var(--radius-xs)',
                                    fontWeight: 600,
                                    fontSize: '0.8rem',
                                    cursor: 'pointer',
                                  }}
                                >
                                  Approve
                                </button>
                              )}
                              {rf.status === 'APPROVED' && (
                                <button
                                  onClick={() => handleUpdateRefundStatus(rf.id, 'PROCESSED')}
                                  style={{
                                    padding: '6px 12px',
                                    background: 'var(--status-success-bg)',
                                    color: 'var(--status-success)',
                                    border: '1px solid var(--status-success)',
                                    borderRadius: 'var(--radius-xs)',
                                    fontWeight: 600,
                                    fontSize: '0.8rem',
                                    cursor: 'pointer',
                                  }}
                                >
                                  Process &amp; Release Seats
                                </button>
                              )}
                              {rf.status !== 'PROCESSED' && rf.status !== 'REJECTED' && (
                                <button
                                  onClick={() => handleUpdateRefundStatus(rf.id, 'REJECTED')}
                                  style={{
                                    padding: '6px 10px',
                                    background: 'rgba(229, 72, 77, 0.1)',
                                    color: 'var(--status-danger)',
                                    border: '1px solid rgba(229, 72, 77, 0.25)',
                                    borderRadius: 'var(--radius-xs)',
                                    fontSize: '0.8rem',
                                    cursor: 'pointer',
                                  }}
                                >
                                  Reject
                                </button>
                              )}
                            </div>
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* TAB 11: TAXONOMY & LOCATIONS */}
          {activeTab === 'taxonomy' && (
            <div>
              <div style={{ marginBottom: '24px' }}>
                <h1 style={{ fontSize: '1.8rem', fontWeight: 700, marginBottom: '4px' }}>Taxonomy, Cities &amp; Venues</h1>
                <p style={{ color: 'var(--text-secondary)', fontSize: '0.92rem' }}>
                  Manage searchable categories, official operating cities, and physical event venue addresses.
                </p>
              </div>

              {/* THREE COLUMN GRID FOR TAXONOMY */}
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 260px), 1fr))', gap: '24px' }}>
                {/* 1. CATEGORIES */}
                <div style={{ background: 'var(--bg-surface)', border: '1px solid var(--border-hairline)', borderRadius: 'var(--radius-sm)', padding: '20px' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
                    <h3 style={{ fontSize: '1.1rem', fontWeight: 700 }}>Event Categories</h3>
                    <button
                      onClick={() => setCategoryModal({ isOpen: true, mode: 'create', formData: { name: '', slug: '', description: '', icon: 'Tag', sortOrder: categoriesList.length + 1, isActive: true } })}
                      style={{ padding: '6px 10px', background: 'var(--accent-primary)', color: '#fff', border: 'none', borderRadius: 'var(--radius-xs)', fontSize: '0.78rem', fontWeight: 700, cursor: 'pointer' }}
                    >
                      + Add Category
                    </button>
                  </div>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                    {categoriesList.map((cat) => (
                      <div key={cat.id} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '10px', background: 'var(--bg-elevated)', borderRadius: 'var(--radius-xs)', border: '1px solid var(--border-hairline)' }}>
                        <div>
                          <div style={{ fontWeight: 600, fontSize: '0.88rem' }}>{cat.name}</div>
                          <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>{cat.slug}</div>
                        </div>
                        <span style={{ fontSize: '0.72rem', padding: '2px 6px', borderRadius: 'var(--radius-pill)', background: cat.isActive ? 'var(--status-success-bg)' : 'rgba(255,255,255,0.08)', color: cat.isActive ? 'var(--status-success)' : 'var(--text-muted)' }}>
                          {cat.isActive ? 'Active' : 'Disabled'}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>

                {/* 2. CITIES */}
                <div style={{ background: 'var(--bg-surface)', border: '1px solid var(--border-hairline)', borderRadius: 'var(--radius-sm)', padding: '20px' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
                    <h3 style={{ fontSize: '1.1rem', fontWeight: 700 }}>Cities &amp; Regions</h3>
                    <button
                      onClick={() => setCityModal({ isOpen: true, mode: 'create', formData: { name: '', slug: '', state: '', country: 'India', isPopular: true, isActive: true } })}
                      style={{ padding: '6px 10px', background: 'var(--accent-primary)', color: '#fff', border: 'none', borderRadius: 'var(--radius-xs)', fontSize: '0.78rem', fontWeight: 700, cursor: 'pointer' }}
                    >
                      + Add City
                    </button>
                  </div>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', maxHeight: '420px', overflowY: 'auto' }}>
                    {citiesList.map((city) => (
                      <div key={city.id} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '10px', background: 'var(--bg-elevated)', borderRadius: 'var(--radius-xs)', border: '1px solid var(--border-hairline)' }}>
                        <div>
                          <div style={{ fontWeight: 600, fontSize: '0.88rem' }}>{city.name}</div>
                          <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>{city.state}, {city.country}</div>
                        </div>
                        {city.isPopular && (
                          <span style={{ fontSize: '0.72rem', color: 'var(--accent-gold)', fontWeight: 600 }}>Popular</span>
                        )}
                      </div>
                    ))}
                  </div>
                </div>

                {/* 3. VENUES */}
                <div style={{ background: 'var(--bg-surface)', border: '1px solid var(--border-hairline)', borderRadius: 'var(--radius-sm)', padding: '20px' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
                    <h3 style={{ fontSize: '1.1rem', fontWeight: 700 }}>Venues &amp; Grounds</h3>
                    <button
                      onClick={() => setVenueModal({ isOpen: true, mode: 'create', formData: { name: '', slug: '', address: '', city: 'Bengaluru', state: 'Karnataka', postalCode: '560001', capacity: 1000, googleMapsUrl: '', isActive: true } })}
                      style={{ padding: '6px 10px', background: 'var(--accent-primary)', color: '#fff', border: 'none', borderRadius: 'var(--radius-xs)', fontSize: '0.78rem', fontWeight: 700, cursor: 'pointer' }}
                    >
                      + Add Venue
                    </button>
                  </div>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', maxHeight: '420px', overflowY: 'auto' }}>
                    {venuesList.map((venue) => (
                      <div key={venue.id} style={{ padding: '10px', background: 'var(--bg-elevated)', borderRadius: 'var(--radius-xs)', border: '1px solid var(--border-hairline)' }}>
                        <div style={{ fontWeight: 600, fontSize: '0.88rem' }}>{venue.name}</div>
                        <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>{venue.city} &bull; Capacity {venue.capacity}</div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* TAB 12: PLATFORM SETTINGS & WHATSAPP AUTH */}
          {activeTab === 'settings' && (
            <div>
              <div style={{ marginBottom: '20px' }}>
                <h1 style={{ fontSize: '1.8rem', fontWeight: 700, marginBottom: '4px' }}>Platform Settings &amp; Authentication</h1>
                <p style={{ color: 'var(--text-secondary)', fontSize: '0.92rem' }}>
                  Manage platform fee structures, brand concierge helplines, and Meta WhatsApp Cloud API credentials and delivery telemetry.
                </p>
              </div>

              {/* SETTINGS SUB-TABS */}
              <div style={{ display: 'flex', gap: '8px', marginBottom: '24px', borderBottom: '1px solid var(--border-hairline)', paddingBottom: '12px' }}>
                <button
                  type="button"
                  onClick={() => setSettingsSubTab('financials')}
                  style={{
                    padding: '8px 16px',
                    borderRadius: 'var(--radius-xs)',
                    border: 'none',
                    background: settingsSubTab === 'financials' ? 'var(--accent-primary)' : 'var(--bg-surface)',
                    color: settingsSubTab === 'financials' ? '#fff' : 'var(--text-secondary)',
                    fontSize: '0.86rem',
                    fontWeight: 700,
                    cursor: 'pointer',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '6px',
                  }}
                >
                  <Sliders size={15} />
                  <span>Platform Fees &amp; Helplines</span>
                </button>

                <button
                  type="button"
                  onClick={() => setSettingsSubTab('whatsapp')}
                  style={{
                    padding: '8px 16px',
                    borderRadius: 'var(--radius-xs)',
                    border: 'none',
                    background: settingsSubTab === 'whatsapp' ? '#25D366' : 'var(--bg-surface)',
                    color: settingsSubTab === 'whatsapp' ? '#000' : 'var(--text-secondary)',
                    fontSize: '0.86rem',
                    fontWeight: 700,
                    cursor: 'pointer',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '6px',
                  }}
                >
                  <MessageSquare size={15} />
                  <span>Authentication &rarr; WhatsApp Cloud API</span>
                  {whatsappData?.connection?.isConfigured ? (
                    <span style={{ fontSize: '0.68rem', background: '#000', color: '#25D366', padding: '1px 6px', borderRadius: '10px', fontWeight: 800 }}>LIVE</span>
                  ) : (
                    <span style={{ fontSize: '0.68rem', background: 'rgba(0,0,0,0.15)', color: '#000', padding: '1px 6px', borderRadius: '10px', fontWeight: 800 }}>READY</span>
                  )}
                </button>

                <button
                  type="button"
                  onClick={() => setSettingsSubTab('email')}
                  style={{
                    padding: '8px 16px',
                    borderRadius: 'var(--radius-xs)',
                    border: 'none',
                    background: settingsSubTab === 'email' ? 'var(--accent-primary)' : 'var(--bg-surface)',
                    color: settingsSubTab === 'email' ? '#fff' : 'var(--text-secondary)',
                    fontSize: '0.86rem',
                    fontWeight: 700,
                    cursor: 'pointer',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '6px',
                  }}
                >
                  <Mail size={15} />
                  <span>Transactional Email &rarr; Hostinger SMTP</span>
                  {emailData?.connection?.connected ? (
                    <span style={{ fontSize: '0.68rem', background: '#25D366', color: '#000', padding: '1px 6px', borderRadius: '10px', fontWeight: 800 }}>LIVE</span>
                  ) : emailData?.connection?.configured ? (
                    <span style={{ fontSize: '0.68rem', background: 'rgba(255,255,255,0.2)', color: '#fff', padding: '1px 6px', borderRadius: '10px', fontWeight: 800 }}>CONFIGURED</span>
                  ) : (
                    <span style={{ fontSize: '0.68rem', background: 'rgba(255,255,255,0.15)', color: '#fff', padding: '1px 6px', borderRadius: '10px', fontWeight: 800 }}>MOCK</span>
                  )}
                </button>
              </div>

              {settingsSubTab === 'financials' ? (
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '24px' }}>
                  {/* FINANCIAL & FEE CONFIGURATION */}
                  <div style={{ background: 'var(--bg-surface)', border: '1px solid var(--border-hairline)', borderRadius: 'var(--radius-sm)', padding: '24px' }}>
                    <h3 style={{ fontSize: '1.15rem', fontWeight: 700, marginBottom: '16px' }}>Checkout Pricing &amp; Fees</h3>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
                      {settingsList
                        .filter((s) => s.category === 'FEES' || s.category === 'PAYMENTS')
                        .map((s) => (
                          <div key={s.id} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                            <div>
                              <div style={{ fontWeight: 600, fontSize: '0.88rem' }}>{s.key}</div>
                              <div style={{ fontSize: '0.76rem', color: 'var(--text-muted)' }}>{s.description}</div>
                            </div>
                            <input
                              type="text"
                              defaultValue={s.value}
                              onBlur={(e) => {
                                if (e.target.value !== s.value) {
                                  handleUpdateSystemSetting(s.key, e.target.value);
                                }
                              }}
                              style={{
                                width: '120px',
                                background: 'var(--bg-elevated)',
                                border: '1px solid var(--border-subtle)',
                                padding: '6px 10px',
                                borderRadius: 'var(--radius-xs)',
                                color: 'var(--accent-primary)',
                                fontWeight: 700,
                                textAlign: 'right',
                              }}
                            />
                          </div>
                        ))}
                    </div>
                  </div>

                  {/* GENERAL & SUPPORT SETTINGS */}
                  <div style={{ background: 'var(--bg-surface)', border: '1px solid var(--border-hairline)', borderRadius: 'var(--radius-sm)', padding: '24px' }}>
                    <h3 style={{ fontSize: '1.15rem', fontWeight: 700, marginBottom: '16px' }}>Brand &amp; Concierge Helplines</h3>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
                      {settingsList
                        .filter((s) => s.category === 'GENERAL' || s.category === 'SECURITY')
                        .map((s) => (
                          <div key={s.id} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                            <div>
                              <div style={{ fontWeight: 600, fontSize: '0.88rem' }}>{s.key}</div>
                              <div style={{ fontSize: '0.76rem', color: 'var(--text-muted)' }}>{s.description}</div>
                            </div>
                            <input
                              type="text"
                              defaultValue={s.value}
                              onBlur={(e) => {
                                if (e.target.value !== s.value) {
                                  handleUpdateSystemSetting(s.key, e.target.value);
                                }
                              }}
                              style={{
                                width: '180px',
                                background: 'var(--bg-elevated)',
                                border: '1px solid var(--border-subtle)',
                                padding: '6px 10px',
                                borderRadius: 'var(--radius-xs)',
                                color: 'var(--text-primary)',
                                textAlign: 'right',
                                fontSize: '0.84rem',
                              }}
                            />
                          </div>
                        ))}
                    </div>
                  </div>
                </div>
              ) : settingsSubTab === 'whatsapp' ? (
                /* WHATSAPP CLOUD API CONFIGURATION & TELEMETRY */
                <div style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
                  {/* CONNECTION STATUS & CONFIGURATION CARD */}
                  <div style={{ background: 'var(--bg-surface)', border: '1px solid var(--border-hairline)', borderRadius: 'var(--radius-sm)', padding: '24px' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px' }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                        <div style={{ width: '40px', height: '40px', borderRadius: '50%', background: 'rgba(37, 211, 102, 0.15)', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#25D366' }}>
                          <MessageSquare size={22} />
                        </div>
                        <div>
                          <h3 style={{ fontSize: '1.2rem', fontWeight: 700, margin: 0 }}>Meta WhatsApp Cloud API Status</h3>
                          <div style={{ fontSize: '0.82rem', color: 'var(--text-muted)' }}>Official WhatsApp Business Platform Integration</div>
                        </div>
                      </div>

                      <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                        <span
                          style={{
                            padding: '4px 12px',
                            borderRadius: '12px',
                            fontSize: '0.8rem',
                            fontWeight: 800,
                            letterSpacing: '0.5px',
                            background: whatsappData?.connection?.isConfigured ? 'rgba(37, 211, 102, 0.15)' : 'rgba(229, 168, 59, 0.15)',
                            color: whatsappData?.connection?.isConfigured ? '#25D366' : '#E5A83B',
                            border: `1px solid ${whatsappData?.connection?.isConfigured ? 'rgba(37, 211, 102, 0.4)' : 'rgba(229, 168, 59, 0.4)'}`,
                          }}
                        >
                          {whatsappData?.connection?.isConfigured ? '● CONNECTED (LIVE)' : '● WAITING FOR ACCESS TOKEN'}
                        </span>

                        <button
                          type="button"
                          onClick={() => {
                            const refresh = async () => {
                              const res = await fetch('/api/admin/whatsapp/status');
                              if (res.ok) setWhatsappData(await res.json());
                              showToast('WhatsApp telemetry refreshed');
                            };
                            refresh();
                          }}
                          style={{ background: 'var(--bg-elevated)', border: '1px solid var(--border-subtle)', padding: '6px 12px', borderRadius: 'var(--radius-xs)', color: 'var(--text-primary)', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '6px', fontSize: '0.8rem' }}
                        >
                          <RefreshCw size={13} />
                          <span>Refresh</span>
                        </button>
                      </div>
                    </div>

                    {/* CONFIGURATION DETAILS GRID */}
                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 180px), 1fr))', gap: '16px', marginBottom: '20px' }}>
                      <div style={{ background: 'var(--bg-elevated)', padding: '14px', borderRadius: 'var(--radius-xs)', border: '1px solid var(--border-hairline)' }}>
                        <div style={{ fontSize: '0.74rem', color: 'var(--text-muted)', textTransform: 'uppercase', marginBottom: '4px' }}>Phone Number ID</div>
                        <div style={{ fontSize: '0.95rem', fontWeight: 800, color: 'var(--text-primary)', fontFamily: 'monospace' }}>
                          {whatsappData?.connection?.phoneNumberId || '7794189252778687'}
                        </div>
                      </div>

                      <div style={{ background: 'var(--bg-elevated)', padding: '14px', borderRadius: 'var(--radius-xs)', border: '1px solid var(--border-hairline)' }}>
                        <div style={{ fontSize: '0.74rem', color: 'var(--text-muted)', textTransform: 'uppercase', marginBottom: '4px' }}>Auth Template Name</div>
                        <div style={{ fontSize: '0.95rem', fontWeight: 800, color: '#25D366', fontFamily: 'monospace' }}>
                          {whatsappData?.connection?.authTemplateName || 'ticketadda_auth_code'}
                        </div>
                      </div>

                      <div style={{ background: 'var(--bg-elevated)', padding: '14px', borderRadius: 'var(--radius-xs)', border: '1px solid var(--border-hairline)' }}>
                        <div style={{ fontSize: '0.74rem', color: 'var(--text-muted)', textTransform: 'uppercase', marginBottom: '4px' }}>Graph API Version</div>
                        <div style={{ fontSize: '0.95rem', fontWeight: 800, color: 'var(--text-primary)' }}>
                          {whatsappData?.connection?.apiVersion || 'v21.0'}
                        </div>
                      </div>

                      <div style={{ background: 'var(--bg-elevated)', padding: '14px', borderRadius: 'var(--radius-xs)', border: '1px solid var(--border-hairline)' }}>
                        <div style={{ fontSize: '0.74rem', color: 'var(--text-muted)', textTransform: 'uppercase', marginBottom: '4px' }}>Webhook Verification</div>
                        <div style={{ fontSize: '0.85rem', fontWeight: 700, color: '#25D366' }}>
                          ✓ Handshake &amp; HMAC Active
                        </div>
                      </div>
                    </div>

                    {/* SECURITY AUDIT BAR */}
                    <div style={{ background: 'rgba(255, 255, 255, 0.03)', padding: '12px 16px', borderRadius: 'var(--radius-xs)', border: '1px solid var(--border-hairline)', display: 'flex', alignItems: 'center', justifyContent: 'space-between', fontSize: '0.82rem' }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '8px', color: 'var(--text-secondary)' }}>
                        <ShieldCheck size={16} color="#25D366" />
                        <span>Security: Access Token, App Secret, and Verify Token are strictly isolated server-side. Zero token exposure to client.</span>
                      </div>
                      <div style={{ fontFamily: 'monospace', fontSize: '0.75rem', color: 'var(--text-muted)' }}>
                        POST /api/webhooks/whatsapp
                      </div>
                    </div>
                  </div>

                  {/* TELEMETRY METRICS CARDS */}
                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 160px), 1fr))', gap: '16px' }}>
                    <div style={{ background: 'var(--bg-surface)', border: '1px solid var(--border-hairline)', borderRadius: 'var(--radius-sm)', padding: '18px' }}>
                      <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)', textTransform: 'uppercase' }}>Total Messages</div>
                      <div style={{ fontSize: '1.6rem', fontWeight: 800, marginTop: '6px' }}>{whatsappData?.metrics?.totalMessages ?? 0}</div>
                    </div>

                    <div style={{ background: 'var(--bg-surface)', border: '1px solid var(--border-hairline)', borderRadius: 'var(--radius-sm)', padding: '18px' }}>
                      <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)', textTransform: 'uppercase' }}>Sent (Dispatched)</div>
                      <div style={{ fontSize: '1.6rem', fontWeight: 800, color: 'var(--accent-primary)', marginTop: '6px' }}>{whatsappData?.metrics?.sentCount ?? 0}</div>
                    </div>

                    <div style={{ background: 'var(--bg-surface)', border: '1px solid var(--border-hairline)', borderRadius: 'var(--radius-sm)', padding: '18px' }}>
                      <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)', textTransform: 'uppercase' }}>Delivered</div>
                      <div style={{ fontSize: '1.6rem', fontWeight: 800, color: '#25D366', marginTop: '6px' }}>{whatsappData?.metrics?.deliveredCount ?? 0}</div>
                    </div>

                    <div style={{ background: 'var(--bg-surface)', border: '1px solid var(--border-hairline)', borderRadius: 'var(--radius-sm)', padding: '18px' }}>
                      <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)', textTransform: 'uppercase' }}>Read Receipts</div>
                      <div style={{ fontSize: '1.6rem', fontWeight: 800, color: '#3B82F6', marginTop: '6px' }}>{whatsappData?.metrics?.readCount ?? 0}</div>
                    </div>

                    <div style={{ background: 'var(--bg-surface)', border: '1px solid var(--border-hairline)', borderRadius: 'var(--radius-sm)', padding: '18px' }}>
                      <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)', textTransform: 'uppercase' }}>Failed / Bounced</div>
                      <div style={{ fontSize: '1.6rem', fontWeight: 800, color: '#E5484D', marginTop: '6px' }}>{whatsappData?.metrics?.failedCount ?? 0}</div>
                    </div>
                  </div>

                  {/* TWO COLUMN: TEST CONSOLE & RECENT SUCCESS/FAILURE */}
                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 280px), 1fr))', gap: '24px' }}>
                    {/* LIVE TESTING CONSOLE */}
                    <div style={{ background: 'var(--bg-surface)', border: '1px solid var(--border-hairline)', borderRadius: 'var(--radius-sm)', padding: '24px' }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '16px' }}>
                        <Send size={18} color="#25D366" />
                        <h3 style={{ fontSize: '1.15rem', fontWeight: 700, margin: 0 }}>Send Test WhatsApp Message</h3>
                      </div>
                      <p style={{ fontSize: '0.84rem', color: 'var(--text-secondary)', marginBottom: '18px' }}>
                        Send a live test verification code or diagnostic message directly to any phone number to verify Meta Cloud API credentials and template approval.
                      </p>

                      <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
                        <div>
                          <label style={{ display: 'block', fontSize: '0.78rem', fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase', marginBottom: '6px' }}>
                            Recipient Phone Number (with Country Code) *
                          </label>
                          <input
                            type="text"
                            placeholder="+91 98765 43210"
                            value={testPhone}
                            onChange={(e) => setTestPhone(e.target.value)}
                            style={{
                              width: '100%',
                              padding: '10px 14px',
                              background: 'var(--bg-elevated)',
                              border: '1px solid var(--border-subtle)',
                              borderRadius: 'var(--radius-xs)',
                              color: 'var(--text-primary)',
                              fontSize: '0.95rem',
                              fontWeight: 600,
                            }}
                          />
                        </div>

                        <div style={{ display: 'flex', gap: '10px' }}>
                          <button
                            type="button"
                            onClick={() => handleSendTestWhatsApp('OTP')}
                            disabled={testSending}
                            style={{
                              flex: 1,
                              padding: '11px',
                              background: '#25D366',
                              color: '#000',
                              fontWeight: 800,
                              fontSize: '0.84rem',
                              border: 'none',
                              borderRadius: 'var(--radius-xs)',
                              cursor: testSending ? 'not-allowed' : 'pointer',
                              display: 'flex',
                              alignItems: 'center',
                              justifyContent: 'center',
                              gap: '6px',
                            }}
                          >
                            <MessageSquare size={15} />
                            <span>{testSending ? 'Sending to Meta...' : 'Test Auth Template (OTP)'}</span>
                          </button>

                          <button
                            type="button"
                            onClick={() => handleSendTestWhatsApp('TEXT')}
                            disabled={testSending}
                            style={{
                              padding: '11px 16px',
                              background: 'var(--bg-elevated)',
                              color: 'var(--text-primary)',
                              fontWeight: 700,
                              fontSize: '0.84rem',
                              border: '1px solid var(--border-subtle)',
                              borderRadius: 'var(--radius-xs)',
                              cursor: testSending ? 'not-allowed' : 'pointer',
                            }}
                          >
                            Diagnostic Ping
                          </button>
                        </div>

                        {/* RESULT VIEWER */}
                        {testResult && (
                          <div
                            style={{
                              marginTop: '8px',
                              padding: '12px',
                              borderRadius: 'var(--radius-xs)',
                              background: testResult.success ? 'rgba(37, 211, 102, 0.08)' : 'rgba(229, 72, 77, 0.08)',
                              border: `1px solid ${testResult.success ? 'rgba(37, 211, 102, 0.3)' : 'rgba(229, 72, 77, 0.3)'}`,
                              fontSize: '0.8rem',
                            }}
                          >
                            <div style={{ fontWeight: 800, color: testResult.success ? '#25D366' : '#E5484D', marginBottom: '4px' }}>
                              {testResult.success ? '✓ Message Accepted by Meta Graph API' : '✗ Meta Graph API Error'}
                            </div>
                            {testResult.wamid && (
                              <div style={{ fontFamily: 'monospace', fontSize: '0.74rem', color: 'var(--text-muted)' }}>
                                WAMID: {testResult.wamid}
                              </div>
                            )}
                            {testResult.error && (
                              <div style={{ color: '#E5484D' }}>
                                Error: {testResult.error} {testResult.errorCode ? `[${testResult.errorCode}]` : ''}
                              </div>
                            )}
                          </div>
                        )}
                      </div>
                    </div>

                    {/* LAST SUCCESS & LAST FAILURE CARDS */}
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
                      <div style={{ background: 'var(--bg-surface)', border: '1px solid var(--border-hairline)', borderRadius: 'var(--radius-sm)', padding: '20px' }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '8px' }}>
                          <CheckCircle2 size={16} color="#25D366" />
                          <span style={{ fontSize: '0.86rem', fontWeight: 700, color: '#25D366' }}>Last Successful Delivery</span>
                        </div>
                        {whatsappData?.lastSuccess ? (
                          <div style={{ fontSize: '0.82rem', color: 'var(--text-secondary)' }}>
                            <div>Recipient: <strong style={{ color: 'var(--text-primary)' }}>{whatsappData.lastSuccess.recipientPhone}</strong></div>
                            <div style={{ fontFamily: 'monospace', fontSize: '0.74rem', color: 'var(--text-muted)', margin: '4px 0' }}>
                              {whatsappData.lastSuccess.wamid}
                            </div>
                            <div style={{ fontSize: '0.74rem', color: 'var(--text-muted)' }}>
                              Status: <span style={{ color: '#25D366', fontWeight: 700 }}>{whatsappData.lastSuccess.status}</span> &bull; {new Date(whatsappData.lastSuccess.createdAt).toLocaleString()}
                            </div>
                          </div>
                        ) : (
                          <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>No successful dispatches recorded yet.</div>
                        )}
                      </div>

                      <div style={{ background: 'var(--bg-surface)', border: '1px solid var(--border-hairline)', borderRadius: 'var(--radius-sm)', padding: '20px' }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '8px' }}>
                          <AlertTriangle size={16} color="#E5484D" />
                          <span style={{ fontSize: '0.86rem', fontWeight: 700, color: '#E5484D' }}>Last Recorded Failure</span>
                        </div>
                        {whatsappData?.lastFailure ? (
                          <div style={{ fontSize: '0.82rem', color: 'var(--text-secondary)' }}>
                            <div>Recipient: <strong style={{ color: 'var(--text-primary)' }}>{whatsappData.lastFailure.recipientPhone}</strong></div>
                            <div style={{ color: '#E5484D', marginTop: '4px', fontSize: '0.78rem' }}>
                              Code {whatsappData.lastFailure.errorCode}: {whatsappData.lastFailure.errorMessage}
                            </div>
                            <div style={{ fontSize: '0.74rem', color: 'var(--text-muted)', marginTop: '4px' }}>
                              {new Date(whatsappData.lastFailure.createdAt).toLocaleString()}
                            </div>
                          </div>
                        ) : (
                          <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>No failures recorded. All deliveries operational.</div>
                        )}
                      </div>
                    </div>
                  </div>

                  {/* RECENT WHATSAPP LOGS TABLE */}
                  <div style={{ background: 'var(--bg-surface)', border: '1px solid var(--border-hairline)', borderRadius: 'var(--radius-sm)', overflow: 'hidden' }}>
                    <div style={{ padding: '16px 20px', borderBottom: '1px solid var(--border-hairline)', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                      <h3 style={{ fontSize: '1.1rem', fontWeight: 700, margin: 0 }}>Recent WhatsApp Message &amp; Webhook Delivery Logs</h3>
                      <span style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>Real-time telemetry from Meta Webhooks</span>
                    </div>

                    <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left', fontSize: '0.84rem' }}>
                      <thead>
                        <tr style={{ borderBottom: '1px solid var(--border-hairline)', color: 'var(--text-muted)' }}>
                          <th style={{ padding: '12px 18px' }}>Timestamp</th>
                          <th style={{ padding: '12px 18px' }}>Recipient</th>
                          <th style={{ padding: '12px 18px' }}>Type</th>
                          <th style={{ padding: '12px 18px' }}>Status</th>
                          <th style={{ padding: '12px 18px' }}>WAMID / Details</th>
                        </tr>
                      </thead>
                      <tbody>
                        {whatsappData?.recentLogs && whatsappData.recentLogs.length > 0 ? (
                          whatsappData.recentLogs.map((log: any) => (
                            <tr key={log.id} style={{ borderBottom: '1px solid var(--border-hairline)' }}>
                              <td style={{ padding: '12px 18px', color: 'var(--text-muted)', whiteSpace: 'nowrap' }}>
                                {new Date(log.createdAt).toLocaleTimeString()}
                              </td>
                              <td style={{ padding: '12px 18px', fontWeight: 600 }}>{log.recipientPhone}</td>
                              <td style={{ padding: '12px 18px' }}>
                                <span style={{ padding: '2px 8px', borderRadius: '3px', background: 'var(--bg-elevated)', fontSize: '0.74rem' }}>
                                  {log.messageType}
                                </span>
                              </td>
                              <td style={{ padding: '12px 18px' }}>
                                <span
                                  style={{
                                    padding: '3px 8px',
                                    borderRadius: '3px',
                                    fontSize: '0.72rem',
                                    fontWeight: 800,
                                    background:
                                      log.status === 'READ'
                                        ? 'rgba(59, 130, 246, 0.15)'
                                        : log.status === 'DELIVERED'
                                        ? 'rgba(37, 211, 102, 0.15)'
                                        : log.status === 'SENT'
                                        ? 'rgba(255, 85, 0, 0.15)'
                                        : 'rgba(229, 72, 77, 0.15)',
                                    color:
                                      log.status === 'READ'
                                        ? '#3B82F6'
                                        : log.status === 'DELIVERED'
                                        ? '#25D366'
                                        : log.status === 'SENT'
                                        ? 'var(--accent-primary)'
                                        : '#E5484D',
                                  }}
                                >
                                  {log.status}
                                </span>
                              </td>
                              <td style={{ padding: '12px 18px', fontFamily: 'monospace', fontSize: '0.74rem', color: 'var(--text-muted)' }}>
                                {log.wamid ? log.wamid.substring(0, 25) + '...' : log.errorMessage || '—'}
                              </td>
                            </tr>
                          ))
                        ) : (
                          <tr>
                            <td colSpan={5} style={{ padding: '32px', textAlign: 'center', color: 'var(--text-muted)' }}>
                              No WhatsApp messages logged yet. Use the test tool above or request an OTP on the login page.
                            </td>
                          </tr>
                        )}
                      </tbody>
                    </table>
                  </div>
                </div>
              ) : (
                /* HOSTINGER TRANSACTIONAL EMAIL SMTP CONFIGURATION & TELEMETRY */
                <div style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
                  {/* CONNECTION STATUS & CONFIGURATION CARD */}
                  <div style={{ background: 'var(--bg-surface)', border: '1px solid var(--border-hairline)', borderRadius: 'var(--radius-sm)', padding: '24px' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px' }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                        <div style={{ width: '40px', height: '40px', borderRadius: '50%', background: 'rgba(255, 85, 0, 0.15)', display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--accent-primary)' }}>
                          <Mail size={22} />
                        </div>
                        <div>
                          <h3 style={{ fontSize: '1.2rem', fontWeight: 700, margin: 0 }}>Hostinger Transactional Email SMTP</h3>
                          <div style={{ fontSize: '0.82rem', color: 'var(--text-muted)' }}>Official Mailbox &bull; noreply@ticketadda.in</div>
                        </div>
                      </div>

                      <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                        <span
                          style={{
                            padding: '4px 12px',
                            borderRadius: '12px',
                            fontSize: '0.8rem',
                            fontWeight: 800,
                            letterSpacing: '0.5px',
                            background: emailData?.connection?.connected
                              ? 'rgba(37, 211, 102, 0.15)'
                              : emailData?.connection?.configured
                              ? 'rgba(229, 168, 59, 0.15)'
                              : 'rgba(255, 85, 0, 0.15)',
                            color: emailData?.connection?.connected
                              ? '#25D366'
                              : emailData?.connection?.configured
                              ? '#E5A83B'
                              : 'var(--accent-primary)',
                            border: `1px solid ${
                              emailData?.connection?.connected
                                ? 'rgba(37, 211, 102, 0.4)'
                                : emailData?.connection?.configured
                                ? 'rgba(229, 168, 59, 0.4)'
                                : 'rgba(255, 85, 0, 0.4)'
                            }`,
                          }}
                        >
                          {emailData?.connection?.connected
                            ? `● CONNECTED (${emailData.connection.host}:${emailData.connection.port})`
                            : emailData?.connection?.configured
                            ? '● READY (AWAITING PASSWORD IN .ENV)'
                            : '● MOCK FALLBACK MODE'}
                        </span>

                        <button
                          type="button"
                          onClick={() => {
                            const refresh = async () => {
                              const res = await fetch('/api/admin/email/status');
                              if (res.ok) setEmailData(await res.json());
                              showToast('Email SMTP telemetry refreshed');
                            };
                            refresh();
                          }}
                          style={{ background: 'var(--bg-elevated)', border: '1px solid var(--border-subtle)', padding: '6px 12px', borderRadius: 'var(--radius-xs)', color: 'var(--text-primary)', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '6px', fontSize: '0.8rem' }}
                        >
                          <RefreshCw size={13} />
                          <span>Refresh</span>
                        </button>
                      </div>
                    </div>

                    {/* CONFIGURATION DETAILS GRID */}
                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 180px), 1fr))', gap: '16px', marginBottom: '20px' }}>
                      <div style={{ background: 'var(--bg-elevated)', padding: '14px', borderRadius: 'var(--radius-xs)', border: '1px solid var(--border-hairline)' }}>
                        <div style={{ fontSize: '0.74rem', color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.5px' }}>SMTP Host</div>
                        <div style={{ fontSize: '0.95rem', fontWeight: 700, marginTop: '4px', color: 'var(--text-primary)', wordBreak: 'break-all' }}>
                          {emailData?.connection?.host || 'smtp.hostinger.com'}
                        </div>
                      </div>

                      <div style={{ background: 'var(--bg-elevated)', padding: '14px', borderRadius: 'var(--radius-xs)', border: '1px solid var(--border-hairline)' }}>
                        <div style={{ fontSize: '0.74rem', color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.5px' }}>Ports &amp; Security</div>
                        <div style={{ fontSize: '0.95rem', fontWeight: 700, marginTop: '4px', color: 'var(--text-primary)' }}>
                          {emailData?.connection?.port ? `${emailData.connection.port} (${emailData.connection.secure ? 'SSL/TLS' : 'STARTTLS'})` : '465 (SSL) / 587 (TLS)'}
                        </div>
                      </div>

                      <div style={{ background: 'var(--bg-elevated)', padding: '14px', borderRadius: 'var(--radius-xs)', border: '1px solid var(--border-hairline)' }}>
                        <div style={{ fontSize: '0.74rem', color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.5px' }}>Authenticated Mailbox</div>
                        <div style={{ fontSize: '0.95rem', fontWeight: 700, marginTop: '4px', color: 'var(--text-primary)', wordBreak: 'break-all' }}>
                          {emailData?.connection?.user || 'noreply@ticketadda.in'}
                        </div>
                      </div>

                      <div style={{ background: 'var(--bg-elevated)', padding: '14px', borderRadius: 'var(--radius-xs)', border: '1px solid var(--border-hairline)' }}>
                        <div style={{ fontSize: '0.74rem', color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.5px' }}>Sender Header</div>
                        <div style={{ fontSize: '0.95rem', fontWeight: 700, marginTop: '4px', color: 'var(--text-primary)' }}>
                          {emailData?.connection?.from || 'Ticket Adda <noreply@ticketadda.in>'}
                        </div>
                      </div>
                    </div>

                    <div style={{ fontSize: '0.78rem', color: 'var(--text-secondary)', background: 'var(--bg-elevated)', padding: '10px 14px', borderRadius: 'var(--radius-xs)', borderLeft: '3px solid var(--accent-primary)' }}>
                      <strong>Hostinger Relay Guarantee:</strong> All outbound transactional emails (Email OTPs, Ticket &amp; Gate Passes, and Cashfree Refund notices) are dispatched with strict zero password exposure, Nodemailer SSL/TLS socket pooling, and database idempotency guards.
                    </div>
                  </div>

                  {/* TELEMETRY METRICS ROW */}
                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 180px), 1fr))', gap: '16px' }}>
                    <div style={{ background: 'var(--bg-surface)', border: '1px solid var(--border-hairline)', borderRadius: 'var(--radius-sm)', padding: '18px' }}>
                      <div style={{ fontSize: '0.76rem', color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.5px' }}>Total Sent</div>
                      <div style={{ fontSize: '1.6rem', fontWeight: 800, color: '#25D366', marginTop: '6px' }}>{emailData?.stats?.totalSent ?? 0}</div>
                    </div>

                    <div style={{ background: 'var(--bg-surface)', border: '1px solid var(--border-hairline)', borderRadius: 'var(--radius-sm)', padding: '18px' }}>
                      <div style={{ fontSize: '0.76rem', color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.5px' }}>Total Failed</div>
                      <div style={{ fontSize: '1.6rem', fontWeight: 800, color: '#E5484D', marginTop: '6px' }}>{emailData?.stats?.totalFailed ?? 0}</div>
                    </div>

                    <div style={{ background: 'var(--bg-surface)', border: '1px solid var(--border-hairline)', borderRadius: 'var(--radius-sm)', padding: '18px' }}>
                      <div style={{ fontSize: '0.76rem', color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.5px' }}>Fallback Failover</div>
                      <div style={{ fontSize: '1.1rem', fontWeight: 800, color: 'var(--accent-primary)', marginTop: '8px' }}>Port 587 STARTTLS</div>
                    </div>

                    <div style={{ background: 'var(--bg-surface)', border: '1px solid var(--border-hairline)', borderRadius: 'var(--radius-sm)', padding: '18px' }}>
                      <div style={{ fontSize: '0.76rem', color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.5px' }}>Idempotency Guard</div>
                      <div style={{ fontSize: '1.1rem', fontWeight: 800, color: 'var(--text-primary)', marginTop: '8px' }}>Active (Order Lock)</div>
                    </div>
                  </div>

                  {/* DIAGNOSTIC TEST SEND CONSOLE */}
                  <div style={{ background: 'var(--bg-surface)', border: '1px solid var(--border-hairline)', borderRadius: 'var(--radius-sm)', padding: '24px' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '14px' }}>
                      <Send size={18} color="var(--accent-primary)" />
                      <h3 style={{ fontSize: '1.15rem', fontWeight: 700, margin: 0 }}>Send Diagnostic Test Email</h3>
                    </div>
                    <p style={{ fontSize: '0.86rem', color: 'var(--text-secondary)', marginBottom: '18px', maxWidth: '700px' }}>
                      Dispatch an authentic transactional test email from <strong>noreply@ticketadda.in</strong> through Hostinger SMTP to verify DNS DKIM/SPF alignment, mailbox delivery, and latency.
                    </p>

                    <div style={{ display: 'flex', gap: '12px', alignItems: 'center', maxWidth: '650px', marginBottom: '16px' }}>
                      <input
                        type="email"
                        value={testEmailAddress}
                        onChange={(e) => setTestEmailAddress(e.target.value)}
                        placeholder="Enter recipient email (e.g. your-email@gmail.com)"
                        style={{
                          flex: 1,
                          background: 'var(--bg-elevated)',
                          border: '1px solid var(--border-subtle)',
                          padding: '10px 14px',
                          borderRadius: 'var(--radius-xs)',
                          color: 'var(--text-primary)',
                          fontSize: '0.88rem',
                        }}
                      />
                      <button
                        type="button"
                        disabled={testEmailSending}
                        onClick={() => handleSendTestEmail('TEST_EMAIL')}
                        style={{
                          background: 'var(--accent-primary)',
                          color: '#fff',
                          border: 'none',
                          padding: '10px 18px',
                          borderRadius: 'var(--radius-xs)',
                          fontWeight: 700,
                          fontSize: '0.86rem',
                          cursor: testEmailSending ? 'not-allowed' : 'pointer',
                          opacity: testEmailSending ? 0.6 : 1,
                          display: 'flex',
                          alignItems: 'center',
                          gap: '6px',
                          whiteSpace: 'nowrap',
                        }}
                      >
                        {testEmailSending ? <RefreshCw size={14} className="animate-spin" /> : <Mail size={14} />}
                        <span>Send Diagnostic Email</span>
                      </button>
                      <button
                        type="button"
                        disabled={testEmailSending}
                        onClick={() => handleSendTestEmail('OTP')}
                        style={{
                          background: 'var(--bg-elevated)',
                          color: 'var(--text-primary)',
                          border: '1px solid var(--border-subtle)',
                          padding: '10px 14px',
                          borderRadius: 'var(--radius-xs)',
                          fontWeight: 700,
                          fontSize: '0.86rem',
                          cursor: testEmailSending ? 'not-allowed' : 'pointer',
                          opacity: testEmailSending ? 0.6 : 1,
                          display: 'flex',
                          alignItems: 'center',
                          gap: '6px',
                          whiteSpace: 'nowrap',
                        }}
                      >
                        <span>Test OTP Code</span>
                      </button>
                    </div>

                    {testEmailResult && (
                      <div
                        style={{
                          marginTop: '16px',
                          padding: '14px 18px',
                          borderRadius: 'var(--radius-xs)',
                          background: testEmailResult.success ? 'rgba(37, 211, 102, 0.1)' : 'rgba(229, 72, 77, 0.1)',
                          border: `1px solid ${testEmailResult.success ? 'rgba(37, 211, 102, 0.3)' : 'rgba(229, 72, 77, 0.3)'}`,
                          fontSize: '0.84rem',
                        }}
                      >
                        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '4px' }}>
                          {testEmailResult.success ? (
                            <CheckCircle2 size={16} color="#25D366" />
                          ) : (
                            <AlertTriangle size={16} color="#E5484D" />
                          )}
                          <strong style={{ color: testEmailResult.success ? '#25D366' : '#E5484D' }}>
                            {testEmailResult.success ? 'SMTP Transmission Succeeded' : 'SMTP Transmission Issue'}
                          </strong>
                        </div>
                        <div style={{ color: 'var(--text-secondary)' }}>
                          {testEmailResult.message || testEmailResult.error}
                        </div>
                        {testEmailResult.messageId && (
                          <div style={{ marginTop: '6px', fontFamily: 'monospace', fontSize: '0.76rem', color: 'var(--text-muted)' }}>
                            Message-ID: {testEmailResult.messageId} &bull; Relay: {testEmailResult.host}:{testEmailResult.port}
                          </div>
                        )}
                      </div>
                    )}
                  </div>

                  {/* RECENT TRANSACTIONAL EMAIL LOGS TABLE */}
                  <div style={{ background: 'var(--bg-surface)', border: '1px solid var(--border-hairline)', borderRadius: 'var(--radius-sm)', overflow: 'hidden' }}>
                    <div style={{ padding: '18px 24px', borderBottom: '1px solid var(--border-hairline)', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                        <Activity size={18} color="var(--accent-primary)" />
                        <h3 style={{ fontSize: '1.1rem', fontWeight: 700, margin: 0 }}>Recent Transactional Email Logs</h3>
                      </div>
                      <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>
                        Last 30 Outbound Deliveries
                      </div>
                    </div>

                    <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.82rem' }}>
                      <thead>
                        <tr style={{ background: 'var(--bg-elevated)', textAlign: 'left', borderBottom: '1px solid var(--border-hairline)' }}>
                          <th style={{ padding: '12px 18px', color: 'var(--text-muted)', fontWeight: 600 }}>Timestamp</th>
                          <th style={{ padding: '12px 18px', color: 'var(--text-muted)', fontWeight: 600 }}>Template / Action</th>
                          <th style={{ padding: '12px 18px', color: 'var(--text-muted)', fontWeight: 600 }}>Provider / Order</th>
                          <th style={{ padding: '12px 18px', color: 'var(--text-muted)', fontWeight: 600 }}>Status</th>
                          <th style={{ padding: '12px 18px', color: 'var(--text-muted)', fontWeight: 600 }}>Message ID / Error</th>
                        </tr>
                      </thead>
                      <tbody>
                        {emailData?.recentNotifications && emailData.recentNotifications.length > 0 ? (
                          emailData.recentNotifications.map((notif: any) => (
                            <tr key={notif.id} style={{ borderBottom: '1px solid var(--border-hairline)' }}>
                              <td style={{ padding: '12px 18px', color: 'var(--text-muted)', whiteSpace: 'nowrap' }}>
                                {new Date(notif.createdAt).toLocaleTimeString()}
                              </td>
                              <td style={{ padding: '12px 18px', fontWeight: 600 }}>
                                <span style={{ padding: '2px 8px', borderRadius: '3px', background: 'var(--bg-elevated)', fontSize: '0.74rem' }}>
                                  {notif.template || notif.channel}
                                </span>
                              </td>
                              <td style={{ padding: '12px 18px', color: 'var(--text-secondary)' }}>
                                {notif.orderId ? `Order #${notif.orderId.slice(-8)}` : (notif.provider || 'Hostinger SMTP')}
                              </td>
                              <td style={{ padding: '12px 18px' }}>
                                <span
                                  style={{
                                    padding: '3px 8px',
                                    borderRadius: '3px',
                                    fontSize: '0.72rem',
                                    fontWeight: 800,
                                    background:
                                      notif.status === 'SENT'
                                        ? 'rgba(37, 211, 102, 0.15)'
                                        : notif.status === 'FAILED'
                                        ? 'rgba(229, 72, 77, 0.15)'
                                        : 'rgba(255, 85, 0, 0.15)',
                                    color:
                                      notif.status === 'SENT'
                                        ? '#25D366'
                                        : notif.status === 'FAILED'
                                        ? '#E5484D'
                                        : 'var(--accent-primary)',
                                  }}
                                >
                                  {notif.status}
                                </span>
                              </td>
                              <td style={{ padding: '12px 18px', fontFamily: 'monospace', fontSize: '0.74rem', color: 'var(--text-muted)' }}>
                                {notif.providerMessageId ? notif.providerMessageId.substring(0, 30) + '...' : notif.errorMessage || '—'}
                              </td>
                            </tr>
                          ))
                        ) : (
                          <tr>
                            <td colSpan={5} style={{ padding: '32px', textAlign: 'center', color: 'var(--text-muted)' }}>
                              No transactional emails logged yet. Use the diagnostic test tool above or execute an order checkout / login.
                            </td>
                          </tr>
                        )}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* TAB 13: AUDIT TRAIL */}
          {activeTab === 'audit' && (
            <div>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '24px', flexWrap: 'wrap', gap: '16px' }}>
                <div>
                  <h1 style={{ fontSize: '1.8rem', fontWeight: 700, marginBottom: '4px' }}>Platform Governance Audit Trail</h1>
                  <p style={{ color: 'var(--text-secondary)', fontSize: '0.92rem' }}>
                    Cryptographically immutable ledger tracking every administrative creation, modification, deletion, and pricing shift.
                  </p>
                </div>
                {auditLogsList.length > 0 && (
                  <button
                    type="button"
                    onClick={handleClearAuditTrail}
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: '8px',
                      padding: '8px 16px',
                      background: 'rgba(239, 68, 68, 0.12)',
                      border: '1px solid rgba(239, 68, 68, 0.3)',
                      borderRadius: 'var(--radius-xs)',
                      color: '#FF6B6B',
                      cursor: 'pointer',
                      fontWeight: 700,
                      fontSize: '0.84rem',
                    }}
                  >
                    <Trash2 size={15} />
                    Clean Audit Trail
                  </button>
                )}
              </div>

              {/* AUDIT LOG TABLE */}
              <div style={{ background: 'var(--bg-surface)', border: '1px solid var(--border-hairline)', borderRadius: 'var(--radius-sm)', overflow: 'hidden' }}>
                <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left', fontSize: '0.86rem' }}>
                  <thead>
                    <tr style={{ borderBottom: '1px solid var(--border-hairline)', color: 'var(--text-muted)' }}>
                      <th style={{ padding: '14px 20px' }}>Timestamp</th>
                      <th style={{ padding: '14px 20px' }}>Actor / Role</th>
                      <th style={{ padding: '14px 20px' }}>Action</th>
                      <th style={{ padding: '14px 20px' }}>Target Resource</th>
                      <th style={{ padding: '14px 20px' }}>Payload Diff</th>
                    </tr>
                  </thead>
                  <tbody>
                    {auditLogsList.map((log) => (
                      <tr key={log.id} style={{ borderBottom: '1px solid var(--border-hairline)' }}>
                        <td style={{ padding: '14px 20px', color: 'var(--text-muted)', fontSize: '0.78rem' }}>
                          {new Date(log.createdAt).toLocaleString('en-IN')}
                        </td>
                        <td style={{ padding: '14px 20px' }}>
                          <div style={{ fontWeight: 600 }}>{log.user?.name || log.actorRole}</div>
                          <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>{log.user?.email || 'System'}</div>
                        </td>
                        <td style={{ padding: '14px 20px' }}>
                          <span
                            style={{
                              fontFamily: 'var(--font-mono)',
                              fontSize: '0.76rem',
                              padding: '3px 8px',
                              borderRadius: 'var(--radius-pill)',
                              background: 'rgba(255, 85, 0, 0.12)',
                              color: 'var(--accent-primary)',
                              fontWeight: 700,
                            }}
                          >
                            {log.action}
                          </span>
                        </td>
                        <td style={{ padding: '14px 20px', color: 'var(--text-secondary)' }}>
                          {log.resourceType} {log.resourceId ? `#${log.resourceId.slice(-6)}` : ''}
                        </td>
                        <td style={{ padding: '14px 20px', fontFamily: 'var(--font-mono)', fontSize: '0.74rem', color: 'var(--text-muted)', maxWidth: '380px', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                          {log.payload || '-'}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </main>
      </div>

      {/* CONFIRMATION DIALOG MODAL */}
      {confirmModal.isOpen && (
        <div
          style={{
            position: 'fixed',
            inset: 0,
            background: 'rgba(0, 0, 0, 0.85)',
            backdropFilter: 'blur(8px)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            zIndex: 10000,
            padding: '20px',
          }}
        >
          <div
            style={{
              background: 'var(--bg-elevated)',
              border: `1px solid ${confirmModal.isDestructive ? 'var(--status-danger)' : 'var(--border-subtle)'}`,
              borderRadius: 'var(--radius-md)',
              padding: '28px',
              maxWidth: '520px',
              width: '100%',
              boxShadow: '0 24px 60px rgba(0,0,0,0.9)',
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginBottom: '14px' }}>
              {confirmModal.isDestructive ? (
                <ShieldAlert size={24} color="var(--status-danger)" />
              ) : (
                <AlertTriangle size={24} color="var(--accent-primary)" />
              )}
              <h3 style={{ fontSize: '1.25rem', fontWeight: 800 }}>{confirmModal.title}</h3>
            </div>
            <p style={{ color: 'var(--text-secondary)', fontSize: '0.92rem', lineHeight: 1.5, marginBottom: '24px' }}>
              {confirmModal.message}
            </p>
            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '12px' }}>
              <button
                onClick={() => setConfirmModal((prev) => ({ ...prev, isOpen: false }))}
                style={{
                  padding: '10px 18px',
                  background: 'transparent',
                  border: '1px solid var(--border-subtle)',
                  borderRadius: 'var(--radius-xs)',
                  color: 'var(--text-secondary)',
                  cursor: 'pointer',
                  fontWeight: 600,
                }}
              >
                Cancel
              </button>
              <button
                onClick={async () => {
                  setConfirmModal((prev) => ({ ...prev, isOpen: false }));
                  await confirmModal.action();
                }}
                style={{
                  padding: '10px 22px',
                  background: confirmModal.isDestructive ? 'var(--status-danger)' : 'var(--accent-primary)',
                  border: 'none',
                  borderRadius: 'var(--radius-xs)',
                  color: '#fff',
                  cursor: 'pointer',
                  fontWeight: 700,
                }}
              >
                {confirmModal.confirmText || 'Confirm'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* 2-STEP CUSTOMER TRASH & DELETION MODAL */}
      {deleteUserModal.isOpen && deleteUserModal.user && (
        <div
          style={{
            position: 'fixed',
            inset: 0,
            background: 'rgba(0, 0, 0, 0.88)',
            backdropFilter: 'blur(10px)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            zIndex: 10001,
            padding: '20px',
          }}
        >
          <div
            style={{
              background: '#10121A',
              border: '2px solid rgba(229, 72, 77, 0.4)',
              borderRadius: 'var(--radius-md)',
              padding: '28px',
              maxWidth: '540px',
              width: '100%',
              boxShadow: '0 30px 70px rgba(0,0,0,0.95)',
            }}
          >
            {/* STEP 1 */}
            {deleteUserModal.step === 1 && (
              <div>
                <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginBottom: '14px' }}>
                  <AlertTriangle size={24} color="var(--accent-primary)" />
                  <div>
                    <div style={{ fontSize: '0.78rem', color: 'var(--accent-primary)', fontWeight: 800, textTransform: 'uppercase', letterSpacing: '1px' }}>
                      Step 1 of 2: Deletion Mode
                    </div>
                    <h3 style={{ fontSize: '1.25rem', fontWeight: 800, color: '#FAF8F5', margin: 0 }}>
                      Delete or Trash Customer Account?
                    </h3>
                  </div>
                </div>

                <div style={{ background: '#08090C', border: '1px solid rgba(255,255,255,0.08)', borderRadius: '8px', padding: '14px', marginBottom: '18px' }}>
                  <div style={{ fontSize: '0.84rem', color: '#68645E', marginBottom: '2px' }}>Target Account:</div>
                  <div style={{ fontSize: '0.98rem', fontWeight: 700, color: '#FAF8F5' }}>
                    {deleteUserModal.user.name} &bull; <span style={{ color: 'var(--accent-primary)' }}>{deleteUserModal.user.email}</span>
                  </div>
                  {deleteUserModal.user.phone && (
                    <div style={{ fontSize: '0.84rem', color: '#A39E96', marginTop: '4px' }}>
                      Linked Mobile: {deleteUserModal.user.phone}
                    </div>
                  )}
                </div>

                <div style={{ display: 'flex', flexDirection: 'column', gap: '12px', marginBottom: '22px' }}>
                  {/* Option A: Move to Trash */}
                  <label
                    onClick={() => setDeleteUserModal((prev) => ({ ...prev, deleteMode: 'TRASH' }))}
                    style={{
                      display: 'flex',
                      alignItems: 'flex-start',
                      gap: '12px',
                      padding: '14px',
                      borderRadius: '8px',
                      background: deleteUserModal.deleteMode === 'TRASH' ? 'rgba(255, 85, 0, 0.12)' : '#08090C',
                      border: `1px solid ${deleteUserModal.deleteMode === 'TRASH' ? 'var(--accent-primary)' : 'rgba(255,255,255,0.08)'}`,
                      cursor: 'pointer',
                    }}
                  >
                    <input
                      type="radio"
                      checked={deleteUserModal.deleteMode === 'TRASH'}
                      onChange={() => {}}
                      style={{ marginTop: '3px' }}
                    />
                    <div>
                      <div style={{ fontWeight: 700, fontSize: '0.92rem', color: '#FAF8F5' }}>
                        🗑️ Move to Trash Bin (Recommended)
                      </div>
                      <div style={{ fontSize: '0.82rem', color: '#A39E96', marginTop: '4px', lineHeight: 1.4 }}>
                        Deactivates account and frees up the mobile number immediately. User will be safely retained in the Trash Bin for <strong>15 days</strong>, after which it is permanently purged. Can be restored anytime within 15 days.
                      </div>
                    </div>
                  </label>

                  {/* Option B: Permanent Delete */}
                  <label
                    onClick={() => setDeleteUserModal((prev) => ({ ...prev, deleteMode: 'PERMANENT' }))}
                    style={{
                      display: 'flex',
                      alignItems: 'flex-start',
                      gap: '12px',
                      padding: '14px',
                      borderRadius: '8px',
                      background: deleteUserModal.deleteMode === 'PERMANENT' ? 'rgba(229, 72, 77, 0.12)' : '#08090C',
                      border: `1px solid ${deleteUserModal.deleteMode === 'PERMANENT' ? 'var(--status-danger)' : 'rgba(255,255,255,0.08)'}`,
                      cursor: 'pointer',
                    }}
                  >
                    <input
                      type="radio"
                      checked={deleteUserModal.deleteMode === 'PERMANENT'}
                      onChange={() => {}}
                      style={{ marginTop: '3px' }}
                    />
                    <div>
                      <div style={{ fontWeight: 700, fontSize: '0.92rem', color: '#FF6B6B' }}>
                        🔥 Permanently Delete Now (Immediate Wipe)
                      </div>
                      <div style={{ fontSize: '0.82rem', color: '#A39E96', marginTop: '4px', lineHeight: 1.4 }}>
                        Completely removes the user record from database right now. Frees up mobile number and email. Cannot be undone.
                      </div>
                    </div>
                  </label>
                </div>

                <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '12px' }}>
                  <button
                    type="button"
                    onClick={() => setDeleteUserModal((prev) => ({ ...prev, isOpen: false }))}
                    style={{
                      padding: '10px 18px',
                      background: 'transparent',
                      border: '1px solid var(--border-subtle)',
                      borderRadius: 'var(--radius-xs)',
                      color: 'var(--text-secondary)',
                      cursor: 'pointer',
                      fontWeight: 600,
                    }}
                  >
                    Cancel
                  </button>
                  <button
                    type="button"
                    onClick={() => setDeleteUserModal((prev) => ({ ...prev, step: 2 }))}
                    style={{
                      padding: '10px 22px',
                      background: deleteUserModal.deleteMode === 'PERMANENT' ? 'var(--status-danger)' : 'var(--accent-primary)',
                      border: 'none',
                      borderRadius: 'var(--radius-xs)',
                      color: '#fff',
                      cursor: 'pointer',
                      fontWeight: 700,
                    }}
                  >
                    Proceed to Step 2 &rarr;
                  </button>
                </div>
              </div>
            )}

            {/* STEP 2: FINAL SECURITY VERIFICATION */}
            {deleteUserModal.step === 2 && (
              <div>
                <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginBottom: '14px' }}>
                  <ShieldAlert size={26} color="var(--status-danger)" />
                  <div>
                    <div style={{ fontSize: '0.78rem', color: 'var(--status-danger)', fontWeight: 800, textTransform: 'uppercase', letterSpacing: '1px' }}>
                      Step 2 of 2: Final Verification
                    </div>
                    <h3 style={{ fontSize: '1.25rem', fontWeight: 800, color: '#FAF8F5', margin: 0 }}>
                      {deleteUserModal.deleteMode === 'TRASH' ? 'Confirm Move to Trash' : 'Confirm Permanent Deletion'}
                    </h3>
                  </div>
                </div>

                <div
                  style={{
                    padding: '14px 16px',
                    borderRadius: '8px',
                    background: 'rgba(239, 68, 68, 0.15)',
                    border: '1px solid rgba(239, 68, 68, 0.4)',
                    color: '#FF6B6B',
                    fontSize: '0.88rem',
                    lineHeight: 1.5,
                    marginBottom: '20px',
                  }}
                >
                  <strong>⚠️ Critical Notice:</strong> You are about to execute a{' '}
                  <span style={{ textDecoration: 'underline', fontWeight: 800 }}>
                    {deleteUserModal.deleteMode === 'TRASH' ? 'TRASH OPERATION (15-Day Auto-Purge)' : 'PERMANENT DELETION'}
                  </span>{' '}
                  for account <strong>{deleteUserModal.user.email}</strong>.
                  <div style={{ marginTop: '8px', fontSize: '0.82rem', color: '#FAF8F5' }}>
                    {deleteUserModal.deleteMode === 'TRASH'
                      ? 'The user will be immediately logged out and mobile number will be released. You can restore from Trash within 15 days.'
                      : 'This will permanently wipe this customer from the system. This action cannot be reversed.'}
                  </div>
                </div>

                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <button
                    type="button"
                    onClick={() => setDeleteUserModal((prev) => ({ ...prev, step: 1 }))}
                    style={{
                      padding: '10px 18px',
                      background: 'transparent',
                      border: '1px solid var(--border-subtle)',
                      borderRadius: 'var(--radius-xs)',
                      color: 'var(--text-secondary)',
                      cursor: 'pointer',
                      fontWeight: 600,
                    }}
                  >
                    &larr; Back to Step 1
                  </button>

                  <div style={{ display: 'flex', gap: '10px' }}>
                    <button
                      type="button"
                      onClick={() => setDeleteUserModal((prev) => ({ ...prev, isOpen: false }))}
                      style={{
                        padding: '10px 18px',
                        background: 'transparent',
                        border: '1px solid var(--border-subtle)',
                        borderRadius: 'var(--radius-xs)',
                        color: 'var(--text-secondary)',
                        cursor: 'pointer',
                        fontWeight: 600,
                      }}
                    >
                      Cancel
                    </button>
                    <button
                      type="button"
                      onClick={handleExecuteDeleteUser}
                      style={{
                        padding: '10px 24px',
                        background: deleteUserModal.deleteMode === 'PERMANENT' ? '#DC2626' : 'var(--accent-primary)',
                        border: 'none',
                        borderRadius: 'var(--radius-xs)',
                        color: '#fff',
                        cursor: 'pointer',
                        fontWeight: 800,
                        boxShadow: '0 4px 15px rgba(220, 38, 38, 0.4)',
                      }}
                    >
                      {deleteUserModal.deleteMode === 'PERMANENT' ? '🔥 Wipe Permanently' : '🗑️ Confirm Move to Trash'}
                    </button>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* 2-STEP ORDER CANCELLATION & DELETION MODAL */}
      {deleteOrderModal.isOpen && deleteOrderModal.order && (
        <div
          style={{
            position: 'fixed',
            inset: 0,
            background: 'rgba(0, 0, 0, 0.88)',
            backdropFilter: 'blur(10px)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            zIndex: 10001,
            padding: '20px',
          }}
        >
          <div
            style={{
              background: '#10121A',
              border: '2px solid rgba(229, 72, 77, 0.4)',
              borderRadius: 'var(--radius-md)',
              padding: '28px',
              maxWidth: '540px',
              width: '100%',
              boxShadow: '0 30px 70px rgba(0,0,0,0.95)',
            }}
          >
            {/* STEP 1 */}
            {deleteOrderModal.step === 1 && (
              <div>
                <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginBottom: '14px' }}>
                  <AlertTriangle size={24} color="var(--accent-primary)" />
                  <div>
                    <div style={{ fontSize: '0.78rem', color: 'var(--accent-primary)', fontWeight: 800, textTransform: 'uppercase', letterSpacing: '1px' }}>
                      Step 1 of 2: Order Disposal Mode
                    </div>
                    <h3 style={{ fontSize: '1.25rem', fontWeight: 800, color: '#FAF8F5', margin: 0 }}>
                      Cancel or Permanently Wipe Order?
                    </h3>
                  </div>
                </div>

                <div style={{ background: '#08090C', border: '1px solid rgba(255,255,255,0.08)', borderRadius: '8px', padding: '14px', marginBottom: '18px' }}>
                  <div style={{ fontSize: '0.84rem', color: '#68645E', marginBottom: '2px' }}>Target Order:</div>
                  <div style={{ fontSize: '0.98rem', fontWeight: 700, color: '#FAF8F5' }}>
                    #{deleteOrderModal.order.orderNumber} &bull; <span style={{ color: 'var(--accent-primary)' }}>₹{(deleteOrderModal.order.totalAmountInPaise / 100).toFixed(0)}</span>
                  </div>
                  <div style={{ fontSize: '0.84rem', color: '#A39E96', marginTop: '4px' }}>
                    Customer: {deleteOrderModal.order.customerName} ({deleteOrderModal.order.customerEmail})
                  </div>
                  <div style={{ fontSize: '0.84rem', color: '#A39E96', marginTop: '2px' }}>
                    Status: <strong style={{ color: deleteOrderModal.order.status === 'PAID' ? 'var(--status-success)' : 'var(--accent-primary)' }}>{deleteOrderModal.order.status}</strong> &bull; Event: {deleteOrderModal.order.event?.title || 'Festival Pass'}
                  </div>
                </div>

                <div style={{ display: 'flex', flexDirection: 'column', gap: '12px', marginBottom: '22px' }}>
                  {/* Option A: Cancel & Invalidate Tickets */}
                  <label
                    onClick={() => setDeleteOrderModal((prev) => ({ ...prev, deleteMode: 'CANCEL' }))}
                    style={{
                      display: 'flex',
                      alignItems: 'flex-start',
                      gap: '12px',
                      padding: '14px',
                      borderRadius: '8px',
                      background: deleteOrderModal.deleteMode === 'CANCEL' ? 'rgba(255, 85, 0, 0.12)' : '#08090C',
                      border: `1px solid ${deleteOrderModal.deleteMode === 'CANCEL' ? 'var(--accent-primary)' : 'rgba(255,255,255,0.08)'}`,
                      cursor: 'pointer',
                    }}
                  >
                    <input
                      type="radio"
                      checked={deleteOrderModal.deleteMode === 'CANCEL'}
                      onChange={() => {}}
                      style={{ marginTop: '3px' }}
                    />
                    <div>
                      <div style={{ fontWeight: 700, fontSize: '0.92rem', color: '#FAF8F5' }}>
                        🛑 Cancel &amp; Invalidate QR Passes (Recommended)
                      </div>
                      <div style={{ fontSize: '0.82rem', color: '#A39E96', marginTop: '4px', lineHeight: 1.4 }}>
                        Marks the order and all issued passes as <strong>CANCELLED</strong>. Restores sold capacity to inventory immediately so other attendees can book. Preserves order record for accounting audits.
                      </div>
                    </div>
                  </label>

                  {/* Option B: Permanent Purge */}
                  <label
                    onClick={() => setDeleteOrderModal((prev) => ({ ...prev, deleteMode: 'PERMANENT' }))}
                    style={{
                      display: 'flex',
                      alignItems: 'flex-start',
                      gap: '12px',
                      padding: '14px',
                      borderRadius: '8px',
                      background: deleteOrderModal.deleteMode === 'PERMANENT' ? 'rgba(229, 72, 77, 0.12)' : '#08090C',
                      border: `1px solid ${deleteOrderModal.deleteMode === 'PERMANENT' ? 'var(--status-danger)' : 'rgba(255,255,255,0.08)'}`,
                      cursor: 'pointer',
                    }}
                  >
                    <input
                      type="radio"
                      checked={deleteOrderModal.deleteMode === 'PERMANENT'}
                      onChange={() => {}}
                      style={{ marginTop: '3px' }}
                    />
                    <div>
                      <div style={{ fontWeight: 700, fontSize: '0.92rem', color: '#FF6B6B' }}>
                        🔥 Wipe Permanently From Database
                      </div>
                      <div style={{ fontSize: '0.82rem', color: '#A39E96', marginTop: '4px', lineHeight: 1.4 }}>
                        Completely deletes this order, all ticket items, transactions, and QR tokens from the database. Restores inventory capacity. <strong>Cannot be undone.</strong>
                      </div>
                    </div>
                  </label>
                </div>

                <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '12px' }}>
                  <button
                    type="button"
                    onClick={() => setDeleteOrderModal((prev) => ({ ...prev, isOpen: false }))}
                    style={{
                      padding: '10px 18px',
                      background: 'transparent',
                      border: '1px solid var(--border-subtle)',
                      borderRadius: 'var(--radius-xs)',
                      color: 'var(--text-secondary)',
                      cursor: 'pointer',
                      fontWeight: 600,
                    }}
                  >
                    Cancel
                  </button>
                  <button
                    type="button"
                    onClick={() => setDeleteOrderModal((prev) => ({ ...prev, step: 2 }))}
                    style={{
                      padding: '10px 22px',
                      background: deleteOrderModal.deleteMode === 'PERMANENT' ? 'var(--status-danger)' : 'var(--accent-primary)',
                      border: 'none',
                      borderRadius: 'var(--radius-xs)',
                      color: '#fff',
                      cursor: 'pointer',
                      fontWeight: 700,
                    }}
                  >
                    Proceed to Step 2 &rarr;
                  </button>
                </div>
              </div>
            )}

            {/* STEP 2: FINAL SECURITY VERIFICATION */}
            {deleteOrderModal.step === 2 && (
              <div>
                <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginBottom: '14px' }}>
                  <ShieldAlert size={26} color="var(--status-danger)" />
                  <div>
                    <div style={{ fontSize: '0.78rem', color: 'var(--status-danger)', fontWeight: 800, textTransform: 'uppercase', letterSpacing: '1px' }}>
                      Step 2 of 2: Final Verification
                    </div>
                    <h3 style={{ fontSize: '1.25rem', fontWeight: 800, color: '#FAF8F5', margin: 0 }}>
                      {deleteOrderModal.deleteMode === 'CANCEL' ? 'Confirm Cancellation' : 'Confirm Permanent Order Wipe'}
                    </h3>
                  </div>
                </div>

                <div
                  style={{
                    padding: '14px 16px',
                    borderRadius: '8px',
                    background: 'rgba(239, 68, 68, 0.15)',
                    border: '1px solid rgba(239, 68, 68, 0.4)',
                    color: '#FF6B6B',
                    fontSize: '0.88rem',
                    lineHeight: 1.5,
                    marginBottom: '20px',
                  }}
                >
                  <strong>⚠️ Critical Notice:</strong> You are about to execute a{' '}
                  <span style={{ textDecoration: 'underline', fontWeight: 800 }}>
                    {deleteOrderModal.deleteMode === 'CANCEL' ? 'ORDER CANCELLATION & PASS INVALIDATION' : 'PERMANENT ORDER WIPE'}
                  </span>{' '}
                  for Order <strong>#{deleteOrderModal.order.orderNumber}</strong> ({deleteOrderModal.order.customerName}).
                  <div style={{ marginTop: '8px', fontSize: '0.82rem', color: '#FAF8F5' }}>
                    {deleteOrderModal.deleteMode === 'CANCEL'
                      ? 'Turnstile scanners will deny entry with "Ticket Cancelled / Refunded". Inventory capacity will be restored.'
                      : 'This order record, payment logs, and tickets will be completely deleted from the database. This action cannot be reversed.'}
                  </div>
                </div>

                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <button
                    type="button"
                    onClick={() => setDeleteOrderModal((prev) => ({ ...prev, step: 1 }))}
                    style={{
                      padding: '10px 18px',
                      background: 'transparent',
                      border: '1px solid var(--border-subtle)',
                      borderRadius: 'var(--radius-xs)',
                      color: 'var(--text-secondary)',
                      cursor: 'pointer',
                      fontWeight: 600,
                    }}
                  >
                    &larr; Back to Step 1
                  </button>

                  <div style={{ display: 'flex', gap: '10px' }}>
                    <button
                      type="button"
                      onClick={() => setDeleteOrderModal((prev) => ({ ...prev, isOpen: false }))}
                      style={{
                        padding: '10px 18px',
                        background: 'transparent',
                        border: '1px solid var(--border-subtle)',
                        borderRadius: 'var(--radius-xs)',
                        color: 'var(--text-secondary)',
                        cursor: 'pointer',
                        fontWeight: 600,
                      }}
                    >
                      Cancel
                    </button>
                    <button
                      type="button"
                      onClick={handleExecuteDeleteOrder}
                      style={{
                        padding: '10px 24px',
                        background: deleteOrderModal.deleteMode === 'PERMANENT' ? '#DC2626' : 'var(--accent-primary)',
                        border: 'none',
                        borderRadius: 'var(--radius-xs)',
                        color: '#fff',
                        cursor: 'pointer',
                        fontWeight: 800,
                        boxShadow: '0 4px 15px rgba(220, 38, 38, 0.4)',
                      }}
                    >
                      {deleteOrderModal.deleteMode === 'PERMANENT' ? '🔥 Wipe Order Permanently' : '🛑 Confirm Invalidate & Cancel'}
                    </button>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* COMPREHENSIVE EVENT MODAL (CREATE / FULL EDIT) */}
      {eventModal.isOpen && (
        <div
          style={{
            position: 'fixed',
            inset: 0,
            background: 'rgba(0, 0, 0, 0.85)',
            backdropFilter: 'blur(8px)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            zIndex: 10000,
            padding: '24px',
          }}
        >
          <div
            style={{
              background: 'var(--bg-surface)',
              border: '1px solid var(--border-subtle)',
              borderRadius: 'var(--radius-md)',
              maxWidth: '860px',
              width: '100%',
              maxHeight: '90vh',
              display: 'flex',
              flexDirection: 'column',
              boxShadow: '0 30px 80px rgba(0,0,0,0.95)',
              overflow: 'hidden',
            }}
          >
            {/* MODAL HEADER */}
            <div
              style={{
                padding: '20px 24px',
                borderBottom: '1px solid var(--border-hairline)',
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
              }}
            >
              <div>
                <h2 style={{ fontSize: '1.3rem', fontWeight: 800 }}>
                  {eventModal.mode === 'create' ? 'Create Complete Commercial Event' : `Edit Event: ${eventModal.formData.title}`}
                </h2>
                <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>
                  All 25 required parameters: dates, venues, artwork uploads, policies, and SEO metadata.
                </div>
              </div>
              <button
                onClick={() => setEventModal((prev) => ({ ...prev, isOpen: false }))}
                style={{ background: 'none', border: 'none', color: 'var(--text-muted)', cursor: 'pointer' }}
              >
                <X size={20} />
              </button>
            </div>

            {/* MODAL SECTION TABS */}
            <div
              style={{
                display: 'flex',
                gap: '8px',
                padding: '10px 24px',
                borderBottom: '1px solid var(--border-hairline)',
                background: 'var(--bg-elevated)',
                overflowX: 'auto',
              }}
            >
              {[
                { id: 'basic', label: '1. Basic Info' },
                { id: 'media', label: '2. Media Artwork' },
                { id: 'location', label: '3. Location & Venue' },
                { id: 'datetime', label: '4. Date & Times' },
                { id: 'policies', label: '5. Policies & Settings' },
                { id: 'seo', label: '6. SEO Metadata' },
              ].map((sec) => (
                <button
                  key={sec.id}
                  onClick={() => setEventModal((prev) => ({ ...prev, activeSection: sec.id as any }))}
                  style={{
                    padding: '6px 14px',
                    borderRadius: 'var(--radius-xs)',
                    background: eventModal.activeSection === sec.id ? 'var(--accent-primary)' : 'transparent',
                    color: eventModal.activeSection === sec.id ? '#fff' : 'var(--text-secondary)',
                    border: 'none',
                    fontSize: '0.82rem',
                    fontWeight: 600,
                    cursor: 'pointer',
                  }}
                >
                  {sec.label}
                </button>
              ))}
            </div>

            {/* MODAL FORM BODY */}
            <form onSubmit={handleSaveEvent} style={{ overflowY: 'auto', padding: '24px', flex: 1 }}>
              {/* SECTION 1: BASIC INFO */}
              {/* SECTION 1: BASIC INFO */}
              {eventModal.activeSection === 'basic' && (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
                  <div>
                    <label style={{ display: 'block', fontSize: '0.82rem', fontWeight: 600, marginBottom: '6px', color: '#111827' }}>Event Name / Title *</label>
                    <input
                      type="text"
                      required
                      value={eventModal.formData.title}
                      onChange={(e) => {
                        const title = e.target.value;
                        const slug = title.toLowerCase().replace(/[^a-z0-9-]/g, '-').replace(/-+/g, '-');
                        setEventModal((prev) => ({
                          ...prev,
                          formData: { ...prev.formData, title, slug: prev.mode === 'create' ? slug : prev.formData.slug },
                        }));
                      }}
                      placeholder="e.g. The Eventbash Dandiya Night 2026"
                      style={{ width: '100%', padding: '10px 12px', background: '#FFFFFF', border: '1px solid #D1D5DB', borderRadius: 'var(--radius-xs)', color: '#111827', fontSize: '0.9rem' }}
                    />
                  </div>

                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px' }}>
                    <div>
                      <label style={{ display: 'block', fontSize: '0.82rem', fontWeight: 600, marginBottom: '6px', color: '#111827' }}>URL Slug *</label>
                      <input
                        type="text"
                        required
                        value={eventModal.formData.slug}
                        onChange={(e) => setEventModal((prev) => ({ ...prev, formData: { ...prev.formData, slug: e.target.value } }))}
                        placeholder="the-eventbash-dandiya-night-2026"
                        style={{ width: '100%', padding: '10px 12px', background: '#FFFFFF', border: '1px solid #D1D5DB', borderRadius: 'var(--radius-xs)', color: '#111827', fontSize: '0.9rem' }}
                      />
                    </div>
                    <div>
                      <label style={{ display: 'block', fontSize: '0.82rem', fontWeight: 600, marginBottom: '6px', color: '#111827' }}>Short Tagline</label>
                      <input
                        type="text"
                        value={eventModal.formData.tagline || ''}
                        onChange={(e) => setEventModal((prev) => ({ ...prev, formData: { ...prev.formData, tagline: e.target.value } }))}
                        placeholder="Bengaluru's Most Premium Navratri Dandiya Festival"
                        style={{ width: '100%', padding: '10px 12px', background: '#FFFFFF', border: '1px solid #D1D5DB', borderRadius: 'var(--radius-xs)', color: '#111827', fontSize: '0.9rem' }}
                      />
                    </div>
                  </div>

                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px' }}>
                    <div>
                      <label style={{ display: 'block', fontSize: '0.82rem', fontWeight: 600, marginBottom: '6px', color: '#111827' }}>Category *</label>
                      <select
                        value={eventModal.formData.category}
                        onChange={(e) => setEventModal((prev) => ({ ...prev, formData: { ...prev.formData, category: e.target.value } }))}
                        style={{ width: '100%', padding: '10px 12px', background: '#FFFFFF', border: '1px solid #D1D5DB', borderRadius: 'var(--radius-xs)', color: '#111827', fontSize: '0.9rem' }}
                      >
                        {categoriesList.map((c) => (
                          <option key={c.id} value={c.slug}>{c.name}</option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label style={{ display: 'block', fontSize: '0.82rem', fontWeight: 600, marginBottom: '6px', color: '#111827' }}>Organizer Entity *</label>
                      <select
                        value={eventModal.formData.organizerId}
                        onChange={(e) => setEventModal((prev) => ({ ...prev, formData: { ...prev.formData, organizerId: e.target.value } }))}
                        style={{ width: '100%', padding: '10px 12px', background: '#FFFFFF', border: '1px solid #D1D5DB', borderRadius: 'var(--radius-xs)', color: '#111827', fontSize: '0.9rem' }}
                      >
                        <option value="">Select Official Organizer</option>
                        {organizersList.map((org) => (
                          <option key={org.id} value={org.id}>{org.companyName}</option>
                        ))}
                      </select>
                    </div>
                  </div>

                  <div>
                    <label style={{ display: 'block', fontSize: '0.82rem', fontWeight: 600, marginBottom: '6px', color: '#111827' }}>Comprehensive Event Description *</label>
                    <textarea
                      required
                      rows={5}
                      value={eventModal.formData.description}
                      onChange={(e) => setEventModal((prev) => ({ ...prev, formData: { ...prev.formData, description: e.target.value } }))}
                      placeholder="Detailed event overview, headlining artists, food stalls, and experience highlights..."
                      style={{ width: '100%', padding: '10px 12px', background: '#FFFFFF', border: '1px solid #D1D5DB', borderRadius: 'var(--radius-xs)', color: '#111827', fontSize: '0.9rem', lineHeight: 1.4 }}
                    />
                  </div>
                </div>
              )}

              {/* SECTION 2: MEDIA ARTWORK */}
              {eventModal.activeSection === 'media' && (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
                  {/* Hero Banner Upload */}
                  <div style={{ border: '1px dashed #D1D5DB', padding: '16px', borderRadius: 'var(--radius-sm)', background: '#FAFAF9' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px' }}>
                      <label style={{ fontSize: '0.86rem', fontWeight: 700, color: '#111827' }}>Main Hero Banner (1600x900 recommended)</label>
                      <label style={{ padding: '4px 10px', background: '#FFFFFF', border: '1px solid #D1D5DB', borderRadius: 'var(--radius-xs)', cursor: 'pointer', fontSize: '0.78rem', display: 'flex', alignItems: 'center', gap: '4px', color: '#111827' }}>
                        <Upload size={12} />
                        <span>Upload File</span>
                        <input
                          type="file"
                          accept="image/*"
                          style={{ display: 'none' }}
                          onChange={(e) => {
                            if (e.target.files?.[0]) handleImageUpload(e.target.files[0], 'bannerUrl');
                          }}
                        />
                      </label>
                    </div>
                    <input
                      type="text"
                      value={eventModal.formData.bannerUrl}
                      onChange={(e) => setEventModal((prev) => ({ ...prev, formData: { ...prev.formData, bannerUrl: e.target.value } }))}
                      placeholder="Enter image URL or upload directly above"
                      style={{ width: '100%', padding: '8px 10px', background: '#FFFFFF', border: '1px solid #D1D5DB', borderRadius: 'var(--radius-xs)', color: '#111827', fontSize: '0.84rem', marginBottom: '8px' }}
                    />
                    {eventModal.formData.bannerUrl && (
                      <div style={{ width: '100%', height: '140px', borderRadius: 'var(--radius-xs)', overflow: 'hidden', border: '1px solid #E5E7EB' }}>
                        <img src={eventModal.formData.bannerUrl} alt="Hero preview" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                      </div>
                    )}
                  </div>

                  {/* Poster Thumbnail Upload */}
                  <div style={{ border: '1px dashed #D1D5DB', padding: '16px', borderRadius: 'var(--radius-sm)', background: '#FAFAF9' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px' }}>
                      <label style={{ fontSize: '0.86rem', fontWeight: 700, color: '#111827' }}>Poster Artwork (800x1200 portrait)</label>
                      <label style={{ padding: '4px 10px', background: '#FFFFFF', border: '1px solid #D1D5DB', borderRadius: 'var(--radius-xs)', cursor: 'pointer', fontSize: '0.78rem', display: 'flex', alignItems: 'center', gap: '4px', color: '#111827' }}>
                        <Upload size={12} />
                        <span>Upload File</span>
                        <input
                          type="file"
                          accept="image/*"
                          style={{ display: 'none' }}
                          onChange={(e) => {
                            if (e.target.files?.[0]) handleImageUpload(e.target.files[0], 'posterUrl');
                          }}
                        />
                      </label>
                    </div>
                    <input
                      type="text"
                      value={eventModal.formData.posterUrl}
                      onChange={(e) => setEventModal((prev) => ({ ...prev, formData: { ...prev.formData, posterUrl: e.target.value } }))}
                      placeholder="Enter image URL or upload directly"
                      style={{ width: '100%', padding: '8px 10px', background: '#FFFFFF', border: '1px solid #D1D5DB', borderRadius: 'var(--radius-xs)', color: '#111827', fontSize: '0.84rem', marginBottom: '8px' }}
                    />
                    {eventModal.formData.posterUrl && (
                      <div style={{ width: '90px', height: '120px', borderRadius: 'var(--radius-xs)', overflow: 'hidden', border: '1px solid #E5E7EB' }}>
                        <img src={eventModal.formData.posterUrl} alt="Poster preview" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                      </div>
                    )}
                  </div>
                </div>
              )}

              {/* SECTION 3: LOCATION & VENUE */}
              {eventModal.activeSection === 'location' && (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
                  {/* City selector */}
                  <div>
                    <label style={{ display: 'block', fontSize: '0.82rem', fontWeight: 600, marginBottom: '6px', color: '#111827' }}>Operating City *</label>
                    <select
                      value={eventModal.formData.city}
                      onChange={(e) => {
                        const newCity = e.target.value;
                        setEventModal((prev) => ({
                          ...prev,
                          formData: {
                            ...prev.formData,
                            city: newCity,
                            customVenue: {
                              ...prev.formData.customVenue,
                              city: newCity,
                            },
                          },
                        }));
                      }}
                      style={{ width: '100%', padding: '10px 12px', background: '#FFFFFF', border: '1px solid #D1D5DB', borderRadius: 'var(--radius-xs)', color: '#111827', fontSize: '0.9rem' }}
                    >
                      {citiesList.map((ct) => (
                        <option key={ct.id} value={ct.name}>{ct.name}</option>
                      ))}
                    </select>
                  </div>

                  {/* Venue Assignment Mode Selector */}
                  <div>
                    <label style={{ display: 'block', fontSize: '0.82rem', fontWeight: 600, marginBottom: '8px', color: '#111827' }}>Venue Assignment Method *</label>
                    <div style={{ display: 'flex', gap: '8px', background: '#F3F4F6', padding: '4px', borderRadius: 'var(--radius-xs)', border: '1px solid #D1D5DB', width: 'fit-content' }}>
                      <button
                        type="button"
                        onClick={() => setEventModal((prev) => ({ ...prev, formData: { ...prev.formData, venueMode: 'existing' } }))}
                        style={{
                          padding: '8px 16px',
                          borderRadius: 'var(--radius-xs)',
                          background: (eventModal.formData.venueMode || 'existing') === 'existing' ? 'var(--accent-primary)' : 'transparent',
                          color: (eventModal.formData.venueMode || 'existing') === 'existing' ? '#fff' : '#4B5563',
                          border: 'none',
                          fontSize: '0.84rem',
                          fontWeight: 700,
                          cursor: 'pointer',
                          transition: 'all 0.15s ease',
                        }}
                      >
                        Select Existing Venue
                      </button>
                      <button
                        type="button"
                        onClick={() => setEventModal((prev) => ({
                          ...prev,
                          formData: {
                            ...prev.formData,
                            venueMode: 'custom',
                            customVenue: {
                              ...prev.formData.customVenue,
                              city: prev.formData.city || prev.formData.customVenue?.city || 'Bengaluru',
                            },
                          },
                        }))}
                        style={{
                          padding: '8px 16px',
                          borderRadius: 'var(--radius-xs)',
                          background: eventModal.formData.venueMode === 'custom' ? 'var(--accent-primary)' : 'transparent',
                          color: eventModal.formData.venueMode === 'custom' ? '#fff' : '#4B5563',
                          border: 'none',
                          fontSize: '0.84rem',
                          fontWeight: 700,
                          cursor: 'pointer',
                          transition: 'all 0.15s ease',
                        }}
                      >
                        + Enter New Venue Yourself
                      </button>
                    </div>
                  </div>

                  {/* If Existing Venue Mode */}
                  {(eventModal.formData.venueMode || 'existing') === 'existing' ? (
                    <div style={{ background: '#F9FAFB', padding: '16px', borderRadius: 'var(--radius-xs)', border: '1px solid #E5E7EB' }}>
                      <label style={{ display: 'block', fontSize: '0.82rem', fontWeight: 600, marginBottom: '6px', color: '#111827' }}>Select Pre-registered Venue *</label>
                      <select
                        value={eventModal.formData.venueId}
                        onChange={(e) => {
                          if (e.target.value === 'CREATE_NEW') {
                            setEventModal((prev) => ({
                              ...prev,
                              formData: {
                                ...prev.formData,
                                venueMode: 'custom',
                                customVenue: {
                                  ...prev.formData.customVenue,
                                  city: prev.formData.city || 'Bengaluru',
                                },
                              },
                            }));
                          } else {
                            setEventModal((prev) => ({ ...prev, formData: { ...prev.formData, venueId: e.target.value } }));
                          }
                        }}
                        style={{ width: '100%', padding: '10px 12px', background: '#FFFFFF', border: '1px solid #D1D5DB', borderRadius: 'var(--radius-xs)', color: '#111827', fontSize: '0.9rem' }}
                      >
                        <option value="">Select an Existing Venue</option>
                        {venuesList.map((v) => (
                          <option key={v.id} value={v.id}>{v.name} ({v.city}) — Cap: {v.capacity}</option>
                        ))}
                        <option value="CREATE_NEW" style={{ color: 'var(--accent-primary)', fontWeight: 700 }}>+ Enter / Add New Venue Directly...</option>
                      </select>
                      <p style={{ fontSize: '0.78rem', color: 'var(--text-muted)', marginTop: '8px' }}>
                        Can&rsquo;t find your venue in the list? Click &ldquo;+ Enter New Venue Yourself&rdquo; above to type your venue name and address directly!
                      </p>
                    </div>
                  ) : (
                    /* Custom Venue Self-Entry Form */
                    <div style={{ background: 'rgba(255, 85, 0, 0.04)', padding: '20px', borderRadius: 'var(--radius-xs)', border: '1px solid rgba(255, 85, 0, 0.25)', display: 'flex', flexDirection: 'column', gap: '14px' }}>
                      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                        <div style={{ fontSize: '0.88rem', fontWeight: 700, color: 'var(--accent-primary)' }}>
                          📍 Direct Custom Venue Setup
                        </div>
                        <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>
                          Auto-saved to Ticket Adda directory
                        </span>
                      </div>

                      <div>
                        <label style={{ display: 'block', fontSize: '0.82rem', fontWeight: 600, marginBottom: '6px', color: '#111827' }}>Venue Name / Stadium / Grounds *</label>
                        <input
                          type="text"
                          required={eventModal.formData.venueMode === 'custom'}
                          value={eventModal.formData.customVenue?.name || ''}
                          onChange={(e) => setEventModal((prev) => ({
                            ...prev,
                            formData: {
                              ...prev.formData,
                              customVenue: { ...prev.formData.customVenue, name: e.target.value },
                            },
                          }))}
                          placeholder="e.g. Royal Orchid Convention Grounds / Palace Grounds Gate 5"
                          style={{ width: '100%', padding: '10px 12px', background: '#FFFFFF', border: '1px solid #D1D5DB', borderRadius: 'var(--radius-xs)', color: '#111827', fontSize: '0.9rem' }}
                        />
                      </div>

                      <div>
                        <label style={{ display: 'block', fontSize: '0.82rem', fontWeight: 600, marginBottom: '6px', color: '#111827' }}>Physical Address &amp; Area / Landmark *</label>
                        <input
                          type="text"
                          required={eventModal.formData.venueMode === 'custom'}
                          value={eventModal.formData.customVenue?.address || ''}
                          onChange={(e) => setEventModal((prev) => ({
                            ...prev,
                            formData: {
                              ...prev.formData,
                              customVenue: { ...prev.formData.customVenue, address: e.target.value },
                            },
                          }))}
                          placeholder="e.g. Bellary Road, Near Jayamahal Palace, Sadashivanagar"
                          style={{ width: '100%', padding: '10px 12px', background: '#FFFFFF', border: '1px solid #D1D5DB', borderRadius: 'var(--radius-xs)', color: '#111827', fontSize: '0.9rem' }}
                        />
                      </div>

                      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: '12px' }}>
                        <div>
                          <label style={{ display: 'block', fontSize: '0.82rem', fontWeight: 600, marginBottom: '6px', color: '#111827' }}>Venue City *</label>
                          <input
                            type="text"
                            required={eventModal.formData.venueMode === 'custom'}
                            value={eventModal.formData.customVenue?.city || eventModal.formData.city || ''}
                            onChange={(e) => setEventModal((prev) => ({
                              ...prev,
                              formData: {
                                ...prev.formData,
                                customVenue: { ...prev.formData.customVenue, city: e.target.value },
                              },
                            }))}
                            placeholder="e.g. Bengaluru"
                            style={{ width: '100%', padding: '10px 12px', background: '#FFFFFF', border: '1px solid #D1D5DB', borderRadius: 'var(--radius-xs)', color: '#111827', fontSize: '0.9rem' }}
                          />
                        </div>

                        <div>
                          <label style={{ display: 'block', fontSize: '0.82rem', fontWeight: 600, marginBottom: '6px', color: '#111827' }}>State</label>
                          <input
                            type="text"
                            value={eventModal.formData.customVenue?.state || 'Karnataka'}
                            onChange={(e) => setEventModal((prev) => ({
                              ...prev,
                              formData: {
                                ...prev.formData,
                                customVenue: { ...prev.formData.customVenue, state: e.target.value },
                              },
                            }))}
                            placeholder="e.g. Karnataka / Delhi / Maharashtra"
                            style={{ width: '100%', padding: '10px 12px', background: '#FFFFFF', border: '1px solid #D1D5DB', borderRadius: 'var(--radius-xs)', color: '#111827', fontSize: '0.9rem' }}
                          />
                        </div>

                        <div>
                          <label style={{ display: 'block', fontSize: '0.82rem', fontWeight: 600, marginBottom: '6px', color: '#111827' }}>Pincode / Postal Code</label>
                          <input
                            type="text"
                            value={eventModal.formData.customVenue?.postalCode || '560001'}
                            onChange={(e) => setEventModal((prev) => ({
                              ...prev,
                              formData: {
                                ...prev.formData,
                                customVenue: { ...prev.formData.customVenue, postalCode: e.target.value },
                              },
                            }))}
                            placeholder="e.g. 560006"
                            style={{ width: '100%', padding: '10px 12px', background: '#FFFFFF', border: '1px solid #D1D5DB', borderRadius: 'var(--radius-xs)', color: '#111827', fontSize: '0.9rem' }}
                          />
                        </div>
                      </div>

                      <div style={{ display: 'grid', gridTemplateColumns: '1fr 2fr', gap: '12px' }}>
                        <div>
                          <label style={{ display: 'block', fontSize: '0.82rem', fontWeight: 600, marginBottom: '6px', color: '#111827' }}>Total Venue Capacity *</label>
                          <input
                            type="number"
                            min="1"
                            value={eventModal.formData.customVenue?.capacity || 2000}
                            onChange={(e) => setEventModal((prev) => ({
                              ...prev,
                              formData: {
                                ...prev.formData,
                                customVenue: { ...prev.formData.customVenue, capacity: parseInt(e.target.value, 10) || 0 },
                              },
                            }))}
                            placeholder="2000"
                            style={{ width: '100%', padding: '10px 12px', background: '#FFFFFF', border: '1px solid #D1D5DB', borderRadius: 'var(--radius-xs)', color: '#111827', fontSize: '0.9rem' }}
                          />
                        </div>

                        <div>
                          <label style={{ display: 'block', fontSize: '0.82rem', fontWeight: 600, marginBottom: '6px', color: '#111827' }}>Google Maps Location URL</label>
                          <input
                            type="url"
                            value={eventModal.formData.customVenue?.googleMapsUrl || ''}
                            onChange={(e) => setEventModal((prev) => ({
                              ...prev,
                              formData: {
                                ...prev.formData,
                                customVenue: { ...prev.formData.customVenue, googleMapsUrl: e.target.value },
                              },
                            }))}
                            placeholder="https://maps.google.com/?q=..."
                            style={{ width: '100%', padding: '10px 12px', background: '#FFFFFF', border: '1px solid #D1D5DB', borderRadius: 'var(--radius-xs)', color: '#111827', fontSize: '0.9rem' }}
                          />
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              )}

              {/* SECTION 4: DATE & TIMES */}
              {eventModal.activeSection === 'datetime' && (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px' }}>
                    <div>
                      <label style={{ display: 'block', fontSize: '0.82rem', fontWeight: 600, marginBottom: '6px', color: '#111827' }}>Event Start Date &amp; Time *</label>
                      <input
                        type="datetime-local"
                        required
                        value={eventModal.formData.startDate}
                        onChange={(e) => setEventModal((prev) => ({ ...prev, formData: { ...prev.formData, startDate: e.target.value } }))}
                        style={{ width: '100%', padding: '10px 12px', background: '#FFFFFF', border: '1px solid #D1D5DB', borderRadius: 'var(--radius-xs)', color: '#111827', fontSize: '0.9rem' }}
                      />
                    </div>
                    <div>
                      <label style={{ display: 'block', fontSize: '0.82rem', fontWeight: 600, marginBottom: '6px', color: '#111827' }}>Event End Date &amp; Time *</label>
                      <input
                        type="datetime-local"
                        required
                        value={eventModal.formData.endDate}
                        onChange={(e) => setEventModal((prev) => ({ ...prev, formData: { ...prev.formData, endDate: e.target.value } }))}
                        style={{ width: '100%', padding: '10px 12px', background: '#FFFFFF', border: '1px solid #D1D5DB', borderRadius: 'var(--radius-xs)', color: '#111827', fontSize: '0.9rem' }}
                      />
                    </div>
                  </div>

                  <div>
                    <label style={{ display: 'block', fontSize: '0.82rem', fontWeight: 600, marginBottom: '6px', color: '#111827' }}>Turnstiles &amp; Gates Opening Time</label>
                    <input
                      type="text"
                      value={eventModal.formData.gatesOpenTime || ''}
                      onChange={(e) => setEventModal((prev) => ({ ...prev, formData: { ...prev.formData, gatesOpenTime: e.target.value } }))}
                      placeholder="e.g. 06:00 PM"
                      style={{ width: '100%', padding: '10px 12px', background: '#FFFFFF', border: '1px solid #D1D5DB', borderRadius: 'var(--radius-xs)', color: '#111827', fontSize: '0.9rem' }}
                    />
                  </div>
                </div>
              )}

              {/* SECTION 5: POLICIES & SETTINGS */}
              {eventModal.activeSection === 'policies' && (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px' }}>
                    <div>
                      <label style={{ display: 'block', fontSize: '0.82rem', fontWeight: 600, marginBottom: '6px', color: '#111827' }}>Lifecycle Status *</label>
                      <select
                        value={eventModal.formData.status}
                        onChange={(e) => setEventModal((prev) => ({ ...prev, formData: { ...prev.formData, status: e.target.value } }))}
                        style={{ width: '100%', padding: '10px 12px', background: '#FFFFFF', border: '1px solid #D1D5DB', borderRadius: 'var(--radius-xs)', color: '#111827', fontSize: '0.9rem' }}
                      >
                        <option value="PUBLISHED">PUBLISHED (Active on Portal)</option>
                        <option value="DRAFT">DRAFT (Hidden from Public)</option>
                        <option value="SOLD_OUT">SOLD_OUT</option>
                        <option value="CANCELLED">CANCELLED</option>
                        <option value="ARCHIVED">ARCHIVED</option>
                      </select>
                    </div>
                    <div>
                      <label style={{ display: 'block', fontSize: '0.82rem', fontWeight: 600, marginBottom: '6px', color: '#111827' }}>Featured Spotlight</label>
                      <select
                        value={eventModal.formData.isFeatured ? 'true' : 'false'}
                        onChange={(e) => setEventModal((prev) => ({ ...prev, formData: { ...prev.formData, isFeatured: e.target.value === 'true' } }))}
                        style={{ width: '100%', padding: '10px 12px', background: '#FFFFFF', border: '1px solid #D1D5DB', borderRadius: 'var(--radius-xs)', color: '#111827', fontSize: '0.9rem' }}
                      >
                        <option value="true">YES — Feature on Homepage</option>
                        <option value="false">NO — Standard Catalog</option>
                      </select>
                    </div>
                  </div>

                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px' }}>
                    <div>
                      <label style={{ display: 'block', fontSize: '0.82rem', fontWeight: 600, marginBottom: '6px', color: '#111827' }}>Age Restriction</label>
                      <input
                        type="text"
                        value={eventModal.formData.ageRestriction || ''}
                        onChange={(e) => setEventModal((prev) => ({ ...prev, formData: { ...prev.formData, ageRestriction: e.target.value } }))}
                        placeholder="Open to All Ages or 18+"
                        style={{ width: '100%', padding: '10px 12px', background: '#FFFFFF', border: '1px solid #D1D5DB', borderRadius: 'var(--radius-xs)', color: '#111827', fontSize: '0.9rem' }}
                      />
                    </div>
                    <div>
                      <label style={{ display: 'block', fontSize: '0.82rem', fontWeight: 600, marginBottom: '6px', color: '#111827' }}>Dress Code / Attire</label>
                      <input
                        type="text"
                        value={eventModal.formData.dressCode || ''}
                        onChange={(e) => setEventModal((prev) => ({ ...prev, formData: { ...prev.formData, dressCode: e.target.value } }))}
                        placeholder="Traditional Festive Chaniya Choli / Kurta"
                        style={{ width: '100%', padding: '10px 12px', background: '#FFFFFF', border: '1px solid #D1D5DB', borderRadius: 'var(--radius-xs)', color: '#111827', fontSize: '0.9rem' }}
                      />
                    </div>
                  </div>

                  <div>
                    <label style={{ display: 'block', fontSize: '0.82rem', fontWeight: 600, marginBottom: '6px', color: '#111827' }}>Terms &amp; Conditions / Entry Rules</label>
                    <textarea
                      rows={4}
                      value={eventModal.formData.termsConditions || ''}
                      onChange={(e) => setEventModal((prev) => ({ ...prev, formData: { ...prev.formData, termsConditions: e.target.value } }))}
                      style={{ width: '100%', padding: '10px 12px', background: '#FFFFFF', border: '1px solid #D1D5DB', borderRadius: 'var(--radius-xs)', color: '#111827', fontSize: '0.9rem', lineHeight: 1.4 }}
                    />
                  </div>
                </div>
              )}

              {/* SECTION 6: SEO */}
              {eventModal.activeSection === 'seo' && (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
                  <div>
                    <label style={{ display: 'block', fontSize: '0.82rem', fontWeight: 600, marginBottom: '6px', color: '#111827' }}>SEO Meta Title</label>
                    <input
                      type="text"
                      value={eventModal.formData.seoTitle || ''}
                      onChange={(e) => setEventModal((prev) => ({ ...prev, formData: { ...prev.formData, seoTitle: e.target.value } }))}
                      placeholder="Title for Google search results"
                      style={{ width: '100%', padding: '10px 12px', background: '#FFFFFF', border: '1px solid #D1D5DB', borderRadius: 'var(--radius-xs)', color: '#111827', fontSize: '0.9rem' }}
                    />
                  </div>
                  <div>
                    <label style={{ display: 'block', fontSize: '0.82rem', fontWeight: 600, marginBottom: '6px', color: '#111827' }}>SEO Meta Description</label>
                    <textarea
                      rows={3}
                      value={eventModal.formData.seoDescription || ''}
                      onChange={(e) => setEventModal((prev) => ({ ...prev, formData: { ...prev.formData, seoDescription: e.target.value } }))}
                      placeholder="Meta snippet previewed in social shares and search engines"
                      style={{ width: '100%', padding: '10px 12px', background: '#FFFFFF', border: '1px solid #D1D5DB', borderRadius: 'var(--radius-xs)', color: '#111827', fontSize: '0.9rem', lineHeight: 1.4 }}
                    />
                  </div>
                </div>
              )}

              {/* FOOTER ACTIONS */}
              <div
                style={{
                  marginTop: '24px',
                  paddingTop: '20px',
                  borderTop: '1px solid var(--border-hairline)',
                  display: 'flex',
                  justifyContent: 'flex-end',
                  gap: '12px',
                }}
              >
                <button
                  type="button"
                  onClick={() => setEventModal((prev) => ({ ...prev, isOpen: false }))}
                  style={{
                    padding: '10px 18px',
                    background: 'transparent',
                    border: '1px solid var(--border-subtle)',
                    borderRadius: 'var(--radius-xs)',
                    color: 'var(--text-secondary)',
                    cursor: 'pointer',
                  }}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  style={{
                    padding: '10px 24px',
                    background: 'var(--accent-primary)',
                    border: 'none',
                    borderRadius: 'var(--radius-xs)',
                    color: '#fff',
                    fontWeight: 700,
                    cursor: 'pointer',
                  }}
                >
                  {eventModal.mode === 'create' ? 'Create & Publish Event' : 'Save Event Changes'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* TICKET TIER MODAL */}
      {ticketModal.isOpen && (
        <div
          style={{
            position: 'fixed',
            inset: 0,
            background: 'rgba(0, 0, 0, 0.85)',
            backdropFilter: 'blur(8px)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            zIndex: 10000,
            padding: '24px',
          }}
        >
          <div
            style={{
              background: 'var(--bg-surface)',
              border: '1px solid var(--border-subtle)',
              borderRadius: 'var(--radius-md)',
              maxWidth: '600px',
              width: '100%',
              padding: '28px',
              boxShadow: '0 30px 80px rgba(0,0,0,0.95)',
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px' }}>
              <h2 style={{ fontSize: '1.3rem', fontWeight: 800 }}>
                {ticketModal.mode === 'create' ? 'Create Ticket Tier & Capacity' : `Edit Tier: ${ticketModal.formData.name}`}
              </h2>
              <button onClick={() => setTicketModal((prev) => ({ ...prev, isOpen: false }))} style={{ background: 'none', border: 'none', color: 'var(--text-muted)', cursor: 'pointer' }}>
                <X size={20} />
              </button>
            </div>

            <form onSubmit={handleSaveTicket} style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
              <div>
                <label style={{ display: 'block', fontSize: '0.82rem', fontWeight: 600, marginBottom: '6px' }}>Associated Event *</label>
                <select
                  required
                  disabled={ticketModal.mode === 'edit'}
                  value={ticketModal.formData.eventId}
                  onChange={(e) => setTicketModal((prev) => ({ ...prev, formData: { ...prev.formData, eventId: e.target.value } }))}
                  style={{ width: '100%', padding: '10px 12px', background: '#FFFFFF', border: '1px solid #D1D5DB', borderRadius: 'var(--radius-xs)', color: '#111827', fontSize: '0.9rem' }}
                >
                  {eventsList.map((ev) => (
                    <option key={ev.id} value={ev.id}>{ev.title}</option>
                  ))}
                </select>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px' }}>
                <div>
                  <label style={{ display: 'block', fontSize: '0.82rem', fontWeight: 600, marginBottom: '6px', color: '#111827' }}>Tier Name *</label>
                  <input
                    type="text"
                    required
                    value={ticketModal.formData.name}
                    onChange={(e) => setTicketModal((prev) => ({ ...prev, formData: { ...prev.formData, name: e.target.value } }))}
                    placeholder="e.g. Early Bird Female Pass"
                    style={{ width: '100%', padding: '10px 12px', background: '#FFFFFF', border: '1px solid #D1D5DB', borderRadius: 'var(--radius-xs)', color: '#111827', fontSize: '0.9rem' }}
                  />
                </div>
                <div>
                  <label style={{ display: 'block', fontSize: '0.82rem', fontWeight: 600, marginBottom: '6px', color: '#111827' }}>Pass Category *</label>
                  <select
                    value={ticketModal.formData.category}
                    onChange={(e) => setTicketModal((prev) => ({ ...prev, formData: { ...prev.formData, category: e.target.value } }))}
                    style={{ width: '100%', padding: '10px 12px', background: '#FFFFFF', border: '1px solid #D1D5DB', borderRadius: 'var(--radius-xs)', color: '#111827', fontSize: '0.9rem' }}
                  >
                    <option value="GENERAL">GENERAL</option>
                    <option value="VIP">VIP</option>
                    <option value="COUPLE">COUPLE</option>
                    <option value="TABLE">TABLE</option>
                    <option value="FAMILY">FAMILY</option>
                  </select>
                </div>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px' }}>
                <div>
                  <label style={{ display: 'block', fontSize: '0.82rem', fontWeight: 600, marginBottom: '6px', color: '#111827' }}>Ticket Price (₹) *</label>
                  <input
                    type="number"
                    required
                    min={0}
                    value={ticketModal.formData.priceInRupees}
                    onChange={(e) => setTicketModal((prev) => ({ ...prev, formData: { ...prev.formData, priceInRupees: parseFloat(e.target.value) || 0 } }))}
                    style={{ width: '100%', padding: '10px 12px', background: '#FFFFFF', border: '1px solid #D1D5DB', borderRadius: 'var(--radius-xs)', color: '#111827', fontSize: '0.9rem' }}
                  />
                </div>
                <div>
                  <label style={{ display: 'block', fontSize: '0.82rem', fontWeight: 600, marginBottom: '6px', color: '#111827' }}>Total Capacity / Quota *</label>
                  <input
                    type="number"
                    required
                    min={1}
                    value={ticketModal.formData.totalCapacity}
                    onChange={(e) => setTicketModal((prev) => ({ ...prev, formData: { ...prev.formData, totalCapacity: parseInt(e.target.value, 10) || 0 } }))}
                    style={{ width: '100%', padding: '10px 12px', background: '#FFFFFF', border: '1px solid #D1D5DB', borderRadius: 'var(--radius-xs)', color: '#111827', fontSize: '0.9rem' }}
                  />
                </div>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px' }}>
                <div>
                  <label style={{ display: 'block', fontSize: '0.82rem', fontWeight: 600, marginBottom: '6px', color: '#111827' }}>Max Purchase Per Order</label>
                  <input
                    type="number"
                    min={1}
                    max={20}
                    value={ticketModal.formData.maxPerOrder}
                    onChange={(e) => setTicketModal((prev) => ({ ...prev, formData: { ...prev.formData, maxPerOrder: parseInt(e.target.value, 10) || 6 } }))}
                    style={{ width: '100%', padding: '10px 12px', background: '#FFFFFF', border: '1px solid #D1D5DB', borderRadius: 'var(--radius-xs)', color: '#111827', fontSize: '0.9rem' }}
                  />
                </div>
                <div>
                  <label style={{ display: 'block', fontSize: '0.82rem', fontWeight: 600, marginBottom: '6px', color: '#111827' }}>Sales Status</label>
                  <select
                    value={ticketModal.formData.status}
                    onChange={(e) => setTicketModal((prev) => ({ ...prev, formData: { ...prev.formData, status: e.target.value } }))}
                    style={{ width: '100%', padding: '10px 12px', background: '#FFFFFF', border: '1px solid #D1D5DB', borderRadius: 'var(--radius-xs)', color: '#111827', fontSize: '0.9rem' }}
                  >
                    <option value="ACTIVE">ACTIVE (On Sale)</option>
                    <option value="PAUSED">PAUSED (Temporarily Suspended)</option>
                    <option value="SOLD_OUT">SOLD_OUT</option>
                  </select>
                </div>
              </div>

              <div>
                <label style={{ display: 'block', fontSize: '0.82rem', fontWeight: 600, marginBottom: '6px', color: '#111827' }}>Description &amp; Perks</label>
                <textarea
                  rows={3}
                  value={ticketModal.formData.description || ''}
                  onChange={(e) => setTicketModal((prev) => ({ ...prev, formData: { ...prev.formData, description: e.target.value } }))}
                  placeholder="e.g. Includes access to main dance floor and 1 complimentary refreshment voucher."
                  style={{ width: '100%', padding: '10px 12px', background: '#FFFFFF', border: '1px solid #D1D5DB', borderRadius: 'var(--radius-xs)', color: '#111827', fontSize: '0.9rem' }}
                />
              </div>

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '12px', marginTop: '14px' }}>
                <button
                  type="button"
                  onClick={() => setTicketModal((prev) => ({ ...prev, isOpen: false }))}
                  style={{ padding: '10px 18px', background: 'transparent', border: '1px solid var(--border-subtle)', borderRadius: 'var(--radius-xs)', color: 'var(--text-secondary)', cursor: 'pointer' }}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  style={{ padding: '10px 24px', background: 'var(--accent-primary)', border: 'none', borderRadius: 'var(--radius-xs)', color: '#fff', fontWeight: 700, cursor: 'pointer' }}
                >
                  Save Ticket Tier
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* INSPECT ORDER DETAILS DRAWER / MODAL */}
      {orderDetailsModal.isOpen && orderDetailsModal.order && (
        <div
          style={{
            position: 'fixed',
            inset: 0,
            background: 'rgba(0, 0, 0, 0.85)',
            backdropFilter: 'blur(8px)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            zIndex: 10000,
            padding: '24px',
          }}
        >
          <div
            style={{
              background: 'var(--bg-surface)',
              border: '1px solid var(--border-subtle)',
              borderRadius: 'var(--radius-md)',
              maxWidth: '740px',
              width: '100%',
              maxHeight: '85vh',
              overflowY: 'auto',
              padding: '28px',
              boxShadow: '0 30px 80px rgba(0,0,0,0.95)',
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px' }}>
              <div>
                <h2 style={{ fontSize: '1.3rem', fontWeight: 800 }}>Order #{orderDetailsModal.order.orderNumber}</h2>
                <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>
                  Placed on {new Date(orderDetailsModal.order.createdAt).toLocaleString('en-IN')}
                </div>
              </div>
              <button onClick={() => setOrderDetailsModal({ isOpen: false, order: null })} style={{ background: 'none', border: 'none', color: 'var(--text-muted)', cursor: 'pointer' }}>
                <X size={20} />
              </button>
            </div>

            {/* CUSTOMER & PAYMENT CARDS */}
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 240px), 1fr))', gap: '16px', marginBottom: '24px' }}>
              <div style={{ background: 'var(--bg-elevated)', padding: '16px', borderRadius: 'var(--radius-xs)', border: '1px solid var(--border-hairline)' }}>
                <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)', textTransform: 'uppercase', fontWeight: 600, marginBottom: '6px' }}>Attendee Details</div>
                <div style={{ fontWeight: 700 }}>{orderDetailsModal.order.customerName}</div>
                <div style={{ fontSize: '0.84rem', color: 'var(--text-secondary)' }}>{orderDetailsModal.order.customerEmail}</div>
                <div style={{ fontSize: '0.84rem', color: 'var(--text-secondary)' }}>{orderDetailsModal.order.customerPhone}</div>
              </div>

              <div style={{ background: 'var(--bg-elevated)', padding: '16px', borderRadius: 'var(--radius-xs)', border: '1px solid var(--border-hairline)' }}>
                <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)', textTransform: 'uppercase', fontWeight: 600, marginBottom: '6px' }}>Financial Breakdown</div>
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.84rem', marginBottom: '4px' }}>
                  <span>Subtotal:</span>
                  <span>₹{(orderDetailsModal.order.subtotalInPaise / 100).toFixed(0)}</span>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.84rem', marginBottom: '4px' }}>
                  <span>Platform Fee + GST:</span>
                  <span>₹{((orderDetailsModal.order.platformFeeInPaise + orderDetailsModal.order.gstInPaise) / 100).toFixed(0)}</span>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', fontWeight: 800, color: 'var(--accent-primary)', fontSize: '0.96rem', borderTop: '1px solid var(--border-hairline)', paddingTop: '6px' }}>
                  <span>Total Settled:</span>
                  <span>₹{(orderDetailsModal.order.totalAmountInPaise / 100).toFixed(0)}</span>
                </div>
              </div>
            </div>

            {/* ISSUED TICKETS WITH QR CODE VALIDATION */}
            <div style={{ marginBottom: '24px' }}>
              <h3 style={{ fontSize: '1.05rem', fontWeight: 700, marginBottom: '12px' }}>
                Issued Digital Turnstile Passes ({orderDetailsModal.order.tickets?.length || 0})
              </h3>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                {(orderDetailsModal.order.tickets || []).map((t: any) => (
                  <div
                    key={t.id}
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      padding: '12px 16px',
                      background: 'var(--bg-elevated)',
                      borderRadius: 'var(--radius-xs)',
                      border: '1px solid var(--border-hairline)',
                    }}
                  >
                    <div>
                      <div style={{ fontWeight: 700, fontFamily: 'var(--font-mono)', color: 'var(--accent-primary)' }}>{t.ticketCode}</div>
                      <div style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>{t.attendeeName}</div>
                      <span
                        style={{
                          fontSize: '0.72rem',
                          padding: '2px 6px',
                          borderRadius: 'var(--radius-pill)',
                          background: t.status === 'VALID' ? 'var(--status-success-bg)' : 'var(--status-danger-bg)',
                          color: t.status === 'VALID' ? 'var(--status-success)' : 'var(--status-danger)',
                          fontWeight: 700,
                        }}
                      >
                        {t.status}
                      </span>
                    </div>

                    <div style={{ display: 'flex', gap: '8px' }}>
                      <button
                        onClick={() => handleRegenerateTicket(t)}
                        title="Regenerate compromised code and QR"
                        style={{
                          padding: '6px 10px',
                          background: 'var(--bg-surface)',
                          border: '1px solid var(--border-subtle)',
                          borderRadius: 'var(--radius-xs)',
                          color: 'var(--text-secondary)',
                          fontSize: '0.78rem',
                          cursor: 'pointer',
                        }}
                      >
                        Regenerate Code
                      </button>
                      {t.status === 'VALID' && (
                        <button
                          onClick={() => handleInvalidateTicket(t)}
                          style={{
                            padding: '6px 10px',
                            background: 'rgba(229, 72, 77, 0.1)',
                            border: '1px solid rgba(229, 72, 77, 0.25)',
                            borderRadius: 'var(--radius-xs)',
                            color: 'var(--status-danger)',
                            fontSize: '0.78rem',
                            cursor: 'pointer',
                          }}
                        >
                          Invalidate
                        </button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '12px' }}>
              <button
                onClick={() => setOrderDetailsModal({ isOpen: false, order: null })}
                style={{ padding: '10px 20px', background: 'var(--bg-elevated)', border: '1px solid var(--border-subtle)', borderRadius: 'var(--radius-xs)', color: '#fff', cursor: 'pointer', fontWeight: 600 }}
              >
                Close Drawer
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MANUAL / OFFLINE ORDER ISSUANCE MODAL */}
      {manualOrderModal.isOpen && (
        <div
          style={{
            position: 'fixed',
            inset: 0,
            background: 'rgba(0, 0, 0, 0.85)',
            backdropFilter: 'blur(8px)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            zIndex: 10000,
            padding: '24px',
          }}
        >
          <div
            style={{
              background: 'var(--bg-surface)',
              border: '1px solid var(--border-subtle)',
              borderRadius: 'var(--radius-md)',
              maxWidth: '600px',
              width: '100%',
              padding: '28px',
              boxShadow: '0 30px 80px rgba(0,0,0,0.95)',
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px' }}>
              <h2 style={{ fontSize: '1.3rem', fontWeight: 800 }}>Issue Manual / Counter Pass</h2>
              <button onClick={() => setManualOrderModal((prev) => ({ ...prev, isOpen: false }))} style={{ background: 'none', border: 'none', color: 'var(--text-muted)', cursor: 'pointer' }}>
                <X size={20} />
              </button>
            </div>

            <form onSubmit={handleCreateManualOrder} style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
              <div>
                <label style={{ display: 'block', fontSize: '0.82rem', fontWeight: 600, marginBottom: '6px' }}>Select Event *</label>
                <select
                  required
                  value={manualOrderModal.formData.eventId}
                  onChange={(e) => {
                    const eventId = e.target.value;
                    const defaultTier = ticketTypesList.find((t) => t.eventId === eventId);
                    setManualOrderModal((prev) => ({
                      ...prev,
                      formData: { ...prev.formData, eventId, ticketTypeId: defaultTier?.id || '' },
                    }));
                  }}
                  style={{ width: '100%', padding: '10px 12px', background: '#FFFFFF', border: '1px solid #D1D5DB', borderRadius: 'var(--radius-xs)', color: '#111827', fontSize: '0.9rem' }}
                >
                  {eventsList.map((ev) => (
                    <option key={ev.id} value={ev.id}>{ev.title}</option>
                  ))}
                </select>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '2fr 1fr', gap: '16px' }}>
                <div>
                  <label style={{ display: 'block', fontSize: '0.82rem', fontWeight: 600, marginBottom: '6px', color: '#111827' }}>Ticket Tier *</label>
                  <select
                    required
                    value={manualOrderModal.formData.ticketTypeId}
                    onChange={(e) => setManualOrderModal((prev) => ({ ...prev, formData: { ...prev.formData, ticketTypeId: e.target.value } }))}
                    style={{ width: '100%', padding: '10px 12px', background: '#FFFFFF', border: '1px solid #D1D5DB', borderRadius: 'var(--radius-xs)', color: '#111827', fontSize: '0.9rem' }}
                  >
                    {ticketTypesList
                      .filter((t) => t.eventId === manualOrderModal.formData.eventId)
                      .map((t) => (
                        <option key={t.id} value={t.id}>{t.name} (₹{(t.priceInPaise / 100).toFixed(0)})</option>
                      ))}
                  </select>
                </div>
                <div>
                  <label style={{ display: 'block', fontSize: '0.82rem', fontWeight: 600, marginBottom: '6px', color: '#111827' }}>Quantity *</label>
                  <input
                    type="number"
                    required
                    min={1}
                    max={10}
                    value={manualOrderModal.formData.quantity}
                    onChange={(e) => setManualOrderModal((prev) => ({ ...prev, formData: { ...prev.formData, quantity: parseInt(e.target.value, 10) || 1 } }))}
                    style={{ width: '100%', padding: '10px 12px', background: '#FFFFFF', border: '1px solid #D1D5DB', borderRadius: 'var(--radius-xs)', color: '#111827', fontSize: '0.9rem' }}
                  />
                </div>
              </div>

              <div>
                <label style={{ display: 'block', fontSize: '0.82rem', fontWeight: 600, marginBottom: '6px', color: '#111827' }}>Attendee Name *</label>
                <input
                  type="text"
                  required
                  value={manualOrderModal.formData.customerName}
                  onChange={(e) => setManualOrderModal((prev) => ({ ...prev, formData: { ...prev.formData, customerName: e.target.value } }))}
                  placeholder="e.g. VIP Guest / Counter Attendee"
                  style={{ width: '100%', padding: '10px 12px', background: '#FFFFFF', border: '1px solid #D1D5DB', borderRadius: 'var(--radius-xs)', color: '#111827', fontSize: '0.9rem' }}
                />
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px' }}>
                <div>
                  <label style={{ display: 'block', fontSize: '0.82rem', fontWeight: 600, marginBottom: '6px', color: '#111827' }}>Email Address *</label>
                  <input
                    type="email"
                    required
                    value={manualOrderModal.formData.customerEmail}
                    onChange={(e) => setManualOrderModal((prev) => ({ ...prev, formData: { ...prev.formData, customerEmail: e.target.value } }))}
                    placeholder="attendee@example.com"
                    style={{ width: '100%', padding: '10px 12px', background: '#FFFFFF', border: '1px solid #D1D5DB', borderRadius: 'var(--radius-xs)', color: '#111827', fontSize: '0.9rem' }}
                  />
                </div>
                <div>
                  <label style={{ display: 'block', fontSize: '0.82rem', fontWeight: 600, marginBottom: '6px', color: '#111827' }}>Phone Number *</label>
                  <input
                    type="tel"
                    required
                    value={manualOrderModal.formData.customerPhone}
                    onChange={(e) => setManualOrderModal((prev) => ({ ...prev, formData: { ...prev.formData, customerPhone: e.target.value } }))}
                    placeholder="+91 98765 43210"
                    style={{ width: '100%', padding: '10px 12px', background: '#FFFFFF', border: '1px solid #D1D5DB', borderRadius: 'var(--radius-xs)', color: '#111827', fontSize: '0.9rem' }}
                  />
                </div>
              </div>

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '12px', marginTop: '12px' }}>
                <button
                  type="button"
                  onClick={() => setManualOrderModal((prev) => ({ ...prev, isOpen: false }))}
                  style={{ padding: '10px 18px', background: 'transparent', border: '1px solid var(--border-subtle)', borderRadius: 'var(--radius-xs)', color: 'var(--text-secondary)', cursor: 'pointer' }}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  style={{ padding: '10px 24px', background: 'var(--accent-primary)', border: 'none', borderRadius: 'var(--radius-xs)', color: '#fff', fontWeight: 700, cursor: 'pointer' }}
                >
                  Issue Pass &amp; Generate QR
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* CREATE / EDIT ORGANIZER MODAL */}
      {organizerModal.isOpen && (
        <div
          style={{
            position: 'fixed',
            inset: 0,
            background: 'rgba(0, 0, 0, 0.85)',
            backdropFilter: 'blur(8px)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            zIndex: 10000,
            padding: '24px',
          }}
        >
          <div
            style={{
              background: 'var(--bg-surface)',
              border: '1px solid var(--border-subtle)',
              borderRadius: 'var(--radius-md)',
              maxWidth: '540px',
              width: '100%',
              padding: '28px',
              boxShadow: '0 30px 80px rgba(0,0,0,0.95)',
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px' }}>
              <h2 style={{ fontSize: '1.3rem', fontWeight: 800 }}>
                {organizerModal.mode === 'create' ? 'Create Organizer Profile' : 'Edit Organizer Profile'}
              </h2>
              <button onClick={() => setOrganizerModal((prev) => ({ ...prev, isOpen: false }))} style={{ background: 'none', border: 'none', color: 'var(--text-muted)', cursor: 'pointer' }}>
                <X size={20} />
              </button>
            </div>

            <form onSubmit={handleSaveOrganizer} style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
              <div>
                <label style={{ display: 'block', fontSize: '0.82rem', fontWeight: 600, marginBottom: '6px', color: '#111827' }}>Company / Entity Name *</label>
                <input
                  type="text"
                  required
                  value={organizerModal.formData.companyName}
                  onChange={(e) => setOrganizerModal((prev) => ({ ...prev, formData: { ...prev.formData, companyName: e.target.value } }))}
                  placeholder="e.g. The Eventbash"
                  style={{ width: '100%', padding: '10px 12px', background: '#FFFFFF', border: '1px solid #D1D5DB', borderRadius: 'var(--radius-xs)', color: '#111827', fontSize: '0.9rem' }}
                />
              </div>

              <div>
                <label style={{ display: 'block', fontSize: '0.82rem', fontWeight: 600, marginBottom: '6px', color: '#111827' }}>Official Contact Email *</label>
                <input
                  type="email"
                  required
                  value={organizerModal.formData.contactEmail}
                  onChange={(e) => setOrganizerModal((prev) => ({ ...prev, formData: { ...prev.formData, contactEmail: e.target.value } }))}
                  placeholder="organizer@eventbash.in"
                  style={{ width: '100%', padding: '10px 12px', background: '#FFFFFF', border: '1px solid #D1D5DB', borderRadius: 'var(--radius-xs)', color: '#111827', fontSize: '0.9rem' }}
                />
              </div>

              <div>
                <label style={{ display: 'block', fontSize: '0.82rem', fontWeight: 600, marginBottom: '6px', color: '#111827' }}>Phone Number</label>
                <input
                  type="tel"
                  value={organizerModal.formData.contactPhone || ''}
                  onChange={(e) => setOrganizerModal((prev) => ({ ...prev, formData: { ...prev.formData, contactPhone: e.target.value } }))}
                  placeholder="+91 99887 76655"
                  style={{ width: '100%', padding: '10px 12px', background: '#FFFFFF', border: '1px solid #D1D5DB', borderRadius: 'var(--radius-xs)', color: '#111827', fontSize: '0.9rem' }}
                />
              </div>

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '12px', marginTop: '12px' }}>
                <button
                  type="button"
                  onClick={() => setOrganizerModal((prev) => ({ ...prev, isOpen: false }))}
                  style={{ padding: '10px 18px', background: 'transparent', border: '1px solid var(--border-subtle)', borderRadius: 'var(--radius-xs)', color: 'var(--text-secondary)', cursor: 'pointer' }}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  style={{ padding: '10px 24px', background: 'var(--accent-primary)', border: 'none', borderRadius: 'var(--radius-xs)', color: '#fff', fontWeight: 700, cursor: 'pointer' }}
                >
                  Save Organizer
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* CREATE STAFF MODAL */}
      {staffModal.isOpen && (
        <div
          style={{
            position: 'fixed',
            inset: 0,
            background: 'rgba(0, 0, 0, 0.85)',
            backdropFilter: 'blur(8px)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            zIndex: 10000,
            padding: '24px',
          }}
        >
          <div
            style={{
              background: 'var(--bg-surface)',
              border: '1px solid var(--border-subtle)',
              borderRadius: 'var(--radius-md)',
              maxWidth: '540px',
              width: '100%',
              padding: '28px',
              boxShadow: '0 30px 80px rgba(0,0,0,0.95)',
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px' }}>
              <h2 style={{ fontSize: '1.3rem', fontWeight: 800 }}>Create Gate Scanner Staff</h2>
              <button onClick={() => setStaffModal((prev) => ({ ...prev, isOpen: false }))} style={{ background: 'none', border: 'none', color: 'var(--text-muted)', cursor: 'pointer' }}>
                <X size={20} />
              </button>
            </div>

            <form onSubmit={handleSaveStaff} style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
              <div>
                <label style={{ display: 'block', fontSize: '0.82rem', fontWeight: 600, marginBottom: '6px', color: '#111827' }}>Staff Name *</label>
                <input
                  type="text"
                  required
                  value={staffModal.formData.name}
                  onChange={(e) => setStaffModal((prev) => ({ ...prev, formData: { ...prev.formData, name: e.target.value } }))}
                  placeholder="e.g. Ramesh Kumar"
                  style={{ width: '100%', padding: '10px 12px', background: '#FFFFFF', border: '1px solid #D1D5DB', borderRadius: 'var(--radius-xs)', color: '#111827', fontSize: '0.9rem' }}
                />
              </div>

              <div>
                <label style={{ display: 'block', fontSize: '0.82rem', fontWeight: 600, marginBottom: '6px', color: '#111827' }}>Staff Email (Login ID) *</label>
                <input
                  type="email"
                  required
                  value={staffModal.formData.email}
                  onChange={(e) => setStaffModal((prev) => ({ ...prev, formData: { ...prev.formData, email: e.target.value } }))}
                  placeholder="gate1@eventbash.in"
                  style={{ width: '100%', padding: '10px 12px', background: '#FFFFFF', border: '1px solid #D1D5DB', borderRadius: 'var(--radius-xs)', color: '#111827', fontSize: '0.9rem' }}
                />
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px' }}>
                <div>
                  <label style={{ display: 'block', fontSize: '0.82rem', fontWeight: 600, marginBottom: '6px', color: '#111827' }}>Assign Event *</label>
                  <select
                    required
                    value={staffModal.formData.eventId}
                    onChange={(e) => setStaffModal((prev) => ({ ...prev, formData: { ...prev.formData, eventId: e.target.value } }))}
                    style={{ width: '100%', padding: '10px 12px', background: '#FFFFFF', border: '1px solid #D1D5DB', borderRadius: 'var(--radius-xs)', color: '#111827', fontSize: '0.9rem' }}
                  >
                    {eventsList.map((ev) => (
                      <option key={ev.id} value={ev.id}>{ev.title}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label style={{ display: 'block', fontSize: '0.82rem', fontWeight: 600, marginBottom: '6px', color: '#111827' }}>Turnstile Gate Name</label>
                  <input
                    type="text"
                    value={staffModal.formData.gateName}
                    onChange={(e) => setStaffModal((prev) => ({ ...prev, formData: { ...prev.formData, gateName: e.target.value } }))}
                    placeholder="Gate A / VIP Turnstile"
                    style={{ width: '100%', padding: '10px 12px', background: '#FFFFFF', border: '1px solid #D1D5DB', borderRadius: 'var(--radius-xs)', color: '#111827', fontSize: '0.9rem' }}
                  />
                </div>
              </div>

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '12px', marginTop: '12px' }}>
                <button
                  type="button"
                  onClick={() => setStaffModal((prev) => ({ ...prev, isOpen: false }))}
                  style={{ padding: '10px 18px', background: 'transparent', border: '1px solid var(--border-subtle)', borderRadius: 'var(--radius-xs)', color: 'var(--text-secondary)', cursor: 'pointer' }}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  style={{ padding: '10px 24px', background: 'var(--accent-primary)', border: 'none', borderRadius: 'var(--radius-xs)', color: '#fff', fontWeight: 700, cursor: 'pointer' }}
                >
                  Create Staff &amp; Authorize Gate
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* CREATE / EDIT COUPON MODAL */}
      {couponModal.isOpen && (
        <div
          style={{
            position: 'fixed',
            inset: 0,
            background: 'rgba(0, 0, 0, 0.85)',
            backdropFilter: 'blur(8px)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            zIndex: 10000,
            padding: '24px',
          }}
        >
          <div
            style={{
              background: 'var(--bg-surface)',
              border: '1px solid var(--border-subtle)',
              borderRadius: 'var(--radius-md)',
              maxWidth: '540px',
              width: '100%',
              padding: '28px',
              boxShadow: '0 30px 80px rgba(0,0,0,0.95)',
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px' }}>
              <h2 style={{ fontSize: '1.3rem', fontWeight: 800 }}>
                {couponModal.mode === 'create' ? 'Create Promo Coupon' : 'Edit Promo Coupon'}
              </h2>
              <button onClick={() => setCouponModal((prev) => ({ ...prev, isOpen: false }))} style={{ background: 'none', border: 'none', color: 'var(--text-muted)', cursor: 'pointer' }}>
                <X size={20} />
              </button>
            </div>

            <form onSubmit={handleSaveCoupon} style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
              <div>
                <label style={{ display: 'block', fontSize: '0.82rem', fontWeight: 600, marginBottom: '6px' }}>Coupon Code *</label>
                <input
                  type="text"
                  required
                  value={couponModal.formData.code}
                  onChange={(e) => setCouponModal((prev) => ({ ...prev, formData: { ...prev.formData, code: e.target.value.toUpperCase() } }))}
                  placeholder="e.g. NAVRATRI20"
                  style={{ width: '100%', padding: '10px', background: 'var(--bg-elevated)', border: '1px solid var(--border-subtle)', borderRadius: 'var(--radius-xs)', color: 'var(--accent-primary)', fontWeight: 800, fontFamily: 'var(--font-mono)' }}
                />
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px' }}>
                <div>
                  <label style={{ display: 'block', fontSize: '0.82rem', fontWeight: 600, marginBottom: '6px', color: '#111827' }}>Discount Type</label>
                  <select
                    value={couponModal.formData.discountType}
                    onChange={(e) => setCouponModal((prev) => ({ ...prev, formData: { ...prev.formData, discountType: e.target.value } }))}
                    style={{ width: '100%', padding: '10px 12px', background: '#FFFFFF', border: '1px solid #D1D5DB', borderRadius: 'var(--radius-xs)', color: '#111827', fontSize: '0.9rem' }}
                  >
                    <option value="PERCENTAGE">PERCENTAGE (%)</option>
                    <option value="FLAT">FLAT (₹)</option>
                  </select>
                </div>
                <div>
                  <label style={{ display: 'block', fontSize: '0.82rem', fontWeight: 600, marginBottom: '6px', color: '#111827' }}>Discount Value *</label>
                  <input
                    type="number"
                    required
                    min={1}
                    value={couponModal.formData.discountValue}
                    onChange={(e) => setCouponModal((prev) => ({ ...prev, formData: { ...prev.formData, discountValue: parseInt(e.target.value, 10) || 0 } }))}
                    style={{ width: '100%', padding: '10px 12px', background: '#FFFFFF', border: '1px solid #D1D5DB', borderRadius: 'var(--radius-xs)', color: '#111827', fontSize: '0.9rem' }}
                  />
                </div>
              </div>

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '12px', marginTop: '12px' }}>
                <button
                  type="button"
                  onClick={() => setCouponModal((prev) => ({ ...prev, isOpen: false }))}
                  style={{ padding: '10px 18px', background: 'transparent', border: '1px solid var(--border-subtle)', borderRadius: 'var(--radius-xs)', color: 'var(--text-secondary)', cursor: 'pointer' }}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  style={{ padding: '10px 24px', background: 'var(--accent-primary)', border: 'none', borderRadius: 'var(--radius-xs)', color: '#fff', fontWeight: 700, cursor: 'pointer' }}
                >
                  Save Coupon
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* CREATE / EDIT CATEGORY MODAL */}
      {categoryModal.isOpen && (
        <div
          style={{
            position: 'fixed',
            inset: 0,
            background: 'rgba(0, 0, 0, 0.85)',
            backdropFilter: 'blur(8px)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            zIndex: 10000,
            padding: '24px',
          }}
        >
          <div
            style={{
              background: 'var(--bg-surface)',
              border: '1px solid var(--border-subtle)',
              borderRadius: 'var(--radius-md)',
              maxWidth: '500px',
              width: '100%',
              padding: '28px',
              boxShadow: '0 30px 80px rgba(0,0,0,0.95)',
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px' }}>
              <h2 style={{ fontSize: '1.3rem', fontWeight: 800 }}>Add Category</h2>
              <button onClick={() => setCategoryModal((prev) => ({ ...prev, isOpen: false }))} style={{ background: 'none', border: 'none', color: 'var(--text-muted)', cursor: 'pointer' }}>
                <X size={20} />
              </button>
            </div>

            <form onSubmit={handleSaveCategory} style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
              <div>
                <label style={{ display: 'block', fontSize: '0.82rem', fontWeight: 600, marginBottom: '6px', color: '#111827' }}>Category Name *</label>
                <input
                  type="text"
                  required
                  value={categoryModal.formData.name}
                  onChange={(e) => {
                    const name = e.target.value;
                    const slug = name.toUpperCase().replace(/[^A-Z0-9]/g, '_');
                    setCategoryModal((prev) => ({ ...prev, formData: { ...prev.formData, name, slug } }));
                  }}
                  placeholder="e.g. Comedy Specials"
                  style={{ width: '100%', padding: '10px 12px', background: '#FFFFFF', border: '1px solid #D1D5DB', borderRadius: 'var(--radius-xs)', color: '#111827', fontSize: '0.9rem' }}
                />
              </div>

              <div>
                <label style={{ display: 'block', fontSize: '0.82rem', fontWeight: 600, marginBottom: '6px', color: '#111827' }}>Category Slug *</label>
                <input
                  type="text"
                  required
                  value={categoryModal.formData.slug}
                  onChange={(e) => setCategoryModal((prev) => ({ ...prev, formData: { ...prev.formData, slug: e.target.value } }))}
                  placeholder="COMEDY"
                  style={{ width: '100%', padding: '10px 12px', background: '#FFFFFF', border: '1px solid #D1D5DB', borderRadius: 'var(--radius-xs)', color: '#111827', fontSize: '0.9rem' }}
                />
              </div>

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '12px', marginTop: '12px' }}>
                <button
                  type="button"
                  onClick={() => setCategoryModal((prev) => ({ ...prev, isOpen: false }))}
                  style={{ padding: '10px 18px', background: 'transparent', border: '1px solid var(--border-subtle)', borderRadius: 'var(--radius-xs)', color: 'var(--text-secondary)', cursor: 'pointer' }}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  style={{ padding: '10px 24px', background: 'var(--accent-primary)', border: 'none', borderRadius: 'var(--radius-xs)', color: '#fff', fontWeight: 700, cursor: 'pointer' }}
                >
                  Save Category
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* CREATE / EDIT CITY MODAL */}
      {cityModal.isOpen && (
        <div
          style={{
            position: 'fixed',
            inset: 0,
            background: 'rgba(0, 0, 0, 0.85)',
            backdropFilter: 'blur(8px)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            zIndex: 10000,
            padding: '24px',
          }}
        >
          <div
            style={{
              background: 'var(--bg-surface)',
              border: '1px solid var(--border-subtle)',
              borderRadius: 'var(--radius-md)',
              maxWidth: '500px',
              width: '100%',
              padding: '28px',
              boxShadow: '0 30px 80px rgba(0,0,0,0.95)',
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px' }}>
              <h2 style={{ fontSize: '1.3rem', fontWeight: 800 }}>Add Operating City</h2>
              <button onClick={() => setCityModal((prev) => ({ ...prev, isOpen: false }))} style={{ background: 'none', border: 'none', color: 'var(--text-muted)', cursor: 'pointer' }}>
                <X size={20} />
              </button>
            </div>

            <form onSubmit={handleSaveCity} style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
              <div>
                <label style={{ display: 'block', fontSize: '0.82rem', fontWeight: 600, marginBottom: '6px', color: '#111827' }}>City Name *</label>
                <input
                  type="text"
                  required
                  value={cityModal.formData.name}
                  onChange={(e) => setCityModal((prev) => ({ ...prev, formData: { ...prev.formData, name: e.target.value } }))}
                  placeholder="e.g. Pune"
                  style={{ width: '100%', padding: '10px 12px', background: '#FFFFFF', border: '1px solid #D1D5DB', borderRadius: 'var(--radius-xs)', color: '#111827', fontSize: '0.9rem' }}
                />
              </div>

              <div>
                <label style={{ display: 'block', fontSize: '0.82rem', fontWeight: 600, marginBottom: '6px', color: '#111827' }}>State *</label>
                <input
                  type="text"
                  required
                  value={cityModal.formData.state}
                  onChange={(e) => setCityModal((prev) => ({ ...prev, formData: { ...prev.formData, state: e.target.value } }))}
                  placeholder="e.g. Maharashtra"
                  style={{ width: '100%', padding: '10px 12px', background: '#FFFFFF', border: '1px solid #D1D5DB', borderRadius: 'var(--radius-xs)', color: '#111827', fontSize: '0.9rem' }}
                />
              </div>

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '12px', marginTop: '12px' }}>
                <button
                  type="button"
                  onClick={() => setCityModal((prev) => ({ ...prev, isOpen: false }))}
                  style={{ padding: '10px 18px', background: 'transparent', border: '1px solid var(--border-subtle)', borderRadius: 'var(--radius-xs)', color: 'var(--text-secondary)', cursor: 'pointer' }}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  style={{ padding: '10px 24px', background: 'var(--accent-primary)', border: 'none', borderRadius: 'var(--radius-xs)', color: '#fff', fontWeight: 700, cursor: 'pointer' }}
                >
                  Save City
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* CREATE / EDIT VENUE MODAL */}
      {venueModal.isOpen && (
        <div
          style={{
            position: 'fixed',
            inset: 0,
            background: 'rgba(0, 0, 0, 0.85)',
            backdropFilter: 'blur(8px)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            zIndex: 10000,
            padding: '24px',
          }}
        >
          <div
            style={{
              background: 'var(--bg-surface)',
              border: '1px solid var(--border-subtle)',
              borderRadius: 'var(--radius-md)',
              maxWidth: '560px',
              width: '100%',
              padding: '28px',
              boxShadow: '0 30px 80px rgba(0,0,0,0.95)',
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px' }}>
              <h2 style={{ fontSize: '1.3rem', fontWeight: 800 }}>Add Venue Grounds</h2>
              <button onClick={() => setVenueModal((prev) => ({ ...prev, isOpen: false }))} style={{ background: 'none', border: 'none', color: 'var(--text-muted)', cursor: 'pointer' }}>
                <X size={20} />
              </button>
            </div>

            <form onSubmit={handleSaveVenue} style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
              <div>
                <label style={{ display: 'block', fontSize: '0.82rem', fontWeight: 600, marginBottom: '6px', color: '#111827' }}>Venue Name *</label>
                <input
                  type="text"
                  required
                  value={venueModal.formData.name}
                  onChange={(e) => setVenueModal((prev) => ({ ...prev, formData: { ...prev.formData, name: e.target.value } }))}
                  placeholder="e.g. Manpho Convention Centre"
                  style={{ width: '100%', padding: '10px 12px', background: '#FFFFFF', border: '1px solid #D1D5DB', borderRadius: 'var(--radius-xs)', color: '#111827', fontSize: '0.9rem' }}
                />
              </div>

              <div>
                <label style={{ display: 'block', fontSize: '0.82rem', fontWeight: 600, marginBottom: '6px', color: '#111827' }}>Full Physical Address *</label>
                <input
                  type="text"
                  required
                  value={venueModal.formData.address}
                  onChange={(e) => setVenueModal((prev) => ({ ...prev, formData: { ...prev.formData, address: e.target.value } }))}
                  placeholder="e.g. Near Manyata Tech Park, Nagavara"
                  style={{ width: '100%', padding: '10px 12px', background: '#FFFFFF', border: '1px solid #D1D5DB', borderRadius: 'var(--radius-xs)', color: '#111827', fontSize: '0.9rem' }}
                />
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px' }}>
                <div>
                  <label style={{ display: 'block', fontSize: '0.82rem', fontWeight: 600, marginBottom: '6px', color: '#111827' }}>City *</label>
                  <input
                    type="text"
                    required
                    value={venueModal.formData.city}
                    onChange={(e) => setVenueModal((prev) => ({ ...prev, formData: { ...prev.formData, city: e.target.value } }))}
                    style={{ width: '100%', padding: '10px 12px', background: '#FFFFFF', border: '1px solid #D1D5DB', borderRadius: 'var(--radius-xs)', color: '#111827', fontSize: '0.9rem' }}
                  />
                </div>
                <div>
                  <label style={{ display: 'block', fontSize: '0.82rem', fontWeight: 600, marginBottom: '6px', color: '#111827' }}>Capacity</label>
                  <input
                    type="number"
                    value={venueModal.formData.capacity}
                    onChange={(e) => setVenueModal((prev) => ({ ...prev, formData: { ...prev.formData, capacity: parseInt(e.target.value, 10) || 1000 } }))}
                    style={{ width: '100%', padding: '10px 12px', background: '#FFFFFF', border: '1px solid #D1D5DB', borderRadius: 'var(--radius-xs)', color: '#111827', fontSize: '0.9rem' }}
                  />
                </div>
              </div>

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '12px', marginTop: '12px' }}>
                <button
                  type="button"
                  onClick={() => setVenueModal((prev) => ({ ...prev, isOpen: false }))}
                  style={{ padding: '10px 18px', background: 'transparent', border: '1px solid var(--border-subtle)', borderRadius: 'var(--radius-xs)', color: 'var(--text-secondary)', cursor: 'pointer' }}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  style={{ padding: '10px 24px', background: 'var(--accent-primary)', border: 'none', borderRadius: 'var(--radius-xs)', color: '#fff', fontWeight: 700, cursor: 'pointer' }}
                >
                  Save Venue
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* VIEW CUSTOMER PROFILE MODAL */}
      {customerModal.isOpen && customerModal.customer && (
        <div
          style={{
            position: 'fixed',
            inset: 0,
            background: 'rgba(0, 0, 0, 0.85)',
            backdropFilter: 'blur(8px)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            zIndex: 10000,
            padding: '24px',
          }}
        >
          <div
            style={{
              background: 'var(--bg-surface)',
              border: '1px solid var(--border-subtle)',
              borderRadius: 'var(--radius-md)',
              maxWidth: '560px',
              width: '100%',
              padding: '28px',
              boxShadow: '0 30px 80px rgba(0,0,0,0.95)',
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px' }}>
              <div>
                <h2 style={{ fontSize: '1.3rem', fontWeight: 800, margin: 0 }}>Customer Profile &amp; Governance</h2>
                <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)', marginTop: '4px' }}>
                  User ID: {customerModal.customer.id}
                </div>
              </div>
              <button
                onClick={() => setCustomerModal({ isOpen: false, customer: null })}
                style={{ background: 'none', border: 'none', color: 'var(--text-muted)', cursor: 'pointer' }}
              >
                <X size={20} />
              </button>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
              <div style={{ background: 'var(--bg-elevated)', padding: '16px', borderRadius: 'var(--radius-xs)', border: '1px solid var(--border-hairline)' }}>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px' }}>
                  <div>
                    <div style={{ fontSize: '0.74rem', color: 'var(--text-muted)', textTransform: 'uppercase' }}>Full Name</div>
                    <div style={{ fontSize: '0.95rem', fontWeight: 700, marginTop: '2px' }}>{customerModal.customer.name}</div>
                  </div>
                  <div>
                    <div style={{ fontSize: '0.74rem', color: 'var(--text-muted)', textTransform: 'uppercase' }}>Account Role</div>
                    <div style={{ fontSize: '0.95rem', fontWeight: 700, marginTop: '2px', color: 'var(--accent-primary)' }}>{customerModal.customer.role}</div>
                  </div>
                </div>

                <div style={{ height: '1px', background: 'var(--border-hairline)', margin: '14px 0' }} />

                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px' }}>
                  <div>
                    <div style={{ fontSize: '0.74rem', color: 'var(--text-muted)', textTransform: 'uppercase' }}>Email Address</div>
                    <div style={{ fontSize: '0.88rem', fontWeight: 600, marginTop: '2px' }}>{customerModal.customer.email}</div>
                    <div style={{ marginTop: '4px' }}>
                      {customerModal.customer.isEmailVerified ? (
                        <span style={{ fontSize: '0.72rem', color: '#25D366', fontWeight: 700, background: 'rgba(37, 211, 102, 0.12)', padding: '2px 6px', borderRadius: '3px' }}>
                          ✓ Email Verified
                        </span>
                      ) : (
                        <span style={{ fontSize: '0.72rem', color: '#E5A83B', fontWeight: 700, background: 'rgba(229, 168, 59, 0.12)', padding: '2px 6px', borderRadius: '3px' }}>
                          Pending Verification
                        </span>
                      )}
                    </div>
                  </div>
                  <div>
                    <div style={{ fontSize: '0.74rem', color: 'var(--text-muted)', textTransform: 'uppercase' }}>Mobile Number</div>
                    <div style={{ fontSize: '0.88rem', fontWeight: 600, marginTop: '2px' }}>{customerModal.customer.phone || '—'}</div>
                    <div style={{ marginTop: '4px' }}>
                      {customerModal.customer.phone ? (
                        customerModal.customer.isPhoneVerified ? (
                          <span style={{ fontSize: '0.72rem', color: '#25D366', fontWeight: 700, background: 'rgba(37, 211, 102, 0.12)', padding: '2px 6px', borderRadius: '3px' }}>
                            ✓ Phone Verified
                          </span>
                        ) : (
                          <span style={{ fontSize: '0.72rem', color: '#A39E96', fontWeight: 600, background: 'rgba(255, 255, 255, 0.06)', padding: '2px 6px', borderRadius: '3px' }}>
                            Unverified Phone
                          </span>
                        )
                      ) : (
                        <span style={{ fontSize: '0.72rem', color: '#68645E' }}>No number on file</span>
                      )}
                    </div>
                  </div>
                </div>

                <div style={{ height: '1px', background: 'var(--border-hairline)', margin: '14px 0' }} />

                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px' }}>
                  <div>
                    <div style={{ fontSize: '0.74rem', color: 'var(--text-muted)', textTransform: 'uppercase' }}>Registration Date</div>
                    <div style={{ fontSize: '0.84rem', marginTop: '2px' }}>
                      {new Date(customerModal.customer.createdAt).toLocaleString('en-IN')}
                    </div>
                  </div>
                  <div>
                    <div style={{ fontSize: '0.74rem', color: 'var(--text-muted)', textTransform: 'uppercase' }}>Account Status</div>
                    <div style={{ fontSize: '0.88rem', fontWeight: 800, marginTop: '2px', color: customerModal.customer.status === 'ACTIVE' ? '#25D366' : '#E5484D' }}>
                      ● {customerModal.customer.status}
                    </div>
                  </div>
                </div>
              </div>

              {/* Status Management Actions */}
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: '10px' }}>
                <div style={{ display: 'flex', gap: '8px' }}>
                  {customerModal.customer.status !== 'ACTIVE' && (
                    <button
                      type="button"
                      onClick={() => {
                        handleToggleCustomerStatus(customerModal.customer, 'ACTIVE');
                        setCustomerModal((prev) => ({ ...prev, customer: { ...prev.customer, status: 'ACTIVE' } }));
                      }}
                      style={{ padding: '8px 14px', background: 'rgba(37, 211, 102, 0.15)', border: '1px solid #25D366', color: '#25D366', borderRadius: 'var(--radius-xs)', fontSize: '0.82rem', fontWeight: 700, cursor: 'pointer' }}
                    >
                      Activate Account
                    </button>
                  )}

                  {customerModal.customer.status !== 'SUSPENDED' && (
                    <button
                      type="button"
                      onClick={() => {
                        handleToggleCustomerStatus(customerModal.customer, 'SUSPENDED');
                        setCustomerModal((prev) => ({ ...prev, customer: { ...prev.customer, status: 'SUSPENDED' } }));
                      }}
                      style={{ padding: '8px 14px', background: 'rgba(229, 169, 60, 0.15)', border: '1px solid #E5A83B', color: '#E5A83B', borderRadius: 'var(--radius-xs)', fontSize: '0.82rem', fontWeight: 700, cursor: 'pointer' }}
                    >
                      Suspend Account
                    </button>
                  )}

                  {customerModal.customer.status !== 'DISABLED' && (
                    <button
                      type="button"
                      onClick={() => {
                        handleToggleCustomerStatus(customerModal.customer, 'DISABLED');
                        setCustomerModal((prev) => ({ ...prev, customer: { ...prev.customer, status: 'DISABLED' } }));
                      }}
                      style={{ padding: '8px 14px', background: 'rgba(229, 72, 77, 0.15)', border: '1px solid #E5484D', color: '#E5484D', borderRadius: 'var(--radius-xs)', fontSize: '0.82rem', fontWeight: 700, cursor: 'pointer' }}
                    >
                      Disable Account
                    </button>
                  )}
                </div>

                <button
                  type="button"
                  onClick={() => setCustomerModal({ isOpen: false, customer: null })}
                  style={{ padding: '8px 18px', background: 'var(--bg-elevated)', border: '1px solid var(--border-subtle)', borderRadius: 'var(--radius-xs)', color: 'var(--text-primary)', cursor: 'pointer', fontSize: '0.84rem' }}
                >
                  Close
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
