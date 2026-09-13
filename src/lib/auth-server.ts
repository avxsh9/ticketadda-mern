import { cookies, headers } from 'next/headers';
import { verifyJwtToken, TokenPayload } from './jwt';
import { prisma } from './prisma';

export const AUTH_COOKIE_NAME = 'ticketadda_session';

/**
 * Extracts and verifies the current session user from cookies or Authorization header
 */
export async function getCurrentUser(): Promise<TokenPayload | null> {
  // 1. Try reading HTTP cookie
  const cookieStore = await cookies();
  const tokenFromCookie = cookieStore.get(AUTH_COOKIE_NAME)?.value;

  if (tokenFromCookie) {
    const payload = verifyJwtToken(tokenFromCookie);
    if (payload) return payload;
  }

  // 2. Try reading Authorization header (Bearer token)
  const headersList = await headers();
  const authHeader = headersList.get('authorization');
  if (authHeader && authHeader.startsWith('Bearer ')) {
    const tokenFromHeader = authHeader.substring(7);
    const payload = verifyJwtToken(tokenFromHeader);
    if (payload) return payload;
  }

  return null;
}

export type UserRole = 'CUSTOMER' | 'ORGANIZER' | 'GATE_STAFF' | 'ADMIN' | 'SUPER_ADMIN';

/**
 * Enforces role-based authorization for protected server actions & routes
 */
export async function requireAuth(allowedRoles?: UserRole[]): Promise<TokenPayload> {
  const user = await getCurrentUser();
  if (!user) {
    throw new Error('Authentication required');
  }

  if (allowedRoles && allowedRoles.length > 0) {
    // SUPER_ADMIN has access to all admin and organizer functions
    const isSuperAdmin = user.role === 'SUPER_ADMIN';
    const isAuthorized = isSuperAdmin || allowedRoles.includes(user.role as UserRole);

    if (!isAuthorized) {
      throw new Error(`Forbidden: Insufficient privileges for role ${user.role}`);
    }
  }

  return user;
}

export function hasRole(user: TokenPayload | null, allowedRoles: UserRole[]): boolean {
  if (!user) return false;
  if (user.role === 'SUPER_ADMIN') return true;
  return allowedRoles.includes(user.role as UserRole);
}
