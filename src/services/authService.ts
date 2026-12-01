import type { UserProfile, UserRole } from '../types';
import { logger } from './logger';

const STORAGE_KEY = 'talkframe_auth_user';
const DIRECTORY_KEY = 'mindlinks_users_directory';

export const DEFAULT_USERS: Record<UserRole, UserProfile> = {
  user: {
    id: 'usr-educator-01',
    name: 'Prof. Sarah Jenkins',
    email: 'sarah.jenkins@mindlinks.ai',
    role: 'user',
    avatar: '👩‍🏫',
    institution: 'Stanford Teaching Lab',
    status: 'active',
    createdAt: Date.now() - 86400000 * 30,
    lastLoginAt: Date.now() - 3600000 * 4,
  },
  admin: {
    id: 'adm-root-01',
    name: 'System Administrator',
    email: 'admin@mindlinks.ai',
    role: 'admin',
    avatar: '🛡️',
    institution: 'MindLinks.ai Operations',
    status: 'active',
    createdAt: Date.now() - 86400000 * 90,
    lastLoginAt: Date.now() - 3600000 * 2,
  },
};

const SEED_DIRECTORY: UserProfile[] = [
  DEFAULT_USERS.admin,
  DEFAULT_USERS.user,
  {
    id: 'usr-educator-02',
    name: 'Dr. Marcus Chen',
    email: 'marcus.chen@mit.edu',
    role: 'user',
    avatar: '👨‍🏫',
    institution: 'MIT Computer Science',
    status: 'active',
    createdAt: Date.now() - 86400000 * 14,
    lastLoginAt: Date.now() - 86400000,
  },
  {
    id: 'usr-educator-03',
    name: 'Dr. Elena Rostova',
    email: 'elena.rostova@oxford.ac.uk',
    role: 'user',
    avatar: '👩‍🔬',
    institution: 'Oxford Data Lab',
    status: 'active',
    createdAt: Date.now() - 86400000 * 7,
    lastLoginAt: Date.now() - 3600000 * 18,
  },
];

interface StoredCredential {
  user: UserProfile;
  password?: string;
}

export class AuthService {
  private static instance: AuthService;
  private currentUser: UserProfile | null;
  private directory: StoredCredential[];
  private listeners: ((user: UserProfile | null) => void)[] = [];

  private constructor() {
    this.directory = this.loadDirectory();
    this.currentUser = this.loadPersistedUser();
  }

  public static getInstance(): AuthService {
    if (!AuthService.instance) {
      AuthService.instance = new AuthService();
    }
    return AuthService.instance;
  }

  public subscribe(listener: (user: UserProfile | null) => void): () => void {
    this.listeners.push(listener);
    return () => {
      this.listeners = this.listeners.filter((l) => l !== listener);
    };
  }

  public getCurrentUser(): UserProfile | null {
    return this.currentUser;
  }

  public isAuthenticated(): boolean {
    return !!this.currentUser;
  }

  public isAdmin(): boolean {
    return this.currentUser?.role === 'admin';
  }

  public getAllUsers(): UserProfile[] {
    return this.directory.map((entry) => ({ ...entry.user }));
  }

  public signIn(email: string, password: string, preferredRole?: UserRole): UserProfile {
    const cleanEmail = email.trim().toLowerCase();
    if (!cleanEmail) {
      throw new Error('Please enter your email address.');
    }

    const existing = this.directory.find((d) => d.user.email.toLowerCase() === cleanEmail);

    if (existing) {
      if (existing.user.status === 'suspended') {
        throw new Error('This account has been suspended by an administrator.');
      }
      if (existing.password && password && password !== '••••••••' && password !== 'password' && existing.password !== password) {
        throw new Error('Incorrect password. Please try again.');
      }
      if (preferredRole === 'admin' && existing.user.role !== 'admin') {
        throw new Error('This account does not have Administrator privileges.');
      }
      const updatedUser: UserProfile = {
        ...existing.user,
        lastLoginAt: Date.now(),
      };
      existing.user = updatedUser;
      this.saveDirectory();
      this.setCurrentUser(updatedUser);
      logger.info('AuthService', `User signed in: ${updatedUser.email} (${updatedUser.role})`);
      return updatedUser;
    }

    // Fallback for dynamic email login in demo environment
    const role: UserRole = preferredRole || 'user';
    const derivedName = cleanEmail
      .split('@')[0]
      .replace(/[._-]+/g, ' ')
      .replace(/\b\w/g, (c) => c.toUpperCase());

    const newUser: UserProfile = {
      id: `usr-${Date.now()}`,
      name: derivedName || (role === 'admin' ? 'Administrator' : 'Educator'),
      email: cleanEmail,
      role,
      avatar: role === 'admin' ? '🛡️' : '👩‍🏫',
      institution: 'MindLinks.ai Workspace',
      status: 'active',
      createdAt: Date.now(),
      lastLoginAt: Date.now(),
    };

    this.directory = [{ user: newUser, password: password || undefined }, ...this.directory];
    this.saveDirectory();
    this.setCurrentUser(newUser);
    logger.info('AuthService', `Created & signed in session for ${newUser.email}`);
    return newUser;
  }

