import React, { useState } from 'react';
import { geminiService } from '../services/geminiService';
import { authService } from '../services/authService';
import { logger } from '../services/logger';
import type { EngineMode, LayoutMode, UserRole } from '../types';
import {
  X,
  Key,
  KeyRound,
  Cpu,
  Sparkles,
  Sliders,
  Palette,
  Volume2,
  RotateCcw,
  Eraser,
  Check,
  Globe,
  Gauge,
  Layers,
  Shield,
  ShieldCheck,
  Activity,
  User,
  Database,
  Terminal,
  Lock,
  AlertCircle,
  Loader2,
} from 'lucide-react';

interface SettingsModalProps {
  isOpen: boolean;
  onClose: () => void;
  userRole: UserRole;
  onSwitchRole: (role: UserRole) => void;
  engineMode: EngineMode;
  onChangeEngineMode: (mode: EngineMode) => void;
  layoutMode: LayoutMode;
  onChangeLayoutMode: (mode: LayoutMode) => void;
  gridStyle: 'dots' | 'grid' | 'none';
  onChangeGridStyle: (style: 'dots' | 'grid' | 'none') => void;
  onClearCanvas: () => void;
}

export const SettingsModal: React.FC<SettingsModalProps> = ({
  isOpen,
  onClose,
  userRole,
  onSwitchRole,
  engineMode,
  onChangeEngineMode,
  layoutMode,
  onChangeLayoutMode,
  gridStyle,
  onChangeGridStyle,
  onClearCanvas,
}) => {
  const isAdmin = userRole === 'admin';
  const [activeTab, setActiveTab] = useState<'user-voice' | 'user-canvas' | 'user-security' | 'admin-system' | 'admin-ai'>('user-voice');
  const [apiKey, setApiKey] = useState<string>(geminiService.getApiKey());
  const [showKey, setShowKey] = useState<boolean>(false);
  const [savedSuccess, setSavedSuccess] = useState<boolean>(false);
  const [logsExported, setLogsExported] = useState<boolean>(false);

  // Security / Update Password via Email OTP state
  const [secStep, setSecStep] = useState<'verify-current' | 'enter-otp'>('verify-current');
  const [currentPassword, setCurrentPassword] = useState<string>('');
  const [secOtp, setSecOtp] = useState<string>('');
  const [secNewPassword, setSecNewPassword] = useState<string>('');
  const [secConfirmPassword, setSecConfirmPassword] = useState<string>('');
  const [secLoading, setSecLoading] = useState<boolean>(false);
  const [secError, setSecError] = useState<string | null>(null);
  const [secSuccess, setSecSuccess] = useState<string | null>(null);
  const [secDevOtpHint, setSecDevOtpHint] = useState<string | null>(null);

  // Fallback to user tab if role is switched to non-admin while viewing admin tabs
  React.useEffect(() => {
    if (!isAdmin && (activeTab === 'admin-system' || activeTab === 'admin-ai')) {
      setActiveTab('user-voice');
    }
  }, [isAdmin, activeTab]);

  // User preferences (persisted in localStorage)
  const [speechLang, setSpeechLang] = useState<string>(() => {
    return localStorage.getItem('talkframe_speech_lang') || 'en-US';
  });
  const [pauseDebounceMs, setPauseDebounceMs] = useState<number>(() => {
    return parseInt(localStorage.getItem('talkframe_debounce_ms') || '650', 10);
  });
  const [animationMode, setAnimationMode] = useState<string>(() => {
    return localStorage.getItem('talkframe_anim_mode') || 'gentle';
  });

  if (!isOpen) return null;

  const handleSave = () => {
    if (isAdmin) {
      geminiService.setApiKey(apiKey);
      if (apiKey.trim()) {
        onChangeEngineMode('gemini');
      }
    }
    localStorage.setItem('talkframe_speech_lang', speechLang);
    localStorage.setItem('talkframe_debounce_ms', pauseDebounceMs.toString());
    localStorage.setItem('talkframe_anim_mode', animationMode);

    setSavedSuccess(true);
    setTimeout(() => {
      setSavedSuccess(false);
      onClose();
    }, 600);
  };

  const handleExportLogs = () => {
    const data = logger.exportLogs();
    const blob = new Blob([data], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `mindlinks-diagnostics-${Date.now()}.json`;
    a.click();
    URL.revokeObjectURL(url);
    setLogsExported(true);
    setTimeout(() => setLogsExported(false), 2000);
  };

  const handleResetDefaults = () => {
    setSpeechLang('en-US');
    setPauseDebounceMs(650);
    setAnimationMode('gentle');
    onChangeLayoutMode('auto');
    onChangeGridStyle('dots');
    localStorage.removeItem('talkframe_speech_lang');
    localStorage.removeItem('talkframe_debounce_ms');
    localStorage.removeItem('talkframe_anim_mode');
    setSavedSuccess(true);
    setTimeout(() => setSavedSuccess(false), 1200);
  };

  return (
    <div
      className="fixed inset-0 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-4 z-50 animate-fadeIn select-none"
      onClick={onClose}
    >
      <div
        className="w-full max-w-xl max-h-[88vh] bg-slate-900 border border-slate-700/80 rounded-2xl shadow-2xl flex flex-col text-slate-100 animate-pop-in overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="p-5 border-b border-slate-800 bg-slate-950 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-xl bg-cyan-500/15 text-cyan-400">
              <Sliders className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="font-bold text-white text-base">MindLinks.ai Settings</h3>
                {isAdmin && (
                  <span className="px-2 py-0.5 rounded text-[10px] font-black uppercase tracking-wider bg-purple-500/20 text-purple-300 border border-purple-500/30">
                    Admin Console
                  </span>
                )}
              </div>
              <p className="text-xs text-slate-400">
                {isAdmin
                  ? 'Manage platform telemetry, global AI engines, and system diagnostics'
                  : 'Customize your speech capture, canvas visuals, and workspace'}
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Role-Separated Navigation Tabs */}
        <div className="p-2 bg-slate-950 border-b border-slate-800">
          <div className="flex items-center gap-1.5">
            {/* User Tabs */}
            <button
              onClick={() => setActiveTab('user-voice')}
              className={`py-1.5 px-3 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition ${
                activeTab === 'user-voice'
                  ? 'bg-gradient-to-r from-blue-600 to-indigo-600 text-white shadow'
                  : 'text-slate-400 hover:text-slate-200 hover:bg-slate-900'
              }`}
            >
              <Volume2 className="w-3.5 h-3.5" />
              <span>Voice & Mic</span>
            </button>
            <button
              onClick={() => setActiveTab('user-canvas')}
              className={`py-1.5 px-3 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition ${
                activeTab === 'user-canvas'
                  ? 'bg-gradient-to-r from-blue-600 to-indigo-600 text-white shadow'
                  : 'text-slate-400 hover:text-slate-200 hover:bg-slate-900'
              }`}
            >
              <Palette className="w-3.5 h-3.5" />
              <span>Canvas Styling</span>
            </button>
            <button
              onClick={() => setActiveTab('user-security')}
              className={`py-1.5 px-3 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition ${
                activeTab === 'user-security'
                  ? 'bg-gradient-to-r from-blue-600 to-indigo-600 text-white shadow'
                  : 'text-slate-400 hover:text-slate-200 hover:bg-slate-900'
              }`}
            >
              <KeyRound className="w-3.5 h-3.5" />
              <span>Security</span>
            </button>

            {/* Admin Tabs (Strictly invisible to standard users) */}
            {isAdmin && (
              <>
                <button
                  onClick={() => setActiveTab('admin-ai')}
                  className={`py-1.5 px-3 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition ${
                    activeTab === 'admin-ai'
                      ? 'bg-gradient-to-r from-purple-600 to-indigo-600 text-white shadow'
                      : 'text-purple-300 hover:text-white hover:bg-purple-950/40'
                  }`}
                >
                  <Sparkles className="w-3.5 h-3.5 text-purple-400" />
                  <span>AI & API Keys</span>
                </button>
                <button
                  onClick={() => setActiveTab('admin-system')}
                  className={`py-1.5 px-3 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition ${
                    activeTab === 'admin-system'
                      ? 'bg-gradient-to-r from-purple-600 to-indigo-600 text-white shadow'
                      : 'text-purple-300 hover:text-white hover:bg-purple-950/40'
                  }`}
                >
                  <Shield className="w-3.5 h-3.5 text-purple-400" />
                  <span>Telemetry & Logs</span>
                </button>
              </>
            )}
          </div>
        </div>

        {/* Tab Content Area (Scrollable Vertically, No Horizontal Overflow) */}
        <div className="flex-1 overflow-y-auto p-5 space-y-4">
          {/* USER TAB 1: VOICE & MICROPHONE */}
          {activeTab === 'user-voice' && (
            <div className="space-y-4 text-xs">
              <div className="p-3 bg-slate-950/60 border border-slate-800 rounded-xl space-y-1">
                <span className="font-bold text-white flex items-center gap-1.5">
                  <User className="w-3.5 h-3.5 text-cyan-400" /> Educator Personal Settings
                </span>
                <p className="text-[11px] text-slate-400">
                  Configure speech debouncing and recognition dialect for your microphone.
                </p>
              </div>

              <div className="space-y-1.5">
                <label className="font-semibold text-slate-300 flex items-center gap-1.5">
                  <Globe className="w-3.5 h-3.5 text-cyan-400" />
                  <span>Speech Recognition Dialect / Language</span>
                </label>
                <select
                  value={speechLang}
                  onChange={(e) => setSpeechLang(e.target.value)}
                  className="w-full py-2 px-3 bg-slate-950 border border-slate-700/80 rounded-xl text-white outline-none focus:border-cyan-500"
                >
                  <option value="en-US">English (United States)</option>
                  <option value="en-GB">English (United Kingdom)</option>
                  <option value="en-IN">English (India)</option>
                  <option value="en-AU">English (Australia)</option>
                  <option value="es-ES">Spanish (Spain / Latino)</option>
                  <option value="fr-FR">French (France)</option>
                  <option value="de-DE">German (Germany)</option>
                  <option value="ja-JP">Japanese (Japan)</option>
                  <option value="zh-CN">Mandarin Chinese</option>
                </select>
              </div>

              <div className="space-y-1.5">
                <div className="flex items-center justify-between">
                  <label className="font-semibold text-slate-300 flex items-center gap-1.5">
                    <Gauge className="w-3.5 h-3.5 text-indigo-400" />
                    <span>Pause Segmentation Boundary</span>
                  </label>
                  <span className="font-mono text-cyan-400 font-bold">{pauseDebounceMs}ms</span>
                </div>
                <input
                  type="range"
                  min={350}
                  max={1200}
                  step={50}
                  value={pauseDebounceMs}
                  onChange={(e) => setPauseDebounceMs(parseInt(e.target.value, 10))}
                  className="w-full accent-cyan-400 cursor-pointer"
                />
                <p className="text-[11px] text-slate-400 leading-tight">
                  Longer debounce gives more time to finish sentences before diagrams update. Shorter debounce provides faster node generation.
                </p>
              </div>
            </div>
          )}

          {/* USER TAB 2: CANVAS STYLING */}
          {activeTab === 'user-canvas' && (
            <div className="space-y-4 text-xs">
              <div className="space-y-1.5">
                <label className="font-semibold text-slate-300 flex items-center gap-1.5">
                  <Layers className="w-3.5 h-3.5 text-cyan-400" />
                  <span>Default Diagram Layout</span>
                </label>
                <div className="grid grid-cols-2 gap-2">
                  {[
                    { id: 'auto', label: 'Auto Intelligent' },
                    { id: 'tree', label: 'Mindmap / Tree' },
                    { id: 'flowchart', label: 'Pipeline / Flowchart' },
                    { id: 'comparison', label: 'Comparison Matrix' },
                  ].map((m) => (
                    <button
                      key={m.id}
                      onClick={() => onChangeLayoutMode(m.id as LayoutMode)}
                      className={`p-2.5 rounded-xl border text-left transition ${
                        layoutMode === m.id
                          ? 'border-cyan-400 bg-cyan-500/15 text-white font-bold'
                          : 'border-slate-800 bg-slate-950/60 text-slate-300 hover:border-slate-700'
                      }`}
                    >
                      {m.label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="space-y-1.5">
                <label className="font-semibold text-slate-300">Canvas Grid Texture</label>
                <div className="grid grid-cols-3 gap-2">
                  {[
                    { id: 'dots', label: 'Dot Matrix' },
                    { id: 'grid', label: 'Grid Lines' },
                    { id: 'none', label: 'Clean Studio' },
                  ].map((g) => (
                    <button
                      key={g.id}
                      onClick={() => onChangeGridStyle(g.id as any)}
                      className={`py-2 px-2.5 rounded-xl border text-center transition ${
                        gridStyle === g.id
                          ? 'border-cyan-400 bg-cyan-500/15 text-cyan-300 font-bold'
                          : 'border-slate-800 bg-slate-950/60 text-slate-400 hover:text-slate-200'
                      }`}
                    >
                      {g.label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="space-y-1.5">
                <label className="font-semibold text-slate-300">Animation Style</label>
                <select
                  value={animationMode}
                  onChange={(e) => setAnimationMode(e.target.value)}
                  className="w-full py-2 px-3 bg-slate-950 border border-slate-700/80 rounded-xl text-white outline-none focus:border-cyan-500"
                >
                  <option value="gentle">Decent & Smooth (Gentle GIF-like loops)</option>
                  <option value="snappy">Snappy & Instant</option>
                  <option value="reduced">Reduced Motion (Clean & Static)</option>
                </select>
              </div>

              <div className="pt-2 border-t border-slate-800 flex items-center justify-between">
                <div>
                  <span className="font-bold text-white block">Erase Canvas Page</span>
                  <span className="text-[11px] text-slate-400">Clear all active nodes for the next slide</span>
                </div>
                <button
                  onClick={() => {
                    onClearCanvas();
                    onClose();
                  }}
                  className="px-3 py-1.5 rounded-xl bg-rose-950/40 border border-rose-500/30 text-rose-300 hover:bg-rose-900/50 text-xs font-bold transition flex items-center gap-1.5"
                >
                  <Eraser className="w-3.5 h-3.5" />
                  <span>Erase Page</span>
                </button>
              </div>
            </div>
          )}

          {/* USER TAB 3: PASSWORD & JWT SECURITY (EMAIL OTP) */}
          {activeTab === 'user-security' && (
            <div className="space-y-4 text-xs">
              <div className="p-3.5 bg-slate-950/70 border border-slate-800 rounded-xl flex items-center justify-between gap-3">
                <div className="space-y-0.5">
                  <div className="font-bold text-white flex items-center gap-1.5">
                    <ShieldCheck className="w-4 h-4 text-emerald-400" />
                    <span>JWT Session Protection</span>
                  </div>
                  <div className="text-[11px] text-slate-400 font-mono">
                    {authService.getCurrentUser()?.email || 'Authenticated account'}
                  </div>
                </div>
                <span className="px-2 py-1 rounded-lg bg-emerald-500/15 border border-emerald-500/30 text-emerald-300 font-mono text-[10px] font-bold">
                  {authService.getAccessToken() ? 'Bearer JWT Active' : 'Local Session'}
                </span>
              </div>

              {secStep === 'verify-current' ? (
                <div className="p-4 bg-slate-950/60 border border-slate-800 rounded-xl space-y-3">
                  <div className="space-y-0.5">
                    <h4 className="font-bold text-white">Update Password via Email OTP</h4>
                    <p className="text-[11px] text-slate-400">
                      Verify your current password first to receive a 6-digit security OTP by email.
                    </p>
                  </div>

                  <div className="space-y-1">
                    <label className="font-semibold text-slate-300">Current Password</label>
                    <div className="relative">
                      <Lock className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
                      <input
                        type="password"
                        value={currentPassword}
                        onChange={(e) => setCurrentPassword(e.target.value)}
                        placeholder="Enter current password"
                        className="w-full py-2 px-3 pl-9 bg-slate-900 border border-slate-700 rounded-xl text-white placeholder:text-slate-500 outline-none focus:border-cyan-500 font-mono"
                      />
                    </div>
                  </div>

                  <button
                    type="button"
                    disabled={secLoading}
                    onClick={async () => {
                      setSecError(null);
                      setSecSuccess(null);
                      setSecDevOtpHint(null);
                      if (!currentPassword) {
                        setSecError('Please enter your current password.');
                        return;
                      }
                      setSecLoading(true);
                      try {
                        const res = await authService.requestUpdatePasswordOtp(currentPassword);
                        setSecSuccess(res.message);
                        setSecDevOtpHint(
                          res.devOtpPreview
                            ? `Dev Mailer Code: ${res.devOtpPreview}${res.previewUrl ? ` • Preview: ${res.previewUrl}` : ''}`
                            : null
                        );
                        setSecStep('enter-otp');
                      } catch (err: any) {
                        setSecError(err?.message || 'Failed to send verification OTP.');
                      } finally {
                        setSecLoading(false);
                      }
                    }}
                    className="px-4 py-2 rounded-xl bg-gradient-to-r from-cyan-600 to-indigo-600 hover:from-cyan-500 hover:to-indigo-500 disabled:opacity-60 text-white font-bold flex items-center gap-1.5 transition"
                  >
                    {secLoading ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <KeyRound className="w-3.5 h-3.5" />}
                    <span>Send Verification OTP to Email</span>
                  </button>
                </div>
              ) : (
                <div className="p-4 bg-slate-950/60 border border-slate-800 rounded-xl space-y-3">
                  <div className="flex items-center justify-between">
                    <h4 className="font-bold text-white">Confirm Email OTP &amp; New Password</h4>
                    <button
                      type="button"
                      onClick={() => {
                        setSecStep('verify-current');
                        setSecError(null);
                        setSecOtp('');
                      }}
                      className="text-[11px] text-slate-400 hover:text-white"
                    >
                      Start Over
                    </button>
                  </div>

                  <div className="space-y-1">
                    <label className="font-semibold text-slate-300">6-Digit Email OTP</label>
                    <input
                      type="text"
                      inputMode="numeric"
                      maxLength={6}
                      value={secOtp}
                      onChange={(e) => setSecOtp(e.target.value.replace(/\D/g, '').slice(0, 6))}
                      placeholder="123456"
                      className="w-full py-2 px-3 bg-slate-900 border border-slate-700 rounded-xl text-cyan-300 font-mono font-bold tracking-[0.3em] outline-none focus:border-cyan-500"
                    />
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    <div className="space-y-1">
                      <label className="font-semibold text-slate-300">New Password</label>
                      <input
                        type="password"
                        value={secNewPassword}
                        onChange={(e) => setSecNewPassword(e.target.value)}
                        placeholder="Min 6 chars"
                        className="w-full py-2 px-3 bg-slate-900 border border-slate-700 rounded-xl text-white font-mono outline-none focus:border-cyan-500"
                      />
                    </div>
                    <div className="space-y-1">
                      <label className="font-semibold text-slate-300">Confirm Password</label>
                      <input
                        type="password"
                        value={secConfirmPassword}
                        onChange={(e) => setSecConfirmPassword(e.target.value)}
                        placeholder="Repeat password"
                        className="w-full py-2 px-3 bg-slate-900 border border-slate-700 rounded-xl text-white font-mono outline-none focus:border-cyan-500"
                      />
                    </div>
                  </div>

                  <button
                    type="button"
                    disabled={secLoading}
                    onClick={async () => {
                      setSecError(null);
                      setSecSuccess(null);
                      if (!/^\d{6}$/.test(secOtp.trim())) {
                        setSecError('Enter the 6-digit numeric email OTP.');
                        return;
                      }
                      if (secNewPassword.length < 6) {
                        setSecError('New password must be at least 6 characters long.');
                        return;
                      }
                      if (secNewPassword !== secConfirmPassword) {
                        setSecError('New passwords do not match.');
                        return;
                      }
                      setSecLoading(true);
                      try {
                        await authService.confirmUpdatePasswordWithOtp(secOtp.trim(), secNewPassword);
                        setSecSuccess('Password updated securely! Your JWT session has been refreshed.');
                        setSecDevOtpHint(null);
                        setCurrentPassword('');
                        setSecOtp('');
                        setSecNewPassword('');
                        setSecConfirmPassword('');
                        setSecStep('verify-current');
                      } catch (err: any) {
                        setSecError(err?.message || 'Unable to update password.');
                      } finally {
                        setSecLoading(false);
                      }
                    }}
                    className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 disabled:opacity-60 text-white font-bold flex items-center gap-1.5 transition"
                  >
                    {secLoading ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Check className="w-3.5 h-3.5" />}
                    <span>Verify OTP &amp; Update Password</span>
                  </button>
                </div>
              )}

              {secError && (
                <div role="alert" className="p-2.5 rounded-xl bg-rose-950/60 border border-rose-500/40 text-rose-200 text-xs flex items-center gap-2">
                  <AlertCircle className="w-4 h-4 text-rose-400 shrink-0" />
                  <span>{secError}</span>
                </div>
              )}

              {secSuccess && (
                <div className="p-2.5 rounded-xl bg-emerald-950/50 border border-emerald-500/40 text-emerald-200 text-xs flex items-center gap-2">
                  <Check className="w-4 h-4 text-emerald-400 shrink-0" />
                  <span>{secSuccess}</span>
                </div>
              )}

              {secDevOtpHint && (
                <div className="p-2.5 rounded-xl bg-cyan-950/50 border border-cyan-500/40 text-cyan-200 text-[11px] font-mono break-all">
                  {secDevOtpHint}
                </div>
              )}
            </div>
          )}

          {/* ADMIN TAB 1: AI & API KEYS */}
          {isAdmin && activeTab === 'admin-ai' && (
            <div className="space-y-4 text-xs">
              <div className="p-3 bg-purple-950/30 border border-purple-500/30 rounded-xl space-y-1">
                <span className="font-bold text-purple-200 flex items-center gap-1.5">
                  <Shield className="w-4 h-4 text-purple-400" /> Platform AI Configuration (Admin Only)
                </span>
                <p className="text-[11px] text-purple-300/80 leading-relaxed">
                  Administrators can switch global semantic parsers and configure Google Gemini 2.0 API credentials.
                </p>
              </div>

              <div className="space-y-2">
                <label className="font-semibold text-slate-300">Primary Extraction Engine</label>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                  <button
                    onClick={() => onChangeEngineMode('personal-llm')}
                    className={`p-3 rounded-xl border text-left flex flex-col gap-1 transition ${
                      engineMode === 'personal-llm'
                        ? 'bg-cyan-600/20 border-cyan-500 text-cyan-200 ring-1 ring-cyan-500/40'
                        : 'bg-slate-950/60 border-slate-800 text-slate-400 hover:border-slate-700'
                    }`}
                  >
                    <div className="flex items-center gap-1.5 font-bold text-xs">
                      <Sparkles className="w-4 h-4 text-cyan-400" />
                      <span>MindLinks AI + RAG</span>
                    </div>
                    <span className="text-[11px] text-slate-400 leading-tight">
                      Built-in intelligent AI model for Q&amp;A and clean diagram synthesis.
                    </span>
                  </button>

                  <button
                    onClick={() => onChangeEngineMode('local')}
                    className={`p-3 rounded-xl border text-left flex flex-col gap-1 transition ${
                      engineMode === 'local'
                        ? 'bg-blue-600/20 border-blue-500 text-blue-300 ring-1 ring-blue-500/40'
                        : 'bg-slate-950/60 border-slate-800 text-slate-400 hover:border-slate-700'
                    }`}
                  >
                    <div className="flex items-center gap-1.5 font-bold text-xs">
                      <Cpu className="w-4 h-4 text-blue-400" />
                      <span>Fast Rule NLP</span>
                    </div>
                    <span className="text-[11px] text-slate-400 leading-tight">
                      Zero latency (&lt;10ms) deterministic parser.
                    </span>
                  </button>

                  <button
                    onClick={() => onChangeEngineMode('gemini')}
                    className={`p-3 rounded-xl border text-left flex flex-col gap-1 transition ${
                      engineMode === 'gemini'
                        ? 'bg-purple-600/20 border-purple-500 text-purple-300 ring-1 ring-purple-500/40'
                        : 'bg-slate-950/60 border-slate-800 text-slate-400 hover:border-slate-700'
                    }`}
                  >
                    <div className="flex items-center gap-1.5 font-bold text-xs">
                      <Sparkles className="w-4 h-4 text-purple-400" />
                      <span>Google Gemini Cloud</span>
                    </div>
                    <span className="text-[11px] text-slate-400 leading-tight">
                      Cloud semantic reasoning with API key.
                    </span>
                  </button>
                </div>
              </div>

              <div className="space-y-1.5">
                <div className="flex items-center justify-between">
                  <label className="font-semibold text-slate-300 flex items-center gap-1.5">
                    <Key className="w-3.5 h-3.5 text-amber-400" />
                    <span>Global Gemini API Key</span>
                  </label>
                  <span className="text-[10px] text-slate-500">Stored securely in local environment</span>
                </div>
                <div className="relative">
                  <input
                    type={showKey ? 'text' : 'password'}
                    value={apiKey}
                    onChange={(e) => setApiKey(e.target.value)}
                    placeholder="AIzaSy..."
                    className="w-full text-xs py-2 px-3 pr-16 bg-slate-950 border border-slate-700/80 rounded-xl text-white placeholder-slate-500 outline-none focus:border-cyan-500 font-mono"
                  />
                  <button
                    type="button"
                    onClick={() => setShowKey(!showKey)}
                    className="absolute right-2.5 top-2 text-[10px] text-slate-400 hover:text-slate-200"
                  >
                    {showKey ? 'Hide' : 'Show'}
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* ADMIN TAB 2: SYSTEM TELEMETRY & DIAGNOSTICS */}
          {isAdmin && activeTab === 'admin-system' && (
            <div className="space-y-4 text-xs">
              <div className="p-3 bg-purple-950/30 border border-purple-500/30 rounded-xl space-y-1">
                <span className="font-bold text-purple-200 flex items-center gap-1.5">
                  <Terminal className="w-4 h-4 text-purple-400" /> System Telemetry Ring-Buffer
                </span>
                <p className="text-[11px] text-purple-300/80 leading-relaxed">
                  Real-time diagnostic telemetry buffer (150 entries) tracking audio pipeline, pause thresholds, and parser errors.
                </p>
              </div>

              {/* Telemetry Actions */}
              <div className="grid grid-cols-2 gap-2">
                <div className="p-3 rounded-xl bg-slate-950/70 border border-slate-800 space-y-1.5">
                  <div className="flex items-center gap-1.5 font-bold text-white">
                    <Activity className="w-4 h-4 text-cyan-400" />
                    <span>Diagnostics Export</span>
                  </div>
                  <p className="text-[11px] text-slate-400">
                    Export full JSON telemetry logs for troubleshooting.
                  </p>
                  <button
                    onClick={handleExportLogs}
                    className="mt-1 px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-white font-bold text-[11px] flex items-center gap-1.5 transition"
                  >
                    {logsExported ? <Check className="w-3 h-3 text-emerald-400" /> : <Terminal className="w-3 h-3 text-cyan-400" />}
                    <span>{logsExported ? 'Logs Downloaded' : 'Export Logs JSON'}</span>
                  </button>
                </div>

                <div className="p-3 rounded-xl bg-slate-950/70 border border-slate-800 space-y-1.5">
                  <div className="flex items-center gap-1.5 font-bold text-white">
                    <Database className="w-4 h-4 text-amber-400" />
                    <span>Cache Management</span>
                  </div>
                  <p className="text-[11px] text-slate-400">
                    Purge stale session storage and re-initialize memory ring.
                  </p>
                  <button
                    onClick={() => {
                      localStorage.removeItem('talkframe_active_session');
                      handleResetDefaults();
                    }}
                    className="mt-1 px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 font-bold text-[11px] flex items-center gap-1.5 transition"
                  >
                    <RotateCcw className="w-3 h-3" />
                    <span>Purge Stale Cache</span>
                  </button>
                </div>
              </div>

              {/* Role Switcher for Admin testing */}
              <div className="p-3 rounded-xl bg-slate-950/70 border border-slate-800 space-y-2">
                <div className="flex items-center justify-between">
                  <span className="font-bold text-white">Active Role Switcher</span>
                  <span className="text-[10px] text-slate-500 font-mono">Current: {userRole}</span>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    onClick={() => onSwitchRole('user')}
                    className={`flex-1 py-1.5 rounded-lg font-bold text-xs flex items-center justify-center gap-1.5 transition ${
                      (userRole as string) === 'user' ? 'bg-blue-600 text-white' : 'bg-slate-800 text-slate-400'
                    }`}
                  >
                    <User className="w-3.5 h-3.5" />
                    <span>Switch to User</span>
                  </button>
                  <button
                    onClick={() => onSwitchRole('admin')}
                    className={`flex-1 py-1.5 rounded-lg font-bold text-xs flex items-center justify-center gap-1.5 transition ${
                      userRole === 'admin' ? 'bg-purple-600 text-white' : 'bg-slate-800 text-slate-400'
                    }`}
                  >
                    <Shield className="w-3.5 h-3.5" />
                    <span>Switch to Admin</span>
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="p-4 bg-slate-950 border-t border-slate-800 flex items-center justify-between text-xs">
          <span className="text-emerald-400 font-medium">
            {savedSuccess ? '✓ Settings applied!' : ''}
          </span>
          <div className="flex items-center gap-2">
            <button
              onClick={onClose}
              className="px-4 py-2 rounded-xl text-xs font-semibold text-slate-400 hover:text-white hover:bg-slate-800 transition"
            >
              Close
            </button>
            <button
              onClick={handleSave}
              className="px-5 py-2 rounded-xl text-xs font-bold bg-gradient-to-r from-cyan-600 to-indigo-600 hover:from-cyan-500 hover:to-indigo-500 text-white shadow-lg shadow-indigo-600/25 transition flex items-center gap-1.5"
            >
              <Check className="w-3.5 h-3.5" />
              <span>Save & Apply</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
