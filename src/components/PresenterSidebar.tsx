import React, { useState } from 'react';
import type { TranscriptSegment, LectureScenario } from '../types';
import { LECTURE_SCENARIOS } from '../data/lectureScenarios';
import {
  Play,
  Square,
  BookOpen,
  Send,
  Sparkles,
  HelpCircle,
  FileText,
  Volume2,
  Gauge,
  CheckCircle2,
  ChevronLeft,
  Menu,
  History,
} from 'lucide-react';

interface PresenterSidebarProps {
  transcriptHistory: TranscriptSegment[];
  interimTranscript: string;
  isListening: boolean;
  isSimulating: boolean;
  activeScenarioId: string | null;
  isOpen: boolean;
  onToggleOpen: () => void;
  onStartSimulation: (scenario: LectureScenario) => void;
  onStopSimulation: () => void;
  onSubmitManualText: (text: string) => void;
  onSelectScenario: (scenario: LectureScenario) => void;
  onOpenHistory?: () => void;
}

export const PresenterSidebar: React.FC<PresenterSidebarProps> = ({
  transcriptHistory,
  interimTranscript,
  isListening,
  isSimulating,
  activeScenarioId,
  isOpen,
  onToggleOpen,
  onStartSimulation,
  onStopSimulation,
  onSubmitManualText,
  onSelectScenario,
  onOpenHistory,
}) => {
  const [activeTab, setActiveTab] = useState<'scenarios' | 'transcript' | 'guide'>('scenarios');
  const [manualInput, setManualInput] = useState<string>('');

  const activeScenario =
    LECTURE_SCENARIOS.find((s) => s.id === activeScenarioId) || LECTURE_SCENARIOS[0];

  const handleManualSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (manualInput.trim()) {
      onSubmitManualText(manualInput.trim());
      setManualInput('');
    }
  };

  // Calculate live speech metrics
  const totalWords = transcriptHistory.reduce((acc, t) => acc + t.text.split(' ').length, 0);
  const totalNodesCreated = transcriptHistory.reduce((acc, t) => acc + (t.extractedCount || 0), 0);

  if (!isOpen) {
    return (
      <div className="h-full w-14 border-r border-slate-800 bg-slate-950/95 flex flex-col items-center py-3.5 px-1.5 z-20 space-y-3 select-none shrink-0">
        {/* Hamburger Toggle Button */}
        <button
          onClick={onToggleOpen}
          title="Expand Presenter Console (Menu)"
          className="p-2.5 rounded-xl bg-slate-900 border border-slate-700/80 text-cyan-400 hover:text-white hover:bg-slate-800 transition shadow-lg"
        >
          <Menu className="w-4 h-4" />
        </button>

        <div className="w-8 h-[1px] bg-slate-800" />

        {/* Icon Vertical Dock (Replaces Blank Bar) */}
        <div className="flex flex-col items-center gap-2">
          <button
            onClick={() => {
              setActiveTab('scenarios');
              onToggleOpen();
            }}
            title="Lecture Presets"
            className="p-2.5 rounded-xl text-slate-400 hover:text-white hover:bg-slate-900 border border-transparent hover:border-slate-800 transition"
          >
            <BookOpen className="w-4 h-4 text-indigo-400" />
          </button>

          <button
            onClick={() => {
              setActiveTab('transcript');
              onToggleOpen();
            }}
            title="Live Transcript Buffer"
            className="p-2.5 rounded-xl text-slate-400 hover:text-white hover:bg-slate-900 border border-transparent hover:border-slate-800 transition"
          >
            <FileText className="w-4 h-4 text-emerald-400" />
          </button>

          <button
            onClick={() => {
              setActiveTab('guide');
              onToggleOpen();
            }}
            title="Speech Patterns Guide"
            className="p-2.5 rounded-xl text-slate-400 hover:text-white hover:bg-slate-900 border border-transparent hover:border-slate-800 transition"
          >
            <HelpCircle className="w-4 h-4 text-cyan-400" />
          </button>

          {onOpenHistory && (
            <button
              onClick={onOpenHistory}
              title="Lecture History"
              className="p-2.5 rounded-xl text-slate-400 hover:text-white hover:bg-slate-900 border border-transparent hover:border-slate-800 transition"
            >
              <History className="w-4 h-4 text-purple-400" />
            </button>
          )}
        </div>

        {/* Bottom Status Dot */}
        <div className="mt-auto flex flex-col items-center gap-1">
          <span
            className={`w-2 h-2 rounded-full ${
              isListening ? 'bg-red-500 animate-ping' : 'bg-slate-700'
            }`}
          />
        </div>
      </div>
    );
  }

  return (
    <div className="w-[330px] lg:w-[350px] h-full flex flex-col bg-slate-950/95 border-r border-slate-800/80 text-slate-200 select-none z-20 transition-all duration-300 shrink-0">
      {/* Sidebar Header & Tab Switcher */}
      <div className="p-3.5 border-b border-slate-800/80 bg-slate-950">
        <div className="flex items-center justify-between mb-2.5">
          <div className="flex items-center gap-2">
            <button
              onClick={onToggleOpen}
              title="Minimize Console"
              className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition"
            >
              <Menu className="w-4 h-4 text-cyan-400" />
            </button>
            <h2 className="text-xs font-bold uppercase tracking-wider text-slate-300">
              Presenter Console
            </h2>
          </div>
          <div className="flex items-center gap-1.5">
            <span className="text-[10px] px-2 py-0.5 rounded-full bg-slate-900 text-slate-400 border border-slate-800 font-mono">
              {totalNodesCreated} nodes
            </span>
            <button
              onClick={onToggleOpen}
              title="Collapse Console"
              className="p-1 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Navigation Tabs */}
        <div className="grid grid-cols-4 gap-1 bg-slate-900/90 p-1 rounded-xl border border-slate-800 text-xs">
          <button
            onClick={() => setActiveTab('scenarios')}
            className={`py-1.5 px-1.5 rounded-lg font-semibold flex items-center justify-center gap-1 transition ${
              activeTab === 'scenarios'
                ? 'bg-gradient-to-r from-blue-600 to-indigo-600 text-white shadow-md'
                : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/60'
            }`}
          >
            <BookOpen className="w-3.5 h-3.5" />
            <span className="truncate">Lectures</span>
          </button>
          <button
            onClick={() => setActiveTab('transcript')}
            className={`py-1.5 px-1.5 rounded-lg font-semibold flex items-center justify-center gap-1 transition ${
              activeTab === 'transcript'
                ? 'bg-gradient-to-r from-blue-600 to-indigo-600 text-white shadow-md'
                : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/60'
            }`}
          >
            <FileText className="w-3.5 h-3.5" />
            <span className="truncate">Buffer</span>
          </button>
          <button
            onClick={() => setActiveTab('guide')}
            className={`py-1.5 px-1.5 rounded-lg font-semibold flex items-center justify-center gap-1 transition ${
              activeTab === 'guide'
                ? 'bg-gradient-to-r from-blue-600 to-indigo-600 text-white shadow-md'
                : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/60'
            }`}
          >
            <HelpCircle className="w-3.5 h-3.5" />
            <span className="truncate">Guide</span>
          </button>
          {onOpenHistory && (
            <button
              onClick={onOpenHistory}
              title="Open Lecture History Archive"
              className="py-1.5 px-1.5 rounded-lg font-semibold flex items-center justify-center gap-1 transition text-slate-400 hover:text-purple-300 hover:bg-purple-950/40"
            >
              <History className="w-3.5 h-3.5 text-purple-400" />
              <span className="truncate">History</span>
            </button>
          )}
        </div>
      </div>

      {/* Main Tab Content Area */}
      <div className="flex-1 overflow-y-auto p-3.5 space-y-3.5">
        {/* TAB 1: PRESET LECTURE SCENARIOS & TELEPROMPTER */}
        {activeTab === 'scenarios' && (
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-slate-300">Interactive Lecture Presets</span>
              {isSimulating && (
                <button
                  onClick={onStopSimulation}
                  className="px-2 py-0.5 rounded text-xs bg-red-500/20 text-red-400 hover:bg-red-500/30 flex items-center gap-1"
                >
                  <Square className="w-3 h-3" /> Stop
                </button>
              )}
            </div>

            {/* Scenario Cards */}
            <div className="space-y-2">
              {LECTURE_SCENARIOS.map((scenario) => {
                const isSelected = activeScenario.id === scenario.id;
                const isRunningThis = isSimulating && isSelected;

                return (
                  <div
                    key={scenario.id}
                    onClick={() => onSelectScenario(scenario)}
                    className={`p-3 rounded-2xl border transition cursor-pointer ${
                      isSelected
                        ? 'bg-slate-900/90 border-cyan-500/60 shadow-lg ring-1 ring-cyan-500/30'
                        : 'bg-slate-900/40 border-slate-800/80 hover:border-slate-700 hover:bg-slate-900/70'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <span className="text-[10px] font-bold text-cyan-400 uppercase tracking-wider">
                          {scenario.subject}
                        </span>
                        <h4 className="text-sm font-bold text-slate-100 leading-tight mt-0.5">
                          {scenario.title}
                        </h4>
                      </div>
                      <span className="text-[10px] font-mono text-slate-400 bg-slate-950 px-2 py-0.5 rounded-full border border-slate-800">
                        {scenario.durationApprox}
                      </span>
                    </div>

                    <p className="text-xs text-slate-400 mt-1.5 line-clamp-2 leading-relaxed">
                      {scenario.description}
                    </p>

                    {/* Simulation Play Button */}
                    <div className="mt-2.5 pt-2 border-t border-slate-800/60 flex items-center justify-between">
                      <span className="text-[11px] text-slate-400 font-mono">
                        {scenario.sentences.length} sentences
                      </span>

                      {isRunningThis ? (
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            onStopSimulation();
                          }}
                          className="px-3 py-1 rounded-xl text-xs font-bold bg-red-600 hover:bg-red-500 text-white flex items-center gap-1.5 transition shadow-sm"
                        >
                          <Square className="w-3 h-3" />
                          <span>Stop Demo</span>
                        </button>
                      ) : (
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            onStartSimulation(scenario);
                          }}
                          className="px-3 py-1 rounded-xl text-xs font-bold bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 text-white flex items-center gap-1.5 transition shadow-sm"
                        >
                          <Play className="w-3 h-3 fill-white" />
                          <span>Play Demo</span>
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Teleprompter Script Preview for Selected Scenario */}
            {activeScenario && (
              <div className="p-3.5 rounded-2xl bg-slate-950/90 border border-slate-800/90 shadow-inner">
                <div className="flex items-center justify-between mb-2.5">
                  <span className="text-xs font-bold text-slate-200 flex items-center gap-1.5">
                    <FileText className="w-3.5 h-3.5 text-cyan-400" />
                    Teleprompter Script
                  </span>
                  <span className="text-[10px] text-slate-500">Click line to simulate speech</span>
                </div>
                <div className="space-y-2 text-xs">
                  {activeScenario.sentences.map((st, i) => (
                    <div
                      key={i}
                      onClick={() => onSubmitManualText(st.text)}
                      className="p-2.5 rounded-xl bg-slate-900/70 hover:bg-cyan-950/40 border border-slate-800 hover:border-cyan-500/50 transition cursor-pointer flex items-start gap-2.5 group"
                    >
                      <span className="text-[10px] font-mono text-slate-500 mt-0.5">
                        {i + 1}.
                      </span>
                      <div className="flex-1">
                        <p className="text-slate-200 leading-snug group-hover:text-white transition">
                          {st.text}
                        </p>
                        {st.explanation && (
                          <span className="text-[10px] text-emerald-400/90 block mt-1">
                            ↳ {st.explanation}
                          </span>
                        )}
                      </div>
                      <Volume2 className="w-3.5 h-3.5 text-slate-500 group-hover:text-cyan-400 shrink-0 mt-0.5 transition" />
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}

        {/* TAB 2: LIVE TRANSCRIPT LOG & ACTIVE RECOGNITION */}
        {activeTab === 'transcript' && (
          <div className="space-y-3.5">
            {/* Live Streaming Audio Subtitle Ribbon */}
            <div className="p-3.5 rounded-2xl bg-slate-950/90 border border-cyan-500/40 shadow-lg">
              <div className="flex items-center justify-between text-xs text-slate-400 mb-2">
                <span className="flex items-center gap-1.5 font-bold text-cyan-300">
                  <span className="w-2 h-2 rounded-full bg-emerald-400 animate-ping" />
                  Live Audio Buffer
                </span>
                <span className="text-[10px] font-mono text-slate-400">
                  {isListening ? 'Streaming active' : 'Ready'}
                </span>
              </div>
              <p
                className={`text-sm italic leading-relaxed min-h-[44px] ${
                  interimTranscript ? 'text-cyan-100 font-medium' : 'text-slate-500'
                }`}
              >
                {interimTranscript
                  ? `"${interimTranscript}..."`
                  : isListening
                  ? 'Listening for teacher voice explanation...'
                  : 'Start microphone or run demo to begin recording.'}
              </p>
            </div>

            {/* Speaking Stats Pill */}
            <div className="grid grid-cols-2 gap-2 p-2.5 rounded-xl bg-slate-900/60 border border-slate-800 text-xs">
              <div className="flex items-center gap-2">
                <Gauge className="w-4 h-4 text-cyan-400" />
                <div>
                  <span className="text-[10px] text-slate-400 block">Total Spoken</span>
                  <span className="font-bold text-white">{totalWords} words</span>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                <div>
                  <span className="text-[10px] text-slate-400 block">Entities Found</span>
                  <span className="font-bold text-emerald-400">{totalNodesCreated} nodes</span>
                </div>
              </div>
            </div>

            {/* Confirmed Sentences History */}
            <div className="space-y-2">
              <span className="text-xs font-bold text-slate-300 block">
                Structured Sentence History
              </span>
              {transcriptHistory.length === 0 ? (
                <div className="p-6 text-center text-xs text-slate-500 border border-dashed border-slate-800 rounded-2xl">
                  No sentences logged yet. Speak into the mic or click any teleprompter line!
                </div>
              ) : (
                transcriptHistory.map((seg) => (
                  <div
                    key={seg.id}
                    className="p-3 rounded-2xl bg-slate-900/80 border border-slate-800 text-xs space-y-1.5 hover:border-slate-700 transition"
                  >
                    <div className="flex items-center justify-between text-[10px] text-slate-500 font-mono">
                      <span>{new Date(seg.timestamp).toLocaleTimeString()}</span>
                      {seg.patternType && (
                        <span className="px-2 py-0.5 rounded-full bg-cyan-500/20 text-cyan-300 uppercase font-bold text-[9px]">
                          {seg.patternType}
                        </span>
                      )}
                    </div>
                    <p className="text-slate-200 leading-snug">{seg.text}</p>
                    {seg.extractedCount > 0 && (
                      <span className="text-[10px] text-emerald-400 font-semibold flex items-center gap-1">
                        ✓ Generated {seg.extractedCount} visual concept nodes
                      </span>
                    )}
                  </div>
                ))
              )}
            </div>
          </div>
        )}

        {/* TAB 3: SPOKEN PATTERN GUIDE FOR EDUCATORS */}
        {activeTab === 'guide' && (
          <div className="space-y-3.5 text-xs">
            <div className="p-3.5 rounded-2xl bg-gradient-to-tr from-cyan-500/10 via-indigo-500/10 to-emerald-500/10 border border-cyan-500/30">
              <h4 className="font-bold text-cyan-300 flex items-center gap-1.5 mb-1 text-sm">
                <Sparkles className="w-4 h-4 text-cyan-400" /> Natural Speech Triggers
              </h4>
              <p className="text-slate-300 text-[11px] leading-relaxed">
                Speak naturally as you explain lessons to your class! MindLinks.ai listens for structural indicators and formats diagrams automatically.
              </p>
            </div>

            {/* Pattern Cheat Sheet */}
            <div className="space-y-2">
              <div className="p-3 rounded-xl bg-slate-900/70 border border-slate-800">
                <span className="font-bold text-indigo-400 block mb-0.5">1. Taxonomies & Trees</span>
                <p className="text-slate-300 text-[11px] mb-1">
                  "There are 2 main types of database, relational and non-relational"
                </p>
                <span className="text-[10px] text-slate-400 font-mono">
                  Triggers: "types of", "categories of", "divided into", "consists of"
                </span>
              </div>

              <div className="p-3 rounded-xl bg-slate-900/70 border border-slate-800">
                <span className="font-bold text-emerald-400 block mb-0.5">2. Sequential Pipelines</span>
                <p className="text-slate-300 text-[11px] mb-1">
                  "First we ingest data, then we clean the data, and finally we deploy"
                </p>
                <span className="text-[10px] text-slate-400 font-mono">
                  Triggers: "first... then... next... finally", "step 1, step 2"
                </span>
              </div>

              <div className="p-3 rounded-xl bg-slate-900/70 border border-slate-800">
                <span className="font-bold text-cyan-400 block mb-0.5">3. Comparisons & Contrast</span>
                <p className="text-slate-300 text-[11px] mb-1">
                  "SQL vs NoSQL" or "Difference between Monolith and Microservices"
                </p>
                <span className="text-[10px] text-slate-400 font-mono">
                  Triggers: "vs", "versus", "difference between", "while", "on the other hand"
                </span>
              </div>

              <div className="p-3 rounded-xl bg-slate-900/70 border border-slate-800">
                <span className="font-bold text-rose-400 block mb-0.5">4. Cause and Effect</span>
                <p className="text-slate-300 text-[11px] mb-1">
                  "High latency causes timeouts, which leads to service downtime"
                </p>
                <span className="text-[10px] text-slate-400 font-mono">
                  Triggers: "causes", "leads to", "results in", "triggers"
                </span>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Manual Prompt Input Bar at Bottom */}
      <div className="p-3 border-t border-slate-800/80 bg-slate-950">
        <form onSubmit={handleManualSubmit} className="relative flex items-center">
          <input
            type="text"
            value={manualInput}
            onChange={(e) => setManualInput(e.target.value)}
            placeholder="Type or test any teaching statement..."
            className="w-full text-xs py-2.5 pl-3 pr-10 bg-slate-900 border border-slate-700/80 rounded-xl text-white placeholder-slate-500 outline-none focus:border-cyan-500 transition shadow-inner"
          />
          <button
            type="submit"
            disabled={!manualInput.trim()}
            title="Submit Sentence"
            aria-label="Submit sentence"
            className="absolute right-2 p-1 rounded-lg text-slate-400 hover:text-cyan-400 disabled:opacity-30 transition"
          >
            <Send className="w-4 h-4" />
          </button>
        </form>
      </div>
    </div>
  );
};