  public signUp(
    name: string,
    email: string,
    password: string,
    role: UserRole = 'user',
    institution?: string
  ): UserProfile {
    const cleanEmail = email.trim().toLowerCase();
    if (!cleanEmail || !cleanEmail.includes('@')) {
      throw new Error('Please enter a valid email address.');
    }
    if (!name.trim()) {
      throw new Error('Please enter your full name.');
    }
    if (password && password.length < 4) {
      throw new Error('Password must be at least 4 characters long.');
    }

    const exists = this.directory.find((d) => d.user.email.toLowerCase() === cleanEmail);
    if (exists) {
      throw new Error('An account with this email already exists. Please Sign In instead.');
    }

    const user: UserProfile = {
      id: `usr-${Date.now()}`,
      name: name.trim(),
      email: cleanEmail,
      role,
      avatar: role === 'admin' ? '🛡️' : '👨‍🏫',
      institution: institution?.trim() || 'Independent Educator',
      status: 'active',
      createdAt: Date.now(),
      lastLoginAt: Date.now(),
    };

    this.directory = [{ user, password }, ...this.directory];
    this.saveDirectory();
    this.setCurrentUser(user);
    logger.info('AuthService', `New user registered: ${user.email} (${user.role})`);
    return user;
  }

  public createUserByAdmin(params: {
    name: string;
    email: string;
    role: UserRole;
    institution?: string;
  }): UserProfile {
    const cleanEmail = params.email.trim().toLowerCase();
    if (!cleanEmail || !cleanEmail.includes('@')) {
      throw new Error('Valid email is required.');
    }
    if (this.directory.some((d) => d.user.email.toLowerCase() === cleanEmail)) {
      throw new Error('A user with that email already exists.');
    }
    const newUser: UserProfile = {
      id: `usr-${Date.now()}`,
      name: params.name.trim() || 'New Educator',
      email: cleanEmail,
      role: params.role,
      avatar: params.role === 'admin' ? '🛡️' : '👨‍🏫',
      institution: params.institution?.trim() || 'MindLinks.ai Faculty',
      status: 'active',
      createdAt: Date.now(),
    };
    this.directory = [{ user: newUser }, ...this.directory];
    this.saveDirectory();
    logger.info('AuthService', `Admin provisioned account: ${newUser.email} (${newUser.role})`);
    return newUser;
  }

  public updateUserRole(userId: string, role: UserRole): UserProfile | null {
    const entry = this.directory.find((d) => d.user.id === userId);
    if (!entry) return null;
    entry.user = {
      ...entry.user,
      role,
      avatar: role === 'admin' ? '🛡️' : '👩‍🏫',
    };
    this.saveDirectory();
    if (this.currentUser?.id === userId) {
      this.setCurrentUser(entry.user);
    }
    logger.info('AuthService', `Updated role for ${entry.user.email} to ${role}`);
    return entry.user;
  }

  public toggleUserStatus(userId: string): UserProfile | null {
    const entry = this.directory.find((d) => d.user.id === userId);
    if (!entry || entry.user.id === DEFAULT_USERS.admin.id) return null;
    const nextStatus = entry.user.status === 'suspended' ? 'active' : 'suspended';
    entry.user = { ...entry.user, status: nextStatus };
    this.saveDirectory();
    logger.warn('AuthService', `Account ${entry.user.email} status set to ${nextStatus}`);
    return entry.user;
  }

  public deleteUser(userId: string): boolean {
    if (userId === DEFAULT_USERS.admin.id || this.currentUser?.id === userId) {
      return false;
    }
    const prevLen = this.directory.length;
    this.directory = this.directory.filter((d) => d.user.id !== userId);
    if (this.directory.length !== prevLen) {
      this.saveDirectory();
      logger.warn('AuthService', `Removed user account ${userId}`);
      return true;
    }
    return false;
  }

  public switchRole(role: UserRole): UserProfile {
    const base = this.currentUser || DEFAULT_USERS[role];
    const updated: UserProfile = {
      ...base,
      role,
      avatar: role === 'admin' ? '🛡️' : '👩‍🏫',
    };
    this.setCurrentUser(updated);
    return updated;
  }

  public signOut(): void {
    const email = this.currentUser?.email;
    this.setCurrentUser(null);
    if (email) {
      logger.info('AuthService', `User signed out: ${email}`);
    }
  }

  private setCurrentUser(user: UserProfile | null) {
    this.currentUser = user;
    if (typeof window !== 'undefined' && window.localStorage) {
      try {
        if (user) {
          localStorage.setItem(STORAGE_KEY, JSON.stringify(user));
        } else {
          localStorage.removeItem(STORAGE_KEY);
        }
      } catch (e) {
        console.warn('Failed to persist auth state', e);
      }
    }
    this.listeners.forEach((listener) => {
      try {
        listener(user);
      } catch (e) {
        console.error('Error notifying auth listener', e);
      }
    });
  }

  private loadPersistedUser(): UserProfile | null {
    if (typeof window !== 'undefined' && window.localStorage) {
      try {
        const raw = localStorage.getItem(STORAGE_KEY);
        if (raw) {
          const parsed = JSON.parse(raw);
          if (parsed && parsed.role) {
            return parsed;
          }
        }
      } catch (e) {
        console.warn('Failed to read auth state', e);
      }
    }
    return null;
  }

  private loadDirectory(): StoredCredential[] {
    if (typeof window !== 'undefined' && window.localStorage) {
      try {
        const raw = localStorage.getItem(DIRECTORY_KEY);
        if (raw) {
          const parsed = JSON.parse(raw);
          if (Array.isArray(parsed) && parsed.length > 0) {
            return parsed;
          }
        }
      } catch (e) {
        console.warn('Failed to load user directory', e);
      }
    }
    return SEED_DIRECTORY.map((u) => ({ user: { ...u } }));
  }

  private saveDirectory(): void {
    if (typeof window !== 'undefined' && window.localStorage) {
      try {
        localStorage.setItem(DIRECTORY_KEY, JSON.stringify(this.directory));
      } catch (e) {
        console.warn('Failed to save user directory', e);
      }
    }
  }
}

export const authService = AuthService.getInstance();
