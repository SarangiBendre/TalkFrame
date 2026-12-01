import { describe, it, expect, beforeEach } from 'vitest';
import { authService } from '../authService';

describe('AuthService (User Registration, Login & Admin Governance)', () => {
  beforeEach(() => {
    authService.signOut();
  });

  it('starts signed out when signOut is called', () => {
    expect(authService.getCurrentUser()).toBeNull();
    expect(authService.isAuthenticated()).toBe(false);
  });

  it('registers a new educator via signUp and prevents duplicate registration', () => {
    const uniqueEmail = `turing-${Date.now()}@cambridge.edu`;
    const user = authService.signUp('Alan Turing', uniqueEmail, 'secret123', 'user', 'Cambridge University');
    expect(user.email).toBe(uniqueEmail);
    expect(user.role).toBe('user');
    expect(user.institution).toBe('Cambridge University');
    expect(authService.isAuthenticated()).toBe(true);

    expect(() => authService.signUp('Alan Clone', uniqueEmail, 'secret123', 'user')).toThrow();
  });

  it('allows admin provisioning, role toggle, and suspension enforcement', () => {
    const uniqueEmail = `faculty-${Date.now()}@mit.edu`;
    const created = authService.createUserByAdmin({
      name: 'Prof. Grace Hopper',
      email: uniqueEmail,
      role: 'user',
      institution: 'Harvard Lab',
    });
    expect(created.role).toBe('user');

    const promoted = authService.updateUserRole(created.id, 'admin');
    expect(promoted?.role).toBe('admin');

    const suspended = authService.toggleUserStatus(created.id);
    expect(suspended?.status).toBe('suspended');

    expect(() => authService.signIn(uniqueEmail, 'password')).toThrow(/suspended/i);
  });
});
