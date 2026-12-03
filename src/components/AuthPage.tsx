import React, { useState, useEffect } from 'react';
import { authService } from '../services/authService';
import type { UserProfile } from '../types';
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
  CheckCircle2,
  AlertCircle,
  ArrowLeft,
  Loader2,
  KeyRound,
  ShieldCheck,
  RefreshCw,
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
  const [mode, setMode] = useState<'login' | 'signup' | 'forgot'>(initialMode);
  const [name, setName] = useState<string>('');
  const [institution, setInstitution] = useState<string>('');
  const [email, setEmail] = useState<string>('');
  const [password, setPassword] = useState<string>('');
  const [confirmPassword, setConfirmPassword] = useState<string>('');
  const [showPassword, setShowPassword] = useState<boolean>(false);
  const [submittingState, setSubmittingState] = useState<'form' | 'demo' | null>(null);
  const [error, setError] = useState<string | null>(null);

  // Forgot-password Email OTP state
  const [forgotStep, setForgotStep] = useState<'email' | 'otp' | 'new-password'>('email');
  const [otpCode, setOtpCode] = useState<string>('');
  const [resetToken, setResetToken] = useState<string>('');
  const [newPassword, setNewPassword] = useState<string>('');
  const [confirmNewPassword, setConfirmNewPassword] = useState<string>('');
  const [otpNotice, setOtpNotice] = useState<string | null>(null);
  const [devOtpHint, setDevOtpHint] = useState<string | null>(null);
  const [resendCooldown, setResendCooldown] = useState<number>(0);

  useEffect(() => {
    setMode(initialMode);
    setError(null);
    setOtpNotice(null);
    setDevOtpHint(null);
  }, [initialMode]);

  useEffect(() => {
    if (resendCooldown <= 0) return;
    const timer = setTimeout(() => setResendCooldown((c) => Math.max(0, c - 1)), 1000);
    return () => clearTimeout(timer);
  }, [resendCooldown]);

  const isSignUp = mode === 'signup';
  const isForgot = mode === 'forgot';

  const handleModeSwitch = (nextMode: 'login' | 'signup' | 'forgot') => {
    if (submittingState) return;
    setMode(nextMode);
    setError(null);
    setOtpNotice(null);
    setDevOtpHint(null);
    if (nextMode === 'forgot') {
      setForgotStep('email');
      setOtpCode('');
      setResetToken('');
      setNewPassword('');
      setConfirmNewPassword('');
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (submittingState) return;
    setError(null);
    setOtpNotice(null);

    if (isForgot) {
      if (forgotStep === 'email') {
        if (!email.trim()) {
          setError('Please enter your registered email address.');
          return;
        }
        setSubmittingState('form');
        try {
          const res = await authService.requestForgotPasswordOtp(email);
          setOtpNotice(res.message);
          setDevOtpHint(
            res.devOtpPreview
              ? `Dev Mailer Code: ${res.devOtpPreview}${res.previewUrl ? ` • Preview: ${res.previewUrl}` : ''}`
              : res.previewUrl
                ? `Ethereal Email Preview: ${res.previewUrl}`
                : null
          );
          setForgotStep('otp');
          setResendCooldown(30);
        } catch (err: any) {
          setError(err?.message || 'Could not dispatch OTP email.');
        } finally {
          setSubmittingState(null);
        }
        return;
      }

      if (forgotStep === 'otp') {
        if (!/^\d{6}$/.test(otpCode.trim())) {
          setError('Please enter the 6-digit numeric OTP from your email.');
          return;
        }
        setSubmittingState('form');
        try {
          const verified = await authService.verifyEmailOtp(email, otpCode.trim(), 'forgot-password');
          setResetToken(verified.resetToken);
          setOtpNotice('OTP verified! Enter a new password below.');
          setDevOtpHint(null);
          setForgotStep('new-password');
        } catch (err: any) {
          setError(err?.message || 'Invalid or expired OTP code.');
        } finally {
          setSubmittingState(null);
        }
        return;
      }

      if (newPassword.length < 6) {
        setError('New password must be at least 6 characters long.');
        return;
      }
      if (newPassword !== confirmNewPassword) {
        setError('New passwords do not match.');
        return;
      }
      setSubmittingState('form');
      try {
        const user = await authService.resetPasswordWithOtp({
          resetToken,
          newPassword,
        });
        onSuccess(user, user.role === 'admin' ? 'admin' : 'studio');
      } catch (err: any) {
        setError(err?.message || 'Unable to reset password.');
      } finally {
        setSubmittingState(null);
      }
      return;
    }

    if (!email.trim()) {
      setError('Please enter your email address.');
      return;
    }

    if (isSignUp) {
      if (!name.trim()) {
        setError('Please enter your full name.');
        return;
      }
      if (password.length < 6) {
        setError('Password must be at least 6 characters long.');
        return;
      }
      if (password !== confirmPassword) {
        setError('Passwords do not match.');
        return;
      }

      setSubmittingState('form');
      try {
        const user = await authService.signUpWithJwt(name, email, password, institution);
        onSuccess(user, 'studio');
      } catch (err: any) {
        setError(err?.message || 'Unable to create account.');
      } finally {
        setSubmittingState(null);
      }
      return;
    }

    if (!password) {
      setError('Please enter your password.');
      return;
    }

    setSubmittingState('form');
    try {
      const user = await authService.signInWithJwt(email, password);
      onSuccess(user, user.role === 'admin' ? 'admin' : 'studio');
    } catch (err: any) {
      setError(err?.message || 'Sign in failed.');
    } finally {
      setSubmittingState(null);
    }
  };

  const handleResendForgotOtp = async () => {
    if (resendCooldown > 0 || submittingState) return;
    setError(null);
    setSubmittingState('form');
    try {
      const res = await authService.requestForgotPasswordOtp(email);
      setOtpNotice('Sent a fresh 6-digit OTP to your email.');
      setDevOtpHint(res.devOtpPreview ? `Dev Mailer Code: ${res.devOtpPreview}` : null);
      setResendCooldown(30);
    } catch (err: any) {
      setError(err?.message || 'Could not resend OTP.');
    } finally {
      setSubmittingState(null);
    }
  };

  const handleDemoLogin = async () => {
    if (submittingState) return;
    setError(null);
    setSubmittingState('demo');
    try {
      const user = await authService.demoSignInWithJwt();
      onSuccess(user, 'studio');
    } catch (err: any) {
      setError(err?.message || 'Demo workspace sign-in failed.');
    } finally {
      setSubmittingState(null);
    }
  };

  return (
    <div className="flex-1 min-h-0 w-full bg-[#060913] text-slate-100 overflow-y-auto overflow-x-hidden relative flex flex-col">
      {/* Subtle 3D Perspective Grid Backdrop (No cheap neon blobs) */}
      <div className="fixed inset-x-0 bottom-0 h-[50vh] pointer-events-none overflow-hidden opacity-45">
        <div className="w-[140%] -ml-[20%] h-full landing-3d-floor" />
      </div>

      {/* Main Content Wrapper */}
      <div className="relative z-10 flex-1 w-full max-w-6xl mx-auto px-4 sm:px-8 py-6 sm:py-10 flex flex-col justify-center">
        <div className="mb-6 flex flex-wrap items-center justify-between gap-2">
          <button
            type="button"
            onClick={onBackToLanding}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-900 border border-slate-700/80 text-xs font-semibold text-slate-300 hover:text-white hover:bg-slate-800 transition"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Back to Home</span>
          </button>

          {onCancelToWorkspace && (
            <button
              type="button"
              onClick={onCancelToWorkspace}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-900 border border-slate-700 text-xs font-semibold text-cyan-300 hover:text-white hover:bg-slate-800 transition"
            >
              <span>Return to Workspace</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          )}
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-center">
          {/* Left Column: Clean Brand & Product Value */}
          <div className="lg:col-span-6 space-y-6">
            <BrandLogo size={54} animated={false} withText={true} />

            <div className="space-y-3">
              <h1 className="font-display text-3xl sm:text-4xl font-bold tracking-[-0.025em] text-white leading-tight">
                Your ideas,{' '}
                <span className="text-transparent bg-clip-text bg-gradient-to-r from-cyan-300 via-indigo-300 to-emerald-300">
                  connected visually
                </span>
                .
              </h1>
              <p className="text-sm text-slate-400 leading-relaxed max-w-md">
                Sign in or create your MindLinks.ai account to capture live lectures, organize structured concept diagrams, and revisit your saved sessions anytime.
              </p>
            </div>

            <div className="hidden sm:grid grid-cols-2 gap-3 text-xs">
              <div className="p-4 rounded-2xl bg-slate-900/85 border border-slate-800 space-y-1.5">
                <div className="font-bold text-white flex items-center gap-2">
                  <Mic className="w-4 h-4 text-cyan-400" />
                  <span>Voice &amp; Text Capture</span>
                </div>
                <p className="text-[11px] text-slate-400 leading-relaxed">
                  Speak naturally or write notes to create visual concept nodes instantly.
                </p>
              </div>
              <div className="p-4 rounded-2xl bg-slate-900/85 border border-slate-800 space-y-1.5">
                <div className="font-bold text-white flex items-center gap-2">
                  <GitBranch className="w-4 h-4 text-indigo-400" />
                  <span>Interactive Canvas</span>
                </div>
                <p className="text-[11px] text-slate-400 leading-relaxed">
                  Drag nodes freely, switch layouts, and export clean diagrams in one click.
                </p>
              </div>
            </div>
          </div>

          {/* Right Column: Unified Login / Sign Up Form */}
          <div className="lg:col-span-6">
            <div className="w-full max-w-md mx-auto bg-slate-900/95 border border-slate-800 rounded-3xl shadow-2xl shadow-black/60 p-6 sm:p-7 space-y-5">
              {/* Top Mode Tabs: Login vs Sign Up */}
              <div className="grid grid-cols-2 gap-1.5 p-1 bg-slate-950 rounded-2xl border border-slate-800">
                <button
                  type="button"
                  onClick={() => handleModeSwitch('login')}
                  className={`py-2.5 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 transition ${
                    !isSignUp
                      ? 'bg-gradient-to-r from-cyan-600 to-indigo-600 text-white'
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
                      ? 'bg-gradient-to-r from-cyan-600 to-indigo-600 text-white'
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
                  {isForgot
                    ? 'Reset your password'
                    : isSignUp
                      ? 'Create your account'
                      : 'Sign in to MindLinks.ai'}
                </h2>
                <p className="text-xs text-slate-400 mt-1">
                  {isForgot
                    ? forgotStep === 'email'
                      ? 'Enter your email to receive a 6-digit verification OTP.'
                      : forgotStep === 'otp'
                        ? `Enter the 6-digit OTP sent to ${email}.`
                        : 'Set a strong new password (minimum 6 characters).'
                    : isSignUp
                      ? 'Enter your details below to get started.'
                      : 'Enter your email and password to continue.'}
                </p>
              </div>

              {/* Unified Auth & OTP Reset Form */}
              <form onSubmit={handleSubmit} className="space-y-3.5">
                {isForgot ? (
                  <>
                    {forgotStep === 'email' && (
                      <div className="space-y-1">
                        <label className="text-xs font-semibold text-slate-300">Registered Email</label>
                        <div className="relative">
                          <Mail className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
                          <input
                            type="email"
                            value={email}
                            onChange={(e) => setEmail(e.target.value)}
                            placeholder="name@domain.com"
                            required
                            className="w-full text-xs py-2.5 px-3 pl-9 bg-slate-950 border border-slate-700/80 rounded-xl text-white placeholder:text-slate-500 outline-none focus:border-cyan-500 transition font-mono"
                          />
                        </div>
                      </div>
                    )}

                    {forgotStep === 'otp' && (
                      <div className="space-y-2">
                        <div className="flex items-center justify-between">
                          <label className="text-xs font-semibold text-slate-300">6-Digit Email OTP</label>
                          <button
                            type="button"
                            disabled={resendCooldown > 0 || !!submittingState}
                            onClick={handleResendForgotOtp}
                            className="text-[11px] font-semibold text-cyan-400 hover:underline disabled:text-slate-500 flex items-center gap-1"
                          >
                            <RefreshCw className="w-3 h-3" />
                            <span>{resendCooldown > 0 ? `Resend in ${resendCooldown}s` : 'Resend OTP'}</span>
                          </button>
                        </div>
                        <div className="relative">
                          <KeyRound className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
                          <input
                            type="text"
                            inputMode="numeric"
                            maxLength={6}
                            value={otpCode}
                            onChange={(e) => setOtpCode(e.target.value.replace(/\D/g, '').slice(0, 6))}
                            placeholder="123456"
                            required
                            className="w-full text-sm py-2.5 px-3 pl-9 bg-slate-950 border border-slate-700/80 rounded-xl text-cyan-300 tracking-[0.35em] font-bold placeholder:text-slate-600 placeholder:tracking-normal outline-none focus:border-cyan-500 transition font-mono"
                          />
                        </div>
                      </div>
                    )}

                    {forgotStep === 'new-password' && (
                      <>
                        <div className="space-y-1">
                          <label className="text-xs font-semibold text-slate-300">New Password</label>
                          <div className="relative">
                            <Lock className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
                            <input
                              type={showPassword ? 'text' : 'password'}
                              value={newPassword}
                              onChange={(e) => setNewPassword(e.target.value)}
                              placeholder="Minimum 6 characters"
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
                        <div className="space-y-1">
                          <label className="text-xs font-semibold text-slate-300">Confirm New Password</label>
                          <div className="relative">
                            <ShieldCheck className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
                            <input
                              type={showPassword ? 'text' : 'password'}
                              value={confirmNewPassword}
                              onChange={(e) => setConfirmNewPassword(e.target.value)}
                              placeholder="Re-enter new password"
                              required
                              className="w-full text-xs py-2.5 px-3 pl-9 bg-slate-950 border border-slate-700/80 rounded-xl text-white placeholder:text-slate-500 outline-none focus:border-cyan-500 transition font-mono"
                            />
                          </div>
                        </div>
                      </>
                    )}

                    {otpNotice && (
                      <div className="p-2.5 rounded-xl bg-emerald-950/50 border border-emerald-500/40 text-emerald-200 text-xs flex items-start gap-2">
                        <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
                        <span>{otpNotice}</span>
                      </div>
                    )}

                    {devOtpHint && (
                      <div className="p-2.5 rounded-xl bg-cyan-950/50 border border-cyan-500/40 text-cyan-200 text-[11px] font-mono break-all">
                        {devOtpHint}
                      </div>
                    )}
                  </>
                ) : (
                  <>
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
                              placeholder="Full name"
                              required
                              className="w-full text-xs py-2.5 px-3 pl-9 bg-slate-950 border border-slate-700/80 rounded-xl text-white placeholder:text-slate-500 outline-none focus:border-cyan-500 transition"
                            />
                          </div>
                        </div>

                        <div className="space-y-1">
                          <label className="text-xs font-semibold text-slate-300">
                            Organization <span className="text-slate-500 font-normal">(Optional)</span>
                          </label>
                          <div className="relative">
                            <Building2 className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
                            <input
                              type="text"
                              value={institution}
                              onChange={(e) => setInstitution(e.target.value)}
                              placeholder="School or organization"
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
                          placeholder="name@domain.com"
                          required
                          className="w-full text-xs py-2.5 px-3 pl-9 bg-slate-950 border border-slate-700/80 rounded-xl text-white placeholder:text-slate-500 outline-none focus:border-cyan-500 transition font-mono"
                        />
                      </div>
                    </div>

                    <div className="space-y-1">
                      <div className="flex items-center justify-between">
                        <label className="text-xs font-semibold text-slate-300">Password</label>
                        {!isSignUp && (
                          <button
                            type="button"
                            onClick={() => handleModeSwitch('forgot')}
                            className="text-[11px] font-semibold text-cyan-400 hover:underline"
                          >
                            Forgot password?
                          </button>
                        )}
                      </div>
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
                  </>
                )}

                {error && (
                  <div
                    role="alert"
                    className="p-2.5 rounded-xl bg-rose-950/60 border border-rose-500/40 text-rose-200 text-xs flex items-center gap-2"
                  >
                    <AlertCircle className="w-4 h-4 text-rose-400 shrink-0" />
                    <span>{error}</span>
                  </div>
                )}

                <button
                  type="submit"
                  disabled={!!submittingState}
                  className="w-full py-2.5 rounded-xl bg-gradient-to-r from-cyan-600 to-indigo-600 hover:from-cyan-500 hover:to-indigo-500 disabled:opacity-75 text-white font-bold text-xs shadow-md shadow-black/40 transition flex items-center justify-center gap-2"
                >
                  {submittingState === 'form' ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" />
                      <span>Please wait...</span>
                    </>
                  ) : isForgot ? (
                    <>
                      <KeyRound className="w-4 h-4" />
                      <span>
                        {forgotStep === 'email'
                          ? 'Send Verification OTP'
                          : forgotStep === 'otp'
                            ? 'Verify Email OTP'
                            : 'Reset Password & Sign In'}
                      </span>
                    </>
                  ) : (
                    <>
                      {isSignUp ? <UserPlus className="w-4 h-4" /> : <LogIn className="w-4 h-4" />}
                      <span>{isSignUp ? 'Create Account' : 'Sign In'}</span>
                    </>
                  )}
                </button>

                {isForgot && (
                  <button
                    type="button"
                    onClick={() => handleModeSwitch('login')}
                    className="w-full py-2 rounded-xl text-xs font-semibold text-slate-400 hover:text-white transition"
                  >
                    Back to Sign In
                  </button>
                )}
              </form>

              {/* Standard User Demo Preview Only (No admin or private account details exposed) */}
              <div className="pt-3 border-t border-slate-800 space-y-2.5">
                <div className="flex items-center justify-between text-[11px] text-slate-400">
                  <span>Quick Preview:</span>
                  <button
                    type="button"
                    onClick={() => handleModeSwitch(isSignUp ? 'login' : 'signup')}
                    className="text-cyan-400 hover:underline font-semibold"
                  >
                    {isSignUp ? 'Already have an account? Login' : 'Need an account? Sign Up'}
                  </button>
                </div>
                <button
                  type="button"
                  disabled={!!submittingState}
                  onClick={handleDemoLogin}
                  className="w-full py-2.5 px-3 rounded-xl bg-slate-800/90 hover:bg-slate-700 disabled:opacity-70 text-slate-200 text-xs font-semibold border border-slate-700 transition flex items-center justify-center gap-1.5"
                >
                  {submittingState === 'demo' ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin text-cyan-400" />
                  ) : (
                    <User className="w-3.5 h-3.5 text-cyan-400" />
                  )}
                  <span>{submittingState === 'demo' ? 'Opening Workspace...' : 'Continue with Demo Workspace'}</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
