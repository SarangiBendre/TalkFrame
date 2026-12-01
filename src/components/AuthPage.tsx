import React, { useState } from 'react';
import { authService, DEFAULT_USERS } from '../services/authService';
import type { UserProfile, UserRole } from '../types';
import { BrandLogo } from './BrandLogo';
import {
  Mail,
  Lock,
  User,
  Building2,
  Shield,
  LogIn,
  UserPlus,
  Eye,
  EyeOff,
  ArrowRight,
  Mic,
  GitBranch,
  History,
  CheckCircle2,
  AlertCircle,
  ArrowLeft,
} from 'lucide-react';

interface AuthPageProps {
  onSuccess: (user: UserProfile, targetView: 'studio' | 'admin') => void;
  onCancelToStudio?: () => void;
  initialMode?: 'login' | 'signup';
  initialRole?: UserRole;
}

export const AuthPage: React.FC<AuthPageProps> = ({
  onSuccess,
  onCancelToStudio,
  initialMode = 'login',
  initialRole = 'user',
}) => {
  const [mode, setMode] = useState<'login' | 'signup'>(initialMode);
  const [role, setRole] = useState<UserRole>(initialRole);
  const [name, setName] = useState<string>('');
  const [institution, setInstitution] = useState<string>('');
  const [email, setEmail] = useState<string>('');
  const [password, setPassword] = useState<string>('');
  const [confirmPassword, setConfirmPassword] = useState<string>('');
  const [showPassword, setShowPassword] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);

  const isSignUp = mode === 'signup';
  const isAdminRole = role === 'admin';

  const handleModeSwitch = (nextMode: 'login' | 'signup') => {
    setMode(nextMode);
    setError(null);
  };

  const handleRoleSwitch = (nextRole: UserRole) => {
    setRole(nextRole);
    setError(null);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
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

      try {
        const user = authService.signUp(name, email, password, role, institution);
        onSuccess(user, user.role === 'admin' ? 'admin' : 'studio');
      } catch (err: any) {
        setError(err?.message || 'Unable to create account.');
      }
      return;
    }

    if (!password) {
      setError('Please enter your password.');
      return;
    }

    try {
      const user = authService.signIn(email, password, role);
      onSuccess(user, user.role === 'admin' ? 'admin' : 'studio');
    } catch (err: any) {
      setError(err?.message || 'Sign in failed.');
    }
  };

  const handleQuickDemo = (targetRole: UserRole) => {
    setError(null);
    const demo = DEFAULT_USERS[targetRole];
    const user = authService.signIn(demo.email, 'password', targetRole);
    onSuccess(user, targetRole === 'admin' ? 'admin' : 'studio');
  };

  return (
    <div className="flex-1 min-h-0 w-full bg-[#070b14] text-slate-100 overflow-y-auto overflow-x-hidden relative flex flex-col">
      {/* Subtle Ambient Dot Matrix & Radial Gradient Background */}
      <div
        className="fixed inset-0 pointer-events-none opacity-45"
        style={{
          backgroundImage: 'radial-gradient(rgba(99, 102, 241, 0.22) 1px, transparent 1px)',
          backgroundSize: '24px 24px',
        }}
      />
      <div className="fixed -top-40 -left-40 w-[480px] h-[480px] rounded-full bg-indigo-600/15 blur-[120px] pointer-events-none" />
      <div className="fixed -bottom-40 -right-40 w-[480px] h-[480px] rounded-full bg-cyan-500/15 blur-[120px] pointer-events-none" />

      {/* Main Content Wrapper */}
      <div className="relative z-10 flex-1 w-full max-w-6xl mx-auto px-4 sm:px-8 py-6 sm:py-10 flex flex-col justify-center">
        {onCancelToStudio && (
          <div className="mb-4">
            <button
              type="button"
              onClick={onCancelToStudio}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-900/90 border border-slate-700/80 text-xs font-semibold text-slate-300 hover:text-white hover:bg-slate-800 transition"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>Back to Workspace</span>
            </button>
          </div>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-10 items-center">
          {/* Left Column: MindLinks.ai Brand Showcase */}
          <div className="lg:col-span-6 space-y-6">
            <div className="flex items-center justify-between">
              <BrandLogo size={48} animated={false} withText={true} />
            </div>

            <div className="space-y-3">
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-cyan-500/10 border border-cyan-500/30 text-cyan-300 text-xs font-semibold">
                <span className="w-2 h-2 rounded-full bg-emerald-400" />
                <span>Real-Time Speech-to-Concept Visual Studio</span>
              </div>
              <h1 className="text-3xl sm:text-4xl font-black tracking-tight text-white leading-tight">
                Turn spoken lectures into{' '}
                <span className="text-transparent bg-clip-text bg-gradient-to-r from-cyan-400 via-indigo-400 to-emerald-400">
                  connected idea maps
                </span>
                .
              </h1>
              <p className="text-sm text-slate-400 leading-relaxed max-w-xl">
                MindLinks.ai listens naturally as you teach, extracts concepts automatically, and lets educators and administrators manage diagrams, lecture archives, and studio policies in one place.
              </p>
            </div>

            {/* Miniature Concept Node Preview Card */}
            <div className="hidden sm:block rounded-2xl bg-slate-900/80 border border-slate-800 p-4 shadow-xl backdrop-blur-md">
              <div className="flex items-center justify-between mb-3">
                <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                  Live Idea Flow Preview
                </span>
                <span className="text-[10px] px-2 py-0.5 rounded bg-indigo-500/20 text-indigo-300 font-semibold border border-indigo-500/30">
                  Connect Ideas
                </span>
              </div>
              <div className="flex items-center justify-between gap-2 text-xs">
                <div className="flex-1 p-3 rounded-xl bg-indigo-950/60 border border-indigo-500/40 text-center">
                  <div className="font-bold text-white">🎙️ Spoken Topic</div>
                  <div className="text-[10px] text-indigo-300 mt-0.5">Voice Input</div>
                </div>
                <ArrowRight className="w-4 h-4 text-cyan-400 shrink-0" />
                <div className="flex-1 p-3 rounded-xl bg-cyan-950/50 border border-cyan-500/40 text-center">
                  <div className="font-bold text-white">🧠 Concept Map</div>
                  <div className="text-[10px] text-cyan-300 mt-0.5">Auto Structured</div>
                </div>
                <ArrowRight className="w-4 h-4 text-emerald-400 shrink-0" />
                <div className="flex-1 p-3 rounded-xl bg-emerald-950/50 border border-emerald-500/40 text-center">
                  <div className="font-bold text-white">🛡️ Admin & History</div>
                  <div className="text-[10px] text-emerald-300 mt-0.5">Saved & Managed</div>
                </div>
              </div>
            </div>

            {/* Feature Pills */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
              <div className="p-3 rounded-xl bg-slate-900/70 border border-slate-800/90 flex items-start gap-2.5">
                <Mic className="w-4 h-4 text-cyan-400 shrink-0 mt-0.5" />
                <div>
                  <div className="font-bold text-slate-200">Voice & Manual</div>
                  <div className="text-[11px] text-slate-400">Speak or type to build graphs</div>
                </div>
              </div>
              <div className="p-3 rounded-xl bg-slate-900/70 border border-slate-800/90 flex items-start gap-2.5">
                <GitBranch className="w-4 h-4 text-indigo-400 shrink-0 mt-0.5" />
                <div>
                  <div className="font-bold text-slate-200">Smart Layouts</div>
                  <div className="text-[11px] text-slate-400">Mindmaps, flows & comparisons</div>
                </div>
              </div>
              <div className="p-3 rounded-xl bg-slate-900/70 border border-slate-800/90 flex items-start gap-2.5">
                <History className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
                <div>
                  <div className="font-bold text-slate-200">Role Portals</div>
                  <div className="text-[11px] text-slate-400">Dedicated Educator & Admin UI</div>
                </div>
              </div>
            </div>
          </div>

          {/* Right Column: Interactive Login / Sign Up Card */}
          <div className="lg:col-span-6">
            <div className="w-full max-w-md mx-auto bg-slate-900/90 backdrop-blur-xl border border-slate-700/80 rounded-3xl shadow-2xl p-6 sm:p-7 space-y-5">
              {/* Top Mode Tabs: Sign In vs Sign Up */}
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
                  <span>Sign In</span>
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
                  {isSignUp
                    ? 'Create your MindLinks.ai account'
                    : isAdminRole
                      ? 'Administrator Portal Login'
                      : 'Welcome back, Educator'}
                </h2>
                <p className="text-xs text-slate-400 mt-1">
                  {isSignUp
                    ? 'Register as an educator or administrator to start mapping lectures.'
                    : isAdminRole
                      ? 'Manage users, lecture sessions, AI engines, and platform diagnostics.'
                      : 'Sign in to access your teaching canvas, assistant, and saved history.'}
                </p>
              </div>

              {/* Role Portal Selector */}
              <div className="space-y-1.5">
                <label className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                  Account Portal
                </label>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => handleRoleSwitch('user')}
                    className={`p-2.5 rounded-xl border text-xs font-bold flex items-center justify-center gap-2 transition ${
                      role === 'user'
                        ? 'bg-blue-600/20 border-cyan-500/70 text-cyan-200 shadow-sm'
                        : 'bg-slate-950/70 border-slate-800 text-slate-400 hover:border-slate-700 hover:text-slate-200'
                    }`}
                  >
                    <User className="w-4 h-4 text-cyan-400" />
                    <span>Educator (User)</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => handleRoleSwitch('admin')}
                    className={`p-2.5 rounded-xl border text-xs font-bold flex items-center justify-center gap-2 transition ${
                      role === 'admin'
                        ? 'bg-purple-600/20 border-purple-500/70 text-purple-200 shadow-sm'
                        : 'bg-slate-950/70 border-slate-800 text-slate-400 hover:border-slate-700 hover:text-slate-200'
                    }`}
                  >
                    <Shield className="w-4 h-4 text-purple-400" />
                    <span>Admin Portal</span>
                  </button>
                </div>
              </div>

              {/* Authentication Form */}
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
                      placeholder={isAdminRole ? 'admin@mindlinks.ai' : 'teacher@institution.edu'}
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
                  className={`w-full py-2.5 rounded-xl text-white font-bold text-xs shadow-lg transition flex items-center justify-center gap-2 ${
                    isAdminRole
                      ? 'bg-gradient-to-r from-purple-600 via-indigo-600 to-blue-600 hover:from-purple-500 hover:to-blue-500 shadow-purple-600/30'
                      : 'bg-gradient-to-r from-cyan-600 via-indigo-600 to-blue-600 hover:from-cyan-500 hover:to-blue-500 shadow-indigo-600/30'
                  }`}
                >
                  {isSignUp ? <UserPlus className="w-4 h-4" /> : <LogIn className="w-4 h-4" />}
                  <span>
                    {isSignUp
                      ? `Create ${isAdminRole ? 'Admin' : 'Educator'} Account`
                      : isAdminRole
                        ? 'Enter Admin Portal'
                        : 'Sign In to Teaching Studio'}
                  </span>
                </button>
              </form>

              {/* Quick Demo Access */}
              <div className="pt-3 border-t border-slate-800 space-y-2.5">
                <div className="flex items-center justify-between text-[11px] text-slate-400">
                  <span>1-Click Instant Demo Access:</span>
                  <button
                    type="button"
                    onClick={() => handleModeSwitch(isSignUp ? 'login' : 'signup')}
                    className="text-cyan-400 hover:underline font-semibold"
                  >
                    {isSignUp ? 'Have an account? Sign In' : 'New user? Create Account'}
                  </button>
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => handleQuickDemo('user')}
                    className="py-2 px-3 rounded-xl bg-slate-800/90 hover:bg-slate-700 text-slate-200 text-[11px] font-semibold border border-slate-700 transition flex items-center justify-center gap-1.5"
                  >
                    <span>👩‍🏫</span>
                    <span>Demo Educator</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => handleQuickDemo('admin')}
                    className="py-2 px-3 rounded-xl bg-purple-950/50 hover:bg-purple-900/60 text-purple-200 text-[11px] font-semibold border border-purple-500/40 transition flex items-center justify-center gap-1.5"
                  >
                    <span>🛡️</span>
                    <span>Demo Admin Portal</span>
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
