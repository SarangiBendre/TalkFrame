import React, { useState } from 'react';
import { X, Check, Palette, Grid, Sparkles } from 'lucide-react';

export interface BackgroundPreset {
  id: string;
  name: string;
  color: string;
  isDark: boolean;
  isChroma?: boolean;
}

export const CANVAS_BG_PRESETS: BackgroundPreset[] = [
  { id: 'space', name: 'Deep Space', color: '#070b14', isDark: true },
  { id: 'obsidian', name: 'Obsidian Black', color: '#09090b', isDark: true },
  { id: 'midnight', name: 'Midnight Navy', color: '#0f172a', isDark: true },
  { id: 'slate', name: 'Slate Studio', color: '#1e293b', isDark: true },
  { id: 'charcoal', name: 'Warm Charcoal', color: '#18181b', isDark: true },
  { id: 'pine', name: 'Deep Forest', color: '#052e16', isDark: true },
  { id: 'light', name: 'Clean White', color: '#ffffff', isDark: false },
  { id: 'sepia', name: 'Warm Parchment', color: '#fefcf6', isDark: false },
  { id: 'chroma', name: 'OBS Green Screen', color: '#00ff00', isDark: false, isChroma: true },
];

export function isColorLight(hexColor: string): boolean {
  if (!hexColor) return false;
  let hex = hexColor.replace('#', '');
  if (hex.length === 3) {
    hex = hex.split('').map((c) => c + c).join('');
  }
  if (hex.length !== 6) return false;
  const r = parseInt(hex.substring(0, 2), 16) || 0;
  const g = parseInt(hex.substring(2, 4), 16) || 0;
  const b = parseInt(hex.substring(4, 6), 16) || 0;
  // Perceived luminance formula (ITU-R BT.709)
  const luminance = (0.2126 * r + 0.7152 * g + 0.0722 * b) / 255;
  return luminance > 0.55;
}

interface CanvasStylePopoverProps {
  isOpen: boolean;
  onClose: () => void;
  currentColor: string;
  currentGrid: 'dots' | 'grid' | 'none';
  onChangeColor: (color: string) => void;
  onChangeGrid: (grid: 'dots' | 'grid' | 'none') => void;
}

