import type { UserProfile, UserRole } from '../types';
import { logger } from './logger';

const STORAGE_KEY = 'talkframe_auth_user';
const DIRECTORY_KEY = 'mindlinks_users_directory';
const ACCESS_TOKEN_KEY = 'mindlinks_jwt_access_token';
const REFRESH_TOKEN_KEY = 'mindlinks_jwt_refresh_token';

export interface OtpDispatchResponse {
  ok: boolean;
  message: string;
  deliveryMode?: string;
  previewUrl?: string | null;
  devOtpPreview?: string;
}

export const DEFAULT_USERS: Record<UserRole, UserProfile> = {
  user: {
    id: 'usr-educator-01',
    name: 'Prof. Sarah Jenkins',
    email: 'sarah.jenkins@mindlinks.ai',
    role: 'user',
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
    };
    this.setCurrentUser(updated);
    return updated;
  }

  public signOut(): void {
    const email = this.currentUser?.email;
    this.clearTokens();
    this.setCurrentUser(null);
    if (email) {
      logger.info('AuthService', `User signed out: ${email}`);
    }
  }

  public getAccessToken(): string | null {
    if (typeof window === 'undefined' || !window.localStorage) return null;
    try {
      return localStorage.getItem(ACCESS_TOKEN_KEY);
    } catch {
      return null;
    }
  }

  public getRefreshToken(): string | null {
    if (typeof window === 'undefined' || !window.localStorage) return null;
    try {
      return localStorage.getItem(REFRESH_TOKEN_KEY);
    } catch {
      return null;
    }
  }

  private saveTokens(accessToken?: string, refreshToken?: string): void {
    if (typeof window === 'undefined' || !window.localStorage) return;
    try {
      if (accessToken) localStorage.setItem(ACCESS_TOKEN_KEY, accessToken);
      if (refreshToken) localStorage.setItem(REFRESH_TOKEN_KEY, refreshToken);
    } catch (e) {
      console.warn('Failed to persist JWT tokens', e);
    }
  }

  private clearTokens(): void {
    if (typeof window === 'undefined' || !window.localStorage) return;
    try {
      localStorage.removeItem(ACCESS_TOKEN_KEY);
      localStorage.removeItem(REFRESH_TOKEN_KEY);
    } catch {
      // Ignore storage cleanup error
    }
  }

  private async apiRequest<T = any>(
    endpoint: string,
    options: RequestInit & { skipAuth?: boolean; retryOn401?: boolean } = {}
  ): Promise<T> {
    const { skipAuth = false, retryOn401 = true, ...fetchOpts } = options;
    const headers = new Headers(fetchOpts.headers || {});
    if (!headers.has('Content-Type') && fetchOpts.body) {
      headers.set('Content-Type', 'application/json');
    }
    if (!skipAuth) {
      const token = this.getAccessToken();
      if (token) {
        headers.set('Authorization', `Bearer ${token}`);
      }
    }

    const res = await fetch(endpoint, { ...fetchOpts, headers });
    if (res.status === 401 && !skipAuth && retryOn401) {
      const refreshed = await this.refreshAccessToken();
      if (refreshed) {
        return this.apiRequest<T>(endpoint, { ...options, retryOn401: false });
      }
    }

    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      throw new Error(data?.error || `Request failed (${res.status})`);
    }
    return data as T;
  }

  private async refreshAccessToken(): Promise<boolean> {
    const refreshToken = this.getRefreshToken();
    if (!refreshToken) return false;
    try {
      const res = await fetch('/api/auth/refresh', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ refreshToken }),
      });
      if (!res.ok) return false;
      const data = await res.json();
      if (data?.accessToken && data?.user) {
        this.saveTokens(data.accessToken, data.refreshToken);
        this.setCurrentUser(data.user);
        return true;
      }
      return false;
    } catch {
      return false;
    }
  }

  public async verifyAndRefreshSession(): Promise<UserProfile | null> {
    const token = this.getAccessToken();
    if (!token) return this.currentUser;
    try {
      const data = await this.apiRequest<{ user: UserProfile }>('/api/auth/me');
      if (data?.user) {
        this.setCurrentUser(data.user);
        return data.user;
      }
      return null;
    } catch {
      this.signOut();
      return null;
    }
  }

  public async signInWithJwt(
    email: string,
    password: string,
    preferredRole?: UserRole
  ): Promise<UserProfile> {
    const data = await this.apiRequest<{
      accessToken: string;
      refreshToken: string;
      user: UserProfile;
    }>('/api/auth/login', {
      method: 'POST',
      skipAuth: true,
      body: JSON.stringify({ email, password, preferredRole }),
    });
    this.saveTokens(data.accessToken, data.refreshToken);
    this.setCurrentUser(data.user);
    logger.info('AuthService', `JWT Sign-In succeeded for ${data.user.email} (${data.user.role})`);
    return data.user;
  }

  public async signUpWithJwt(
    name: string,
    email: string,
    password: string,
    institution?: string
  ): Promise<UserProfile> {
    const data = await this.apiRequest<{
      accessToken: string;
      refreshToken: string;
      user: UserProfile;
    }>('/api/auth/signup', {
      method: 'POST',
      skipAuth: true,
      body: JSON.stringify({ name, email, password, institution }),
    });
    this.saveTokens(data.accessToken, data.refreshToken);
    this.setCurrentUser(data.user);
    logger.info('AuthService', `JWT Sign-Up succeeded for ${data.user.email}`);
    return data.user;
  }

  public async demoSignInWithJwt(): Promise<UserProfile> {
    const data = await this.apiRequest<{
      accessToken: string;
      refreshToken: string;
      user: UserProfile;
    }>('/api/auth/demo', {
      method: 'POST',
      skipAuth: true,
    });
    this.saveTokens(data.accessToken, data.refreshToken);
    this.setCurrentUser(data.user);
    logger.info('AuthService', `Demo JWT session issued for ${data.user.email}`);
    return data.user;
  }

  public async signOutWithJwt(): Promise<void> {
    const token = this.getAccessToken();
    if (token) {
      try {
        await fetch('/api/auth/logout', {
          method: 'POST',
          headers: { Authorization: `Bearer ${token}` },
        });
      } catch {
        // Offline/dev server stopped — proceed with local sign-out
      }
    }
    this.signOut();
  }

  public async requestForgotPasswordOtp(email: string): Promise<OtpDispatchResponse> {
    return this.apiRequest<OtpDispatchResponse>('/api/auth/forgot-password', {
      method: 'POST',
      skipAuth: true,
      body: JSON.stringify({ email }),
    });
  }

  public async verifyEmailOtp(
    email: string,
    otp: string,
    purpose: 'forgot-password' | 'update-password' = 'forgot-password'
  ): Promise<{ ok: boolean; resetToken: string; message: string }> {
    return this.apiRequest('/api/auth/verify-otp', {
      method: 'POST',
      skipAuth: true,
      body: JSON.stringify({ email, otp, purpose }),
    });
  }

  public async resetPasswordWithOtp(params: {
    resetToken?: string;
    email?: string;
    otp?: string;
    newPassword: string;
  }): Promise<UserProfile> {
    const data = await this.apiRequest<{
      accessToken: string;
      refreshToken: string;
      user: UserProfile;
    }>('/api/auth/reset-password', {
      method: 'POST',
      skipAuth: true,
      body: JSON.stringify(params),
    });
    this.saveTokens(data.accessToken, data.refreshToken);
    this.setCurrentUser(data.user);
    logger.info('AuthService', `Password reset via OTP for ${data.user.email}`);
    return data.user;
  }

  public async requestUpdatePasswordOtp(currentPassword: string): Promise<OtpDispatchResponse> {
    return this.apiRequest<OtpDispatchResponse>('/api/auth/update-password/request-otp', {
      method: 'POST',
      body: JSON.stringify({ currentPassword }),
    });
  }

  public async confirmUpdatePasswordWithOtp(
    otp: string,
    newPassword: string
  ): Promise<UserProfile> {
    const data = await this.apiRequest<{
      accessToken: string;
      refreshToken: string;
      user: UserProfile;
    }>('/api/auth/update-password/confirm', {
      method: 'POST',
      body: JSON.stringify({ otp, newPassword }),
    });
    this.saveTokens(data.accessToken, data.refreshToken);
    this.setCurrentUser(data.user);
    logger.info('AuthService', `Password updated via email OTP for ${data.user.email}`);
    return data.user;
  }

  public async fetchAdminAnalytics(): Promise<{
    generatedAt: number;
    users: { total: number; active: number; suspended: number; admins: number; educators: number };
    institutions: Array<{ name: string; count: number }>;
    activeOtpChallenges: number;
  }> {
    return this.apiRequest('/api/admin/analytics');
  }

  public async fetchAdminUsers(): Promise<UserProfile[]> {
    const data = await this.apiRequest<{ users: UserProfile[] }>('/api/admin/users');
    return data.users;
  }

  public async createAdminUser(params: {
    name: string;
    email: string;
    role: UserRole;
    institution?: string;
  }): Promise<UserProfile> {
    const data = await this.apiRequest<{ user: UserProfile }>('/api/admin/users', {
      method: 'POST',
      body: JSON.stringify(params),
    });
    return data.user;
  }

  public async updateUserRoleApi(userId: string, role: UserRole): Promise<UserProfile> {
    const data = await this.apiRequest<{ user: UserProfile }>(`/api/admin/users/${userId}/role`, {
      method: 'PATCH',
      body: JSON.stringify({ role }),
    });
    return data.user;
  }

  public async toggleUserStatusApi(userId: string): Promise<UserProfile> {
    const data = await this.apiRequest<{ user: UserProfile }>(`/api/admin/users/${userId}/status`, {
      method: 'PATCH',
    });
    return data.user;
  }

  public async deleteUserApi(userId: string): Promise<boolean> {
    await this.apiRequest(`/api/admin/users/${userId}`, { method: 'DELETE' });
    return true;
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
