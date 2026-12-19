import { SignJWT, jwtVerify } from 'jose';
import { cookies } from 'next/headers';
import connectDB from '@/lib/db';
import User from '@/models/User';

export const AUTH_COOKIE_NAME = 'cutmatch_token';
export const ADMIN_EMAIL = 'haseemcheema934@gmail.com';
const TOKEN_MAX_AGE_SECONDS = 60 * 60 * 24 * 7; // 7 days

export function isAdminUser(user) {
  return Boolean(
    user &&
      user.role === 'admin' &&
      typeof user.email === 'string' &&
      user.email.trim().toLowerCase() === ADMIN_EMAIL
  );
}

export function resolveEffectiveRole(userDoc) {
  if (
    userDoc?.role === 'admin' &&
    typeof userDoc?.email === 'string' &&
    userDoc.email.trim().toLowerCase() === ADMIN_EMAIL
  ) {
    return 'admin';
  }
  return 'user';
}

function getSecretKey() {
  const secret = process.env.AUTH_SECRET;
  if (!secret || secret.length < 16) {
    throw new Error('AUTH_SECRET environment variable must be set (min 16 characters).');
  }
  return new TextEncoder().encode(secret);
}

export async function signToken(payload) {
  const secretKey = getSecretKey();
  return new SignJWT(payload)
    .setProtectedHeader({ alg: 'HS256' })
    .setIssuedAt()
    .setExpirationTime(`${TOKEN_MAX_AGE_SECONDS}s`)
    .sign(secretKey);
}

export async function verifyToken(token) {
  try {
    const secretKey = getSecretKey();
    const { payload } = await jwtVerify(token, secretKey);
    return payload;
  } catch {
    return null;
  }
}

export function attachAuthCookie(response, token) {
  response.cookies.set(AUTH_COOKIE_NAME, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    path: '/',
    maxAge: TOKEN_MAX_AGE_SECONDS,
  });
  return response;
}

export function clearAuthCookie(response) {
  response.cookies.set(AUTH_COOKIE_NAME, '', {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    path: '/',
    maxAge: 0,
  });
  return response;
}

export function serializeUser(userDoc) {
  if (!userDoc) return null;
  return {
    id: userDoc._id.toString(),
    name: userDoc.name,
    email: userDoc.email,
    role: resolveEffectiveRole(userDoc),
    gender: userDoc.gender,
    hairType: userDoc.hairType,
    beardPreference: userDoc.beardPreference,
    preferredLanguage: userDoc.preferredLanguage,
    createdAt: userDoc.createdAt,
  };
}

export async function getCurrentUser() {
  try {
    const cookieStore = await cookies();
    const token = cookieStore.get(AUTH_COOKIE_NAME)?.value;
    if (!token) return null;

    const payload = await verifyToken(token);
    if (!payload?.sub) return null;

    await connectDB();
    const user = await User.findById(payload.sub).select('-passwordHash').lean();
    if (!user) return null;

    return serializeUser(user);
  } catch {
    return null;
  }
}
