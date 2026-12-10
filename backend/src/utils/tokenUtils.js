import crypto from 'crypto';
import jwt from 'jsonwebtoken';

export const REFRESH_COOKIE_NAME = 'shohor_toly_rt';

function getAccessSecret() {
  const secret = process.env.JWT_ACCESS_SECRET;
  if (!secret) {
    throw new Error('JWT_ACCESS_SECRET is not configured in environment variables.');
  }
  return secret;
}

export function generateAccessToken(user) {
  return jwt.sign(
    {
      sub: user._id.toString(),
      role: user.role,
      emailVerified: Boolean(user.emailVerified)
    },
    getAccessSecret(),
    {
      expiresIn: process.env.JWT_ACCESS_EXPIRES_IN || '15m'
    }
  );
}

export function verifyAccessToken(token) {
  return jwt.verify(token, getAccessSecret());
}

export function generateRandomToken(bytes = 40) {
  return crypto.randomBytes(bytes).toString('hex');
}

export function hashToken(rawToken) {
  return crypto.createHash('sha256').update(String(rawToken)).digest('hex');
}

function getRefreshCookieOptions() {
  const isProd = process.env.NODE_ENV === 'production';
  const secure = process.env.COOKIE_SECURE === 'true' || isProd;
  const days = Number(process.env.REFRESH_TOKEN_EXPIRES_DAYS) || 7;

  return {
    httpOnly: true,
    secure,
    sameSite: secure ? 'none' : 'lax',
    path: '/api/auth',
    maxAge: days * 24 * 60 * 60 * 1000
  };
}

export function setRefreshTokenCookie(res, rawRefreshToken) {
  res.cookie(REFRESH_COOKIE_NAME, rawRefreshToken, getRefreshCookieOptions());
}

export function clearRefreshTokenCookie(res) {
  const opts = getRefreshCookieOptions();
  res.clearCookie(REFRESH_COOKIE_NAME, {
    httpOnly: opts.httpOnly,
    secure: opts.secure,
    sameSite: opts.sameSite,
    path: opts.path
  });
}