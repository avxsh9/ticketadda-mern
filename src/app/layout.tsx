import type { Metadata } from 'next';
import './globals.css';
import Navbar from '@/components/Navbar';
import Footer from '@/components/Footer';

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
    icon: '/icon.png',
    apple: '/icon.png',
  },
};


export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body className="bg-ambient-grid" style={{ minHeight: '100vh', display: 'flex', flexDirection: 'column' }}>
        <Navbar />
        <main style={{ flex: 1 }}>{children}</main>
        <Footer />
      </body>
    </html>
  );
}
