/**
 * Ticket Adda — Client-Side Authentication State & Event Broadcaster
 * Ensures Navbar, Navigation Guards, and Dynamic Layouts update instantaneously
 * across soft navigations without requiring manual page reloads.
 */

export interface CachedUser {
  id: string;
  name: string;
  email: string;
  phone?: string | null;
  role: 'CUSTOMER' | 'ORGANIZER' | 'GATE_STAFF' | 'ADMIN' | 'SUPER_ADMIN';
  avatarUrl?: string | null;
}

const CACHED_USER_KEY = 'ticketadda_auth_user';

export function getCachedUser(): CachedUser | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = localStorage.getItem(CACHED_USER_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

export function broadcastAuthChange(user: CachedUser | null) {
  if (typeof window === 'undefined') return;
  try {
    if (user) {
      localStorage.setItem(CACHED_USER_KEY, JSON.stringify(user));
    } else {
      localStorage.removeItem(CACHED_USER_KEY);
    }
  } catch {
    // ignore
  }

  window.dispatchEvent(
    new CustomEvent('ticketadda:authChange', {
      detail: { user },
    })
  );
}
