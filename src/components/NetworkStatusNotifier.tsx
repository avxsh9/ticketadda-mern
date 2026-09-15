'use client';

import React, { useState, useEffect } from 'react';
import { WifiOff, Wifi, RefreshCw, X } from 'lucide-react';

export default function NetworkStatusNotifier() {
  const [isOffline, setIsOffline] = useState(false);
  const [showRestored, setShowRestored] = useState(false);
  const [checking, setChecking] = useState(false);

  useEffect(() => {
    // Initial check
    if (typeof window !== 'undefined') {
      setIsOffline(!navigator.onLine);
    }

    const handleOffline = () => {
      setIsOffline(true);
      setShowRestored(false);
    };

    const handleOnline = () => {
      setIsOffline(false);
      setShowRestored(true);
      const timer = setTimeout(() => {
        setShowRestored(false);
      }, 3500);
      return () => clearTimeout(timer);
    };

    window.addEventListener('offline', handleOffline);
    window.addEventListener('online', handleOnline);

    return () => {
      window.removeEventListener('offline', handleOffline);
      window.removeEventListener('online', handleOnline);
    };
  }, []);

  const handleManualCheck = async () => {
    setChecking(true);
    try {
      // Ping a lightweight endpoint with cache-bust
      const res = await fetch('/api/auth/me?ping=' + Date.now(), { method: 'HEAD', cache: 'no-store' });
      if (res.ok || res.status < 500) {
        setIsOffline(false);
        setShowRestored(true);
        setTimeout(() => setShowRestored(false), 3500);
      }
    } catch {
      setIsOffline(true);
    } finally {
      setChecking(false);
    }
  };

  if (!isOffline && !showRestored) return null;

  return (
    <div
      style={{
        position: 'fixed',
        top: '12px',
        left: '50%',
        transform: 'translateX(-50%)',
        zIndex: 999999,
        maxWidth: '92vw',
        width: '560px',
        animation: 'mobileDrawerSlideDown 0.25s cubic-bezier(0.16, 1, 0.3, 1) forwards',
      }}
    >
      {isOffline ? (
        <div
          style={{
            background: 'linear-gradient(135deg, #18181B 0%, #09090B 100%)',
            border: '1.5px solid #EF4444',
            boxShadow: '0 20px 40px -10px rgba(239, 68, 68, 0.35)',
            borderRadius: '16px',
            padding: '12px 18px',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: '12px',
            color: '#FFFFFF',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '12px', minWidth: 0 }}>
            <div
              style={{
                width: '36px',
                height: '36px',
                borderRadius: '50%',
                background: 'rgba(239, 68, 68, 0.2)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                flexShrink: 0,
              }}
            >
              <WifiOff size={18} color="#EF4444" />
            </div>
            <div style={{ minWidth: 0 }}>
              <div style={{ fontSize: '0.88rem', fontWeight: 800, color: '#F87171' }}>
                Internet Connection Issue
              </div>
              <div style={{ fontSize: '0.78rem', color: '#D4D4D8', lineHeight: 1.4 }}>
                Aapka network disconnect ho gaya hai. Please check your WiFi ya mobile data.
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={handleManualCheck}
            disabled={checking}
            style={{
              background: '#27272A',
              border: '1px solid #3F3F46',
              borderRadius: '10px',
              padding: '6px 12px',
              fontSize: '0.78rem',
              fontWeight: 700,
              color: '#FFFFFF',
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              gap: '6px',
              whiteSpace: 'nowrap',
              flexShrink: 0,
              transition: 'all 0.15s ease',
            }}
          >
            <RefreshCw size={13} style={{ animation: checking ? 'spin 1s linear infinite' : 'none' }} />
            <span>{checking ? 'Checking...' : 'Retry'}</span>
          </button>
        </div>
      ) : showRestored ? (
        <div
          style={{
            background: '#064E3B',
            border: '1.5px solid #10B981',
            boxShadow: '0 20px 40px -10px rgba(16, 185, 129, 0.35)',
            borderRadius: '16px',
            padding: '10px 18px',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: '12px',
            color: '#FFFFFF',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            <Wifi size={18} color="#34D399" />
            <span style={{ fontSize: '0.84rem', fontWeight: 700 }}>
              Back Online! Internet connection wapas aa gaya hai.
            </span>
          </div>
          <button
            type="button"
            onClick={() => setShowRestored(false)}
            style={{ background: 'none', border: 'none', color: '#A7F3D0', cursor: 'pointer', padding: 0 }}
          >
            <X size={16} />
          </button>
        </div>
      ) : null}
    </div>
  );
}
