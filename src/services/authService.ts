import type { UserProfile, UserRole } from '../types';

const STORAGE_KEY = 'talkframe_auth_user';

export const DEFAULT_USERS: Record<UserRole, UserProfile> = {
  user: {
    id: 'usr-educator-01',
    name: 'Prof. Sarah Jenkins',
    email: 'sarah.jenkins@talkframe.edu',
    role: 'user',
    avatar: '👩‍🏫',
    createdAt: Date.now() - 86400000 * 30,
  },
  admin: {
    id: 'adm-root-01',
    name: 'System Administrator',
    email: 'admin@talkframe.io',
    role: 'admin',
    avatar: '🛡️',
    createdAt: Date.now() - 86400000 * 90,
  },
};

export class AuthService {
  private static instance: AuthService;
  private currentUser: UserProfile;
  private listeners: ((user: UserProfile) => void)[] = [];

  private constructor() {
    this.currentUser = this.loadPersistedUser();
  }

  public static getInstance(): AuthService {
    if (!AuthService.instance) {
      AuthService.instance = new AuthService();
    }
    return AuthService.instance;
  }

  public subscribe(listener: (user: UserProfile) => void): () => void {
    this.listeners.push(listener);
    return () => {
      this.listeners = this.listeners.filter((l) => l !== listener);
    };
  }

  public getCurrentUser(): UserProfile {
    return this.currentUser;
  }

  public isAuthenticated(): boolean {
    return !!this.currentUser;
  }

  public isAdmin(): boolean {
    return this.currentUser?.role === 'admin';
  }

  public signIn(email: string, _password: string, role: UserRole = 'user'): UserProfile {
    // If matching default admin or user
    const base = DEFAULT_USERS[role];
    const user: UserProfile = {
      ...base,
      email: email || base.email,
      name: email.split('@')[0] || base.name,
      role,
    };
    this.setCurrentUser(user);
    return user;
  }

  public signUp(name: string, email: string, _password: string, role: UserRole = 'user'): UserProfile {
    const user: UserProfile = {
      id: `usr-${Date.now()}`,
      name: name.trim() || (role === 'admin' ? 'Administrator' : 'Educator'),
      email: email.trim(),
      role,
      avatar: role === 'admin' ? '🛡️' : '👨‍🏫',
      createdAt: Date.now(),
    };
    this.setCurrentUser(user);
    return user;
  }

  public switchRole(role: UserRole): UserProfile {
    const updated: UserProfile = {
      ...this.currentUser,
      role,
      avatar: role === 'admin' ? '🛡️' : '👩‍🏫',
    };
    this.setCurrentUser(updated);
    return updated;
  }

  public signOut(): void {
    // Revert to default educator session
    this.setCurrentUser(DEFAULT_USERS.user);
  }

  private setCurrentUser(user: UserProfile) {
    this.currentUser = user;
    if (typeof window !== 'undefined' && window.localStorage) {
      try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(user));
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

  private loadPersistedUser(): UserProfile {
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
    return DEFAULT_USERS.user;
  }
}

export const authService = AuthService.getInstance();
