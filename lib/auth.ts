import crypto from 'crypto';
import { jwtVerify, SignJWT } from 'jose';
import { cookies } from 'next/headers';
import { prisma } from './prisma';

const AUTH_COOKIE = 'pricepulse_session';

export type SessionUser = {
  id: string;
  email: string;
  name: string | null;
  role: 'USER' | 'ADMIN';
  avatarUrl: string | null;
  isWishlistPublic: boolean;
};

type SessionClaims = {
  sub: string;
  email: string;
  name?: string;
};

function getJwtSecret(): Uint8Array {
  const secret = process.env.JWT_SECRET;
  if (!secret || secret.length < 16) {
    throw new Error('JWT_SECRET must be configured with at least 16 characters');
  }
  return new TextEncoder().encode(secret);
}

export function hashApiKey(rawKey: string): string {
  return crypto.createHash('sha256').update(rawKey).digest('hex');
}

export function generateApiKeyToken(): { rawKey: string; prefix: string; hash: string } {
  const randomHex = crypto.randomBytes(20).toString('hex');
  const rawKey = `pp_live_${randomHex}`;
  return {
    rawKey,
    prefix: rawKey.slice(0, 14),
    hash: hashApiKey(rawKey),
  };
}

export async function createSessionToken(
  claims: SessionClaims,
  rememberMe: boolean = true
): Promise<string> {
  const duration = rememberMe ? '30d' : '1d';
  return new SignJWT({ email: claims.email, name: claims.name })
    .setProtectedHeader({ alg: 'HS256' })
    .setSubject(claims.sub)
    .setIssuedAt()
    .setExpirationTime(duration)
    .sign(getJwtSecret());
}

export async function setSessionCookie(
  token: string,
  rememberMe: boolean = true
): Promise<void> {
  const maxAge = rememberMe ? 60 * 60 * 24 * 30 : 60 * 60 * 24;
  const cookieStore = await cookies();
  cookieStore.set(AUTH_COOKIE, token, {
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production',
    path: '/',
    maxAge,
  });
}

export async function clearSessionCookie(): Promise<void> {
  const cookieStore = await cookies();
  cookieStore.set(AUTH_COOKIE, '', {
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production',
    path: '/',
    maxAge: 0,
  });
}

/**
 * Returns a strict public-safe SessionUser DTO (never includes passwordHash or internal tokens).
 */
export async function getSessionUser(): Promise<SessionUser | null> {
  const cookieStore = await cookies();
  const token = cookieStore.get(AUTH_COOKIE)?.value;
  if (!token) return null;

  try {
    const { payload } = await jwtVerify(token, getJwtSecret());
    if (!payload.sub) return null;

    const user = await prisma.user.findUnique({
      where: { id: payload.sub },
      select: {
        id: true,
        email: true,
        name: true,
        role: true,
        avatarUrl: true,
        isWishlistPublic: true,
      },
    });
    return user;
  } catch {
    return null;
  }
}

/**
 * Authenticates either a browser cookie session or a Bearer Developer API Key (`pp_live_...`).
 */
export async function authenticateRequest(request: Request): Promise<SessionUser | null> {
  const authHeader = request.headers.get('authorization');
  if (authHeader?.startsWith('Bearer pp_live_')) {
    const token = authHeader.slice('Bearer '.length).trim();
    const keyHash = hashApiKey(token);
    const keyRecord = await prisma.apiKey.findUnique({
      where: { keyHash },
      include: {
        user: {
          select: {
            id: true,
            email: true,
            name: true,
            role: true,
            avatarUrl: true,
            isWishlistPublic: true,
          },
        },
      },
    });

    if (!keyRecord) return null;

    await prisma.apiKey
      .update({
        where: { id: keyRecord.id },
        data: { lastUsedAt: new Date() },
      })
      .catch(() => null);

    return keyRecord.user;
  }

  return getSessionUser();
}