export const CanvasStylePopover: React.FC<CanvasStylePopoverProps> = ({
  isOpen,
  onClose,
  currentColor,
  currentGrid,
  onChangeColor,
  onChangeGrid,
}) => {
  const [customHex, setCustomHex] = useState(currentColor || '#070b14');

  if (!isOpen) return null;

  const handleCustomHexChange = (val: string) => {
    setCustomHex(val);
    if (/^#[0-9A-Fa-f]{6}$/.test(val) || /^#[0-9A-Fa-f]{3}$/.test(val)) {
      onChangeColor(val);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm animate-fadeIn"
      onClick={onClose}
    >
      <div
        className="w-full max-w-sm bg-slate-900 border border-slate-700/80 rounded-2xl shadow-2xl p-5 text-slate-100 select-none animate-pop-in space-y-4"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between border-b border-slate-800 pb-3">
          <div className="flex items-center gap-2">
            <div className="p-2 rounded-xl bg-cyan-500/10 text-cyan-400">
              <Palette className="w-4 h-4" />
            </div>
            <div>
              <h3 className="font-bold text-sm text-white">Canvas Background & Style</h3>
              <p className="text-[11px] text-slate-400">Customize color and grid pattern</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Section 1: Color Presets */}
        <div className="space-y-2">
          <label className="text-xs font-semibold text-slate-300 flex items-center justify-between">
            <span>Color Presets</span>
            <span className="text-[10px] text-slate-400 font-mono uppercase">{currentColor}</span>
          </label>
          <div className="grid grid-cols-3 gap-2">
            {CANVAS_BG_PRESETS.map((preset) => {
              const isSelected = currentColor.toLowerCase() === preset.color.toLowerCase();
              return (
                <button
                  key={preset.id}
                  onClick={() => {
                    onChangeColor(preset.color);
                    setCustomHex(preset.color);
                  }}
                  className={`p-2 rounded-xl flex items-center gap-2 border text-left transition-all ${
                    isSelected
                      ? 'border-cyan-400 ring-2 ring-cyan-400/40 bg-slate-800/80 shadow-md'
                      : 'border-slate-800 hover:border-slate-700 bg-slate-950/60 hover:bg-slate-800/40'
                  }`}
                >
                  <span
                    className="w-4 h-4 rounded-full border border-white/20 shrink-0 flex items-center justify-center shadow-inner"
                    style={{ backgroundColor: preset.color }}
                  >
                    {isSelected && (
                      <Check
                        className={`w-2.5 h-2.5 ${preset.isDark ? 'text-white' : 'text-slate-900'}`}
                      />
                    )}
                  </span>
                  <span className="text-[11px] font-medium text-slate-200 truncate">
                    {preset.name}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Section 2: Custom Color Wheel Picker */}
        <div className="space-y-2 pt-1 border-t border-slate-800">
          <label className="text-xs font-semibold text-slate-300 flex items-center gap-1.5">
            <Sparkles className="w-3.5 h-3.5 text-cyan-400" />
            <span>Custom Color Picker</span>
          </label>
          <div className="flex items-center gap-2.5">
            <div className="relative w-10 h-10 rounded-xl overflow-hidden border border-slate-700 cursor-pointer shadow-inner shrink-0">
              <input
                type="color"
                value={currentColor}
                onChange={(e) => {
                  onChangeColor(e.target.value);
                  setCustomHex(e.target.value);
                }}
                className="absolute -inset-2 w-14 h-14 cursor-pointer"
              />
            </div>
            <div className="flex-1">
              <input
                type="text"
                value={customHex}
                onChange={(e) => handleCustomHexChange(e.target.value)}
                placeholder="#070b14"
                maxLength={7}
                className="w-full text-xs font-mono py-2 px-3 bg-slate-950 border border-slate-700 rounded-xl text-white outline-none focus:border-cyan-500 uppercase tracking-wider"
              />
            </div>
          </div>
        </div>

        {/* Section 3: Grid Pattern Switcher */}
        <div className="space-y-2 pt-1 border-t border-slate-800">
          <label className="text-xs font-semibold text-slate-300 flex items-center gap-1.5">
            <Grid className="w-3.5 h-3.5 text-cyan-400" />
            <span>Grid Texture</span>
          </label>
          <div className="grid grid-cols-3 gap-2">
            {[
              { id: 'dots', label: 'Dot Matrix' },
              { id: 'grid', label: 'Grid Lines' },
              { id: 'none', label: 'Clean Studio' },
            ].map((pattern) => {
              const isSelected = currentGrid === pattern.id;
              return (
                <button
                  key={pattern.id}
                  onClick={() => onChangeGrid(pattern.id as 'dots' | 'grid' | 'none')}
                  className={`py-2 px-2.5 rounded-xl text-xs font-medium border text-center transition ${
                    isSelected
                      ? 'border-cyan-400 bg-cyan-500/15 text-cyan-300 font-bold'
                      : 'border-slate-800 bg-slate-950/60 hover:bg-slate-800/40 text-slate-400 hover:text-slate-200'
                  }`}
                >
                  {pattern.label}
                </button>
              );
            })}
          </div>
        </div>

        {/* Footer Done Button */}
        <button
          onClick={onClose}
          className="w-full py-2.5 rounded-xl bg-gradient-to-r from-cyan-600 to-indigo-600 hover:from-cyan-500 hover:to-indigo-500 text-white font-bold text-xs shadow-lg shadow-indigo-600/20 transition"
        >
          Apply & Close
        </button>
      </div>
    </div>
  );
};
