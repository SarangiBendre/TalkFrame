import express from 'express';
import cors from 'cors';
import {
  generateOtpCode,
  getJwtSecret,
  hashOtp,
  hashPassword,
  signAccessToken,
  signRefreshToken,
  signResetToken,
  verifyJwt,
  verifyOtpHash,
  verifyPassword,
} from './cryptoUtils.mjs';
import { UserStore } from './userStore.mjs';
import { EmailOtpService } from './emailService.mjs';

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const OTP_TTL_MS = 10 * 60 * 1000;
const MAX_OTP_ATTEMPTS = 5;

export function createAuthApp(options = {}) {
  const store = options.store || new UserStore(options.dbPath);
  const emailService =
    options.emailService || new EmailOtpService({ transporter: options.transporter });
  const jwtSecret = options.jwtSecret || getJwtSecret();
  const resendCooldownMs =
    typeof options.resendCooldownMs === 'number' ? options.resendCooldownMs : 30_000;
  const exposeDevOtp =
    typeof options.exposeDevOtp === 'boolean'
      ? options.exposeDevOtp
      : process.env.NODE_ENV !== 'production' && !emailService.hasRealSmtpConfig();

  const app = express();
  app.use(cors());
  app.use(express.json());

  function issueAuthPayload(userRecord) {
    return {
      accessToken: signAccessToken(userRecord, jwtSecret),
      refreshToken: signRefreshToken(userRecord, jwtSecret),
      tokenType: 'Bearer',
      user: store.toPublicUser(userRecord),
    };
  }

  function requireAuth(req, res, next) {
    const authHeader = req.headers.authorization || '';
    const [scheme, token] = authHeader.split(' ');
    if (scheme !== 'Bearer' || !token) {
      return res.status(401).json({ error: 'Authentication required (missing Bearer JWT).' });
    }
    try {
      const payload = verifyJwt(token, 'access', jwtSecret);
      const user = store.findById(payload.sub);
      if (!user) {
        return res.status(401).json({ error: 'Account no longer exists.' });
      }
      if (user.status === 'suspended') {
        return res.status(403).json({ error: 'This account has been suspended by an administrator.' });
      }
      if ((user.tokenVersion ?? 1) !== (payload.tokenVersion ?? 1)) {
        return res.status(401).json({ error: 'Session token invalidated. Please sign in again.' });
      }
      req.user = user;
      req.jwtPayload = payload;
      return next();
    } catch (err) {
      const message =
        err?.name === 'TokenExpiredError'
          ? 'Session expired. Please refresh or sign in again.'
          : 'Invalid or tampered JWT token.';
      return res.status(401).json({ error: message });
    }
  }

  function requireAdmin(req, res, next) {
    if (!req.user || req.user.role !== 'admin') {
      return res.status(403).json({ error: 'Administrator privileges required.' });
    }
    return next();
  }

  async function createAndSendOtp(user, purpose) {
    const existing = store.getOtpChallenge(user.email, purpose);
    const now = Date.now();
    if (existing && !existing.used && existing.resendAfter && now < existing.resendAfter) {
      const waitSec = Math.ceil((existing.resendAfter - now) / 1000);
      const err = new Error(`Please wait ${waitSec}s before requesting another OTP.`);
      err.statusCode = 429;
      throw err;
    }

    const otp = generateOtpCode();
    const otpHash = hashOtp(user.email, otp, purpose, jwtSecret);
    store.saveOtpChallenge({
      email: user.email,
      purpose,
      otpHash,
      expiresAt: now + OTP_TTL_MS,
      resendAfter: now + resendCooldownMs,
      attempts: 0,
      used: false,
    });

    const delivery = await emailService.sendOtpEmail({
      to: user.email,
      recipientName: user.name,
      otp,
      purpose,
      ttlMinutes: 10,
    });

    return { otp, delivery };
  }

  function validateOtpChallenge(email, otp, purpose) {
    const cleanEmail = (email || '').trim().toLowerCase();
    const cleanOtp = (otp || '').trim();
    if (!cleanEmail || !EMAIL_REGEX.test(cleanEmail)) {
      return { ok: false, status: 400, error: 'Please enter a valid email address.' };
    }
    if (!/^\d{6}$/.test(cleanOtp)) {
      return { ok: false, status: 400, error: 'Enter the 6-digit numeric verification code.' };
    }

    const challenge = store.getOtpChallenge(cleanEmail, purpose);
    if (!challenge || challenge.used) {
      return { ok: false, status: 400, error: 'No active verification OTP found. Please request a new code.' };
    }
    if (Date.now() > challenge.expiresAt) {
      store.clearOtpChallenge(cleanEmail, purpose);
      return { ok: false, status: 400, error: 'OTP has expired. Please request a new code.' };
    }
    if (challenge.attempts >= MAX_OTP_ATTEMPTS) {
      store.clearOtpChallenge(cleanEmail, purpose);
      return { ok: false, status: 429, error: 'Too many invalid OTP attempts. Please request a fresh code.' };
    }

    const matched = verifyOtpHash(cleanEmail, cleanOtp, purpose, challenge.otpHash, jwtSecret);
    if (!matched) {
      const nextAttempts = (challenge.attempts || 0) + 1;
      store.updateOtpChallenge(cleanEmail, purpose, { attempts: nextAttempts });
      const remaining = Math.max(0, MAX_OTP_ATTEMPTS - nextAttempts);
      return {
        ok: false,
        status: 400,
        error:
          remaining > 0
            ? `Invalid OTP code (${remaining} attempt${remaining === 1 ? '' : 's'} remaining).`
            : 'Invalid OTP code. Maximum attempts exceeded — request a new OTP.',
      };
    }

    store.updateOtpChallenge(cleanEmail, purpose, { used: true });
    return { ok: true, challenge };
  }

  // Health Check
  app.get('/api/health', (_req, res) => {
    res.json({ ok: true, service: 'mindlinks-auth', smtpConfigured: emailService.hasRealSmtpConfig() });
  });

  // 1. User Sign Up (Issues JWT)
  app.post('/api/auth/signup', (req, res) => {
    const { name, email, password, institution } = req.body || {};
    const cleanEmail = (email || '').trim().toLowerCase();
    const cleanName = (name || '').trim();

    if (!cleanName) {
      return res.status(400).json({ error: 'Please enter your full name.' });
    }
    if (!cleanEmail || !EMAIL_REGEX.test(cleanEmail)) {
      return res.status(400).json({ error: 'Please enter a valid email address.' });
    }
    if (!password || typeof password !== 'string' || password.length < 6) {
      return res.status(400).json({ error: 'Password must be at least 6 characters long.' });
    }
    if (store.findByEmail(cleanEmail)) {
      return res.status(409).json({ error: 'An account with this email already exists. Please Sign In.' });
    }

    const created = store.createUser({
      name: cleanName,
      email: cleanEmail,
      passwordHash: hashPassword(password),
      role: 'user',
      institution,
    });

    return res.status(201).json(issueAuthPayload(created));
  });

  // 2. Real Password Login (Issues JWT)
  app.post('/api/auth/login', (req, res) => {
    const { email, password, preferredRole } = req.body || {};
    const cleanEmail = (email || '').trim().toLowerCase();

    if (!cleanEmail || !EMAIL_REGEX.test(cleanEmail)) {
      return res.status(400).json({ error: 'Please enter a valid email address.' });
    }
    if (!password || typeof password !== 'string') {
      return res.status(400).json({ error: 'Please enter your password.' });
    }

    const user = store.findByEmail(cleanEmail);
    if (!user || !verifyPassword(password, user.passwordHash)) {
      return res.status(401).json({ error: 'Invalid email or password.' });
    }
    if (user.status === 'suspended') {
      return res.status(403).json({ error: 'This account has been suspended by an administrator.' });
    }
    if (preferredRole === 'admin' && user.role !== 'admin') {
      return res.status(403).json({ error: 'This account does not have Administrator privileges.' });
    }

    const updated = store.updateUser(user.id, { lastLoginAt: Date.now() });
    return res.json(issueAuthPayload(updated));
  });

  // 3. Dedicated Demo Workspace Login (Issues Standard User JWT Only)
  app.post('/api/auth/demo', (_req, res) => {
    const demoUser = store.findByEmail('sarah.jenkins@mindlinks.ai');
    if (!demoUser || demoUser.status === 'suspended') {
      return res.status(404).json({ error: 'Demo account is currently unavailable.' });
    }
    const updated = store.updateUser(demoUser.id, { lastLoginAt: Date.now() });
    return res.json(issueAuthPayload(updated));
  });

  // 4. Refresh Access JWT
  app.post('/api/auth/refresh', (req, res) => {
    const { refreshToken } = req.body || {};
    if (!refreshToken) {
      return res.status(400).json({ error: 'Refresh token is required.' });
    }
    try {
      const payload = verifyJwt(refreshToken, 'refresh', jwtSecret);
      const user = store.findById(payload.sub);
      if (!user || user.status === 'suspended') {
        return res.status(401).json({ error: 'Account unavailable.' });
      }
      if ((user.tokenVersion ?? 1) !== (payload.tokenVersion ?? 1)) {
        return res.status(401).json({ error: 'Session revoked after password change.' });
      }
      return res.json(issueAuthPayload(user));
    } catch {
      return res.status(401).json({ error: 'Invalid or expired refresh token.' });
    }
  });

  // 5. Current Authenticated User (JWT Verified)
  app.get('/api/auth/me', requireAuth, (req, res) => {
    res.json({ user: store.toPublicUser(req.user) });
  });

  // 6. Sign Out / Revoke Existing JWTs
  app.post('/api/auth/logout', (req, res) => {
    const authHeader = req.headers.authorization || '';
    const [, token] = authHeader.split(' ');
    if (token) {
      try {
        const payload = verifyJwt(token, 'access', jwtSecret);
        const user = store.findById(payload.sub);
        if (user) {
          store.updateUser(user.id, { tokenVersion: (user.tokenVersion ?? 1) + 1 });
        }
      } catch {
        // Ignore expired tokens on logout
      }
    }
    res.json({ ok: true });
  });

  // 7. Forgot Password — Step 1: Send 6-Digit OTP to Email
  app.post('/api/auth/forgot-password', async (req, res) => {
    const { email } = req.body || {};
    const cleanEmail = (email || '').trim().toLowerCase();
    if (!cleanEmail || !EMAIL_REGEX.test(cleanEmail)) {
      return res.status(400).json({ error: 'Please enter a valid registered email address.' });
    }

    const user = store.findByEmail(cleanEmail);
    if (!user) {
      return res.status(404).json({ error: 'No account is registered with that email address.' });
    }
    if (user.status === 'suspended') {
      return res.status(403).json({ error: 'Suspended accounts cannot reset passwords.' });
    }

    try {
      const { otp, delivery } = await createAndSendOtp(user, 'forgot-password');
      return res.json({
        ok: true,
        message: `A 6-digit verification OTP has been sent to ${user.email}.`,
        deliveryMode: delivery.deliveryMode,
        previewUrl: delivery.previewUrl,
        ...(exposeDevOtp ? { devOtpPreview: otp } : {}),
      });
    } catch (err) {
      const status = err.statusCode || 500;
      return res.status(status).json({ error: err.message || 'Failed to send verification OTP email.' });
    }
  });

  // 8. Forgot Password — Step 2: Verify Email OTP -> Short-Lived Password-Reset JWT
  app.post('/api/auth/verify-otp', (req, res) => {
    const { email, otp, purpose = 'forgot-password' } = req.body || {};
    const check = validateOtpChallenge(email, otp, purpose);
    if (!check.ok) {
      return res.status(check.status).json({ error: check.error });
    }

    const user = store.findByEmail(email);
    if (!user) {
      return res.status(404).json({ error: 'Account not found.' });
    }

    const resetToken = signResetToken(user, purpose, jwtSecret);
    return res.json({
      ok: true,
      resetToken,
      message: 'OTP verified. You may now set a new password.',
    });
  });

  // 9. Forgot Password — Step 3: Reset Password Using Verified Reset JWT (or Email + OTP)
  app.post('/api/auth/reset-password', (req, res) => {
    const { resetToken, email, otp, newPassword } = req.body || {};
    if (!newPassword || typeof newPassword !== 'string' || newPassword.length < 6) {
      return res.status(400).json({ error: 'New password must be at least 6 characters long.' });
    }

    let targetUser = null;

    if (resetToken) {
      try {
        const decoded = verifyJwt(resetToken, 'password-reset', jwtSecret);
        targetUser = store.findById(decoded.sub);
        if (!targetUser || (targetUser.tokenVersion ?? 1) !== (decoded.tokenVersion ?? 1)) {
          return res.status(401).json({ error: 'Reset token is no longer valid. Please request a new OTP.' });
        }
      } catch {
        return res.status(401).json({ error: 'Invalid or expired reset token. Please verify OTP again.' });
      }
    } else if (email && otp) {
      const check = validateOtpChallenge(email, otp, 'forgot-password');
      if (!check.ok) {
        return res.status(check.status).json({ error: check.error });
      }
      targetUser = store.findByEmail(email);
    } else {
      return res.status(400).json({ error: 'Verified reset token or email + OTP is required.' });
    }

    if (!targetUser) {
      return res.status(404).json({ error: 'Account not found.' });
    }

    const updated = store.updateUser(targetUser.id, {
      passwordHash: hashPassword(newPassword),
      tokenVersion: (targetUser.tokenVersion ?? 1) + 1,
    });
    store.clearOtpChallenge(targetUser.email, 'forgot-password');

    return res.json({
      ok: true,
      message: 'Password updated successfully. You are now signed in.',
      ...issueAuthPayload(updated),
    });
  });

  // 10. Logged-In Password Update via Email OTP — Step 1: Verify Current Password & Send OTP
  app.post('/api/auth/update-password/request-otp', requireAuth, async (req, res) => {
    const { currentPassword } = req.body || {};
    if (!currentPassword || !verifyPassword(currentPassword, req.user.passwordHash)) {
      return res.status(401).json({ error: 'Current password is incorrect.' });
    }

    try {
      const { otp, delivery } = await createAndSendOtp(req.user, 'update-password');
      return res.json({
        ok: true,
        message: `Verification OTP sent to ${req.user.email}.`,
        deliveryMode: delivery.deliveryMode,
        previewUrl: delivery.previewUrl,
        ...(exposeDevOtp ? { devOtpPreview: otp } : {}),
      });
    } catch (err) {
      const status = err.statusCode || 500;
      return res.status(status).json({ error: err.message || 'Unable to send email OTP.' });
    }
  });

  // 11. Logged-In Password Update via Email OTP — Step 2: Confirm OTP & Save New Password
  app.post('/api/auth/update-password/confirm', requireAuth, (req, res) => {
    const { otp, newPassword } = req.body || {};
    if (!newPassword || typeof newPassword !== 'string' || newPassword.length < 6) {
      return res.status(400).json({ error: 'New password must be at least 6 characters long.' });
    }

    const check = validateOtpChallenge(req.user.email, otp, 'update-password');
    if (!check.ok) {
      return res.status(check.status).json({ error: check.error });
    }

    const updated = store.updateUser(req.user.id, {
      passwordHash: hashPassword(newPassword),
      tokenVersion: (req.user.tokenVersion ?? 1) + 1,
    });
    store.clearOtpChallenge(req.user.email, 'update-password');

    return res.json({
      ok: true,
      message: 'Your password has been updated securely.',
      ...issueAuthPayload(updated),
    });
  });

  // --- Admin Governance Routes (Strict JWT + Admin Role Required) ---
  app.get('/api/admin/analytics', requireAuth, requireAdmin, (_req, res) => {
    const publicUsers = store.listPublicUsers();
    const activeCount = publicUsers.filter((u) => u.status !== 'suspended').length;
    const suspendedCount = publicUsers.length - activeCount;
    const adminCount = publicUsers.filter((u) => u.role === 'admin').length;
    const educatorCount = publicUsers.length - adminCount;

    const instCounts = {};
    publicUsers.forEach((u) => {
      const inst = u.institution || 'Independent';
      instCounts[inst] = (instCounts[inst] || 0) + 1;
    });

    res.json({
      generatedAt: Date.now(),
      users: {
        total: publicUsers.length,
        active: activeCount,
        suspended: suspendedCount,
        admins: adminCount,
        educators: educatorCount,
      },
      institutions: Object.entries(instCounts).map(([name, count]) => ({ name, count })),
      activeOtpChallenges: store.state.otpChallenges.filter(
        (c) => !c.used && Date.now() <= c.expiresAt
      ).length,
    });
  });

  app.get('/api/admin/users', requireAuth, requireAdmin, (_req, res) => {
    res.json({ users: store.listPublicUsers() });
  });

  app.post('/api/admin/users', requireAuth, requireAdmin, (req, res) => {
    const { name, email, role = 'user', institution, password } = req.body || {};
    const cleanEmail = (email || '').trim().toLowerCase();
    if (!cleanEmail || !EMAIL_REGEX.test(cleanEmail)) {
      return res.status(400).json({ error: 'Valid email is required.' });
    }
    if (store.findByEmail(cleanEmail)) {
      return res.status(409).json({ error: 'A user with that email already exists.' });
    }
    const initialPass = password && password.length >= 6 ? password : 'MindLinks@2026';
    const created = store.createUser({
      name: name || 'New Educator',
      email: cleanEmail,
      passwordHash: hashPassword(initialPass),
      role: role === 'admin' ? 'admin' : 'user',
      institution,
    });
    return res.status(201).json({ user: store.toPublicUser(created) });
  });

  app.patch('/api/admin/users/:id/role', requireAuth, requireAdmin, (req, res) => {
    const { role } = req.body || {};
    const target = store.findById(req.params.id);
    if (!target || target.id === 'adm-root-01') {
      return res.status(404).json({ error: 'User cannot be modified.' });
    }
    const updated = store.updateUser(target.id, { role: role === 'admin' ? 'admin' : 'user' });
    return res.json({ user: store.toPublicUser(updated) });
  });

  app.patch('/api/admin/users/:id/status', requireAuth, requireAdmin, (req, res) => {
    const target = store.findById(req.params.id);
    if (!target || target.id === 'adm-root-01') {
      return res.status(404).json({ error: 'User cannot be modified.' });
    }
    const nextStatus = target.status === 'suspended' ? 'active' : 'suspended';
    const updated = store.updateUser(target.id, { status: nextStatus });
    return res.json({ user: store.toPublicUser(updated) });
  });

  app.delete('/api/admin/users/:id', requireAuth, requireAdmin, (req, res) => {
    if (req.params.id === 'adm-root-01' || req.params.id === req.user.id) {
      return res.status(400).json({ error: 'Cannot remove primary admin or active session.' });
    }
    const deleted = store.deleteUser(req.params.id);
    return deleted
      ? res.json({ ok: true })
      : res.status(404).json({ error: 'User not found.' });
  });

  return app;
}
