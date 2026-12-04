import React, { useState } from 'react';
import { authService, DEFAULT_USERS } from '../services/authService';
import { historyService } from '../services/historyService';
import { geminiService } from '../services/geminiService';
import { ragService } from '../services/ragService';
import { logger, type LogEntry } from '../services/logger';
import { toastService } from '../services/toastService';
import type { UserProfile, UserRole, LectureHistoryItem, LayoutMode, EngineMode, RagDocument } from '../types';
import { BrandLogo } from './BrandLogo';
import { AdminAnalyticsView } from './AdminAnalyticsView';
import {
  Shield,
  Users,
  BookOpen,
  Cpu,
  Terminal,
  LayoutDashboard,
  BarChart3,
  Search,
  UserPlus,
  Trash2,
  CheckCircle2,
  Ban,
  ArrowUpRight,
  LogOut,
  Key,
  Download,
  RefreshCw,
  Play,
  Activity,
  Layers,
  Check,
  Sparkles,
  Grid,
  User,
} from 'lucide-react';

interface AdminPortalProps {
  currentUser: UserProfile;
  engineMode: EngineMode;
  layoutMode: LayoutMode;
  gridStyle: 'dots' | 'grid' | 'none';
  onChangeEngineMode: (mode: EngineMode) => void;
  onChangeLayoutMode: (mode: LayoutMode) => void;
  onChangeGridStyle: (style: 'dots' | 'grid' | 'none') => void;
  onOpenLanding?: () => void;
  onOpenStudio: () => void;
  onRestoreSessionToStudio: (session: LectureHistoryItem) => void;
  onSignOut: () => void;
  initialTab?: AdminTab;
}

export type AdminTab = 'overview' | 'analytics' | 'users' | 'lectures' | 'ai-policy' | 'logs';

