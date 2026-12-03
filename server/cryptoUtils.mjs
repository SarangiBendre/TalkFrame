import crypto from 'node:crypto';
import jwt from 'jsonwebtoken';

const DEFAULT_DEV_SECRET = 'mindlinks-local-dev-jwt-secret-change-in-prod-2026';

export function getJwtSecret() {
  return process.env.JWT_SECRET || DEFAULT_DEV_SECRET;
}

export function hashPassword(password) {
  const salt = crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(password, salt, 64, { N: 16384, r: 8, p: 1 });
  return `${salt}:${derived.toString('hex')}`;
}

export function verifyPassword(password, storedHash) {
  if (!password || !storedHash || !storedHash.includes(':')) return false;
  const [salt, keyHex] = storedHash.split(':');
  if (!salt || !keyHex) return false;
  try {
    const keyBuf = Buffer.from(keyHex, 'hex');
    const derived = crypto.scryptSync(password, salt, 64, { N: 16384, r: 8, p: 1 });
    if (keyBuf.length !== derived.length) return false;
    return crypto.timingSafeEqual(keyBuf, derived);
  } catch {
    return false;
  }
}

export function generateOtpCode() {
  return String(crypto.randomInt(100000, 1000000));
}

export function hashOtp(email, otp, purpose, secret = getJwtSecret()) {
  const payload = `${email.trim().toLowerCase()}:${purpose}:${otp.trim()}`;
  return crypto.createHmac('sha256', secret).update(payload).digest('hex');
}

export function verifyOtpHash(email, otp, purpose, expectedHex, secret = getJwtSecret()) {
  if (!otp || !expectedHex) return false;
  const actualHex = hashOtp(email, otp, purpose, secret);
  try {
    const a = Buffer.from(actualHex, 'hex');
    const b = Buffer.from(expectedHex, 'hex');
    return a.length === b.length && crypto.timingSafeEqual(a, b);
  } catch {
    return false;
  }
}

export function signAccessToken(user, secret = getJwtSecret()) {
  return jwt.sign(
    {
      sub: user.id,
      email: user.email,
      role: user.role,
      name: user.name,
      tokenVersion: user.tokenVersion ?? 1,
      type: 'access',
    },
    secret,
    { algorithm: 'HS256', expiresIn: process.env.JWT_ACCESS_EXPIRES || '2h' }
  );
}

export function signRefreshToken(user, secret = getJwtSecret()) {
  return jwt.sign(
    {
      sub: user.id,
      tokenVersion: user.tokenVersion ?? 1,
      type: 'refresh',
    },
    secret,
    { algorithm: 'HS256', expiresIn: process.env.JWT_REFRESH_EXPIRES || '7d' }
  );
}

export function signResetToken(user, purpose = 'forgot-password', secret = getJwtSecret()) {
  return jwt.sign(
    {
      sub: user.id,
      email: user.email,
      purpose,
      tokenVersion: user.tokenVersion ?? 1,
      type: 'password-reset',
    },
    secret,
    { algorithm: 'HS256', expiresIn: '10m' }
  );
}

export function verifyJwt(token, expectedType, secret = getJwtSecret()) {
  const decoded = jwt.verify(token, secret, { algorithms: ['HS256'] });
  if (typeof decoded !== 'object' || decoded === null) {
    throw new Error('Invalid token payload');
  }
  if (expectedType && decoded.type !== expectedType) {
    throw new Error(`Unexpected token type: expected ${expectedType}`);
  }
  return decoded;
}
