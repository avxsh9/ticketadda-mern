import type { Metadata, Viewport } from 'next';
import './globals.css';
import Navbar from '@/components/Navbar';
import Footer from '@/components/Footer';
import NetworkStatusNotifier from '@/components/NetworkStatusNotifier';

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  maximumScale: 1,
  userScalable: false,
  viewportFit: 'cover',
  themeColor: '#FAFAF8',
};

export const metadata: Metadata = {
  title: 'Ticket Adda — Official Tickets for Live Festivals & Events',
  description:
    'Book verified tickets for India’s premier festivals, live concerts, and cultural spectacles. First release featuring The Eventbash Dandiya Night 2026.',
  keywords: [
    'Ticket Adda',
    'Dandiya Night',
    'The Eventbash',
    'Navratri Passes',
    'Concert Tickets India',
    'Bangalore Events',
    'Garba Passes',
    'Event Ticketing Platform',
  ],
  openGraph: {
    title: 'Ticket Adda — Official Tickets for Live Festivals & Events',
    description:
      'Book verified tickets for India’s premier festivals. First release featuring The Eventbash Dandiya Night 2026.',
    url: 'https://ticketadda.in',
    siteName: 'Ticket Adda',
    locale: 'en_IN',
    type: 'website',
  },
  icons: {
    icon: [
      { url: '/icon.png?v=3', type: 'image/png' },
      { url: '/favicon.ico?v=3' },
    ],
    shortcut: '/icon.png?v=3',
    apple: '/icon.png?v=3',
  },
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <head>
        <link rel="icon" href="/icon.png?v=3" type="image/png" />
        <link rel="shortcut icon" href="/icon.png?v=3" type="image/png" />
        <link rel="apple-touch-icon" href="/icon.png?v=3" />
      </head>
      <body className="bg-ambient-grid" style={{ minHeight: '100vh', display: 'flex', flexDirection: 'column' }}>
        <NetworkStatusNotifier />
        <Navbar />
        <main style={{ flex: 1 }}>{children}</main>
        <Footer />
      </body>
    </html>
  );
}
