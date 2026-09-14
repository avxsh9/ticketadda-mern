'use client';

import React, { useState, useEffect, useRef } from 'react';
import {
  ShieldCheck,
  CheckCircle2,
  AlertTriangle,
  XCircle,
  Camera,
  RefreshCw,
  Search,
  Volume2,
  VolumeX,
  FlipHorizontal,
  ArrowRight,
  LogOut,
  MapPin,
  Calendar,
  Layers,
  Upload,
  Image as ImageIcon,
  Smartphone,
  Sparkles,
} from 'lucide-react';
import Link from 'next/link';

interface ScanResult {
  status: 'SUCCESS' | 'ALREADY_CHECKED_IN' | 'INVALID' | 'COUNTERFEIT' | 'CANCELLED_TICKET' | 'WRONG_EVENT' | 'UNAUTHORIZED_SCANNER' | 'ERROR';
  message: string;
  attendeeName?: string;
  tierName?: string;
  ticketCode?: string;
  eventTitle?: string;
  venueName?: string;
  gateName?: string;
  scannedAt?: string;
}

// Audio synthesizer for immediate acoustic gate verification
function playScanSound(type: 'success' | 'error') {
  try {
    const audioCtx = new (window.AudioContext || (window as any).webkitAudioContext)();
    const osc = audioCtx.createOscillator();
    const gain = audioCtx.createGain();
    osc.connect(gain);
    gain.connect(audioCtx.destination);

    if (type === 'success') {
      osc.type = 'sine';
      osc.frequency.setValueAtTime(880, audioCtx.currentTime); // A5
      osc.frequency.exponentialRampToValueAtTime(1320, audioCtx.currentTime + 0.15); // E6
      gain.gain.setValueAtTime(0.3, audioCtx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.01, audioCtx.currentTime + 0.25);
      osc.start();
      osc.stop(audioCtx.currentTime + 0.25);
    } else {
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(220, audioCtx.currentTime); // A3 low buzz
      osc.frequency.setValueAtTime(160, audioCtx.currentTime + 0.1);
      gain.gain.setValueAtTime(0.4, audioCtx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.01, audioCtx.currentTime + 0.35);
      osc.start();
      osc.stop(audioCtx.currentTime + 0.35);
    }
  } catch {
    // AudioContext may be restricted by browser until user gesture
  }
}

