import React from 'react';
import { Mic, MicOff } from 'lucide-react';

interface AudioVisualizerProps {
  isListening: boolean;
  audioLevel: number;
  frequencies: number[];
  isPausedAutoDrawing: boolean;
}

export const AudioVisualizer: React.FC<AudioVisualizerProps> = ({
  isListening,
  audioLevel,
  frequencies,
  isPausedAutoDrawing,
}) => {
  const isSpeaking = audioLevel > 8 && isListening;

  return (
    <div className="flex items-center gap-3 px-3 py-1.5 rounded-xl bg-slate-900/80 border border-slate-700/60 shadow-inner">
      {/* Microphone status icon */}
      <div
        className={`w-7 h-7 rounded-lg flex items-center justify-center transition-colors ${
          isListening
            ? isPausedAutoDrawing
              ? 'bg-amber-500/20 text-amber-400'
              : 'bg-emerald-500/20 text-emerald-400'
            : 'bg-slate-800 text-slate-500'
        }`}
      >
        {isListening ? (
          <Mic className={`w-4 h-4 ${isSpeaking ? 'animate-pulse' : ''}`} />
        ) : (
          <MicOff className="w-4 h-4" />
        )}
      </div>

      {/* 8-band Frequency Equalizer Visualizer */}
      <div className="flex items-end gap-1 h-5 w-24 px-1" title={`Audio Level: ${audioLevel}%`}>
        {Array.from({ length: 8 }).map((_, i) => {
          const rawBand = frequencies[i] ?? 0;
          // Calculate dynamic bar height
          const heightPct = isListening
            ? Math.max(15, Math.min(100, isSpeaking ? rawBand * 1.1 + Math.random() * 15 : 12))
            : 8;

          return (
            <div
              key={i}
              className={`w-1.5 rounded-full transition-all duration-75 ${
                isListening
                  ? isPausedAutoDrawing
                    ? 'bg-amber-400'
                    : isSpeaking
                    ? 'bg-gradient-to-t from-blue-500 to-emerald-400'
                    : 'bg-slate-600'
                  : 'bg-slate-700'
              }`}
              style={{
                height: `${heightPct}%`,
              }}
            />
          );
        })}
      </div>

      {/* Activity Label */}
      <div className="flex flex-col text-[11px] leading-tight">
        <span
          className={`font-semibold ${
            isListening
              ? isPausedAutoDrawing
                ? 'text-amber-400'
                : isSpeaking
                ? 'text-emerald-400'
                : 'text-blue-400'
              : 'text-slate-400'
          }`}
        >
          {isListening
            ? isPausedAutoDrawing
              ? 'Paused'
              : isSpeaking
              ? 'Speaking'
              : 'Listening...'
            : 'Muted'}
        </span>
        <span className="text-[9px] text-slate-400 font-mono">
          {isListening ? `${Math.round(audioLevel)} dB` : 'Ready'}
        </span>
      </div>
    </div>
  );
};
