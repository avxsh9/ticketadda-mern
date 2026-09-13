import jwt from 'jsonwebtoken';

const JWT_SECRET = process.env.JWT_SECRET || 'ticketadda_fallback_secure_jwt_secret_dev_2026';

export interface TokenPayload {
  userId: string;
  email: string;
  name: string;
  role: 'CUSTOMER' | 'ORGANIZER' | 'GATE_STAFF' | 'ADMIN' | 'SUPER_ADMIN';
}

export function signJwtToken(payload: TokenPayload, expiresIn: jwt.SignOptions['expiresIn'] = '7d'): string {
  return jwt.sign(payload, JWT_SECRET, { expiresIn });
}

export function verifyJwtToken(token: string): TokenPayload | null {
  try {
    return jwt.verify(token, JWT_SECRET) as TokenPayload;
  } catch {
    return null;
  }
}
