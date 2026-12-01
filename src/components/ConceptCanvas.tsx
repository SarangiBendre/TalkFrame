import React, { useRef, useState, useEffect, useCallback } from 'react';
import type { ConceptNode, ConceptEdge, LayoutMode } from '../types';
import { layoutEngine } from '../services/layoutEngine';
import { BrandLogo } from './BrandLogo';
import { isColorLight, CanvasStylePopover } from './CanvasStylePopover';
import {
  ZoomIn,
  ZoomOut,
  Maximize2,
  Trash2,
  Edit2,
  Check,
  X,
  Compass,
  Layers,
  Sparkles,
  PlusCircle,
  Eye,
  Palette,
  ChevronDown,
  ChevronUp,
  Eraser,
  Loader2,
} from 'lucide-react';

interface ConceptCanvasProps {
  nodes: ConceptNode[];
  edges: ConceptEdge[];
  layoutMode: LayoutMode;
  theme?: 'dark' | 'light' | 'chroma';
  backgroundColor?: string;
  gridStyle?: 'dots' | 'grid' | 'none';
  onChangeBackgroundColor?: (color: string) => void;
  onChangeGridStyle?: (style: 'dots' | 'grid' | 'none') => void;
  focusedNodeId: string | null;
  interimTranscript?: string;
  isListening?: boolean;
  isProcessingConcept?: boolean;
  onFocusNode: (id: string | null) => void;
  onDeleteNode: (id: string) => void;
  onUpdateNodeLabel: (id: string, newLabel: string) => void;
  onUpdateNodePosition?: (id: string, x: number, y: number) => void;
  onManualAddConcept?: (text: string, mode?: 'add' | 'generate') => void;
  onAddChildNode?: (parentId: string) => void;
  onClearCanvas?: () => void;
  onOpenAssistant?: () => void;
}

