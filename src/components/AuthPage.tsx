import React, { useState, useEffect } from 'react';
import { authService, DEFAULT_USERS } from '../services/authService';
import type { UserProfile, UserRole } from '../types';
import { BrandLogo } from './BrandLogo';
import {
  Mail,
  Lock,
  User,
  Building2,
  LogIn,
  UserPlus,
  Eye,
  EyeOff,
  ArrowRight,
  Mic,
  GitBranch,
  Shield,
  CheckCircle2,
  AlertCircle,
  ArrowLeft,
  Loader2,
} from 'lucide-react';

interface AuthPageProps {
  onSuccess: (user: UserProfile, targetView: 'studio' | 'admin') => void;
  onBackToLanding: () => void;
  onCancelToWorkspace?: () => void;
  initialMode?: 'login' | 'signup';
}

export const AuthPage: React.FC<AuthPageProps> = ({
  onSuccess,
  onBackToLanding,
  onCancelToWorkspace,
  initialMode = 'login',
}) => {
  const [mode, setMode] = useState<'login' | 'signup'>(initialMode);
  const [name, setName] = useState<string>('');
  const [institution, setInstitution] = useState<string>('');
  const [email, setEmail] = useState<string>('');
  const [password, setPassword] = useState<string>('');
  const [confirmPassword, setConfirmPassword] = useState<string>('');
  const [showPassword, setShowPassword] = useState<boolean>(false);
  const [submittingState, setSubmittingState] = useState<'form' | 'demo-user' | 'demo-admin' | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    setMode(initialMode);
    setError(null);
  }, [initialMode]);

  const isSignUp = mode === 'signup';

  const handleModeSwitch = (nextMode: 'login' | 'signup') => {
    if (submittingState) return;
    setMode(nextMode);
    setError(null);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (submittingState) return;
    setError(null);

    if (!email.trim()) {
      setError('Please enter your email address.');
      return;
    }

    if (isSignUp) {
      if (!name.trim()) {
        setError('Please enter your full name.');
        return;
      }
      if (password.length < 4) {
        setError('Password must be at least 4 characters long.');
        return;
      }
      if (password !== confirmPassword) {
        setError('Passwords do not match.');
        return;
      }

      setSubmittingState('form');
      setTimeout(() => {
        try {
          // Public registration always provisions a standard User (Educator) role;
          // Admin privileges are granted strictly via Role-Based Access Control in Admin Portal.
          const user = authService.signUp(name, email, password, 'user', institution);
          setSubmittingState(null);
          onSuccess(user, 'studio');
        } catch (err: any) {
          setSubmittingState(null);
          setError(err?.message || 'Unable to create account.');
        }
      }, 320);
      return;
    }

    if (!password) {
      setError('Please enter your password.');
      return;
    }

    setSubmittingState('form');
    setTimeout(() => {
      try {
        // Unified login: role is determined by the authenticated account itself
        const user = authService.signIn(email, password);
        setSubmittingState(null);
        onSuccess(user, user.role === 'admin' ? 'admin' : 'studio');
      } catch (err: any) {
        setSubmittingState(null);
        setError(err?.message || 'Sign in failed.');
      }
    }, 320);
  };

  const handleQuickDemo = (targetRole: UserRole) => {
    if (submittingState) return;
    setError(null);
    setSubmittingState(targetRole === 'admin' ? 'demo-admin' : 'demo-user');
    setTimeout(() => {
      const demo = DEFAULT_USERS[targetRole];
      const user = authService.signIn(demo.email, 'password');
      setSubmittingState(null);
      onSuccess(user, user.role === 'admin' ? 'admin' : 'studio');
    }, 300);
  };

  return (
    <div className="flex-1 min-h-0 w-full bg-[#070b14] text-slate-100 overflow-y-auto overflow-x-hidden relative flex flex-col">
      {/* Subtle Ambient Dot Matrix Background */}
      <div
        className="fixed inset-0 pointer-events-none opacity-40"
        style={{
          backgroundImage: 'radial-gradient(rgba(99, 102, 241, 0.22) 1px, transparent 1px)',
          backgroundSize: '24px 24px',
        }}
      />
      <div className="fixed -top-40 -left-40 w-[480px] h-[480px] rounded-full bg-indigo-600/15 blur-[120px] pointer-events-none" />
      <div className="fixed -bottom-40 -right-40 w-[480px] h-[480px] rounded-full bg-cyan-500/15 blur-[120px] pointer-events-none" />

      {/* Main Content Wrapper */}
      <div className="relative z-10 flex-1 w-full max-w-6xl mx-auto px-4 sm:px-8 py-6 sm:py-10 flex flex-col justify-center">
        <div className="mb-5 flex flex-wrap items-center justify-between gap-2">
          <button
            type="button"
            onClick={onBackToLanding}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-900/90 border border-slate-700/80 text-xs font-semibold text-slate-300 hover:text-white hover:bg-slate-800 transition"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Back to Home</span>
          </button>

          {onCancelToWorkspace && (
            <button
              type="button"
              onClick={onCancelToWorkspace}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-900/90 border border-cyan-500/40 text-xs font-semibold text-cyan-300 hover:text-white hover:bg-slate-800 transition"
            >
              <span>Return to Current Session</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          )}
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-10 items-center">
          {/* Left Column: MindLinks.ai Unified Sign-In Info */}
          <div className="lg:col-span-6 space-y-6">
            <BrandLogo size={48} animated={false} withText={true} />

            <div className="space-y-3">
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-cyan-500/10 border border-cyan-500/30 text-cyan-300 text-xs font-semibold">
                <Shield className="w-3.5 h-3.5 text-cyan-400" />
                <span>Unified Sign In • Automatic Role Routing</span>
              </div>
              <h1 className="text-3xl sm:text-4xl font-black tracking-tight text-white leading-tight">
                One sign-in for{' '}
                <span className="text-transparent bg-clip-text bg-gradient-to-r from-cyan-400 via-indigo-400 to-emerald-400">
                  Educators &amp; Admins
                </span>
                .
              </h1>
              <p className="text-sm text-slate-400 leading-relaxed max-w-xl">
                Use the same login form with your account email. MindLinks.ai verifies your role automatically and directs Users to their Teaching Studio and Administrators to the dedicated Admin Portal.
              </p>
            </div>

            {/* Flow Cards */}
            <div className="hidden sm:grid grid-cols-2 gap-3 text-xs">
              <div className="p-4 rounded-2xl bg-slate-900/80 border border-cyan-500/30 space-y-1.5">
                <div className="font-bold text-cyan-300 flex items-center gap-1.5">
                  <Mic className="w-4 h-4" />
                  <span>User Role → Teaching Studio</span>
                </div>
                <p className="text-[11px] text-slate-400 leading-relaxed">
                  Opens the live voice-to-concept diagram canvas, AI teaching assistant, and personal lecture history.
                </p>
              </div>
              <div className="p-4 rounded-2xl bg-slate-900/80 border border-purple-500/30 space-y-1.5">
                <div className="font-bold text-purple-300 flex items-center gap-1.5">
                  <GitBranch className="w-4 h-4" />
                  <span>Admin Role → Admin Portal</span>
                </div>
                <p className="text-[11px] text-slate-400 leading-relaxed">
                  Opens user &amp; RBAC governance, lecture archive controls, AI settings, and complete system logs.
                </p>
              </div>
            </div>
          </div>

          {/* Right Column: Shared Login / Sign Up Form */}
          <div className="lg:col-span-6">
            <div className="w-full max-w-md mx-auto bg-slate-900/90 backdrop-blur-xl border border-slate-700/80 rounded-3xl shadow-2xl p-6 sm:p-7 space-y-5">
              {/* Top Mode Tabs: Login vs Get Started (Sign Up) */}
              <div className="grid grid-cols-2 gap-1.5 p-1 bg-slate-950 rounded-2xl border border-slate-800">
                <button
                  type="button"
                  onClick={() => handleModeSwitch('login')}
                  className={`py-2.5 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 transition ${
                    !isSignUp
                      ? 'bg-gradient-to-r from-cyan-600 to-indigo-600 text-white shadow-md'
                      : 'text-slate-400 hover:text-slate-200'
                  }`}
                >
                  <LogIn className="w-3.5 h-3.5" />
                  <span>Login</span>
                </button>
                <button
                  type="button"
                  onClick={() => handleModeSwitch('signup')}
                  className={`py-2.5 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 transition ${
                    isSignUp
                      ? 'bg-gradient-to-r from-cyan-600 to-indigo-600 text-white shadow-md'
                      : 'text-slate-400 hover:text-slate-200'
                  }`}
                >
                  <UserPlus className="w-3.5 h-3.5" />
                  <span>Sign Up</span>
                </button>
              </div>

              {/* Heading */}
              <div>
                <h2 className="text-xl font-bold text-white">
                  {isSignUp ? 'Get Started with MindLinks.ai' : 'Sign in to MindLinks.ai'}
                </h2>
                <p className="text-xs text-slate-400 mt-1">
                  {isSignUp
                    ? 'Create your free Educator account to start connecting ideas.'
                    : 'Enter your User or Administrator credentials below.'}
                </p>
              </div>

              {/* Unified Auth Form */}
              <form onSubmit={handleSubmit} className="space-y-3.5">
                {isSignUp && (
                  <>
                    <div className="space-y-1">
                      <label className="text-xs font-semibold text-slate-300">Full Name</label>
                      <div className="relative">
                        <User className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
                        <input
                          type="text"
                          value={name}
                          onChange={(e) => setName(e.target.value)}
                          placeholder="e.g. Prof. Alan Turing"
                          required
                          className="w-full text-xs py-2.5 px-3 pl-9 bg-slate-950 border border-slate-700/80 rounded-xl text-white placeholder:text-slate-500 outline-none focus:border-cyan-500 transition"
                        />
                      </div>
                    </div>

                    <div className="space-y-1">
                      <label className="text-xs font-semibold text-slate-300">
                        Institution / Organization <span className="text-slate-500 font-normal">(Optional)</span>
                      </label>
                      <div className="relative">
                        <Building2 className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
                        <input
                          type="text"
                          value={institution}
                          onChange={(e) => setInstitution(e.target.value)}
                          placeholder="e.g. Department of Computer Science"
                          className="w-full text-xs py-2.5 px-3 pl-9 bg-slate-950 border border-slate-700/80 rounded-xl text-white placeholder:text-slate-500 outline-none focus:border-cyan-500 transition"
                        />
                      </div>
                    </div>
                  </>
                )}

                <div className="space-y-1">
                  <label className="text-xs font-semibold text-slate-300">Email Address</label>
                  <div className="relative">
                    <Mail className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
                    <input
                      type="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="user@mindlinks.ai or admin@mindlinks.ai"
                      required
                      className="w-full text-xs py-2.5 px-3 pl-9 bg-slate-950 border border-slate-700/80 rounded-xl text-white placeholder:text-slate-500 outline-none focus:border-cyan-500 transition font-mono"
                    />
                  </div>
                </div>

                <div className="space-y-1">
                  <label className="text-xs font-semibold text-slate-300">Password</label>
                  <div className="relative">
                    <Lock className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
                    <input
                      type={showPassword ? 'text' : 'password'}
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="Enter your password"
                      required
                      className="w-full text-xs py-2.5 px-9 bg-slate-950 border border-slate-700/80 rounded-xl text-white placeholder:text-slate-500 outline-none focus:border-cyan-500 transition font-mono"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword((s) => !s)}
                      aria-label={showPassword ? 'Hide password' : 'Show password'}
                      className="absolute right-2.5 top-2 text-slate-400 hover:text-white p-0.5 transition"
                    >
                      {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                </div>

                {isSignUp && (
                  <div className="space-y-1">
                    <label className="text-xs font-semibold text-slate-300">Confirm Password</label>
                    <div className="relative">
                      <CheckCircle2 className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
                      <input
                        type={showPassword ? 'text' : 'password'}
                        value={confirmPassword}
                        onChange={(e) => setConfirmPassword(e.target.value)}
                        placeholder="Re-enter your password"
                        required
                        className="w-full text-xs py-2.5 px-3 pl-9 bg-slate-950 border border-slate-700/80 rounded-xl text-white placeholder:text-slate-500 outline-none focus:border-cyan-500 transition font-mono"
                      />
                    </div>
                  </div>
                )}

                {error && (
                  <div className="p-2.5 rounded-xl bg-rose-950/60 border border-rose-500/40 text-rose-200 text-xs flex items-center gap-2">
                    <AlertCircle className="w-4 h-4 text-rose-400 shrink-0" />
                    <span>{error}</span>
                  </div>
                )}

                <button
                  type="submit"
                  disabled={!!submittingState}
                  className="w-full py-2.5 rounded-xl bg-gradient-to-r from-cyan-600 via-indigo-600 to-blue-600 hover:from-cyan-500 hover:to-blue-500 disabled:opacity-75 text-white font-bold text-xs shadow-lg shadow-indigo-600/30 transition flex items-center justify-center gap-2"
                >
                  {submittingState === 'form' ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" />
                      <span>{isSignUp ? 'Creating Account...' : 'Signing In...'}</span>
                    </>
                  ) : (
                    <>
                      {isSignUp ? <UserPlus className="w-4 h-4" /> : <LogIn className="w-4 h-4" />}
                      <span>{isSignUp ? 'Create Account' : 'Sign In'}</span>
                    </>
                  )}
                </button>
              </form>

              {/* Quick Demo Login Options */}
              <div className="pt-3 border-t border-slate-800 space-y-2.5">
                <div className="flex items-center justify-between text-[11px] text-slate-400">
                  <span>Quick Demo Accounts:</span>
                  <button
                    type="button"
                    onClick={() => handleModeSwitch(isSignUp ? 'login' : 'signup')}
                    className="text-cyan-400 hover:underline font-semibold"
                  >
                    {isSignUp ? 'Already registered? Login' : 'Need an account? Get Started'}
                  </button>
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    disabled={!!submittingState}
                    onClick={() => handleQuickDemo('user')}
                    className="py-2 px-3 rounded-xl bg-slate-800/90 hover:bg-slate-700 disabled:opacity-70 text-slate-200 text-[11px] font-semibold border border-slate-700 transition flex flex-col items-center gap-0.5"
                  >
                    <span className="flex items-center gap-1">
                      {submittingState === 'demo-user' ? <Loader2 className="w-3 h-3 animate-spin text-cyan-400" /> : '👩‍🏫'}
                      <span>{submittingState === 'demo-user' ? 'Loading...' : 'Demo User'}</span>
                    </span>
                    <span className="text-[9px] text-slate-400 font-mono">sarah.jenkins@mindlinks.ai</span>
                  </button>
                  <button
                    type="button"
                    disabled={!!submittingState}
                    onClick={() => handleQuickDemo('admin')}
                    className="py-2 px-3 rounded-xl bg-purple-950/50 hover:bg-purple-900/60 disabled:opacity-70 text-purple-200 text-[11px] font-semibold border border-purple-500/40 transition flex flex-col items-center gap-0.5"
                  >
                    <span className="flex items-center gap-1">
                      {submittingState === 'demo-admin' ? <Loader2 className="w-3 h-3 animate-spin text-purple-400" /> : '🛡️'}
                      <span>{submittingState === 'demo-admin' ? 'Loading...' : 'Demo Admin'}</span>
                    </span>
                    <span className="text-[9px] text-purple-300/80 font-mono">admin@mindlinks.ai</span>
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
