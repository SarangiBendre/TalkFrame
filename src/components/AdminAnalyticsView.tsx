import React, { useEffect, useMemo, useState } from 'react';
import {
  Activity,
  BarChart3,
  BookOpen,
  Building2,
  Database,
  Download,
  FileText,
  Layers,
  Lock,
  PieChart,
  RefreshCw,
  Shield,
  ShieldCheck,
  TrendingUp,
  Users,
} from 'lucide-react';
import type { LectureHistoryItem, RagDocument, UserProfile } from '../types';
import type { LogEntry } from '../services/logger';
import { authService } from '../services/authService';

interface AdminAnalyticsViewProps {
  currentUser: UserProfile;
  users: UserProfile[];
  lectures: LectureHistoryItem[];
  logs: LogEntry[];
  ragDocuments: RagDocument[];
  ragChunkCount: number;
  isRefreshing: boolean;
  onRefresh: () => void;
  onJumpToTab: (tab: 'users' | 'lectures' | 'logs') => void;
  onOpenLecture: (session: LectureHistoryItem) => void;
}

const PATTERN_COLORS: Record<string, { stroke: string; dot: string; label: string }> = {
  tree: { stroke: '#6366f1', dot: 'bg-indigo-500', label: 'Hierarchy / Tree' },
  flowchart: { stroke: '#10b981', dot: 'bg-emerald-500', label: 'Sequence / Flowchart' },
  comparison: { stroke: '#06b6d4', dot: 'bg-cyan-500', label: 'Comparison Matrix' },
  auto: { stroke: '#a855f7', dot: 'bg-purple-500', label: 'Auto Intelligent' },
};

const LOG_LEVEL_STYLE: Record<LogEntry['level'], { bar: string; text: string; bg: string }> = {
  INFO: { bar: 'bg-cyan-500', text: 'text-cyan-300', bg: 'bg-cyan-500/15 border-cyan-500/30' },
  DEBUG: { bar: 'bg-indigo-500', text: 'text-indigo-300', bg: 'bg-indigo-500/15 border-indigo-500/30' },
  WARN: { bar: 'bg-amber-500', text: 'text-amber-300', bg: 'bg-amber-500/15 border-amber-500/30' },
  ERROR: { bar: 'bg-rose-500', text: 'text-rose-300', bg: 'bg-rose-500/15 border-rose-500/30' },
};