export const ConceptCanvas: React.FC<ConceptCanvasProps> = ({
  nodes,
  edges,
  layoutMode,
  theme = 'dark',
  backgroundColor = '#070b14',
  gridStyle = 'dots',
  onChangeBackgroundColor,
  onChangeGridStyle,
  focusedNodeId,
  interimTranscript = '',
  isListening = false,
  isProcessingConcept = false,
  onFocusNode,
  onDeleteNode,
  onUpdateNodeLabel,
  onUpdateNodePosition,
  onManualAddConcept,
  onAddChildNode,
  onClearCanvas,
  onOpenAssistant,
}) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const [scale, setScale] = useState<number>(1);
  const [offset, setOffset] = useState<{ x: number; y: number }>({ x: 0, y: 0 });
  const [isDragging, setIsDragging] = useState<boolean>(false);
  const [dragStart, setDragStart] = useState<{ x: number; y: number }>({ x: 0, y: 0 });
  const [editingNodeId, setEditingNodeId] = useState<string | null>(null);
  const [editingText, setEditingText] = useState<string>('');
  const [showMinimap, setShowMinimap] = useState<boolean>(true);

  // Manual concept typing & quick generator state
  const [manualConceptInput, setManualConceptInput] = useState<string>('');

  // Interactive Node Dragging state
  const [draggingNodeId, setDraggingNodeId] = useState<string | null>(null);
  const dragNodeOffsetRef = useRef<{ x: number; y: number }>({ x: 0, y: 0 });

  // Manual zoom entry & dropdown state
  const [isEditingZoom, setIsEditingZoom] = useState<boolean>(false);
  const [zoomInputText, setZoomInputText] = useState<string>('100');
  const [isZoomMenuOpen, setIsZoomMenuOpen] = useState<boolean>(false);

  // Background styling popover state
  const [isStylePopoverOpen, setIsStylePopoverOpen] = useState<boolean>(false);

  // Determine light/dark/chroma theme based on background color
  const isChroma =
    (backgroundColor && backgroundColor.toLowerCase() === '#00ff00') || theme === 'chroma';
  const isLight = !isChroma && isColorLight(backgroundColor);
  const activeBg = isChroma ? '#00ff00' : backgroundColor;

  // Sync zoom input text whenever scale changes
  useEffect(() => {
    if (!isEditingZoom) {
      setZoomInputText(Math.round(scale * 100).toString());
    }
  }, [scale, isEditingZoom]);

  // Calculate layout coordinates
  const layouted = layoutEngine.calculateLayout(nodes, edges, layoutMode);

  // Auto-fit viewport to content on significant node changes
  const fitToView = useCallback(() => {
    if (!containerRef.current || layouted.nodes.length === 0) return;

    const { width: containerW, height: containerH } = containerRef.current.getBoundingClientRect();
    const { minX, maxX, minY, maxY, width: graphW, height: graphH } = layouted.bounds;

    const padding = 140;
    const targetScale = Math.min(
      1.3,
      Math.max(
        0.35,
        Math.min((containerW - padding) / Math.max(graphW, 100), (containerH - padding) / Math.max(graphH, 100))
      )
    );

    const centerX = (minX + maxX) / 2;
    const centerY = (minY + maxY) / 2;

    const newOffsetX = containerW / 2 - centerX * targetScale;
    const newOffsetY = containerH / 2 - centerY * targetScale;

    setScale(targetScale);
    setOffset({ x: newOffsetX, y: newOffsetY });
  }, [layouted.bounds, layouted.nodes.length]);

  // Initial fit when nodes are added for the first time
  const prevCountRef = useRef(0);
  useEffect(() => {
    if (nodes.length > 0 && prevCountRef.current === 0) {
      setTimeout(fitToView, 120);
    }
    prevCountRef.current = nodes.length;
  }, [nodes.length, fitToView]);

  // Zoom centered on viewport
  const zoomToCenter = (targetScale: number) => {
    const clamped = Math.min(3.0, Math.max(0.25, targetScale));
    if (!containerRef.current) {
      setScale(clamped);
      return;
    }
    const rect = containerRef.current.getBoundingClientRect();
    const centerX = rect.width / 2;
    const centerY = rect.height / 2;

    setOffset({
      x: centerX - (centerX - offset.x) * (clamped / scale),
      y: centerY - (centerY - offset.y) * (clamped / scale),
    });
    setScale(clamped);
  };

  // Apply manual text input zoom
  const applyManualZoom = (text: string) => {
    const clean = text.replace('%', '').trim();
    const parsed = parseFloat(clean);
    if (!isNaN(parsed) && parsed > 0) {
      zoomToCenter(parsed / 100);
    } else {
      setZoomInputText(Math.round(scale * 100).toString());
    }
    setIsEditingZoom(false);
    setIsZoomMenuOpen(false);
  };

  // Handle pan
  const handleMouseDown = (e: React.MouseEvent) => {
    if (
      (e.target as HTMLElement).closest('.interactive-node') ||
      (e.target as HTMLElement).closest('.canvas-hud') ||
      (e.target as HTMLElement).closest('.zoom-popover')
    ) {
      return;
    }
    setIsDragging(true);
    setDragStart({ x: e.clientX - offset.x, y: e.clientY - offset.y });
    setIsZoomMenuOpen(false);
  };

  // Start dragging a specific concept node
  const handleNodeMouseDown = (e: React.MouseEvent, node: ConceptNode) => {
    // If clicked on input, buttons, or action bar inside the node, ignore drag
    if ((e.target as HTMLElement).closest('button') || (e.target as HTMLElement).closest('input')) {
      return;
    }
    e.stopPropagation();
    if (!containerRef.current) return;
    const rect = containerRef.current.getBoundingClientRect();
    const worldMouseX = (e.clientX - rect.left - offset.x) / scale;
    const worldMouseY = (e.clientY - rect.top - offset.y) / scale;

    setDraggingNodeId(node.id);
    dragNodeOffsetRef.current = {
      x: worldMouseX - (node.x ?? 0),
      y: worldMouseY - (node.y ?? 0),
    };
  };

  // Handle canvas pan & node repositioning
  const handleMouseMove = (e: React.MouseEvent) => {
    if (draggingNodeId && containerRef.current && onUpdateNodePosition) {
      const rect = containerRef.current.getBoundingClientRect();
      const worldMouseX = (e.clientX - rect.left - offset.x) / scale;
      const worldMouseY = (e.clientY - rect.top - offset.y) / scale;
      const targetX = Math.round(worldMouseX - dragNodeOffsetRef.current.x);
      const targetY = Math.round(worldMouseY - dragNodeOffsetRef.current.y);
      onUpdateNodePosition(draggingNodeId, targetX, targetY);
      return;
    }

    if (!isDragging) return;
    setOffset({
      x: e.clientX - dragStart.x,
      y: e.clientY - dragStart.y,
    });
  };

  const handleMouseUp = () => {
    setIsDragging(false);
    setDraggingNodeId(null);
  };

  // Quick manual add/generate concept handler
  const handleQuickAddConcept = (mode: 'add' | 'generate' = 'generate') => {
    if (manualConceptInput.trim() && onManualAddConcept) {
      onManualAddConcept(manualConceptInput.trim(), mode);
      setManualConceptInput('');
    }
  };

  // Handle wheel: standard wheel scrolls vertically; Ctrl+Wheel zooms
  const handleWheel = (e: React.WheelEvent) => {
    e.preventDefault();

    if (e.ctrlKey || e.metaKey) {
      // Zoom centered on mouse
      const zoomFactor = e.deltaY < 0 ? 1.08 : 0.92;
      const newScale = Math.min(3.0, Math.max(0.25, scale * zoomFactor));

      if (!containerRef.current) return;
      const rect = containerRef.current.getBoundingClientRect();
      const mouseX = e.clientX - rect.left;
      const mouseY = e.clientY - rect.top;

      setOffset({
        x: mouseX - (mouseX - offset.x) * (newScale / scale),
        y: mouseY - (mouseY - offset.y) * (newScale / scale),
      });
      setScale(newScale);
    } else {
      // Clean vertical scrolling (keeps horizontal strictly contained)
      const deltaY = e.deltaY;
      const deltaX = e.shiftKey ? e.deltaX : 0;
      setOffset((prev) => ({
        x: prev.x - deltaX,
        y: prev.y - deltaY,
      }));
    }
  };

  const handleSaveEdit = (nodeId: string) => {
    if (editingText.trim()) {
      onUpdateNodeLabel(nodeId, editingText.trim());
    }
    setEditingNodeId(null);
  };

  // Node coordinate lookup map for fast edge rendering
  const nodeMap = new Map(layouted.nodes.map((n) => [n.id, n]));

  // Degree count (number of connected edges for each node)
  const getConnectionCount = (nodeId: string) => {
    return edges.filter((e) => e.source === nodeId || e.target === nodeId).length;
  };

  return (
    <div
      ref={containerRef}
      onMouseDown={handleMouseDown}
      onMouseMove={handleMouseMove}
      onMouseUp={handleMouseUp}
      onWheel={handleWheel}
      style={{ backgroundColor: activeBg }}
      className={`relative w-full h-full overflow-hidden select-none cursor-grab active:cursor-grabbing transition-colors duration-300 ${
        isLight ? 'text-slate-900' : 'text-slate-100'
      }`}
    >
      {/* 
        High-Definition Tactile Background Grid / Dots:
        Guaranteed crisp texture across dark and light canvases so it is NEVER plain.
      */}
      {!isChroma && (
        <svg
          className={`absolute inset-0 w-full h-full pointer-events-none ${
            isLight ? 'opacity-[0.26] text-slate-700' : 'opacity-[0.22] text-slate-300'
          }`}
        >
          <defs>
            {gridStyle === 'grid' ? (
              <pattern id="line-grid" width="36" height="36" patternUnits="userSpaceOnUse">
                <path d="M 36 0 L 0 0 0 36" fill="none" stroke="currentColor" strokeWidth="1" />
              </pattern>
            ) : (
              <pattern id="dot-grid" width="28" height="28" patternUnits="userSpaceOnUse">
                <circle cx="2" cy="2" r="1.6" fill="currentColor" />
              </pattern>
            )}
          </defs>
          <rect
            width="100%"
            height="100%"
            fill={gridStyle === 'grid' ? 'url(#line-grid)' : 'url(#dot-grid)'}
          />
        </svg>
      )}

      {/* Main Scalable World Transform */}
      <div
        className="absolute inset-0 origin-top-left transition-transform duration-75 ease-out"
        style={{
          transform: `translate(${offset.x}px, ${offset.y}px) scale(${scale})`,
        }}
      >
        {/* SVG Connectors & Edges Layer */}
        <svg
          className="absolute overflow-visible pointer-events-none"
          style={{ width: '1px', height: '1px' }}
        >
          <defs>
            {/* Standard Arrowhead */}
            <marker
              id="arrowhead-default"
              markerWidth="10"
              markerHeight="10"
              refX="8"
              refY="5"
              orient="auto"
            >
              <path
                d="M 0 1 L 9 5 L 0 9 z"
                fill={isLight ? 'rgba(71, 85, 105, 0.85)' : 'rgba(148, 163, 184, 0.7)'}
              />
            </marker>

            {/* Glowing Active Arrowhead */}
            <marker
              id="arrowhead-active"
              markerWidth="12"
              markerHeight="12"
              refX="10"
              refY="6"
              orient="auto"
            >
              <path d="M 0 1 L 11 6 L 0 11 z" fill="#06b6d4" />
            </marker>

            {/* Gradient definition for paths */}
            <linearGradient id="edge-flow-gradient" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#06b6d4" />
              <stop offset="100%" stopColor="#6366f1" />
            </linearGradient>
          </defs>

          {/* Render All Edges */}
          {layouted.edges.map((edge) => {
            const src = nodeMap.get(edge.source);
            const tgt = nodeMap.get(edge.target);
            if (!src || !tgt) return null;

            // Compute connection points
            const isLeftToRight = layoutMode === 'flowchart';
            let x1: number, y1: number, x2: number, y2: number;

            if (isLeftToRight) {
              x1 = src.x + src.width / 2;
              y1 = src.y;
              x2 = tgt.x - tgt.width / 2;
              y2 = tgt.y;
            } else {
              x1 = src.x;
              y1 = src.y + src.height / 2;
              x2 = tgt.x;
              y2 = tgt.y - tgt.height / 2;
            }

            // Cubic Bezier curve control points
            const dx = Math.abs(x2 - x1);
            const dy = Math.abs(y2 - y1);
            let cx1: number, cy1: number, cx2: number, cy2: number;

            if (isLeftToRight) {
              cx1 = x1 + dx * 0.45;
              cy1 = y1;
              cx2 = x2 - dx * 0.45;
              cy2 = y2;
            } else {
              cx1 = x1;
              cy1 = y1 + dy * 0.45;
              cx2 = x2;
              cy2 = y2 - dy * 0.45;
            }

            const pathData = `M ${x1} ${y1} C ${cx1} ${cy1}, ${cx2} ${cy2}, ${x2} ${y2}`;
            const midX = (x1 + x2) / 2;
            const midY = (y1 + y2) / 2;

            const isHighlighted =
              focusedNodeId === edge.source || focusedNodeId === edge.target;

            return (
              <g key={edge.id} className="transition-all duration-300">
                {/* Outer Glow Path if highlighted */}
                {isHighlighted && (
                  <path
                    d={pathData}
                    fill="none"
                    stroke="#06b6d4"
                    strokeWidth="7"
                    opacity="0.35"
                    strokeLinecap="round"
                  />
                )}

                {/* Primary Edge Path */}
                <path
                  d={pathData}
                  fill="none"
                  stroke={
                    isHighlighted
                      ? '#06b6d4'
                      : isLight
                      ? 'rgba(71, 85, 105, 0.65)'
                      : 'rgba(148, 163, 184, 0.45)'
                  }
                  strokeWidth={isHighlighted ? 3 : 2}
                  strokeDasharray={edge.animated ? '6 4' : undefined}
                  className={edge.animated ? 'animated-edge' : ''}
                  markerEnd={isHighlighted ? 'url(#arrowhead-active)' : 'url(#arrowhead-default)'}
                />

                {/* Edge Label Pill */}
                {edge.label && (
                  <g transform={`translate(${midX}, ${midY})`}>
                    <rect
                      x="-44"
                      y="-11"
                      width="88"
                      height="22"
                      rx="11"
                      fill={isLight ? '#ffffff' : '#0f172a'}
                      stroke={isLight ? '#cbd5e1' : '#334155'}
                      strokeWidth="1.2"
                    />
                    <text
                      textAnchor="middle"
                      dominantBaseline="middle"
                      fontSize="10"
                      fontWeight="600"
                      fill={isLight ? '#334155' : '#94a3b8'}
                    >
                      {edge.label}
                    </text>
                  </g>
                )}
              </g>
            );
          })}
        </svg>

        {/* DOM Interactive Nodes Layer */}
        {layouted.nodes.map((node) => {
          const isFocused = focusedNodeId === node.id;
          const isOtherDimmed = focusedNodeId !== null && !isFocused;
          const isEditing = editingNodeId === node.id;
          const degree = getConnectionCount(node.id);
          const badgeInfo = getNodeBadgeInfo(node.type);

          return (
            <div
              key={node.id}
              onClick={() => onFocusNode(isFocused ? null : node.id)}
              onMouseDown={(e) => handleNodeMouseDown(e, node)}
              title="Click to spotlight, drag anywhere to reposition"
              className={`interactive-node absolute group rounded-2xl p-3.5 flex flex-col justify-between transition-shadow duration-300 cursor-grab active:cursor-grabbing shadow-xl animate-pop-in ${
                isLight
                  ? 'bg-white/95 border-slate-300 text-slate-800 shadow-slate-300/60'
                  : 'bg-slate-900/95 border-slate-700/80 text-white backdrop-blur-md'
              } border ${
                isFocused
                  ? 'ring-4 ring-cyan-500/80 shadow-cyan-500/30 scale-[1.04] z-30'
                  : 'hover:border-cyan-400/60 hover:shadow-2xl z-10'
              } ${isOtherDimmed ? 'opacity-35 blur-[0.2px]' : 'opacity-100'}`}
              style={{
                left: `${node.x - node.width / 2}px`,
                top: `${node.y - node.height / 2}px`,
                width: `${node.width}px`,
                minHeight: `${node.height}px`,
                borderLeftColor: node.color || '#6366f1',
                borderLeftWidth: '5px',
              }}
            >
              {/* Header: Node Type Badge & Presenter In-Flight Actions */}
              <div className="flex items-center justify-between gap-1 w-full text-xs">
                <div className="flex items-center gap-1.5">
                  <span
                    className="px-2 py-0.5 rounded-md font-semibold tracking-wide text-[10px] uppercase flex items-center gap-1"
                    style={{
                      backgroundColor: `${node.color || '#6366f1'}20`,
                      color: node.color || '#6366f1',
                    }}
                  >
                    {badgeInfo.icon}
                    {badgeInfo.text}
                  </span>

                  {/* Degree Counter Indicator */}
                  {degree > 0 && (
                    <span
                      className={`text-[9px] font-mono opacity-70 ${
                        isLight ? 'text-slate-500' : 'text-slate-400'
                      }`}
                    >
                      {degree} {degree === 1 ? 'link' : 'links'}
                    </span>
                  )}
                </div>

                {/* In-Flight Quick Action Bar for Teacher on Hover */}
                <div
                  className="opacity-0 group-hover:opacity-100 flex items-center gap-0.5 transition-opacity"
                  onClick={(e) => e.stopPropagation()}
                >
                  {onAddChildNode && (
                    <button
                      onClick={() => onAddChildNode(node.id)}
                      title="Add Child Branch"
                      className="p-1 hover:bg-slate-700/50 rounded-md text-slate-400 hover:text-cyan-400 transition"
                    >
                      <PlusCircle className="w-3.5 h-3.5" />
                    </button>
                  )}
                  <button
                    onClick={() => onFocusNode(isFocused ? null : node.id)}
                    title={isFocused ? 'Unfocus' : 'Spotlight in lecture'}
                    className={`p-1 rounded-md transition ${
                      isFocused
                        ? 'text-cyan-400 bg-cyan-500/20'
                        : 'text-slate-400 hover:text-cyan-400 hover:bg-slate-700/50'
                    }`}
                  >
                    <Eye className="w-3.5 h-3.5" />
                  </button>
                  <button
                    onClick={() => {
                      setEditingNodeId(node.id);
                      setEditingText(node.label);
                    }}
                    title="Edit Label"
                    className="p-1 hover:bg-slate-700/50 rounded-md text-slate-400 hover:text-blue-400 transition"
                  >
                    <Edit2 className="w-3.5 h-3.5" />
                  </button>
                  <button
                    onClick={() => onDeleteNode(node.id)}
                    title="Remove Node"
                    className="p-1 hover:bg-red-500/20 rounded-md text-slate-400 hover:text-red-400 transition"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>

              {/* Main Content: Label or Inline Editing Form */}
              <div className="mt-1 flex-1 flex items-center">
                {isEditing ? (
                  <div
                    className="flex items-center gap-1.5 w-full"
                    onClick={(e) => e.stopPropagation()}
                  >
                    <input
                      type="text"
                      value={editingText}
                      onChange={(e) => setEditingText(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') handleSaveEdit(node.id);
                        if (e.key === 'Escape') setEditingNodeId(null);
                      }}
                      autoFocus
                      aria-label="Edit label"
                      className="w-full text-sm font-semibold px-2 py-1 bg-slate-800 text-white rounded border border-cyan-500 outline-none"
                    />
                    <button
                      onClick={() => handleSaveEdit(node.id)}
                      className="p-1 bg-emerald-600 hover:bg-emerald-500 text-white rounded"
                    >
                      <Check className="w-3.5 h-3.5" />
                    </button>
                    <button
                      onClick={() => setEditingNodeId(null)}
                      className="p-1 bg-slate-700 hover:bg-slate-600 text-slate-300 rounded"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ) : (
                  <span
                    className={`font-semibold tracking-tight leading-snug line-clamp-2 ${
                      node.type === 'root'
                        ? isLight
                          ? 'text-base font-extrabold text-slate-950'
                          : 'text-base font-extrabold text-white'
                        : node.type === 'step'
                        ? isLight
                          ? 'text-sm font-medium text-emerald-800'
                          : 'text-sm font-medium text-emerald-200'
                        : isLight
                        ? 'text-sm text-slate-850'
                        : 'text-sm text-slate-100'
                    }`}
                  >
                    {node.label}
                  </span>
                )}
              </div>

              {/* Highlight Ring for Presenter Spotlight */}
              {isFocused && (
                <div className="absolute -inset-1 rounded-2xl border-2 border-cyan-400/60 pointer-events-none animate-pulse" />
              )}
            </div>
          );
        })}
      </div>

      {/* Floating Canvas Viewport HUD (Top-Right to avoid overlapping Bottom Manual Bar) */}
      <div className="canvas-hud absolute top-4 right-4 flex items-center gap-1 p-1.5 glass-panel rounded-2xl shadow-2xl z-20 border border-slate-700/60">
        {/* Zoom Out Button */}
        <button
          onClick={() => zoomToCenter(scale * 0.85)}
          title="Zoom Out (-)"
          aria-label="Zoom Out"
          className="p-2 rounded-xl hover:bg-white/10 text-slate-300 hover:text-white transition"
        >
          <ZoomOut className="w-4 h-4" />
        </button>

        {/* Interactive Zoom Indicator & Manual Entry / Presets Dropdown */}
        <div className="relative zoom-popover">
          {isEditingZoom ? (
            <div className="flex items-center bg-slate-900 border border-cyan-400 rounded-xl px-1.5 py-1 shadow-lg">
              <input
                type="text"
                value={zoomInputText}
                onChange={(e) => setZoomInputText(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') applyManualZoom(zoomInputText);
                  if (e.key === 'Escape') {
                    setZoomInputText(Math.round(scale * 100).toString());
                    setIsEditingZoom(false);
                  }
                }}
                onBlur={() => applyManualZoom(zoomInputText)}
                autoFocus
                placeholder="100"
                aria-label="Zoom percentage"
                className="w-10 text-center text-xs font-mono font-bold bg-transparent text-white outline-none"
              />
              <span className="text-[11px] text-cyan-400 font-mono font-bold">%</span>
            </div>
          ) : (
            <button
              onClick={() => {
                setZoomInputText(Math.round(scale * 100).toString());
                setIsZoomMenuOpen(!isZoomMenuOpen);
              }}
              title="Click to type custom % or choose preset"
              className="px-2 py-1.5 rounded-xl hover:bg-white/10 text-xs font-mono font-bold text-slate-200 hover:text-white flex items-center gap-1 transition"
            >
              <span>{Math.round(scale * 100)}%</span>
              <ChevronDown className="w-3 h-3 opacity-60" />
            </button>
          )}

          {/* Quick Zoom Presets Popover (Opens downward from Top-Right HUD) */}
          {isZoomMenuOpen && !isEditingZoom && (
            <div
              className="absolute top-full left-0 mt-2 w-44 rounded-2xl bg-slate-900 border border-slate-700 shadow-2xl p-2 z-50 text-xs animate-pop-in space-y-1"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="px-2 py-1 text-[10px] font-bold uppercase tracking-wider text-slate-400 border-b border-slate-800">
                Zoom Controls
              </div>
              <div className="p-1">
                <button
                  onClick={() => {
                    setIsZoomMenuOpen(false);
                    setIsEditingZoom(true);
                  }}
                  className="w-full text-left px-2.5 py-1.5 rounded-lg text-cyan-400 hover:bg-cyan-500/15 font-semibold flex items-center justify-between transition"
                >
                  <span>Type Custom %</span>
                  <span className="text-[10px] text-slate-400 font-mono">✍️ Edit</span>
                </button>
              </div>
              <div className="border-t border-slate-800 pt-1">
                {[200, 150, 125, 100, 75, 50].map((preset) => (
                  <button
                    key={preset}
                    onClick={() => {
                      zoomToCenter(preset / 100);
                      setIsZoomMenuOpen(false);
                    }}
                    className={`w-full text-left px-2.5 py-1.5 rounded-lg flex items-center justify-between hover:bg-slate-800 transition ${
                      Math.round(scale * 100) === preset
                        ? 'text-cyan-400 font-bold bg-slate-800/60'
                        : 'text-slate-300'
                    }`}
                  >
                    <span>{preset}%</span>
                    {Math.round(scale * 100) === preset && <Check className="w-3 h-3 text-cyan-400" />}
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Zoom In Button */}
        <button
          onClick={() => zoomToCenter(scale * 1.15)}
          title="Zoom In (+)"
          aria-label="Zoom In"
          className="p-2 rounded-xl hover:bg-white/10 text-slate-300 hover:text-white transition"
        >
          <ZoomIn className="w-4 h-4" />
        </button>

        <div className="w-[1px] h-4 bg-white/15 mx-0.5" />

        {/* Vertical Scroll Controls */}
        <div className="flex items-center gap-0.5" title="Vertical Scroll (Wheel scrolls up/down, Ctrl+Wheel zooms)">
          <button
            onClick={() => setOffset((prev) => ({ ...prev, y: prev.y + 140 }))}
            title="Scroll Page Up (Wheel Up)"
            aria-label="Scroll Up"
            className="p-1.5 rounded-lg hover:bg-white/10 text-slate-300 hover:text-cyan-400 transition"
          >
            <ChevronUp className="w-3.5 h-3.5" />
          </button>
          <span className="text-[10px] font-mono text-slate-400 font-bold px-0.5 select-none">↕</span>
          <button
            onClick={() => setOffset((prev) => ({ ...prev, y: prev.y - 140 }))}
            title="Scroll Page Down (Wheel Down)"
            aria-label="Scroll Down"
            className="p-1.5 rounded-lg hover:bg-white/10 text-slate-300 hover:text-cyan-400 transition"
          >
            <ChevronDown className="w-3.5 h-3.5" />
          </button>
        </div>

        <div className="w-[1px] h-4 bg-white/15 mx-0.5" />

        {/* Fit to View Button */}
        <button
          onClick={fitToView}
          title="Fit All Nodes in Screen"
          className="px-2 py-1.5 rounded-xl hover:bg-white/10 text-xs font-semibold text-slate-200 hover:text-white flex items-center gap-1.5 transition"
        >
          <Maximize2 className="w-3.5 h-3.5 text-cyan-400" />
          <span className="hidden xl:inline">Fit View</span>
        </button>

        {/* Erase Page Button */}
        {onClearCanvas && (
          <button
            onClick={onClearCanvas}
            title="Erase Canvas Page"
            className="px-2 py-1.5 rounded-xl hover:bg-rose-500/20 text-xs font-semibold text-rose-300 hover:text-rose-200 flex items-center gap-1.5 transition"
          >
            <Eraser className="w-3.5 h-3.5 text-rose-400" />
            <span className="hidden xl:inline">Erase</span>
          </button>
        )}

        <div className="w-[1px] h-4 bg-white/15 mx-0.5" />

        {/* Background & Style Switcher Button */}
        <button
          onClick={() => setIsStylePopoverOpen(true)}
          title="Canvas Background & Colors"
          className="px-2 py-1.5 rounded-xl hover:bg-white/10 text-xs font-semibold text-slate-200 hover:text-white flex items-center gap-1.5 transition"
        >
          <span
            className="w-3.5 h-3.5 rounded-full border border-white/30 shadow-inner shrink-0"
            style={{ backgroundColor: activeBg }}
          />
          <Palette className="w-3.5 h-3.5 text-cyan-400" />
          <span className="hidden xl:inline">Color</span>
        </button>
      </div>

      {/* Mini-Map Navigator (Bottom-Left above bar to avoid top-right HUD collision) */}
      {showMinimap && nodes.length > 2 && (
        <div className="canvas-hud absolute bottom-20 left-4 p-2 rounded-2xl glass-panel shadow-2xl border border-slate-800 z-20 flex flex-col gap-1 w-40 animate-pop-in">
          <div className="flex items-center justify-between text-[10px] text-slate-400 px-1">
            <span className="font-semibold uppercase tracking-wider text-slate-500">Navigator</span>
            <button
              onClick={() => setShowMinimap(false)}
              className="text-slate-500 hover:text-slate-300"
            >
              <X className="w-3 h-3" />
            </button>
          </div>
          <div className="relative w-full h-24 bg-slate-950/80 rounded-xl overflow-hidden border border-slate-800/80">
            {/* Miniature nodes */}
            {layouted.nodes.map((n) => {
              const { minX, maxX, minY, maxY } = layouted.bounds;
              const rangeX = Math.max(1, maxX - minX);
              const rangeY = Math.max(1, maxY - minY);
              const px = ((n.x - minX) / rangeX) * 80 + 10;
              const py = ((n.y - minY) / rangeY) * 70 + 15;

              return (
                <div
                  key={n.id}
                  className="absolute w-2 h-2 rounded-full transition-all"
                  style={{
                    left: `${px}%`,
                    top: `${py}%`,
                    backgroundColor: n.color || '#6366f1',
                    boxShadow: n.id === focusedNodeId ? '0 0 6px #38bdf8' : 'none',
                  }}
                />
              );
            })}
          </div>
          <div className="text-[10px] font-mono text-slate-500 text-center">
            {nodes.length} nodes • {edges.length} links
          </div>
        </div>
      )}

      {/* 
        Decent & Elegant Empty State with:
        1. GIF-like subtle animated emblem
        2. Apple iPhone "Hello" style cursive stroke-drawing animation for "talkframe"
        3. Gentle blur-to-focus typography reveal
      */}
      {nodes.length === 0 && (
        <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none p-6 text-center select-none">
          {/* GIF-style subtle animated emblem */}
          <div className="mb-4 relative flex items-center justify-center">
            <BrandLogo size={76} withText={false} animated={true} />
          </div>

          {/* Handwriting Calligraphy Reveal for MindLinks.ai (runs once, no border, no underline) */}
          <div className="relative mb-2 flex flex-col items-center">
            <svg
              viewBox="0 0 440 96"
              className="w-80 sm:w-[400px] h-24 overflow-visible"
              fill="none"
              xmlns="http://www.w3.org/2000/svg"
            >
              {/* Layer 1: Left-to-right cursive pen stroke */}
              <text
                x="50%"
                y="64"
                textAnchor="middle"
                fontSize="62"
                fontWeight="700"
                fontFamily="'Dancing Script', 'Pacifico', 'Brush Script MT', 'Segoe Script', cursive"
                stroke={isLight ? '#0f172a' : '#ffffff'}
                strokeWidth="1.8"
                strokeLinecap="round"
                strokeLinejoin="round"
                fill="none"
                className="animate-handwriting-stroke"
              >
                MindLinks.ai
              </text>
              {/* Layer 2: Smooth solid ink fill sweeping in behind the pen stroke */}
              <text
                x="50%"
                y="64"
                textAnchor="middle"
                fontSize="62"
                fontWeight="700"
                fontFamily="'Dancing Script', 'Pacifico', 'Brush Script MT', 'Segoe Script', cursive"
                stroke="none"
                fill={isLight ? '#0f172a' : '#ffffff'}
                className="animate-handwriting-fill drop-shadow-md"
              >
                MindLinks.ai
              </text>
            </svg>
          </div>

          {/* Gentle blur-to-focus typography reveal */}
          <div className="animate-hello-fade flex flex-col items-center">
            <h3
              className={`text-xl sm:text-2xl font-bold mb-1 tracking-tight ${
                isLight ? 'text-slate-800' : 'text-slate-200'
              }`}
            >
              Connect Ideas
            </h3>
            <p
              className={`text-xs sm:text-sm font-medium mb-2 tracking-wide ${
                isLight ? 'text-cyan-700' : 'text-cyan-400'
              }`}
            >
              Live Teaching Canvas Ready
            </p>
            <p
              className={`text-xs sm:text-sm max-w-md mb-5 leading-relaxed text-center ${
                isLight ? 'text-slate-600' : 'text-slate-400'
              }`}
            >
              Speak naturally into your microphone or choose a lecture scenario. Your spoken thoughts will crystallize into structured concept maps in real time.
            </p>

            {/* Quick Action Pills */}
            <div className="flex items-center gap-2.5 mb-5 pointer-events-auto">
              {onOpenAssistant && (
                <button
                  onClick={onOpenAssistant}
                  className="px-3.5 py-1.5 rounded-xl bg-gradient-to-r from-cyan-600 to-indigo-600 hover:from-cyan-500 hover:to-indigo-500 text-white text-xs font-bold shadow-md shadow-indigo-600/20 flex items-center gap-1.5 transition"
                >
                  <Sparkles className="w-3.5 h-3.5" />
                  <span>Ask Teaching Assistant</span>
                </button>
              )}
            </div>

            <div
              className={`flex items-center gap-4 text-xs font-medium px-4 py-2 rounded-2xl border ${
                isLight
                  ? 'bg-white/90 border-slate-300 text-slate-700 shadow-sm'
                  : 'bg-slate-900/60 border-slate-800/80 text-slate-400'
              }`}
            >
              <span className="flex items-center gap-1.5">
                <Layers className="w-3.5 h-3.5 text-indigo-400" />
                Taxonomies & Trees
              </span>
              <span>•</span>
              <span className="flex items-center gap-1.5">
                <Compass className="w-3.5 h-3.5 text-emerald-400" />
                Sequential Flows
              </span>
              <span>•</span>
              <span className="flex items-center gap-1.5">
                <Sparkles className="w-3.5 h-3.5 text-cyan-400" />
                Comparisons & Causes
              </span>
            </div>
          </div>
        </div>
      )}

      {/* Floating Manual Concept Generation & Writing Bar */}
      {onManualAddConcept && (
        <div className="canvas-hud absolute bottom-5 left-1/2 -translate-x-1/2 max-w-[94%] w-[94%] lg:max-w-xl p-1.5 glass-panel rounded-2xl shadow-2xl z-20 border border-slate-700/60 flex items-center gap-1.5 sm:gap-2 animate-pop-in">
          <div className="flex items-center gap-2 px-3 py-1 bg-slate-900/90 rounded-xl border border-slate-700/70 flex-1 min-w-0">
            <span className="text-sm select-none shrink-0">✍️</span>
            <input
              type="text"
              value={manualConceptInput}
              onChange={(e) => setManualConceptInput(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') handleQuickAddConcept('generate');
              }}
              placeholder="Type topic or concept to generate / write..."
              aria-label="Manual concept input"
              className="bg-transparent text-xs sm:text-sm text-white placeholder-slate-400 outline-none w-full min-w-0"
            />
          </div>
          {/* Direct Add Node Button */}
          <button
            onClick={() => handleQuickAddConcept('add')}
            title="Add Single Concept Node Directly"
            className="px-2.5 sm:px-3 py-1.5 bg-slate-800 hover:bg-slate-700 text-slate-200 hover:text-white rounded-xl text-xs font-semibold flex items-center gap-1 border border-slate-700 transition shrink-0"
          >
            <PlusCircle className="w-3.5 h-3.5 text-cyan-400" />
            <span className="hidden sm:inline">Add Node</span>
          </button>
          {/* Intelligent Concept Generator Button */}
          <button
            onClick={() => handleQuickAddConcept('generate')}
            disabled={isProcessingConcept}
            title="Generate & Link Diagram Automatically from Topic / Phrase"
            className="px-3 sm:px-3.5 py-1.5 bg-gradient-to-r from-cyan-600 to-indigo-600 hover:from-cyan-500 hover:to-indigo-500 disabled:opacity-70 text-white rounded-xl text-xs font-bold flex items-center gap-1.5 shadow-md shadow-indigo-600/20 transition shrink-0"
          >
            {isProcessingConcept ? (
              <Loader2 className="w-3.5 h-3.5 animate-spin" />
            ) : (
              <Sparkles className="w-3.5 h-3.5" />
            )}
            <span>{isProcessingConcept ? 'Generating...' : 'Generate'}</span>
          </button>
        </div>
      )}

      {/* Floating Concept Synthesis Thinking Loader */}
      {isProcessingConcept && (
        <div className="canvas-hud absolute bottom-20 left-1/2 -translate-x-1/2 px-4 py-2 rounded-2xl glass-panel shadow-2xl border border-indigo-500/50 z-30 animate-pop-in pointer-events-none flex items-center gap-2.5">
          <Loader2 className="w-3.5 h-3.5 text-cyan-400 animate-spin shrink-0" />
          <span className="text-xs font-semibold text-indigo-200 tracking-wide">
            Synthesizing concepts &amp; links
          </span>
          <div className="flex items-center gap-1 ml-0.5">
            <span className="w-1.5 h-1.5 rounded-full bg-cyan-400 animate-neural-dot-1" />
            <span className="w-1.5 h-1.5 rounded-full bg-indigo-400 animate-neural-dot-2" />
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-neural-dot-3" />
          </div>
        </div>
      )}

      {/* Floating Live Broadcast Subtitle Ribbon */}
      {isListening && interimTranscript && !isProcessingConcept && (
        <div className="canvas-hud absolute bottom-20 left-1/2 -translate-x-1/2 max-w-lg w-auto px-4 py-2 rounded-2xl glass-panel shadow-2xl border border-cyan-500/50 text-center z-30 animate-pop-in pointer-events-none flex items-center gap-2.5">
          <span className="w-2 h-2 rounded-full bg-cyan-400 animate-ping shrink-0" />
          <p className="text-xs font-semibold text-cyan-200 tracking-wide line-clamp-2 italic">
            "{interimTranscript}..."
          </p>
        </div>
      )}

      {/* Canvas Background & Style Modal Popover */}
      <CanvasStylePopover
        isOpen={isStylePopoverOpen}
        onClose={() => setIsStylePopoverOpen(false)}
        currentColor={activeBg}
        currentGrid={gridStyle}
        onChangeColor={(newCol) => onChangeBackgroundColor && onChangeBackgroundColor(newCol)}
        onChangeGrid={(newG) => onChangeGridStyle && onChangeGridStyle(newG)}
      />
    </div>
  );
};

function getNodeBadgeInfo(type: string): { text: string; icon: string } {
  switch (type) {
    case 'root':
      return { text: 'Topic Root', icon: '✦' };
    case 'category':
      return { text: 'Category', icon: '📁' };
    case 'step':
      return { text: 'Step Flow', icon: '➜' };
    case 'comparison':
      return { text: 'Contrast', icon: '⚖' };
    case 'cause':
      return { text: 'Cause', icon: '⚡' };
    case 'effect':
      return { text: 'Effect', icon: '💥' };
    case 'property':
      return { text: 'Property', icon: '•' };
    default:
      return { text: 'Concept', icon: '◆' };
  }
}