export default function GateScannerPage() {
  const [currentUser, setCurrentUser] = useState<any>(null);
  const [eventsList, setEventsList] = useState<any[]>([]);
  const [selectedEventId, setSelectedEventId] = useState<string>('');
  const [gateName, setGateName] = useState<string>('Main Gate (East)');

  // Camera State
  const [cameraActive, setCameraActive] = useState(false);
  const [cameraFacing, setCameraFacing] = useState<'environment' | 'user'>('environment');
  const [cameraError, setCameraError] = useState<string | null>(null);
  const [audioEnabled, setAudioEnabled] = useState(true);

  // Scan & Processing State
  const [manualCode, setManualCode] = useState('');
  const [isProcessing, setIsProcessing] = useState(false);
  const [scanResult, setScanResult] = useState<ScanResult | null>(null);
  const [history, setHistory] = useState<ScanResult[]>([]);

  // Statistics
  const [stats, setStats] = useState({ total: 0, approved: 0, denied: 0 });

  const html5QrCodeRef = useRef<any>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const galleryInputRef = useRef<HTMLInputElement>(null);
  const scannerContainerId = 'reader-viewport';

  // 1. Check Authentication & Permissions
  useEffect(() => {
    fetch('/api/auth/me')
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (!data?.user) {
          window.location.href = '/login?redirect=/scanner';
          return;
        }
        if (!['GATE_STAFF', 'ORGANIZER', 'ADMIN', 'SUPER_ADMIN'].includes(data.user.role)) {
          window.location.href = '/forbidden?reason=scanner_access_required';
          return;
        }
        setCurrentUser(data.user);
      })
      .catch(() => {
        window.location.href = '/login?redirect=/scanner';
      });

    // Load available events
    fetch('/api/events')
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (data?.events?.length) {
          setEventsList(data.events);
          setSelectedEventId('ALL');
        }
      })
      .catch(() => {});
  }, []);

  // 2. Decode QR directly from Photo/Camera capture (works on 100% of mobile devices)
  const handleFileScan = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setIsProcessing(true);
    setCameraError(null);
    try {
      const { Html5Qrcode } = await import('html5-qrcode');
      const scanner = html5QrCodeRef.current || new Html5Qrcode(scannerContainerId);
      html5QrCodeRef.current = scanner;
      const decodedText = await scanner.scanFile(file, true);
      if (decodedText) {
        handleVerifyScan(decodedText);
      }
    } catch (err: any) {
      console.error('File QR decode error:', err);
      setScanResult({
        status: 'ERROR',
        message: 'Could not detect a clear Ticket Adda QR pass in this photo. Please hold steady with good lighting and snap again.',
      });
      playScanSound('error');
    } finally {
      setIsProcessing(false);
      if (e.target) e.target.value = '';
    }
  };

  // 3. Initialize Live Continuous Camera Scanner
  const startCamera = async () => {
    setCameraError(null);
    try {
      const isMediaSupported =
        typeof navigator !== 'undefined' &&
        navigator.mediaDevices &&
        typeof navigator.mediaDevices.getUserMedia === 'function';

      if (!isMediaSupported) {
        setCameraError(
          'Live continuous webcam streaming is restricted by mobile browsers on unencrypted local IP (HTTP). Please tap "Snap & Scan with Camera" below — it opens your phone camera directly and works 100% reliably!'
        );
        return;
      }

      const { Html5Qrcode } = await import('html5-qrcode');

      if (!html5QrCodeRef.current) {
        html5QrCodeRef.current = new Html5Qrcode(scannerContainerId);
      }

      const config = {
        fps: 15,
        qrbox: { width: 260, height: 260 },
        aspectRatio: 1.0,
      };

      try {
        const cameras = await Html5Qrcode.getCameras();
        if (cameras && cameras.length > 0) {
          const rearCam =
            cameras.find((c: any) =>
              c.label?.toLowerCase().includes('back') ||
              c.label?.toLowerCase().includes('rear') ||
              c.label?.toLowerCase().includes('environment')
            ) || cameras[cameras.length - 1];

          await html5QrCodeRef.current.start(
            rearCam.id,
            config,
            (decodedText: string) => handleVerifyScan(decodedText),
            () => {}
          );
        } else {
          await html5QrCodeRef.current.start(
            { facingMode: cameraFacing },
            config,
            (decodedText: string) => handleVerifyScan(decodedText),
            () => {}
          );
        }
      } catch {
        await html5QrCodeRef.current.start(
          { facingMode: cameraFacing },
          config,
          (decodedText: string) => handleVerifyScan(decodedText),
          () => {}
        );
      }

      setCameraActive(true);
    } catch (err: any) {
      console.error('Camera startup error:', err);
      setCameraError(
        err.message || 'Camera permission denied or camera not accessible on this device.'
      );
      setCameraActive(false);
    }
  };

  const stopCamera = async () => {
    try {
      const scanner = html5QrCodeRef.current;
      if (scanner) {
        if (scanner.isScanning) {
          await scanner.stop().catch(() => {});
        }
        try {
          const res = scanner.clear();
          if (res && typeof res.catch === 'function') res.catch(() => {});
        } catch {}
      }
    } catch (err) {
      console.error('Error stopping camera:', err);
    } finally {
      setCameraActive(false);
    }
  };

  // Switch between back/rear and front camera
  const toggleCameraFacing = async () => {
    await stopCamera();
    setCameraFacing((prev) => (prev === 'environment' ? 'user' : 'environment'));
  };

  useEffect(() => {
    if (cameraActive) {
      startCamera();
    }
    return () => {
      stopCamera();
    };
  }, [cameraFacing]);

  // Clean up on component unmount
  useEffect(() => {
    return () => {
      const scanner = html5QrCodeRef.current;
      if (scanner) {
        try {
          if (scanner.isScanning) {
            scanner
              .stop()
              .then(() => {
                try {
                  const res = scanner.clear();
                  if (res && typeof res.catch === 'function') res.catch(() => {});
                } catch {}
              })
              .catch(() => {});
          } else {
            try {
              const res = scanner.clear();
              if (res && typeof res.catch === 'function') res.catch(() => {});
            } catch {}
          }
        } catch {}
      }
    };
  }, []);

  // 3. Central Verification Function
  const handleVerifyScan = async (rawCodeOrPayload: string) => {
    if (isProcessing) return; // Debounce rapid multi-frame reads
    setIsProcessing(true);

    try {
      const res = await fetch('/api/checkin/scan', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          qrDataString: rawCodeOrPayload,
          gateName,
          deviceId: `Web-Scanner-${currentUser?.name || 'Gate'}`,
          currentEventId: selectedEventId || undefined,
        }),
      });

      const resultData: ScanResult = await res.json();
      setScanResult(resultData);

      // Acoustic & Haptic Feedback
      if (audioEnabled) {
        playScanSound(resultData.status === 'SUCCESS' ? 'success' : 'error');
      }
      if (typeof navigator !== 'undefined' && navigator.vibrate) {
        navigator.vibrate(resultData.status === 'SUCCESS' ? [100] : [200, 100, 200]);
      }

      // Update Local Stats
      setStats((prev) => ({
        total: prev.total + 1,
        approved: prev.approved + (resultData.status === 'SUCCESS' ? 1 : 0),
        denied: prev.denied + (resultData.status === 'SUCCESS' ? 0 : 1),
      }));

      // Prepend to history log
      setHistory((prev) => [resultData, ...prev.slice(0, 19)]);
    } catch (err: any) {
      const errorResult: ScanResult = {
        status: 'ERROR',
        message: err.message || 'Server communication failure.',
      };
      setScanResult(errorResult);
      if (audioEnabled) playScanSound('error');
    } finally {
      // Allow new scans after a brief pause so staff can view the result
      setTimeout(() => {
        setIsProcessing(false);
      }, 1800);
    }
  };

  const handleManualSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!manualCode.trim()) return;
    handleVerifyScan(manualCode.trim());
    setManualCode('');
  };

  return (
    <div style={{ minHeight: '100vh', background: '#050608', color: '#FAF8F5', paddingBottom: '60px' }}>
      {/* Mobile-First Sticky Header */}
      <header
        style={{
          position: 'sticky',
          top: 0,
          zIndex: 40,
          background: 'rgba(13, 15, 24, 0.95)',
          backdropFilter: 'blur(12px)',
          borderBottom: '1px solid rgba(255, 255, 255, 0.1)',
          padding: '12px 16px',
        }}
      >
        <div style={{ maxWidth: '800px', margin: '0 auto', display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '12px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            <div style={{ width: '32px', height: '32px', borderRadius: '6px', background: 'var(--accent-primary)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <ShieldCheck size={18} color="#fff" />
            </div>
            <div>
              <div style={{ fontSize: '0.92rem', fontWeight: 800, letterSpacing: '0.04em' }}>GATE SCANNER TERMINAL</div>
              <div style={{ fontSize: '0.74rem', color: '#A39E96' }}>
                Staff: <span style={{ color: '#FAF8F5', fontWeight: 600 }}>{currentUser?.name || 'Gate Operator'}</span> ({currentUser?.role})
              </div>
            </div>
          </div>

          {/* Gate & Audio Controls */}
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <button
              type="button"
              onClick={() => setAudioEnabled(!audioEnabled)}
              style={{
                background: audioEnabled ? 'rgba(255, 85, 0, 0.15)' : 'rgba(255, 255, 255, 0.05)',
                border: `1px solid ${audioEnabled ? 'var(--accent-primary)' : 'rgba(255, 255, 255, 0.1)'}`,
                color: audioEnabled ? 'var(--accent-primary)' : '#A39E96',
                borderRadius: '4px',
                padding: '6px 10px',
                cursor: 'pointer',
                display: 'flex',
                alignItems: 'center',
                gap: '4px',
                fontSize: '0.78rem',
                fontWeight: 700,
              }}
              title={audioEnabled ? 'Sound On' : 'Muted'}
            >
              {audioEnabled ? <Volume2 size={14} /> : <VolumeX size={14} />}
            </button>

            <select
              value={gateName}
              onChange={(e) => setGateName(e.target.value)}
              style={{
                background: '#07080C',
                border: '1px solid rgba(255, 255, 255, 0.15)',
                borderRadius: '4px',
                color: '#FAF8F5',
                padding: '6px 10px',
                fontSize: '0.8rem',
                fontWeight: 700,
              }}
            >
              <option value="Main Gate (East)">Main Gate (East)</option>
              <option value="Gate 1 (General)">Gate 1 (General)</option>
              <option value="Gate 2 (General)">Gate 2 (General)</option>
              <option value="VIP Royal Gate">VIP Royal Gate</option>
              <option value="Fast-Track Turnstile">Fast-Track Turnstile</option>
            </select>
          </div>
        </div>
      </header>

      {/* Main Terminal Container */}
      <main style={{ maxWidth: '800px', margin: '20px auto 0', padding: '0 16px' }}>
        {/* Active Event Banner & Selector */}
        <div style={{ background: '#0E1017', border: '1px solid rgba(255, 255, 255, 0.08)', borderRadius: '8px', padding: '14px 18px', marginBottom: '20px', display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '12px' }}>
          <div>
            <div style={{ fontSize: '0.72rem', color: '#68645E', textTransform: 'uppercase', letterSpacing: '0.05em' }}>Current Verification Event</div>
            <select
              value={selectedEventId}
              onChange={(e) => setSelectedEventId(e.target.value)}
              style={{
                background: 'transparent',
                border: 'none',
                color: 'var(--accent-primary)',
                fontSize: '1.05rem',
                fontWeight: 800,
                cursor: 'pointer',
                padding: 0,
                outline: 'none',
              }}
            >
              <option value="ALL" style={{ background: '#0E1017', color: '#FFF' }}>
                ⚡ All Events (Automatic Detection)
              </option>
              {eventsList.map((ev) => (
                <option key={ev.id} value={ev.id} style={{ background: '#0E1017', color: '#FFF' }}>
                  {ev.title} ({ev.city})
                </option>
              ))}
            </select>
          </div>

          {/* Quick Counter Chips */}
          <div style={{ display: 'flex', gap: '10px' }}>
            <div style={{ background: 'rgba(29, 185, 84, 0.12)', border: '1px solid rgba(29, 185, 84, 0.3)', borderRadius: '6px', padding: '4px 12px', textAlign: 'center' }}>
              <div style={{ fontSize: '0.7rem', color: '#1DB954', fontWeight: 700 }}>APPROVED</div>
              <div style={{ fontSize: '1.1rem', fontWeight: 900, color: '#1DB954' }}>{stats.approved}</div>
            </div>
            <div style={{ background: 'rgba(229, 72, 77, 0.12)', border: '1px solid rgba(229, 72, 77, 0.3)', borderRadius: '6px', padding: '4px 12px', textAlign: 'center' }}>
              <div style={{ fontSize: '0.7rem', color: '#E5484D', fontWeight: 700 }}>DENIED</div>
              <div style={{ fontSize: '1.1rem', fontWeight: 900, color: '#E5484D' }}>{stats.denied}</div>
            </div>
          </div>
        </div>

        {/* ========================================================
            SCAN RESULT PROMINENT BANNER (APPROVED vs DENIED)
            ======================================================== */}
        {scanResult && (
          <div
            style={{
              padding: '24px',
              borderRadius: '10px',
              marginBottom: '20px',
              background: scanResult.status === 'SUCCESS' ? 'rgba(29, 185, 84, 0.15)' : 'rgba(229, 72, 77, 0.15)',
              border: `2px solid ${scanResult.status === 'SUCCESS' ? '#1DB954' : '#E5484D'}`,
              boxShadow: scanResult.status === 'SUCCESS' ? '0 12px 36px rgba(29, 185, 84, 0.25)' : '0 12px 36px rgba(229, 72, 77, 0.25)',
              animation: 'fadeIn 0.2s ease',
            }}
          >
            <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: '16px' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                {scanResult.status === 'SUCCESS' ? (
                  <CheckCircle2 size={36} color="#1DB954" />
                ) : (
                  <XCircle size={36} color="#E5484D" />
                )}
                <div>
                  <h2 style={{ fontSize: '1.6rem', fontWeight: 900, color: scanResult.status === 'SUCCESS' ? '#1DB954' : '#E5484D', margin: 0, letterSpacing: '0.02em' }}>
                    {scanResult.status === 'SUCCESS' ? '✓ ENTRY APPROVED' : '✕ ENTRY DENIED'}
                  </h2>
                  <div style={{ fontSize: '0.92rem', color: '#FAF8F5', fontWeight: 600, marginTop: '4px' }}>
                    {scanResult.message}
                  </div>
                </div>
              </div>

              <button
                type="button"
                onClick={() => setScanResult(null)}
                style={{ background: 'none', border: 'none', color: '#A39E96', cursor: 'pointer', fontSize: '0.84rem' }}
              >
                Dismiss
              </button>
            </div>

            {/* Attendee Details Card */}
            {scanResult.attendeeName && (
              <div style={{ marginTop: '16px', background: 'rgba(0, 0, 0, 0.4)', borderRadius: '6px', padding: '14px', display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(140px, 1fr))', gap: '12px' }}>
                <div>
                  <div style={{ fontSize: '0.7rem', color: '#8E8B85', textTransform: 'uppercase' }}>Pass Holder</div>
                  <div style={{ fontSize: '0.98rem', fontWeight: 800, color: '#FAF8F5' }}>{scanResult.attendeeName}</div>
                </div>

                {scanResult.tierName && (
                  <div>
                    <div style={{ fontSize: '0.7rem', color: '#8E8B85', textTransform: 'uppercase' }}>Pass Tier</div>
                    <div style={{ fontSize: '0.98rem', fontWeight: 800, color: 'var(--accent-primary)' }}>{scanResult.tierName}</div>
                  </div>
                )}

                {scanResult.ticketCode && (
                  <div>
                    <div style={{ fontSize: '0.7rem', color: '#8E8B85', textTransform: 'uppercase' }}>Pass Code</div>
                    <div style={{ fontSize: '0.98rem', fontWeight: 800, fontFamily: 'monospace', color: '#FAF8F5' }}>{scanResult.ticketCode}</div>
                  </div>
                )}
              </div>
            )}
          </div>
        )}

        {/* ========================================================
            CAMERA SCANNER VIEWPORT
            ======================================================== */}
        <div style={{ background: '#0D0F18', border: '1px solid rgba(255, 255, 255, 0.1)', borderRadius: '10px', overflow: 'hidden', marginBottom: '24px' }}>
          <div style={{ padding: '14px 18px', borderBottom: '1px solid rgba(255, 255, 255, 0.08)', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '0.86rem', fontWeight: 700 }}>
              <Camera size={16} color="var(--accent-primary)" />
              <span>LIVE DEVICE CAMERA SCANNER</span>
            </div>

            {cameraActive && (
              <button
                type="button"
                onClick={toggleCameraFacing}
                style={{
                  background: 'rgba(255, 255, 255, 0.05)',
                  border: '1px solid rgba(255, 255, 255, 0.1)',
                  borderRadius: '4px',
                  color: '#FAF8F5',
                  padding: '4px 10px',
                  fontSize: '0.76rem',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '4px',
                  cursor: 'pointer',
                }}
              >
                <FlipHorizontal size={13} />
                <span>Switch Lens ({cameraFacing === 'environment' ? 'Rear' : 'Front'})</span>
              </button>
            )}
          </div>

          {/* Camera Viewport Area */}
          <div style={{ position: 'relative', minHeight: '340px', background: '#000', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center' }}>
            {/* HTML5 QR Code Mount Element */}
            <div
              id={scannerContainerId}
              style={{
                width: '100%',
                maxWidth: '480px',
                display: cameraActive ? 'block' : 'none',
              }}
            />

            {!cameraActive && (
              <div style={{ textAlign: 'center', padding: '36px 20px', width: '100%', maxWidth: '500px' }}>
                <div style={{ width: '64px', height: '64px', borderRadius: '50%', background: 'rgba(255, 85, 0, 0.15)', display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 16px' }}>
                  <Camera size={28} color="var(--accent-primary)" />
                </div>
                <h3 style={{ fontSize: '1.25rem', fontWeight: 800, marginBottom: '6px', color: '#FAF8F5' }}>
                  Gate QR Pass Turnstile Scanner
                </h3>
                <p style={{ fontSize: '0.86rem', color: '#A39E96', maxWidth: '380px', margin: '0 auto 24px', lineHeight: 1.4 }}>
                  Scan customer QR passes instantly using your smartphone camera or live video feed.
                </p>

                {/* Primary Mobile Button: Direct Phone Camera Snap */}
                <div style={{ display: 'flex', flexDirection: 'column', gap: '12px', alignItems: 'center', width: '100%' }}>
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    disabled={isProcessing}
                    className="ta-btn-primary"
                    style={{
                      width: '100%',
                      maxWidth: '340px',
                      padding: '14px 20px',
                      fontSize: '0.96rem',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      gap: '10px',
                      boxShadow: '0 8px 24px rgba(255, 85, 0, 0.35)',
                    }}
                  >
                    <Smartphone size={18} />
                    <span>{isProcessing ? 'Verifying Pass...' : '📸 Snap & Scan with Phone Camera'}</span>
                  </button>

                  {/* Secondary Action Buttons */}
                  <div style={{ display: 'flex', gap: '10px', width: '100%', maxWidth: '340px' }}>
                    <button
                      type="button"
                      onClick={startCamera}
                      style={{
                        flex: 1,
                        padding: '10px 12px',
                        background: 'rgba(255, 255, 255, 0.05)',
                        border: '1px solid rgba(255, 255, 255, 0.12)',
                        borderRadius: '6px',
                        color: '#FAF8F5',
                        fontSize: '0.8rem',
                        fontWeight: 700,
                        cursor: 'pointer',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        gap: '6px',
                      }}
                    >
                      <Camera size={14} />
                      <span>Live Stream</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => galleryInputRef.current?.click()}
                      style={{
                        flex: 1,
                        padding: '10px 12px',
                        background: 'rgba(255, 255, 255, 0.05)',
                        border: '1px solid rgba(255, 255, 255, 0.12)',
                        borderRadius: '6px',
                        color: '#FAF8F5',
                        fontSize: '0.8rem',
                        fontWeight: 700,
                        cursor: 'pointer',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        gap: '6px',
                      }}
                    >
                      <ImageIcon size={14} />
                      <span>Pick from Gallery</span>
                    </button>
                  </div>
                </div>
              </div>
            )}

            {/* Hidden Mobile Camera Snap Input */}
            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              capture="environment"
              style={{ display: 'none' }}
              onChange={handleFileScan}
            />

            {/* Hidden Gallery Input */}
            <input
              ref={galleryInputRef}
              type="file"
              accept="image/*"
              style={{ display: 'none' }}
              onChange={handleFileScan}
            />

            {cameraError && (
              <div style={{ position: 'absolute', inset: '16px', background: 'rgba(10, 12, 18, 0.95)', backdropFilter: 'blur(8px)', borderRadius: '8px', padding: '24px', textAlign: 'center', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', zIndex: 20 }}>
                <AlertTriangle size={32} color="#E5484D" style={{ marginBottom: '12px' }} />
                <div style={{ fontWeight: 800, color: '#E5484D', marginBottom: '8px', fontSize: '1rem' }}>
                  Camera Mode Notice
                </div>
                <p style={{ fontSize: '0.84rem', color: '#A39E96', maxWidth: '360px', marginBottom: '18px', lineHeight: 1.4 }}>
                  {cameraError}
                </p>
                <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap', justifyContent: 'center' }}>
                  <button
                    type="button"
                    onClick={() => {
                      setCameraError(null);
                      fileInputRef.current?.click();
                    }}
                    className="ta-btn-primary ta-btn-sm"
                    style={{ padding: '8px 18px', display: 'flex', alignItems: 'center', gap: '6px' }}
                  >
                    <Smartphone size={15} />
                    <span>Open Phone Camera (Snap &amp; Scan)</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setCameraError(null)}
                    style={{
                      background: 'none',
                      border: '1px solid rgba(255,255,255,0.15)',
                      color: '#A39E96',
                      borderRadius: '4px',
                      padding: '6px 14px',
                      fontSize: '0.82rem',
                      cursor: 'pointer',
                    }}
                  >
                    Dismiss
                  </button>
                </div>
              </div>
            )}

            {cameraActive && (
              <div style={{ position: 'absolute', bottom: '12px', zIndex: 10 }}>
                <button
                  type="button"
                  onClick={stopCamera}
                  style={{
                    background: 'rgba(0, 0, 0, 0.75)',
                    border: '1px solid rgba(255, 255, 255, 0.25)',
                    borderRadius: '20px',
                    color: '#FFF',
                    padding: '6px 18px',
                    fontSize: '0.8rem',
                    fontWeight: 700,
                    cursor: 'pointer',
                  }}
                >
                  Pause Live Stream
                </button>
              </div>
            )}
          </div>
        </div>

        {/* ========================================================
            MANUAL CODE SEARCH FALLBACK & DEMO TEST
            ======================================================== */}
        <div style={{ background: '#0E1017', border: '1px solid rgba(255, 255, 255, 0.08)', borderRadius: '8px', padding: '18px', marginBottom: '24px' }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '10px', flexWrap: 'wrap', gap: '8px' }}>
            <div style={{ fontSize: '0.84rem', fontWeight: 700 }}>
              Manual Ticket Code Entry (Damaged / Crumpled Pass Fallback)
            </div>
            <span style={{ fontSize: '0.74rem', color: '#8E8B85' }}>Accepts Ticket Code or Order #</span>
          </div>

          <form onSubmit={handleManualSubmit} style={{ display: 'flex', gap: '8px', marginBottom: '12px' }}>
            <input
              type="text"
              placeholder="e.g. TA-DAN-... or TA-2026-..."
              value={manualCode}
              onChange={(e) => setManualCode(e.target.value)}
              className="ta-input"
              style={{ flex: 1, fontFamily: 'monospace', textTransform: 'uppercase' }}
            />
            <button type="submit" disabled={isProcessing || !manualCode.trim()} className="ta-btn-secondary" style={{ padding: '0 20px' }}>
              <Search size={16} />
              <span>Verify</span>
            </button>
          </form>

          {/* Quick diagnostic shortcuts for instant testing */}
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap', paddingTop: '8px', borderTop: '1px solid rgba(255, 255, 255, 0.05)' }}>
            <span style={{ fontSize: '0.72rem', color: '#68645E', fontWeight: 600 }}>Quick Test:</span>
            <button
              type="button"
              onClick={() => handleVerifyScan('TA-2026-772137')}
              disabled={isProcessing}
              style={{
                background: 'rgba(255, 85, 0, 0.1)',
                border: '1px solid rgba(255, 85, 0, 0.25)',
                color: 'var(--accent-primary)',
                padding: '3px 8px',
                borderRadius: '4px',
                fontSize: '0.74rem',
                fontWeight: 700,
                cursor: 'pointer',
              }}
            >
              Test Order Booking Pass
            </button>
            <button
              type="button"
              onClick={() => handleVerifyScan('INVALID-CODE-999')}
              disabled={isProcessing}
              style={{
                background: 'rgba(239, 68, 68, 0.1)',
                border: '1px solid rgba(239, 68, 68, 0.25)',
                color: '#EF4444',
                padding: '3px 8px',
                borderRadius: '4px',
                fontSize: '0.74rem',
                fontWeight: 700,
                cursor: 'pointer',
              }}
            >
              Test Invalid / Counterfeit
            </button>
          </div>
        </div>

        {/* ========================================================
            RECENT GATE SCAN HISTORY TIMELINE
            ======================================================== */}
        <div style={{ background: '#0E1017', border: '1px solid rgba(255, 255, 255, 0.08)', borderRadius: '8px', padding: '20px' }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '16px' }}>
            <h3 style={{ fontSize: '1rem', fontWeight: 800, margin: 0 }}>Gate Scan Stream (Last 20)</h3>
            <span style={{ fontSize: '0.76rem', color: '#8E8B85' }}>Live synchronized with database</span>
          </div>

          {history.length === 0 ? (
            <div style={{ textAlign: 'center', padding: '30px 0', color: '#68645E', fontSize: '0.86rem' }}>
              No passes scanned yet at this station today.
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
              {history.map((h, idx) => (
                <div
                  key={idx}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    padding: '10px 12px',
                    borderRadius: '6px',
                    background: 'rgba(255, 255, 255, 0.03)',
                    border: `1px solid ${h.status === 'SUCCESS' ? 'rgba(29, 185, 84, 0.2)' : 'rgba(229, 72, 77, 0.2)'}`,
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                    {h.status === 'SUCCESS' ? (
                      <CheckCircle2 size={18} color="#1DB954" />
                    ) : (
                      <XCircle size={18} color="#E5484D" />
                    )}
                    <div>
                      <div style={{ fontSize: '0.88rem', fontWeight: 700, color: '#FAF8F5' }}>
                        {h.attendeeName || h.ticketCode || 'Unknown Attendee'}
                      </div>
                      <div style={{ fontSize: '0.74rem', color: '#A39E96' }}>
                        {h.tierName ? `${h.tierName} • ` : ''}{h.message}
                      </div>
                    </div>
                  </div>

                  <span
                    style={{
                      fontSize: '0.72rem',
                      fontWeight: 800,
                      padding: '2px 8px',
                      borderRadius: '4px',
                      background: h.status === 'SUCCESS' ? 'rgba(29, 185, 84, 0.15)' : 'rgba(229, 72, 77, 0.15)',
                      color: h.status === 'SUCCESS' ? '#1DB954' : '#E5484D',
                    }}
                  >
                    {h.status === 'SUCCESS' ? 'APPROVED' : 'DENIED'}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      </main>
    </div>
  );
}
