import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';

const AUTH_COOKIE_NAME = 'ticketadda_session';

interface SessionPayload {
  userId: string;
  email: string;
  name: string;
  role: 'CUSTOMER' | 'ORGANIZER' | 'GATE_STAFF' | 'ADMIN' | 'SUPER_ADMIN';
  exp?: number;
}

function parseSessionToken(token: string): SessionPayload | null {
  try {
    const parts = token.split('.');
    if (parts.length !== 3) return null;
    const base64Url = parts[1];
    const base64 = base64Url.replace(/-/g, '+').replace(/_/g, '/');
    const jsonPayload = atob(base64);
    const parsed = JSON.parse(jsonPayload);

    // Check expiration if present
    if (parsed.exp && parsed.exp * 1000 < Date.now()) {
      return null;
    }

    return parsed as SessionPayload;
  } catch {
    return null;
  }
}

export function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;

  // If user is already authenticated and tries to visit /login or /signup, redirect them away
  if (pathname === '/login' || pathname === '/signup' || pathname === '/register') {
    const token = request.cookies.get(AUTH_COOKIE_NAME)?.value;
    const session = token ? parseSessionToken(token) : null;
    if (session) {
      const redirectParam = request.nextUrl.searchParams.get('redirect');
      if (redirectParam && !redirectParam.startsWith('/login') && !redirectParam.startsWith('/signup')) {
        return NextResponse.redirect(new URL(redirectParam, request.url));
      }
      if (session.role === 'ADMIN' || session.role === 'SUPER_ADMIN') {
        return NextResponse.redirect(new URL('/admin', request.url));
      }
      if (session.role === 'ORGANIZER') {
        return NextResponse.redirect(new URL('/organizer', request.url));
      }
      if (session.role === 'GATE_STAFF') {
        return NextResponse.redirect(new URL('/scanner', request.url));
      }
      return NextResponse.redirect(new URL('/my-tickets', request.url));
    }
    if (pathname === '/signup' || pathname === '/register') {
      return NextResponse.redirect(new URL('/login?tab=register', request.url));
    }
    return NextResponse.next();
  }

  // Protected route groupings
  const isAdminRoute = pathname.startsWith('/admin') || pathname.startsWith('/console');
  const isScannerRoute = pathname.startsWith('/scanner') || pathname.startsWith('/gate');
  const isCustomerProtectedRoute =
    pathname.startsWith('/account') ||
    pathname.startsWith('/my-listings') ||
    pathname.startsWith('/my-requests');

  // If not a protected route, continue
  if (!isAdminRoute && !isScannerRoute && !isCustomerProtectedRoute) {
    return NextResponse.next();
  }

  // Retrieve session cookie
  const token = request.cookies.get(AUTH_COOKIE_NAME)?.value;
  const session = token ? parseSessionToken(token) : null;

  // 1. If not authenticated at all -> redirect to login with return path
  if (!session) {
    const loginUrl = new URL('/login', request.url);
    loginUrl.searchParams.set('redirect', pathname);
    return NextResponse.redirect(loginUrl);
  }

  const role = session.role;
  const isSuperAdmin = role === 'SUPER_ADMIN';

  // 2. Admin Console: Restricted to ADMIN & SUPER_ADMIN
  if (isAdminRoute) {
    if (role !== 'ADMIN' && !isSuperAdmin) {
      const forbiddenUrl = new URL('/forbidden', request.url);
      forbiddenUrl.searchParams.set('reason', 'admin_access_required');
      return NextResponse.redirect(forbiddenUrl);
    }
  }

  // 3. Scanner / Gate: Restricted to GATE_STAFF, ORGANIZER, ADMIN, SUPER_ADMIN
  if (isScannerRoute) {
    const allowedScannerRoles = ['GATE_STAFF', 'ORGANIZER', 'ADMIN', 'SUPER_ADMIN'];
    if (!allowedScannerRoles.includes(role)) {
      const forbiddenUrl = new URL('/forbidden', request.url);
      forbiddenUrl.searchParams.set('reason', 'scanner_access_required');
      return NextResponse.redirect(forbiddenUrl);
    }
  }

  // 4. Customer Protected routes (account, my-listings, my-requests)
  // Any valid logged-in role is allowed
  return NextResponse.next();
}

export const config = {
  matcher: [
    '/admin/:path*',
    '/console/:path*',
    '/scanner/:path*',
    '/gate/:path*',
    '/account/:path*',
    '/my-listings/:path*',
    '/my-requests/:path*',
  ],
};