export const AdminPortal: React.FC<AdminPortalProps> = ({
  currentUser,
  engineMode,
  layoutMode,
  gridStyle,
  onChangeEngineMode,
  onChangeLayoutMode,
  onChangeGridStyle,
  onOpenLanding,
  onOpenStudio,
  onRestoreSessionToStudio,
  onSignOut,
  initialTab = 'overview',
}) => {
  const [activeTab, setActiveTab] = useState<AdminTab>(initialTab);

  React.useEffect(() => {
    setActiveTab(initialTab);
  }, [initialTab]);

  React.useEffect(() => {
    if (typeof window !== 'undefined' && currentUser?.role === 'admin') {
      const targetPath = activeTab === 'analytics' ? '/admin/analytics' : '/admin';
      if (window.location.pathname !== targetPath && window.location.pathname.startsWith('/admin')) {
        window.history.replaceState({}, '', targetPath);
      }
    }
  }, [activeTab, currentUser]);
  const [users, setUsers] = useState<UserProfile[]>(() => authService.getAllUsers());
  const [lectures, setLectures] = useState<LectureHistoryItem[]>(() => historyService.getAllHistory());
  const [logs, setLogs] = useState<LogEntry[]>(() => logger.getRecentLogs());
  const [ragDocs, setRagDocs] = useState<RagDocument[]>(() => ragService.getDocuments());
  const [ragChunkCount, setRagChunkCount] = useState<number>(() => ragService.getStats().chunkCount);

  // User Management state
  const [userSearch, setUserSearch] = useState<string>('');
  const [roleFilter, setRoleFilter] = useState<'all' | UserRole>('all');
  const [isAddingUser, setIsAddingUser] = useState<boolean>(false);
  const [newUserName, setNewUserName] = useState<string>('');
  const [newUserEmail, setNewUserEmail] = useState<string>('');
  const [newUserRole, setNewUserRole] = useState<UserRole>('user');
  const [newUserInstitution, setNewUserInstitution] = useState<string>('');
  const [userError, setUserError] = useState<string | null>(null);

  // Lecture Archive state
  const [lectureSearch, setLectureSearch] = useState<string>('');

  // AI & Policy state
  const [apiKey, setApiKey] = useState<string>(() => geminiService.getApiKey());
  const [showApiKey, setShowApiKey] = useState<boolean>(false);
  const [policySaved, setPolicySaved] = useState<boolean>(false);

  // System Logs state
  const [logLevelFilter, setLogLevelFilter] = useState<'ALL' | 'INFO' | 'WARN' | 'ERROR' | 'DEBUG'>('ALL');
  const [logContextFilter, setLogContextFilter] = useState<string>('ALL');
  const [logSearch, setLogSearch] = useState<string>('');
  const [isRefreshing, setIsRefreshing] = useState<boolean>(false);

  React.useEffect(() => {
    if (authService.getAccessToken()) {
      authService.fetchAdminUsers().then(setUsers).catch(() => {});
    }
  }, []);

  const refreshAll = async () => {
    setIsRefreshing(true);
    if (authService.getAccessToken()) {
      try {
        const remoteUsers = await authService.fetchAdminUsers();
        setUsers(remoteUsers);
      } catch {
        setUsers(authService.getAllUsers());
      }
    } else {
      setUsers(authService.getAllUsers());
    }
    setLectures(historyService.getAllHistory());
    setLogs(logger.getRecentLogs());
    setRagDocs(ragService.getDocuments());
    setRagChunkCount(ragService.getStats().chunkCount);
    setTimeout(() => setIsRefreshing(false), 320);
  };

  const totalNodes = lectures.reduce((sum, l) => sum + l.nodeCount, 0);
  const activeUsersCount = users.filter((u) => u.status !== 'suspended').length;
  const errorLogsCount = logs.filter((l) => l.level === 'ERROR').length;

  const filteredUsers = users.filter((u) => {
    const matchesRole = roleFilter === 'all' || u.role === roleFilter;
    const q = userSearch.trim().toLowerCase();
    const matchesQuery =
      !q ||
      u.name.toLowerCase().includes(q) ||
      u.email.toLowerCase().includes(q) ||
      (u.institution || '').toLowerCase().includes(q);
    return matchesRole && matchesQuery;
  });

  const filteredLectures = lectures.filter((l) => {
    const q = lectureSearch.trim().toLowerCase();
    return (
      !q ||
      l.title.toLowerCase().includes(q) ||
      (l.subject || '').toLowerCase().includes(q) ||
      (l.authorName || '').toLowerCase().includes(q)
    );
  });

  const uniqueLogContexts = Array.from(new Set(logs.map((entry) => entry.context))).sort();

  const filteredLogs = logs
    .slice()
    .reverse()
    .filter((entry) => {
      const matchesLevel = logLevelFilter === 'ALL' || entry.level === logLevelFilter;
      const matchesContext = logContextFilter === 'ALL' || entry.context === logContextFilter;
      const q = logSearch.trim().toLowerCase();
      const matchesQuery =
        !q ||
        entry.message.toLowerCase().includes(q) ||
        entry.context.toLowerCase().includes(q) ||
        (entry.data ? JSON.stringify(entry.data).toLowerCase().includes(q) : false);
      return matchesLevel && matchesContext && matchesQuery;
    });

  const handleCreateUser = async (e: React.FormEvent) => {
    e.preventDefault();
    setUserError(null);
    try {
      const created = authService.getAccessToken()
        ? await authService.createAdminUser({
            name: newUserName,
            email: newUserEmail,
            role: newUserRole,
            institution: newUserInstitution,
          })
        : authService.createUserByAdmin({
            name: newUserName,
            email: newUserEmail,
            role: newUserRole,
            institution: newUserInstitution,
          });
      if (authService.getAccessToken()) {
        setUsers(await authService.fetchAdminUsers());
      } else {
        setUsers(authService.getAllUsers());
      }
      setNewUserName('');
      setNewUserEmail('');
      setNewUserInstitution('');
      setIsAddingUser(false);
      toastService.success('Account Provisioned', `Added ${created.name} (${created.role}).`);
    } catch (err: any) {
      setUserError(err?.message || 'Could not create user.');
    }
  };

  const handleToggleRole = async (user: UserProfile) => {
    const nextRole: UserRole = user.role === 'admin' ? 'user' : 'admin';
    if (authService.getAccessToken()) {
      await authService.updateUserRoleApi(user.id, nextRole);
      setUsers(await authService.fetchAdminUsers());
    } else {
      authService.updateUserRole(user.id, nextRole);
      setUsers(authService.getAllUsers());
    }
    toastService.info('Role Updated', `${user.name} is now ${nextRole === 'admin' ? 'Administrator' : 'Educator'}.`);
  };

  const handleToggleStatus = async (user: UserProfile) => {
    if (user.id === DEFAULT_USERS.admin.id) {
      toastService.warning('Protected Account', 'Root administrator account cannot be suspended.');
      return;
    }
    const updated = authService.getAccessToken()
      ? await authService.toggleUserStatusApi(user.id)
      : authService.toggleUserStatus(user.id);
    if (updated) {
      setUsers(authService.getAccessToken() ? await authService.fetchAdminUsers() : authService.getAllUsers());
      toastService.info(
        'Account Status Updated',
        `${updated.name} is now ${updated.status === 'suspended' ? 'Suspended' : 'Active'}.`
      );
    }
  };

  const handleDeleteUser = async (user: UserProfile) => {
    if (user.id === DEFAULT_USERS.admin.id || user.id === currentUser.id) {
      toastService.warning('Protected Account', 'You cannot delete the active or root administrator.');
      return;
    }
    const ok = authService.getAccessToken()
      ? await authService.deleteUserApi(user.id)
      : authService.deleteUser(user.id);
    if (ok) {
      setUsers(authService.getAccessToken() ? await authService.fetchAdminUsers() : authService.getAllUsers());
      toastService.info('Account Removed', `Removed ${user.email}.`);
    }
  };

  const handleDeleteLecture = (session: LectureHistoryItem) => {
    historyService.deleteHistoryItem(session.id);
    setLectures(historyService.getAllHistory());
    toastService.info('Session Deleted', `Removed "${session.title}".`);
  };

  const handleSavePolicies = () => {
    geminiService.setApiKey(apiKey);
    if (apiKey.trim()) {
      onChangeEngineMode('gemini');
    }
    setPolicySaved(true);
    toastService.success('Policies Updated', 'Global AI engine and studio defaults saved.');
    setTimeout(() => setPolicySaved(false), 1800);
  };

  const handleExportDiagnostics = () => {
    const data = logger.exportLogs();
    const blob = new Blob([data], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `mindlinks-admin-diagnostics-${Date.now()}.json`;
    a.click();
    URL.revokeObjectURL(url);
    toastService.success('Diagnostics Exported', 'Downloaded platform telemetry JSON.');
  };

  const navItems: { id: AdminTab; label: string; icon: React.ReactNode; badge?: string | number }[] = [
    { id: 'overview', label: 'Overview', icon: <LayoutDashboard className="w-4 h-4" /> },
    { id: 'analytics', label: 'Analytics', icon: <BarChart3 className="w-4 h-4" /> },
    { id: 'users', label: 'Users & Roles', icon: <Users className="w-4 h-4" />, badge: users.length },
    { id: 'lectures', label: 'Lecture Archive', icon: <BookOpen className="w-4 h-4" />, badge: lectures.length },
    { id: 'ai-policy', label: 'AI & Policies', icon: <Cpu className="w-4 h-4" /> },
    { id: 'logs', label: 'All System Logs', icon: <Terminal className="w-4 h-4" />, badge: logs.length },
  ];

  if (!currentUser || currentUser.role !== 'admin') {
    return (
      <div
        role="alert"
        className="flex-1 min-h-0 w-full bg-[#070b14] flex items-center justify-center p-6 text-slate-100"
      >
        <div className="max-w-md w-full p-6 rounded-3xl bg-slate-900 border border-rose-500/40 text-center space-y-4">
          <div className="w-12 h-12 rounded-2xl bg-rose-500/15 border border-rose-500/30 flex items-center justify-center mx-auto">
            <Shield className="w-6 h-6 text-rose-400" />
          </div>
          <h2 className="text-lg font-black text-white">Access Restricted — Admin Only</h2>
          <p className="text-xs text-slate-400">
            This Admin Portal and its Analytics visualizations are accessible only to Administrators.
          </p>
          <button
            type="button"
            onClick={onOpenStudio}
            className="px-5 py-2.5 rounded-xl bg-gradient-to-r from-cyan-600 to-indigo-600 text-white text-xs font-bold"
          >
            Return to User Studio
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="flex-1 min-h-0 w-full bg-[#070b14] text-slate-100 flex flex-col overflow-hidden select-none">
      {/* Top Admin Bar */}
      <header className="h-16 px-4 sm:px-6 bg-slate-950/95 border-b border-slate-800/80 flex items-center justify-between gap-3 shrink-0">
        <div className="flex items-center gap-3">
          {onOpenLanding ? (
            <button
              type="button"
              onClick={onOpenLanding}
              title="Back to MindLinks.ai Landing Page"
              className="text-left hover:opacity-90 transition"
            >
              <BrandLogo size={44} animated={false} withText={true} />
            </button>
          ) : (
            <BrandLogo size={44} animated={false} withText={true} />
          )}
          <span className="hidden sm:inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-purple-500/15 border border-purple-500/40 text-purple-300 text-[11px] font-black uppercase tracking-wider">
            <Shield className="w-3.5 h-3.5" />
            Admin Portal
          </span>
        </div>

        <div className="flex items-center gap-2 sm:gap-3">
          <button
            type="button"
            onClick={onOpenStudio}
            className="px-3 py-1.5 rounded-xl bg-gradient-to-r from-cyan-600 to-indigo-600 hover:from-cyan-500 hover:to-indigo-500 text-white text-xs font-bold flex items-center gap-1.5 shadow-md transition"
          >
            <ArrowUpRight className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Open Teaching Canvas</span>
            <span className="sm:hidden">Canvas</span>
          </button>

          <div className="hidden md:flex items-center gap-2 px-3 py-1.5 rounded-xl bg-slate-900 border border-slate-800 text-xs">
            <Shield className="w-3.5 h-3.5 text-purple-400" />
            <span className="font-semibold text-slate-200">Administrator</span>
          </div>

          <button
            type="button"
            onClick={onSignOut}
            title="Sign Out"
            className="px-2.5 py-1.5 rounded-xl bg-slate-900 hover:bg-rose-950/60 border border-slate-700/80 hover:border-rose-500/50 text-slate-300 hover:text-rose-200 text-xs font-semibold flex items-center gap-1.5 transition"
          >
            <LogOut className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Sign Out</span>
          </button>
        </div>
      </header>

      {/* Main Split Workspace */}
      <div className="flex-1 min-h-0 flex flex-col md:flex-row overflow-hidden">
        {/* Admin Navigation Rail */}
        <aside className="w-full md:w-60 bg-slate-950/70 border-b md:border-b-0 md:border-r border-slate-800/80 p-3 flex md:flex-col gap-1.5 overflow-x-auto md:overflow-y-auto shrink-0">
          {navItems.map((item) => {
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  refreshAll();
                  setActiveTab(item.id);
                }}
                className={`px-3 py-2.5 rounded-xl text-xs font-semibold flex items-center justify-between gap-2 shrink-0 transition ${
                  isActive
                    ? 'bg-gradient-to-r from-purple-600/25 to-indigo-600/25 border border-purple-500/50 text-white shadow-sm'
                    : 'text-slate-400 hover:text-slate-100 hover:bg-slate-900 border border-transparent'
                }`}
              >
                <span className="flex items-center gap-2.5">
                  <span className={isActive ? 'text-purple-400' : 'text-slate-500'}>{item.icon}</span>
                  <span>{item.label}</span>
                </span>
                {item.badge !== undefined && (
                  <span className="px-1.5 py-0.5 rounded-md bg-slate-800 text-slate-300 text-[10px] font-mono">
                    {item.badge}
                  </span>
                )}
              </button>
            );
          })}
        </aside>

        {/* Scrollable Content Pane */}
        <main className="flex-1 min-h-0 overflow-y-auto overflow-x-hidden p-4 sm:p-6 lg:p-8 space-y-6">
          {/* TAB 1: OVERVIEW */}
          {activeTab === 'overview' && (
            <div className="max-w-5xl space-y-6 animate-fadeIn">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h1 className="text-2xl font-black text-white tracking-tight">Platform Operations Overview</h1>
                  <p className="text-xs text-slate-400 mt-0.5">
                    Real-time telemetry, account governance, and lecture analytics for MindLinks.ai.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={refreshAll}
                  className="px-3 py-1.5 rounded-xl bg-slate-900 border border-slate-700/80 hover:bg-slate-800 text-xs font-semibold text-slate-200 flex items-center gap-1.5 transition"
                >
                  <RefreshCw className={`w-3.5 h-3.5 text-cyan-400 ${isRefreshing ? 'animate-spin' : ''}`} />
                  <span>{isRefreshing ? 'Refreshing...' : 'Refresh Metrics'}</span>
                </button>
              </div>

              {/* Interactive Live Operations Feed & Quick Jump Controls (Zero static KPI boxes) */}
              <div className="rounded-2xl bg-slate-900/90 border border-slate-800 p-4 flex flex-wrap items-center justify-between gap-3">
                <div className="flex flex-wrap items-center gap-2.5 text-xs">
                  <button
                    type="button"
                    onClick={() => setActiveTab('users')}
                    className="px-3 py-1.5 rounded-xl bg-slate-950 hover:bg-slate-800 border border-slate-800 text-slate-200 font-semibold flex items-center gap-2 transition"
                  >
                    <Users className="w-3.5 h-3.5 text-cyan-400" />
                    <span>{activeUsersCount}/{users.length} Active Accounts</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setActiveTab('lectures')}
                    className="px-3 py-1.5 rounded-xl bg-slate-950 hover:bg-slate-800 border border-slate-800 text-slate-200 font-semibold flex items-center gap-2 transition"
                  >
                    <Layers className="w-3.5 h-3.5 text-indigo-400" />
                    <span>{totalNodes} Concepts across {lectures.length} Lectures</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setActiveTab('logs')}
                    className="px-3 py-1.5 rounded-xl bg-slate-950 hover:bg-slate-800 border border-slate-800 text-slate-200 font-semibold flex items-center gap-2 transition"
                  >
                    <Activity className="w-3.5 h-3.5 text-emerald-400" />
                    <span>
                      {logs.length} Events {errorLogsCount > 0 ? `(${errorLogsCount} Errors)` : '• Healthy'}
                    </span>
                  </button>
                </div>
                <button
                  type="button"
                  onClick={() => setActiveTab('analytics')}
                  className="text-xs font-bold text-cyan-300 hover:text-cyan-200 transition flex items-center gap-1.5"
                >
                  <BarChart3 className="w-3.5 h-3.5" />
                  <span>Open Analytics →</span>
                </button>
              </div>

              {/* Recent Users & Recent Lectures Split */}
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
                <div className="rounded-2xl bg-slate-900/80 border border-slate-800 p-4 space-y-3">
                  <div className="flex items-center justify-between">
                    <h2 className="text-sm font-bold text-white">Recent Accounts</h2>
                    <button
                      type="button"
                      onClick={() => setActiveTab('users')}
                      className="text-xs text-cyan-400 hover:underline font-semibold"
                    >
                      Manage All →
                    </button>
                  </div>
                  <div className="space-y-2">
                    {users.slice(0, 4).map((u) => (
                      <div
                        key={u.id}
                        className="p-2.5 rounded-xl bg-slate-950/70 border border-slate-800/80 flex items-center justify-between gap-2 text-xs"
                      >
                        <div className="flex items-center gap-2.5 min-w-0">
                          <div className="w-7 h-7 rounded-lg bg-slate-900 border border-slate-800 flex items-center justify-center shrink-0">
                            {u.role === 'admin' ? (
                              <Shield className="w-3.5 h-3.5 text-purple-400" />
                            ) : (
                              <User className="w-3.5 h-3.5 text-cyan-400" />
                            )}
                          </div>
                          <div className="min-w-0">
                            <div className="font-semibold text-white truncate">{u.name}</div>
                            <div className="text-[11px] text-slate-400 truncate font-mono">{u.email}</div>
                          </div>
                        </div>
                        <span
                          className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase shrink-0 ${
                            u.role === 'admin'
                              ? 'bg-purple-500/20 text-purple-300'
                              : 'bg-cyan-500/20 text-cyan-300'
                          }`}
                        >
                          {u.role}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="rounded-2xl bg-slate-900/80 border border-slate-800 p-4 space-y-3">
                  <div className="flex items-center justify-between">
                    <h2 className="text-sm font-bold text-white">Recent Lecture Sessions</h2>
                    <button
                      type="button"
                      onClick={() => setActiveTab('lectures')}
                      className="text-xs text-cyan-400 hover:underline font-semibold"
                    >
                      View Archive →
                    </button>
                  </div>
                  <div className="space-y-2">
                    {lectures.slice(0, 4).map((l) => (
                      <div
                        key={l.id}
                        className="p-2.5 rounded-xl bg-slate-950/70 border border-slate-800/80 flex items-center justify-between gap-2 text-xs"
                      >
                        <div className="min-w-0">
                          <div className="font-semibold text-white truncate">{l.title}</div>
                          <div className="text-[11px] text-slate-400">
                            {l.nodeCount} nodes • {l.layoutMode} • {l.subject || 'General'}
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={() => onRestoreSessionToStudio(l)}
                          className="px-2.5 py-1 rounded-lg bg-indigo-600/25 hover:bg-indigo-600/40 text-indigo-300 text-[11px] font-bold shrink-0 transition"
                        >
                          Open
                        </button>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* TAB 1B: ANALYTICS & VISUALIZATIONS (ADMIN ONLY) */}
          {activeTab === 'analytics' && (
            <AdminAnalyticsView
              currentUser={currentUser}
              users={users}
              lectures={lectures}
              logs={logs}
              ragDocuments={ragDocs}
              ragChunkCount={ragChunkCount}
              isRefreshing={isRefreshing}
              onRefresh={refreshAll}
              onJumpToTab={(tab) => setActiveTab(tab)}
              onOpenLecture={onRestoreSessionToStudio}
            />
          )}

          {/* TAB 2: USERS & ROLES */}
          {activeTab === 'users' && (
            <div className="max-w-5xl space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h1 className="text-xl font-black text-white">User & Role Governance</h1>
                  <p className="text-xs text-slate-400">
                    Provision accounts, promote educators to admins, or suspend compromised logins.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setIsAddingUser((v) => !v);
                    setUserError(null);
                  }}
                  className="px-3.5 py-2 rounded-xl bg-gradient-to-r from-cyan-600 to-indigo-600 hover:from-cyan-500 hover:to-indigo-500 text-white text-xs font-bold flex items-center gap-1.5 shadow-md transition"
                >
                  <UserPlus className="w-4 h-4" />
                  <span>{isAddingUser ? 'Cancel' : 'Provision User'}</span>
                </button>
              </div>

              {isAddingUser && (
                <form
                  onSubmit={handleCreateUser}
                  className="p-4 rounded-2xl bg-slate-900 border border-indigo-500/40 space-y-3"
                >
                  <div className="text-xs font-bold text-indigo-300 uppercase tracking-wider">
                    Create New Platform Account
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                    <input
                      type="text"
                      value={newUserName}
                      onChange={(e) => setNewUserName(e.target.value)}
                      placeholder="Full Name"
                      required
                      className="text-xs px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-white outline-none focus:border-cyan-500"
                    />
                    <input
                      type="email"
                      value={newUserEmail}
                      onChange={(e) => setNewUserEmail(e.target.value)}
                      placeholder="Email Address"
                      required
                      className="text-xs px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-white outline-none focus:border-cyan-500 font-mono"
                    />
                    <input
                      type="text"
                      value={newUserInstitution}
                      onChange={(e) => setNewUserInstitution(e.target.value)}
                      placeholder="Institution (optional)"
                      className="text-xs px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-white outline-none focus:border-cyan-500"
                    />
                    <select
                      value={newUserRole}
                      onChange={(e) => setNewUserRole(e.target.value as UserRole)}
                      className="text-xs px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-white outline-none focus:border-cyan-500"
                    >
                      <option value="user">Educator (User)</option>
                      <option value="admin">Administrator</option>
                    </select>
                  </div>
                  {userError && <p className="text-xs text-rose-400">{userError}</p>}
                  <div className="flex justify-end">
                    <button
                      type="submit"
                      className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold transition"
                    >
                      Save Account
                    </button>
                  </div>
                </form>
              )}

              {/* Search & Role Filter */}
              <div className="flex flex-wrap items-center gap-3">
                <div className="relative flex-1 min-w-[220px]">
                  <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
                  <input
                    type="text"
                    value={userSearch}
                    onChange={(e) => setUserSearch(e.target.value)}
                    placeholder="Search users by name, email, or institution..."
                    className="w-full text-xs py-2 px-3 pl-9 rounded-xl bg-slate-900 border border-slate-800 text-white outline-none focus:border-cyan-500"
                  />
                </div>
                <div className="flex items-center gap-1 p-1 rounded-xl bg-slate-900 border border-slate-800 text-xs">
                  {(['all', 'user', 'admin'] as const).map((r) => (
                    <button
                      key={r}
                      type="button"
                      onClick={() => setRoleFilter(r)}
                      className={`px-3 py-1 rounded-lg font-semibold capitalize transition ${
                        roleFilter === r ? 'bg-indigo-600 text-white' : 'text-slate-400 hover:text-white'
                      }`}
                    >
                      {r}
                    </button>
                  ))}
                </div>
              </div>

              {/* User Cards List */}
              <div className="space-y-2.5">
                {filteredUsers.map((u) => {
                  const isSuspended = u.status === 'suspended';
                  const isSelfOrRoot = u.id === DEFAULT_USERS.admin.id || u.id === currentUser.id;
                  return (
                    <div
                      key={u.id}
                      className={`p-4 rounded-2xl border flex flex-col sm:flex-row sm:items-center justify-between gap-3 transition ${
                        isSuspended
                          ? 'bg-rose-950/15 border-rose-900/50 opacity-80'
                          : 'bg-slate-900/80 border-slate-800'
                      }`}
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <div className="w-10 h-10 rounded-xl bg-slate-950 border border-slate-800 flex items-center justify-center shrink-0">
                          {u.role === 'admin' ? (
                            <Shield className="w-4 h-4 text-purple-400" />
                          ) : (
                            <User className="w-4 h-4 text-cyan-400" />
                          )}
                        </div>
                        <div className="min-w-0">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="font-bold text-sm text-white truncate">{u.name}</span>
                            <span
                              className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase ${
                                u.role === 'admin'
                                  ? 'bg-purple-500/20 text-purple-300 border border-purple-500/30'
                                  : 'bg-cyan-500/20 text-cyan-300 border border-cyan-500/30'
                              }`}
                            >
                              {u.role}
                            </span>
                            <span
                              className={`px-2 py-0.5 rounded text-[10px] font-semibold ${
                                isSuspended
                                  ? 'bg-rose-500/20 text-rose-300'
                                  : 'bg-emerald-500/15 text-emerald-300'
                              }`}
                            >
                              {isSuspended ? 'Suspended' : 'Active'}
                            </span>
                          </div>
                          <div className="text-xs text-slate-400 font-mono truncate">{u.email}</div>
                          {u.institution && (
                            <div className="text-[11px] text-slate-500">{u.institution}</div>
                          )}
                        </div>
                      </div>

                      <div className="flex flex-wrap items-center gap-2 shrink-0">
                        <button
                          type="button"
                          onClick={() => handleToggleRole(u)}
                          disabled={u.id === DEFAULT_USERS.admin.id}
                          className="px-2.5 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 disabled:opacity-40 text-xs font-semibold text-slate-200 transition"
                        >
                          {u.role === 'admin' ? 'Set as User' : 'Make Admin'}
                        </button>
                        <button
                          type="button"
                          onClick={() => handleToggleStatus(u)}
                          disabled={isSelfOrRoot}
                          className="px-2.5 py-1.5 rounded-xl bg-slate-800 hover:bg-amber-950/60 disabled:opacity-40 text-xs font-semibold text-amber-300 flex items-center gap-1 transition"
                        >
                          {isSuspended ? <CheckCircle2 className="w-3.5 h-3.5" /> : <Ban className="w-3.5 h-3.5" />}
                          <span>{isSuspended ? 'Restore' : 'Suspend'}</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDeleteUser(u)}
                          disabled={isSelfOrRoot}
                          title="Delete Account"
                          className="p-2 rounded-xl bg-slate-800 hover:bg-rose-950/60 disabled:opacity-35 text-rose-400 transition"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* TAB 3: LECTURE ARCHIVE */}
          {activeTab === 'lectures' && (
            <div className="max-w-5xl space-y-5">
              <div>
                <h1 className="text-xl font-black text-white">Platform Lecture Archive</h1>
                <p className="text-xs text-slate-400">
                  Audit, open, or prune saved lecture concept maps across all educators.
                </p>
              </div>

              <div className="relative">
                <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
                <input
                  type="text"
                  value={lectureSearch}
                  onChange={(e) => setLectureSearch(e.target.value)}
                  placeholder="Filter lectures by title, subject, or author..."
                  className="w-full text-xs py-2.5 px-3 pl-9 rounded-xl bg-slate-900 border border-slate-800 text-white outline-none focus:border-cyan-500"
                />
              </div>

              {filteredLectures.length === 0 ? (
                <div className="p-8 rounded-2xl bg-slate-900/60 border border-slate-800 text-center text-xs text-slate-400">
                  No lecture sessions match your filter.
                </div>
              ) : (
                <div className="space-y-3">
                  {filteredLectures.map((session) => (
                    <div
                      key={session.id}
                      className="p-4 rounded-2xl bg-slate-900/80 border border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                    >
                      <div className="space-y-1 min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <h3 className="font-bold text-sm text-white truncate">{session.title}</h3>
                          <span className="px-2 py-0.5 rounded bg-indigo-500/20 text-indigo-300 text-[10px] font-semibold">
                            {session.layoutMode}
                          </span>
                        </div>
                        <div className="text-xs text-slate-400">
                          {session.subject || 'General'} • {session.nodeCount} concepts • {session.wordCount} words •{' '}
                          {new Date(session.createdAt).toLocaleDateString()}
                        </div>
                      </div>
                      <div className="flex items-center gap-2 shrink-0">
                        <button
                          type="button"
                          onClick={() => onRestoreSessionToStudio(session)}
                          className="px-3 py-1.5 rounded-xl bg-cyan-600 hover:bg-cyan-500 text-white text-xs font-bold flex items-center gap-1.5 transition"
                        >
                          <Play className="w-3.5 h-3.5 fill-current" />
                          <span>Load in Canvas</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDeleteLecture(session)}
                          className="p-2 rounded-xl bg-slate-800 hover:bg-rose-950/60 text-rose-400 transition"
                          title="Delete Session"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* TAB 4: AI & POLICIES */}
          {activeTab === 'ai-policy' && (
            <div className="max-w-3xl space-y-5">
              <div>
                <h1 className="text-xl font-black text-white">AI Engine & Studio Policies</h1>
                <p className="text-xs text-slate-400">
                  Configure organization-wide AI extraction backends and default visual canvas policies.
                </p>
              </div>

              <div className="p-5 rounded-2xl bg-slate-900/90 border border-slate-800 space-y-4">
                <div className="text-xs font-bold uppercase tracking-wider text-purple-300 flex items-center gap-2">
                  <Sparkles className="w-4 h-4" />
                  <span>Concept Extraction Engine</span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <button
                    type="button"
                    onClick={() => onChangeEngineMode('personal-llm')}
                    className={`p-3.5 rounded-xl border text-left transition ${
                      engineMode === 'personal-llm'
                        ? 'bg-cyan-600/20 border-cyan-500 text-white'
                        : 'bg-slate-950 border-slate-800 text-slate-400 hover:border-slate-700'
                    }`}
                  >
                    <div className="font-bold text-xs">MindLinks AI + RAG</div>
                    <div className="text-[11px] text-slate-400 mt-1">
                      Built-in AI model with document RAG synthesis &amp; visual extraction.
                    </div>
                  </button>
                  <button
                    type="button"
                    onClick={() => onChangeEngineMode('local')}
                    className={`p-3.5 rounded-xl border text-left transition ${
                      engineMode === 'local'
                        ? 'bg-indigo-600/20 border-indigo-500 text-white'
                        : 'bg-slate-950 border-slate-800 text-slate-400 hover:border-slate-700'
                    }`}
                  >
                    <div className="font-bold text-xs">Local Deterministic NLP</div>
                    <div className="text-[11px] text-slate-400 mt-1">
                      Zero-latency offline extraction running 100% locally in browser.
                    </div>
                  </button>
                  <button
                    type="button"
                    onClick={() => onChangeEngineMode('gemini')}
                    className={`p-3.5 rounded-xl border text-left transition ${
                      engineMode === 'gemini'
                        ? 'bg-purple-600/20 border-purple-500 text-white'
                        : 'bg-slate-950 border-slate-800 text-slate-400 hover:border-slate-700'
                    }`}
                  >
                    <div className="font-bold text-xs">Google Gemini AI Cloud</div>
                    <div className="text-[11px] text-slate-400 mt-1">
                      Semantic concept hierarchy generation powered by your Gemini API key.
                    </div>
                  </button>
                </div>

                <div className="space-y-1.5 pt-1">
                  <label className="text-xs font-semibold text-slate-300 flex items-center gap-1.5">
                    <Key className="w-3.5 h-3.5 text-cyan-400" />
                    <span>Gemini API Key (Stored Locally)</span>
                  </label>
                  <div className="flex gap-2">
                    <input
                      type={showApiKey ? 'text' : 'password'}
                      value={apiKey}
                      onChange={(e) => setApiKey(e.target.value)}
                      placeholder="AIzaSy..."
                      className="flex-1 text-xs py-2 px-3 rounded-xl bg-slate-950 border border-slate-700 text-white font-mono outline-none focus:border-cyan-500"
                    />
                    <button
                      type="button"
                      onClick={() => setShowApiKey((s) => !s)}
                      className="px-3 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-xs font-semibold text-slate-200 transition"
                    >
                      {showApiKey ? 'Hide' : 'Show'}
                    </button>
                  </div>
                </div>
              </div>

              <div className="p-5 rounded-2xl bg-slate-900/90 border border-slate-800 space-y-4">
                <div className="text-xs font-bold uppercase tracking-wider text-cyan-300 flex items-center gap-2">
                  <Grid className="w-4 h-4" />
                  <span>Default Workspace Canvas Standards</span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="space-y-1.5">
                    <label className="text-xs font-semibold text-slate-300">Default Diagram Layout</label>
                    <select
                      value={layoutMode}
                      onChange={(e) => onChangeLayoutMode(e.target.value as LayoutMode)}
                      className="w-full text-xs py-2 px-3 rounded-xl bg-slate-950 border border-slate-700 text-white outline-none focus:border-cyan-500"
                    >
                      <option value="auto">Auto Intelligent</option>
                      <option value="tree">Mindmap / Tree</option>
                      <option value="flowchart">Flowchart / Pipeline</option>
                      <option value="comparison">Comparison Matrix</option>
                    </select>
                  </div>

                  <div className="space-y-1.5">
                    <label className="text-xs font-semibold text-slate-300">Default Grid Texture</label>
                    <select
                      value={gridStyle}
                      onChange={(e) => onChangeGridStyle(e.target.value as 'dots' | 'grid' | 'none')}
                      className="w-full text-xs py-2 px-3 rounded-xl bg-slate-950 border border-slate-700 text-white outline-none focus:border-cyan-500"
                    >
                      <option value="dots">Dotted Matrix</option>
                      <option value="grid">Blueprint Grid</option>
                      <option value="none">Solid Clean</option>
                    </select>
                  </div>
                </div>

                <div className="flex justify-end pt-2">
                  <button
                    type="button"
                    onClick={handleSavePolicies}
                    className="px-4 py-2 rounded-xl bg-gradient-to-r from-cyan-600 to-indigo-600 hover:from-cyan-500 hover:to-indigo-500 text-white text-xs font-bold flex items-center gap-1.5 shadow-md transition"
                  >
                    {policySaved ? <Check className="w-4 h-4" /> : null}
                    <span>{policySaved ? 'Saved!' : 'Save Global Policies'}</span>
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* TAB 5: ALL SYSTEM LOGS */}
          {activeTab === 'logs' && (
            <div className="max-w-5xl space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h1 className="text-xl font-black text-white">All Platform System &amp; Audit Logs</h1>
                  <p className="text-xs text-slate-400">
                    Persistent ring-buffer ({logs.length} stored events) auditing authentication, RBAC changes, user canvas actions, sessions, and errors.
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={refreshAll}
                    className="px-3 py-1.5 rounded-xl bg-slate-900 border border-slate-700 text-xs font-semibold text-slate-200 hover:bg-slate-800 flex items-center gap-1.5 transition"
                  >
                    <RefreshCw className="w-3.5 h-3.5 text-cyan-400" />
                    <span>Refresh</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      logger.clearLogs();
                      setLogs([]);
                    }}
                    className="px-3 py-1.5 rounded-xl bg-slate-900 border border-slate-700 text-xs font-semibold text-rose-300 hover:bg-rose-950/50 transition"
                  >
                    Clear
                  </button>
                  <button
                    type="button"
                    onClick={handleExportDiagnostics}
                    className="px-3 py-1.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-bold flex items-center gap-1.5 transition"
                  >
                    <Download className="w-3.5 h-3.5" />
                    <span>Export JSON</span>
                  </button>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-3">
                <div className="relative flex-1 min-w-[200px]">
                  <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
                  <input
                    type="text"
                    value={logSearch}
                    onChange={(e) => setLogSearch(e.target.value)}
                    placeholder="Filter logs by context, message, or metadata..."
                    className="w-full text-xs py-2 px-3 pl-9 rounded-xl bg-slate-900 border border-slate-800 text-white outline-none focus:border-cyan-500"
                  />
                </div>
                <select
                  value={logContextFilter}
                  onChange={(e) => setLogContextFilter(e.target.value)}
                  className="text-xs py-2 px-3 rounded-xl bg-slate-900 border border-slate-800 text-slate-200 outline-none focus:border-cyan-500"
                >
                  <option value="ALL">All Contexts ({logs.length})</option>
                  {uniqueLogContexts.map((ctx) => (
                    <option key={ctx} value={ctx}>
                      {ctx}
                    </option>
                  ))}
                </select>
                <div className="flex items-center gap-1 p-1 rounded-xl bg-slate-900 border border-slate-800 text-[11px]">
                  {(['ALL', 'INFO', 'WARN', 'ERROR', 'DEBUG'] as const).map((lvl) => (
                    <button
                      key={lvl}
                      type="button"
                      onClick={() => setLogLevelFilter(lvl)}
                      className={`px-2.5 py-1 rounded-lg font-bold transition ${
                        logLevelFilter === lvl ? 'bg-purple-600 text-white' : 'text-slate-400 hover:text-white'
                      }`}
                    >
                      {lvl}
                    </button>
                  ))}
                </div>
              </div>

              <div className="rounded-2xl bg-slate-950 border border-slate-800 divide-y divide-slate-800/70 max-h-[500px] overflow-y-auto font-mono text-xs">
                {filteredLogs.length === 0 ? (
                  <div className="p-6 text-center text-slate-500">No log entries match your filters.</div>
                ) : (
                  filteredLogs.map((entry, idx) => (
                    <div key={`${entry.timestamp}-${idx}`} className="p-3 space-y-1">
                      <div className="flex flex-col sm:flex-row sm:items-center gap-2">
                        <span className="text-[10px] text-slate-500 shrink-0">
                          {new Date(entry.timestamp).toLocaleString()}
                        </span>
                        <span
                          className={`px-1.5 py-0.5 rounded text-[10px] font-bold w-fit shrink-0 ${
                            entry.level === 'ERROR'
                              ? 'bg-rose-500/20 text-rose-300'
                              : entry.level === 'WARN'
                                ? 'bg-amber-500/20 text-amber-300'
                                : entry.level === 'DEBUG'
                                  ? 'bg-slate-800 text-slate-400'
                                  : 'bg-cyan-500/20 text-cyan-300'
                          }`}
                        >
                          {entry.level}
                        </span>
                        <span className="text-indigo-300 font-semibold shrink-0">[{entry.context}]</span>
                        <span className="text-slate-200 break-words">{entry.message}</span>
                      </div>
                      {entry.data !== undefined && (
                        <div className="text-[11px] text-slate-400 pl-0 sm:pl-4 break-all">
                          {typeof entry.data === 'string' ? entry.data : JSON.stringify(entry.data)}
                        </div>
                      )}
                    </div>
                  ))
                )}
              </div>
            </div>
          )}
        </main>
      </div>
    </div>
  );
};
