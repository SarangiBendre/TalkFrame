import fs from 'node:fs';
import path from 'node:path';
import { hashPassword } from './cryptoUtils.mjs';

const SEEDED_ACCOUNTS = [
  {
    id: 'adm-root-01',
    name: 'System Administrator',
    email: 'admin@mindlinks.ai',
    role: 'admin',
    institution: 'MindLinks.ai Operations',
    status: 'active',
    defaultPass: 'Admin@2026',
  },
  {
    id: 'usr-educator-01',
    name: 'Prof. Sarah Jenkins',
    email: 'sarah.jenkins@mindlinks.ai',
    role: 'user',
    institution: 'Stanford Teaching Lab',
    status: 'active',
    defaultPass: 'MindLinks@2026',
  },
  {
    id: 'usr-educator-02',
    name: 'Dr. Marcus Chen',
    email: 'marcus.chen@mit.edu',
    role: 'user',
    institution: 'MIT Computer Science',
    status: 'active',
    defaultPass: 'MindLinks@2026',
  },
  {
    id: 'usr-educator-03',
    name: 'Dr. Elena Rostova',
    email: 'elena.rostova@oxford.ac.uk',
    role: 'user',
    institution: 'Oxford Data Lab',
    status: 'active',
    defaultPass: 'MindLinks@2026',
  },
];

export class UserStore {
  constructor(dbPath = path.resolve(process.cwd(), 'server/data/auth-db.json')) {
    this.dbPath = dbPath;
    this.state = this.load();
  }

  load() {
    try {
      if (this.dbPath && fs.existsSync(this.dbPath)) {
        const parsed = JSON.parse(fs.readFileSync(this.dbPath, 'utf-8'));
        if (parsed && Array.isArray(parsed.users)) {
          return {
            users: parsed.users,
            otpChallenges: Array.isArray(parsed.otpChallenges) ? parsed.otpChallenges : [],
          };
        }
      }
    } catch {
      // Fallback cleanly to seeded initial state
    }

    const now = Date.now();
    const initial = {
      users: SEEDED_ACCOUNTS.map((acc, idx) => ({
        id: acc.id,
        name: acc.name,
        email: acc.email.toLowerCase(),
        role: acc.role,
        institution: acc.institution,
        status: acc.status,
        passwordHash: hashPassword(acc.defaultPass),
        tokenVersion: 1,
        createdAt: now - 86400000 * (30 - idx * 5),
        lastLoginAt: now - 3600000 * (idx + 1),
      })),
      otpChallenges: [],
    };
    this.persist(initial);
    return initial;
  }

  persist(nextState = this.state) {
    if (!this.dbPath) return;
    try {
      fs.mkdirSync(path.dirname(this.dbPath), { recursive: true });
      fs.writeFileSync(this.dbPath, JSON.stringify(nextState, null, 2), 'utf-8');
    } catch {
      // Ignore write error in memory-only scenarios
    }
  }

  toPublicUser(record) {
    if (!record) return null;
    const { passwordHash: _ph, tokenVersion: _tv, ...safe } = record;
    return safe;
  }

  findByEmail(email) {
    const clean = (email || '').trim().toLowerCase();
    return this.state.users.find((u) => u.email.toLowerCase() === clean) || null;
  }

  findById(id) {
    return this.state.users.find((u) => u.id === id) || null;
  }

  listPublicUsers() {
    return this.state.users.map((u) => this.toPublicUser(u));
  }

  createUser({ name, email, passwordHash, role = 'user', institution }) {
    const cleanEmail = email.trim().toLowerCase();
    const user = {
      id: `usr-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      name: name.trim(),
      email: cleanEmail,
      role,
      institution: institution?.trim() || 'Independent Educator',
      status: 'active',
      passwordHash,
      tokenVersion: 1,
      createdAt: Date.now(),
      lastLoginAt: Date.now(),
    };
    this.state.users.unshift(user);
    this.persist();
    return user;
  }

  updateUser(id, patch) {
    const idx = this.state.users.findIndex((u) => u.id === id);
    if (idx < 0) return null;
    this.state.users[idx] = { ...this.state.users[idx], ...patch };
    this.persist();
    return this.state.users[idx];
  }

  deleteUser(id) {
    const prev = this.state.users.length;
    this.state.users = this.state.users.filter((u) => u.id !== id);
    if (this.state.users.length !== prev) {
      this.persist();
      return true;
    }
    return false;
  }

  saveOtpChallenge(challenge) {
    const cleanEmail = challenge.email.trim().toLowerCase();
    // Replace any existing active challenge for same email + purpose
    this.state.otpChallenges = this.state.otpChallenges.filter(
      (c) => !(c.email === cleanEmail && c.purpose === challenge.purpose)
    );
    this.state.otpChallenges.unshift({
      ...challenge,
      email: cleanEmail,
    });
    this.persist();
  }

  getOtpChallenge(email, purpose) {
    const cleanEmail = (email || '').trim().toLowerCase();
    return (
      this.state.otpChallenges.find(
        (c) => c.email === cleanEmail && c.purpose === purpose
      ) || null
    );
  }

  updateOtpChallenge(email, purpose, patch) {
    const cleanEmail = (email || '').trim().toLowerCase();
    const idx = this.state.otpChallenges.findIndex(
      (c) => c.email === cleanEmail && c.purpose === purpose
    );
    if (idx < 0) return null;
    this.state.otpChallenges[idx] = { ...this.state.otpChallenges[idx], ...patch };
    this.persist();
    return this.state.otpChallenges[idx];
  }

  clearOtpChallenge(email, purpose) {
    const cleanEmail = (email || '').trim().toLowerCase();
    this.state.otpChallenges = this.state.otpChallenges.filter(
      (c) => !(c.email === cleanEmail && c.purpose === purpose)
    );
    this.persist();
  }
}