export const AdminAnalyticsView: React.FC<AdminAnalyticsViewProps> = ({
  currentUser,
  users,
  lectures,
  logs,
  ragDocuments,
  ragChunkCount,
  isRefreshing,
  onRefresh,
  onJumpToTab,
  onOpenLecture,
}) => {
  const [selectedLayoutSlice, setSelectedLayoutSlice] = useState<string | null>(null);
  const [hoveredTrendIdx, setHoveredTrendIdx] = useState<number | null>(null);
  const [subjectFilter, setSubjectFilter] = useState<string>('ALL');
  const [serverOtpCount, setServerOtpCount] = useState<number | null>(null);
  const [jwtVerifiedAnalytics, setJwtVerifiedAnalytics] = useState<boolean>(false);

  const isAdmin = currentUser?.role === 'admin';

  useEffect(() => {
    if (!isAdmin || !authService.getAccessToken()) return;
    authService
      .fetchAdminAnalytics()
      .then((data) => {
        setServerOtpCount(data.activeOtpChallenges);
        setJwtVerifiedAnalytics(true);
      })
      .catch(() => {
        setJwtVerifiedAnalytics(false);
      });
  }, [isAdmin, isRefreshing]);

  const uniqueSubjects = useMemo(() => {
    const set = new Set<string>();
    lectures.forEach((l) => set.add(l.subject || 'General'));
    return ['ALL', ...Array.from(set).sort()];
  }, [lectures]);

  const filteredLectures = useMemo(() => {
    if (subjectFilter === 'ALL') return lectures;
    return lectures.filter((l) => (l.subject || 'General') === subjectFilter);
  }, [lectures, subjectFilter]);

  const metrics = useMemo(() => {
    const getEdgeCount = (l: LectureHistoryItem) => l.edges?.length || 0;
    const totalNodes = filteredLectures.reduce((acc, l) => acc + (l.nodeCount || 0), 0);
    const totalEdges = filteredLectures.reduce((acc, l) => acc + getEdgeCount(l), 0);
    const avgNodesPerLecture =
      filteredLectures.length > 0 ? (totalNodes / filteredLectures.length).toFixed(1) : '0.0';

    const activeUsers = users.filter((u) => u.status !== 'suspended').length;
    const adminUsers = users.filter((u) => u.role === 'admin').length;
    const educatorUsers = users.length - adminUsers;

    const errorCount = logs.filter((l) => l.level === 'ERROR').length;
    const warnCount = logs.filter((l) => l.level === 'WARN').length;
    const healthPct =
      logs.length > 0
        ? Math.max(0, Math.round(((logs.length - errorCount) / logs.length) * 100))
        : 100;

    // Layout distribution across filtered lectures
    const layoutCounts: Record<string, number> = { tree: 0, flowchart: 0, comparison: 0, auto: 0 };
    filteredLectures.forEach((l) => {
      const mode = l.layoutMode || 'auto';
      layoutCounts[mode] = (layoutCounts[mode] || 0) + 1;
    });

    const totalLayoutEntries = Object.values(layoutCounts).reduce((a, b) => a + b, 0);
    let runningOffset = 0;
    const circumference = 2 * Math.PI * 52;
    const donutSlices = Object.entries(layoutCounts)
      .filter(([, count]) => count > 0)
      .map(([key, count]) => {
        const ratio = totalLayoutEntries > 0 ? count / totalLayoutEntries : 0;
        const dashLength = ratio * circumference;
        const slice = {
          key,
          count,
          pct: Math.round(ratio * 100),
          dashArray: `${dashLength} ${Math.max(0, circumference - dashLength)}`,
          dashOffset: -runningOffset,
          color: PATTERN_COLORS[key]?.stroke || '#64748b',
          dot: PATTERN_COLORS[key]?.dot || 'bg-slate-500',
          label: PATTERN_COLORS[key]?.label || key,
        };
        runningOffset += dashLength;
        return slice;
      });

    // Trend points sorted chronologically
    const orderedLectures = [...filteredLectures]
      .sort((a, b) => (a.createdAt || 0) - (b.createdAt || 0))
      .slice(-8);
    const maxConceptCount = Math.max(
      8,
      ...orderedLectures.map((l) => Math.max(l.nodeCount || 0, l.edges?.length || 0))
    );

    // Institutions breakdown
    const instCounts = new Map<string, number>();
    users.forEach((u) => {
      const inst = u.institution?.trim() || 'Independent';
      instCounts.set(inst, (instCounts.get(inst) || 0) + 1);
    });
    const topInstitutions = Array.from(instCounts.entries())
      .sort((a, b) => b[1] - a[1])
      .slice(0, 5);

    // Log levels
    const logLevels: Array<{ level: LogEntry['level']; count: number; pct: number }> = (
      ['INFO', 'DEBUG', 'WARN', 'ERROR'] as LogEntry['level'][]
    ).map((level) => {
      const count = logs.filter((l) => l.level === level).length;
      const pct = logs.length > 0 ? Math.round((count / logs.length) * 100) : 0;
      return { level, count, pct };
    });

    // RAG format counts
    const formatCounts = new Map<string, { docs: number; words: number; chunks: number }>();
    ragDocuments.forEach((doc) => {
      const key = doc.format.toUpperCase();
      const prev = formatCounts.get(key) || { docs: 0, words: 0, chunks: 0 };
      formatCounts.set(key, {
        docs: prev.docs + 1,
        words: prev.words + doc.wordCount,
        chunks: prev.chunks + doc.chunkCount,
      });
    });

    return {
      totalNodes,
      totalEdges,
      avgNodesPerLecture,
      activeUsers,
      adminUsers,
      educatorUsers,
      errorCount,
      warnCount,
      healthPct,
      donutSlices,
      circumference,
      orderedLectures,
      maxConceptCount,
      topInstitutions,
      logLevels,
      formatBreakdown: Array.from(formatCounts.entries()),
    };
  }, [filteredLectures, users, logs, ragDocuments]);

  const activeDonutSlice =
    metrics.donutSlices.find((s) => s.key === selectedLayoutSlice) || null;

  const handleExportReport = () => {
    const report = {
      generatedAt: new Date().toISOString(),
      subjectFilter,
      users: {
        total: users.length,
        active: metrics.activeUsers,
        admins: metrics.adminUsers,
        educators: metrics.educatorUsers,
      },
      lectures: {
        count: filteredLectures.length,
        totalNodes: metrics.totalNodes,
        totalEdges: metrics.totalEdges,
        avgNodesPerLecture: Number(metrics.avgNodesPerLecture),
        layoutBreakdown: metrics.donutSlices.map((s) => ({
          layout: s.key,
          count: s.count,
          percent: s.pct,
        })),
      },
      knowledgeBase: {
        documents: ragDocuments.length,
        chunks: ragChunkCount,
        formats: metrics.formatBreakdown,
      },
      telemetry: {
        totalEvents: logs.length,
        healthPercent: metrics.healthPct,
        levels: metrics.logLevels,
      },
    };
    const blob = new Blob([JSON.stringify(report, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `mindlinks-analytics-${Date.now()}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  // Precompute SVG polyline coordinates cleanly
  const chartW = 460;
  const chartH = 175;
  const padX = 28;
  const padY = 20;
  const trendCoords = metrics.orderedLectures.map((lecture, idx) => {
    const count = metrics.orderedLectures.length;
    const x =
      count <= 1
        ? chartW / 2
        : padX + (idx / (count - 1)) * (chartW - padX * 2);
    const yNodes =
      chartH - padY - ((lecture.nodeCount || 0) / metrics.maxConceptCount) * (chartH - padY * 2);
    const yEdges =
      chartH - padY - ((lecture.edges?.length || 0) / metrics.maxConceptCount) * (chartH - padY * 2);
    return { x, yNodes, yEdges, lecture };
  });

  const nodesPolyline = trendCoords.map((p) => `${p.x},${p.yNodes}`).join(' ');
  const edgesPolyline = trendCoords.map((p) => `${p.x},${p.yEdges}`).join(' ');
  const areaPolygon =
    trendCoords.length >= 2
      ? `${trendCoords[0].x},${chartH - padY} ${nodesPolyline} ${
          trendCoords[trendCoords.length - 1].x
        },${chartH - padY}`
      : '';

  const hoveredTrend = hoveredTrendIdx !== null ? trendCoords[hoveredTrendIdx] : null;

  if (!isAdmin) {
    return (
      <div
        role="alert"
        className="max-w-md mx-auto mt-10 p-6 rounded-2xl bg-slate-900 border border-rose-500/40 text-center space-y-3"
      >
        <div className="w-11 h-11 rounded-2xl bg-rose-500/15 border border-rose-500/30 flex items-center justify-center mx-auto">
          <Lock className="w-5 h-5 text-rose-400" />
        </div>
        <h2 className="text-base font-bold text-white">Access Restricted — Admin Only</h2>
        <p className="text-xs text-slate-400">
          Analytics and system visualizations are restricted to Administrator accounts.
        </p>
      </div>
    );
  }

  return (
    <div className="max-w-6xl space-y-6 animate-fadeIn">
      {/* Page Header & Controls */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-black text-white tracking-tight flex items-center gap-2.5">
            <BarChart3 className="w-6 h-6 text-purple-400" />
            <span>Analytics &amp; Visualizations</span>
            {jwtVerifiedAnalytics && (
              <span className="px-2 py-0.5 rounded-lg bg-emerald-500/15 border border-emerald-500/30 text-emerald-300 text-[10px] font-mono uppercase tracking-wider flex items-center gap-1">
                <ShieldCheck className="w-3 h-3" />
                Admin JWT Verified
              </span>
            )}
          </h1>
          <p className="text-xs text-slate-400 mt-0.5">
            Admin-only visual telemetry across concept maps, educator adoption, RAG documents, and system health.
            {serverOtpCount !== null ? ` • Active OTP challenges: ${serverOtpCount}` : ''}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <select
            aria-label="Filter analytics by subject"
            value={subjectFilter}
            onChange={(e) => setSubjectFilter(e.target.value)}
            className="px-3 py-1.5 rounded-xl bg-slate-900 border border-slate-700/80 text-xs font-semibold text-slate-200 outline-none focus:border-purple-500"
          >
            {uniqueSubjects.map((sub) => (
              <option key={sub} value={sub}>
                {sub === 'ALL' ? 'All Subjects' : sub}
              </option>
            ))}
          </select>

          <button
            type="button"
            onClick={onRefresh}
            className="px-3 py-1.5 rounded-xl bg-slate-900 border border-slate-700/80 hover:bg-slate-800 text-xs font-semibold text-slate-200 flex items-center gap-1.5 transition"
          >
            <RefreshCw className={`w-3.5 h-3.5 text-cyan-400 ${isRefreshing ? 'animate-spin' : ''}`} />
            <span>Refresh</span>
          </button>

          <button
            type="button"
            onClick={handleExportReport}
            className="px-3.5 py-1.5 rounded-xl bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-500 hover:to-indigo-500 text-xs font-bold text-white flex items-center gap-1.5 shadow-md transition"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Export Analytics</span>
          </button>
        </div>
      </div>

      {/* Top Real-Time Metric Tiles */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <button
          type="button"
          onClick={() => onJumpToTab('users')}
          className="text-left p-4 rounded-2xl bg-slate-900/90 border border-slate-800 hover:border-cyan-500/40 transition space-y-2"
        >
          <div className="flex items-center justify-between text-xs text-slate-400">
            <span className="font-semibold">Workspace Accounts</span>
            <Users className="w-4 h-4 text-cyan-400" />
          </div>
          <div className="text-2xl font-black text-white">
            {users.length}
            <span className="text-xs font-semibold text-emerald-400 ml-2">
              {metrics.activeUsers} active
            </span>
          </div>
          <div className="text-[11px] text-slate-400">
            {metrics.adminUsers} admin • {metrics.educatorUsers} educator
          </div>
        </button>

        <button
          type="button"
          onClick={() => onJumpToTab('lectures')}
          className="text-left p-4 rounded-2xl bg-slate-900/90 border border-slate-800 hover:border-indigo-500/40 transition space-y-2"
        >
          <div className="flex items-center justify-between text-xs text-slate-400">
            <span className="font-semibold">Concept Graph Density</span>
            <Layers className="w-4 h-4 text-indigo-400" />
          </div>
          <div className="text-2xl font-black text-white">
            {metrics.totalNodes}
            <span className="text-xs font-semibold text-indigo-300 ml-2">
              nodes • {metrics.totalEdges} links
            </span>
          </div>
          <div className="text-[11px] text-slate-400">
            Avg {metrics.avgNodesPerLecture} concepts across {filteredLectures.length} sessions
          </div>
        </button>

        <div className="p-4 rounded-2xl bg-slate-900/90 border border-slate-800 space-y-2">
          <div className="flex items-center justify-between text-xs text-slate-400">
            <span className="font-semibold">RAG Knowledge Store</span>
            <Database className="w-4 h-4 text-emerald-400" />
          </div>
          <div className="text-2xl font-black text-white">
            {ragDocuments.length}
            <span className="text-xs font-semibold text-emerald-300 ml-2">
              {ragDocuments.length === 1 ? 'file' : 'files'}
            </span>
          </div>
          <div className="text-[11px] text-slate-400">
            {ragChunkCount} vector chunks •{' '}
            {ragDocuments.reduce((s, d) => s + d.wordCount, 0)} words indexed
          </div>
        </div>

        <button
          type="button"
          onClick={() => onJumpToTab('logs')}
          className="text-left p-4 rounded-2xl bg-slate-900/90 border border-slate-800 hover:border-emerald-500/40 transition space-y-2"
        >
          <div className="flex items-center justify-between text-xs text-slate-400">
            <span className="font-semibold">Platform Health Rate</span>
            <Activity className="w-4 h-4 text-emerald-400" />
          </div>
          <div className="text-2xl font-black text-white">
            {metrics.healthPct}%
            <span
              className={`text-xs font-semibold ml-2 ${
                metrics.errorCount > 0 ? 'text-rose-400' : 'text-emerald-400'
              }`}
            >
              {metrics.errorCount} errors
            </span>
          </div>
          <div className="text-[11px] text-slate-400">
            {logs.length} telemetry events ({metrics.warnCount} warnings)
          </div>
        </button>
      </div>

      {/* Charts Row 1: Trend Chart + Layout Donut */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* SVG Trend Chart: Concepts & Connections per Lecture */}
        <div className="lg:col-span-7 p-5 rounded-2xl bg-slate-900/90 border border-slate-800 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-sm font-bold text-white flex items-center gap-2">
                <TrendingUp className="w-4 h-4 text-cyan-400" />
                <span>Concept &amp; Edge Growth Across Sessions</span>
              </h2>
              <p className="text-[11px] text-slate-400">
                Chronological distribution of diagram nodes vs relationship links per lecture
              </p>
            </div>
            <div className="flex items-center gap-3 text-[11px]">
              <span className="flex items-center gap-1.5 text-cyan-300 font-semibold">
                <span className="w-2.5 h-2.5 rounded-full bg-cyan-400 inline-block" /> Nodes
              </span>
              <span className="flex items-center gap-1.5 text-indigo-300 font-semibold">
                <span className="w-2.5 h-2.5 rounded-full bg-indigo-400 inline-block" /> Links
              </span>
            </div>
          </div>

          {trendCoords.length === 0 ? (
            <div className="h-44 rounded-xl bg-slate-950/60 border border-slate-800 flex items-center justify-center text-xs text-slate-500">
              No lecture sessions match the selected subject filter.
            </div>
          ) : (
            <div className="relative bg-slate-950/60 border border-slate-800/80 rounded-xl p-3">
              <svg viewBox={`0 0 ${chartW} ${chartH}`} className="w-full h-44 overflow-visible">
                <defs>
                  <linearGradient id="nodesAreaGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#06b6d4" stopOpacity="0.32" />
                    <stop offset="100%" stopColor="#06b6d4" stopOpacity="0.02" />
                  </linearGradient>
                </defs>

                {/* Horizontal Grid Reference Lines */}
                {[0.25, 0.5, 0.75, 1].map((frac) => {
                  const y = chartH - padY - frac * (chartH - padY * 2);
                  return (
                    <g key={frac}>
                      <line
                        x1={padX}
                        y1={y}
                        x2={chartW - padX}
                        y2={y}
                        stroke="#1e293b"
                        strokeDasharray="3 3"
                      />
                      <text x={4} y={y + 3} fill="#64748b" fontSize="9" fontFamily="monospace">
                        {Math.round(frac * metrics.maxConceptCount)}
                      </text>
                    </g>
                  );
                })}

                {areaPolygon && <polygon points={areaPolygon} fill="url(#nodesAreaGrad)" />}
                {nodesPolyline && (
                  <polyline
                    fill="none"
                    stroke="#22d3ee"
                    strokeWidth="2.5"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    points={nodesPolyline}
                  />
                )}
                {edgesPolyline && (
                  <polyline
                    fill="none"
                    stroke="#818cf8"
                    strokeWidth="2"
                    strokeDasharray="5 4"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    points={edgesPolyline}
                  />
                )}

                {trendCoords.map((pt, idx) => (
                  <g key={pt.lecture.id}>
                    <circle
                      cx={pt.x}
                      cy={pt.yEdges}
                      r={hoveredTrendIdx === idx ? 4.5 : 3}
                      fill="#818cf8"
                    />
                    <circle
                      cx={pt.x}
                      cy={pt.yNodes}
                      r={hoveredTrendIdx === idx ? 6 : 4}
                      fill="#22d3ee"
                      stroke="#0f172a"
                      strokeWidth="2"
                      className="cursor-pointer"
                      onMouseEnter={() => setHoveredTrendIdx(idx)}
                      onMouseLeave={() => setHoveredTrendIdx(null)}
                      onClick={() => onOpenLecture(pt.lecture)}
                    />
                    <text
                      x={pt.x}
                      y={chartH - 3}
                      textAnchor="middle"
                      fill="#94a3b8"
                      fontSize="9"
                    >
                      S{idx + 1}
                    </text>
                  </g>
                ))}
              </svg>

              {hoveredTrend && (
                <div className="mt-2 px-3 py-1.5 rounded-lg bg-slate-900 border border-cyan-500/30 text-[11px] flex flex-wrap items-center justify-between gap-2">
                  <span className="font-bold text-white truncate max-w-[260px]">
                    {hoveredTrend.lecture.title}
                  </span>
                  <span className="font-mono text-cyan-300">
                    {hoveredTrend.lecture.nodeCount} nodes • {hoveredTrend.lecture.edges?.length || 0} links
                  </span>
                </div>
              )}
            </div>
          )}
        </div>

        {/* Interactive SVG Donut Chart: Layout Modes */}
        <div className="lg:col-span-5 p-5 rounded-2xl bg-slate-900/90 border border-slate-800 space-y-4">
          <div>
            <h2 className="text-sm font-bold text-white flex items-center gap-2">
              <PieChart className="w-4 h-4 text-purple-400" />
              <span>Diagram Layout Mix</span>
            </h2>
            <p className="text-[11px] text-slate-400">
              Click or hover any segment to inspect visualization topology distribution
            </p>
          </div>

          {metrics.donutSlices.length === 0 ? (
            <div className="h-44 rounded-xl bg-slate-950/60 border border-slate-800 flex items-center justify-center text-xs text-slate-500">
              No diagram layout records yet.
            </div>
          ) : (
            <div className="flex flex-col sm:flex-row items-center gap-5">
              <div className="relative w-36 h-36 shrink-0 flex items-center justify-center">
                <svg viewBox="0 0 140 140" className="w-36 h-36 -rotate-90">
                  <circle
                    cx="70"
                    cy="70"
                    r="52"
                    fill="none"
                    stroke="#0f172a"
                    strokeWidth="18"
                  />
                  {metrics.donutSlices.map((slice) => {
                    const isSelected = selectedLayoutSlice === slice.key;
                    return (
                      <circle
                        key={slice.key}
                        cx="70"
                        cy="70"
                        r="52"
                        fill="none"
                        stroke={slice.color}
                        strokeWidth={isSelected ? 21 : 18}
                        strokeDasharray={slice.dashArray}
                        strokeDashoffset={slice.dashOffset}
                        className="cursor-pointer transition-all duration-200"
                        onClick={() =>
                          setSelectedLayoutSlice((prev) =>
                            prev === slice.key ? null : slice.key
                          )
                        }
                      />
                    );
                  })}
                </svg>
                <div className="absolute inset-0 flex flex-col items-center justify-center text-center pointer-events-none">
                  <span className="text-lg font-black text-white">
                    {activeDonutSlice ? `${activeDonutSlice.pct}%` : filteredLectures.length}
                  </span>
                  <span className="text-[10px] text-slate-400 uppercase tracking-wider font-semibold">
                    {activeDonutSlice ? activeDonutSlice.key : 'Sessions'}
                  </span>
                </div>
              </div>

              <div className="flex-1 w-full space-y-2">
                {metrics.donutSlices.map((slice) => {
                  const isSelected = selectedLayoutSlice === slice.key;
                  return (
                    <button
                      key={slice.key}
                      type="button"
                      onClick={() =>
                        setSelectedLayoutSlice((prev) =>
                          prev === slice.key ? null : slice.key
                        )
                      }
                      className={`w-full px-3 py-2 rounded-xl border text-left text-xs flex items-center justify-between transition ${
                        isSelected
                          ? 'bg-slate-800 border-purple-500/60 text-white'
                          : 'bg-slate-950/60 border-slate-800 text-slate-300 hover:border-slate-700'
                      }`}
                    >
                      <span className="flex items-center gap-2 font-semibold">
                        <span className={`w-2.5 h-2.5 rounded-full ${slice.dot}`} />
                        <span>{slice.label}</span>
                      </span>
                      <span className="font-mono text-[11px] text-slate-400">
                        {slice.count} ({slice.pct}%)
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Charts Row 2: Top Lectures Bar Chart + Telemetry & Governance Matrix */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* Lecture Complexity Horizontal Bar Visualization */}
        <div className="lg:col-span-6 p-5 rounded-2xl bg-slate-900/90 border border-slate-800 space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-sm font-bold text-white flex items-center gap-2">
                <BookOpen className="w-4 h-4 text-indigo-400" />
                <span>Lecture Map Complexity</span>
              </h2>
              <p className="text-[11px] text-slate-400">
                Top sessions ranked by extracted nodes and structural connections
              </p>
            </div>
            <button
              type="button"
              onClick={() => onJumpToTab('lectures')}
              className="text-xs font-semibold text-cyan-400 hover:underline"
            >
              Open Archive →
            </button>
          </div>

          <div className="space-y-3">
            {filteredLectures
              .slice()
              .sort((a, b) => b.nodeCount - a.nodeCount)
              .slice(0, 5)
              .map((session) => {
                const edgeCount = session.edges?.length || 0;
                const maxBar = Math.max(
                  1,
                  ...filteredLectures.map((l) => Math.max(l.nodeCount || 0, l.edges?.length || 0))
                );
                const nodePct = Math.round(((session.nodeCount || 0) / maxBar) * 100);
                const edgePct = Math.round((edgeCount / maxBar) * 100);

                return (
                  <div
                    key={session.id}
                    className="p-3 rounded-xl bg-slate-950/60 border border-slate-800/80 space-y-2"
                  >
                    <div className="flex items-center justify-between gap-2 text-xs">
                      <span className="font-bold text-white truncate">{session.title}</span>
                      <button
                        type="button"
                        onClick={() => onOpenLecture(session)}
                        className="text-[11px] font-bold text-indigo-300 hover:text-indigo-200 shrink-0"
                      >
                        Load Map
                      </button>
                    </div>
                    <div className="space-y-1.5 text-[10px] font-mono">
                      <div className="flex items-center gap-2">
                        <span className="w-12 text-cyan-300">{session.nodeCount} nodes</span>
                        <div className="flex-1 h-2 rounded-full bg-slate-900 overflow-hidden">
                          <div
                            className="h-full rounded-full bg-gradient-to-r from-cyan-500 to-indigo-500"
                            style={{ width: `${Math.max(8, nodePct)}%` }}
                          />
                        </div>
                      </div>
                      <div className="flex items-center gap-2">
                        <span className="w-12 text-purple-300">{edgeCount} links</span>
                        <div className="flex-1 h-2 rounded-full bg-slate-900 overflow-hidden">
                          <div
                            className="h-full rounded-full bg-gradient-to-r from-purple-500 to-pink-500"
                            style={{ width: `${Math.max(8, edgePct)}%` }}
                          />
                        </div>
                      </div>
                    </div>
                  </div>
                );
              })}
            {filteredLectures.length === 0 && (
              <div className="text-xs text-slate-500 py-6 text-center">
                No sessions saved for this filter.
              </div>
            )}
          </div>
        </div>

        {/* System Logs & User/RAG Governance Breakdown */}
        <div className="lg:col-span-6 space-y-5">
          {/* Telemetry Signal Breakdown */}
          <div className="p-5 rounded-2xl bg-slate-900/90 border border-slate-800 space-y-3.5">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-bold text-white flex items-center gap-2">
                <Shield className="w-4 h-4 text-emerald-400" />
                <span>Telemetry Signal Breakdown</span>
              </h2>
              <button
                type="button"
                onClick={() => onJumpToTab('logs')}
                className="text-xs font-semibold text-purple-300 hover:underline"
              >
                Inspect Logs →
              </button>
            </div>

            <div className="space-y-2.5">
              {metrics.logLevels.map((item) => {
                const st = LOG_LEVEL_STYLE[item.level];
                return (
                  <div key={item.level} className="space-y-1 text-xs">
                    <div className="flex items-center justify-between">
                      <span
                        className={`px-2 py-0.5 rounded border text-[10px] font-mono font-bold ${st.bg} ${st.text}`}
                      >
                        {item.level}
                      </span>
                      <span className="font-mono text-[11px] text-slate-400">
                        {item.count} events ({item.pct}%)
                      </span>
                    </div>
                    <div className="h-2 rounded-full bg-slate-950 border border-slate-800 overflow-hidden">
                      <div
                        className={`h-full rounded-full ${st.bar}`}
                        style={{ width: `${item.count > 0 ? Math.max(4, item.pct) : 0}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Institutions & Uploaded Document Types */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="p-4 rounded-2xl bg-slate-900/90 border border-slate-800 space-y-2.5">
              <h3 className="text-xs font-bold uppercase tracking-wider text-slate-300 flex items-center gap-1.5">
                <Building2 className="w-3.5 h-3.5 text-cyan-400" />
                <span>Institutions</span>
              </h3>
              <div className="space-y-1.5 text-xs">
                {metrics.topInstitutions.map(([inst, count]) => (
                  <div
                    key={inst}
                    className="flex items-center justify-between text-slate-300 bg-slate-950/60 border border-slate-800/70 rounded-lg px-2.5 py-1.5"
                  >
                    <span className="truncate pr-2">{inst}</span>
                    <span className="font-mono text-cyan-300 font-bold">{count}</span>
                  </div>
                ))}
              </div>
            </div>

            <div className="p-4 rounded-2xl bg-slate-900/90 border border-slate-800 space-y-2.5">
              <h3 className="text-xs font-bold uppercase tracking-wider text-slate-300 flex items-center gap-1.5">
                <FileText className="w-3.5 h-3.5 text-emerald-400" />
                <span>RAG File Formats</span>
              </h3>
              <div className="space-y-1.5 text-xs">
                {metrics.formatBreakdown.length === 0 ? (
                  <p className="text-[11px] text-slate-500">
                    No uploaded PDF, Word, or PPTX documents indexed yet.
                  </p>
                ) : (
                  metrics.formatBreakdown.map(([fmt, stats]) => (
                    <div
                      key={fmt}
                      className="flex items-center justify-between text-slate-300 bg-slate-950/60 border border-slate-800/70 rounded-lg px-2.5 py-1.5"
                    >
                      <span className="font-mono font-bold text-emerald-300">{fmt}</span>
                      <span className="font-mono text-[11px] text-slate-400">
                        {stats.docs} docs • {stats.chunks} chunks
                      </span>
                    </div>
                  ))
                )}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
