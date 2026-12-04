// @vitest-environment node
import { describe, it, expect, beforeEach } from 'vitest';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import request from 'supertest';
import { createAuthApp } from '../authApp.mjs';

describe('JWT Authentication & Email OTP Server (Positive & Negative Tests)', () => {
  let tmpDir;
  let sentEmails;
  let app;

  beforeEach(() => {
    tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'mindlinks-auth-test-'));
    sentEmails = [];

    const mockTransporter = {
      async sendMail(mail) {
        sentEmails.push(mail);
        return { messageId: `mock-${sentEmails.length}@mindlinks.test` };
      },
    };

    app = createAuthApp({
      dbPath: path.join(tmpDir, 'auth-db.json'),
      transporter: mockTransporter,
      jwtSecret: 'test-jwt-secret-key-256-bit-minimum',
      resendCooldownMs: 0,
      exposeDevOtp: true,
    });
  });

  function extractOtpFromLastEmail() {
    const mail = sentEmails[sentEmails.length - 1];
    expect(mail).toBeDefined();
    const match = String(mail.text || mail.html).match(/\b(\d{6})\b/);
    expect(match).toBeTruthy();
    return match[1];
  }

  it('Positive: handles full signup -> JWT /me verification -> wrong password rejection -> login', async () => {
    const signup = await request(app)
      .post('/api/auth/signup')
      .send({
        name: 'Ada Lovelace',
        email: 'ada@oxford.ac.uk',
        password: 'Password#123',
        institution: 'Oxford Analytical Lab',
      })
      .expect(201);

    expect(signup.body.accessToken).toBeTruthy();
    expect(signup.body.refreshToken).toBeTruthy();
    expect(signup.body.user.email).toBe('ada@oxford.ac.uk');
    expect(signup.body.user.passwordHash).toBeUndefined();

    // Protected /api/auth/me validates Bearer JWT
    const meRes = await request(app)
      .get('/api/auth/me')
      .set('Authorization', `Bearer ${signup.body.accessToken}`)
      .expect(200);
    expect(meRes.body.user.name).toBe('Ada Lovelace');

    // Wrong password returns 401
    await request(app)
      .post('/api/auth/login')
      .send({ email: 'ada@oxford.ac.uk', password: 'WrongPassword!' })
      .expect(401);

    // Valid password logs in with fresh JWT
    const loginRes = await request(app)
      .post('/api/auth/login')
      .send({ email: 'ada@oxford.ac.uk', password: 'Password#123' })
      .expect(200);
    expect(loginRes.body.accessToken).toBeTruthy();
  });

  it('Negative: rejects missing, tampered JWTs and non-admin access to admin endpoints', async () => {
    await request(app).get('/api/auth/me').expect(401);
    await request(app)
      .get('/api/auth/me')
      .set('Authorization', 'Bearer tampered.jwt.token')
      .expect(401);

    const demo = await request(app).post('/api/auth/demo').expect(200);
    expect(demo.body.user.role).toBe('user');

    // Standard user JWT must get 403 Forbidden on admin routes (users & analytics)
    await request(app)
      .get('/api/admin/users')
      .set('Authorization', `Bearer ${demo.body.accessToken}`)
      .expect(403);
    await request(app)
      .get('/api/admin/analytics')
      .set('Authorization', `Bearer ${demo.body.accessToken}`)
      .expect(403);
    await request(app).get('/api/admin/analytics').expect(401);

    // Admin credentials obtain Admin JWT and can query admin routes
    const adminLogin = await request(app)
      .post('/api/auth/login')
      .send({ email: 'admin@mindlinks.ai', password: 'Admin@2026' })
      .expect(200);

    const usersRes = await request(app)
      .get('/api/admin/users')
      .set('Authorization', `Bearer ${adminLogin.body.accessToken}`)
      .expect(200);
    expect(usersRes.body.users.length).toBeGreaterThanOrEqual(4);

    const analyticsRes = await request(app)
      .get('/api/admin/analytics')
      .set('Authorization', `Bearer ${adminLogin.body.accessToken}`)
      .expect(200);
    expect(analyticsRes.body.users.total).toBeGreaterThanOrEqual(4);
    expect(analyticsRes.body.users.admins).toBeGreaterThanOrEqual(1);
  });

  it('Positive + Negative: Forgot Password sends 6-digit email OTP, verifies code, resets password, and revokes old JWTs', async () => {
    const loginBefore = await request(app)
      .post('/api/auth/login')
      .send({ email: 'sarah.jenkins@mindlinks.ai', password: 'MindLinks@2026' })
      .expect(200);
    const oldJwt = loginBefore.body.accessToken;

    // Negative: unknown email returns 404
    await request(app)
      .post('/api/auth/forgot-password')
      .send({ email: 'nobody@unknown.com' })
      .expect(404);

    // Request OTP email
    await request(app)
      .post('/api/auth/forgot-password')
      .send({ email: 'sarah.jenkins@mindlinks.ai' })
      .expect(200);

    const otp = extractOtpFromLastEmail();
    expect(sentEmails[0].to).toBe('sarah.jenkins@mindlinks.ai');

    // Negative: invalid OTP decrements attempts and fails
    await request(app)
      .post('/api/auth/verify-otp')
      .send({ email: 'sarah.jenkins@mindlinks.ai', otp: '000000', purpose: 'forgot-password' })
      .expect(400);

    // Valid OTP returns scoped password-reset JWT
    const verifyRes = await request(app)
      .post('/api/auth/verify-otp')
      .send({ email: 'sarah.jenkins@mindlinks.ai', otp, purpose: 'forgot-password' })
      .expect(200);
    expect(verifyRes.body.resetToken).toBeTruthy();

    // Re-using same OTP must fail cleanly
    await request(app)
      .post('/api/auth/verify-otp')
      .send({ email: 'sarah.jenkins@mindlinks.ai', otp, purpose: 'forgot-password' })
      .expect(400);

    // Reset password using verified reset JWT
    const resetRes = await request(app)
      .post('/api/auth/reset-password')
      .send({ resetToken: verifyRes.body.resetToken, newPassword: 'NewSecure#Password1' })
      .expect(200);
    expect(resetRes.body.accessToken).toBeTruthy();

    // Old JWT issued prior to password reset must now be revoked (401)
    await request(app)
      .get('/api/auth/me')
      .set('Authorization', `Bearer ${oldJwt}`)
      .expect(401);

    // Old password rejected, new password works
    await request(app)
      .post('/api/auth/login')
      .send({ email: 'sarah.jenkins@mindlinks.ai', password: 'MindLinks@2026' })
      .expect(401);
    await request(app)
      .post('/api/auth/login')
      .send({ email: 'sarah.jenkins@mindlinks.ai', password: 'NewSecure#Password1' })
      .expect(200);
  });

  it('Positive + Negative: Logged-in Update Password via Email OTP verifies current password & email OTP', async () => {
    const loginRes = await request(app)
      .post('/api/auth/login')
      .send({ email: 'marcus.chen@mit.edu', password: 'MindLinks@2026' })
      .expect(200);
    const jwt = loginRes.body.accessToken;

    // Negative: wrong current password rejected
    await request(app)
      .post('/api/auth/update-password/request-otp')
      .set('Authorization', `Bearer ${jwt}`)
      .send({ currentPassword: 'WrongCurrentPassword' })
      .expect(401);

    // Request OTP with valid current password
    await request(app)
      .post('/api/auth/update-password/request-otp')
      .set('Authorization', `Bearer ${jwt}`)
      .send({ currentPassword: 'MindLinks@2026' })
      .expect(200);

    const updateOtp = extractOtpFromLastEmail();

    // Confirm OTP and update password
    const confirmRes = await request(app)
      .post('/api/auth/update-password/confirm')
      .set('Authorization', `Bearer ${jwt}`)
      .send({ otp: updateOtp, newPassword: 'UpdatedMit#2026' })
      .expect(200);
    expect(confirmRes.body.accessToken).toBeTruthy();

    // Verify new password signs in
    await request(app)
      .post('/api/auth/login')
      .send({ email: 'marcus.chen@mit.edu', password: 'UpdatedMit#2026' })
      .expect(200);
  });
});
