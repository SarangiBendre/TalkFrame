import React from 'react';
import { BrandLogo } from './BrandLogo';

interface PageLoadingSkeletonProps {
  variant?: 'studio' | 'admin' | 'auth' | 'landing';
  label?: string;
}

export const PageLoadingSkeleton: React.FC<PageLoadingSkeletonProps> = ({
  variant = 'studio',
  label = 'Loading MindLinks.ai...',
}) => {
  return (
    <div className="w-screen h-screen max-w-[100vw] bg-[#070b14] text-slate-100 flex flex-col overflow-hidden select-none animate-fadeIn">
      {/* Top Skeleton Header */}
      <div className="h-[74px] px-5 bg-slate-950/95 border-b border-slate-800/80 flex items-center justify-between gap-4 shrink-0">
        <BrandLogo size={44} animated={false} withText={true} />
        <div className="flex items-center gap-2.5">
          <div className="w-24 h-8 rounded-xl skeleton-shimmer border border-slate-800" />
          <div className="w-28 h-8 rounded-xl skeleton-shimmer border border-slate-800 hidden sm:block" />
          <div className="w-9 h-8 rounded-xl skeleton-shimmer border border-slate-800" />
        </div>
      </div>

      {/* Body Layout Skeleton */}
      <div className="flex-1 min-h-0 flex overflow-hidden relative">
        {variant === 'auth' || variant === 'landing' ? (
          <div className="flex-1 max-w-5xl mx-auto px-6 py-12 grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
            <div className="lg:col-span-6 space-y-4">
              <div className="w-44 h-6 rounded-full skeleton-shimmer" />
              <div className="w-full h-12 rounded-2xl skeleton-shimmer" />
              <div className="w-4/5 h-12 rounded-2xl skeleton-shimmer" />
              <div className="w-full h-24 rounded-2xl skeleton-shimmer mt-4" />
            </div>
            <div className="lg:col-span-6">
              <div className="max-w-md mx-auto h-96 rounded-3xl bg-slate-900/70 border border-slate-800 p-6 space-y-4">
                <div className="h-10 rounded-2xl skeleton-shimmer" />
                <div className="h-6 w-2/3 rounded-xl skeleton-shimmer" />
                <div className="h-10 rounded-xl skeleton-shimmer" />
                <div className="h-10 rounded-xl skeleton-shimmer" />
                <div className="h-11 rounded-xl skeleton-shimmer mt-4" />
              </div>
            </div>
          </div>
        ) : (
          <>
            {/* Left Sidebar / Rail Skeleton */}
            <div className="hidden md:flex w-64 bg-slate-950/80 border-r border-slate-800/80 p-4 flex-col gap-3 shrink-0">
              <div className="h-8 rounded-xl skeleton-shimmer" />
              <div className="h-9 rounded-xl skeleton-shimmer" />
              <div className="h-9 rounded-xl skeleton-shimmer" />
              <div className="h-24 rounded-2xl skeleton-shimmer mt-2" />
              <div className="h-24 rounded-2xl skeleton-shimmer" />
            </div>

            {/* Main Content Skeleton */}
            <div className="flex-1 p-6 space-y-6 overflow-hidden flex flex-col">
              {variant === 'admin' ? (
                <>
                  <div className="flex items-center justify-between">
                    <div className="w-64 h-8 rounded-xl skeleton-shimmer" />
                    <div className="w-32 h-8 rounded-xl skeleton-shimmer" />
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                    {[1, 2, 3, 4].map((i) => (
                      <div key={i} className="h-28 rounded-2xl bg-slate-900/60 border border-slate-800 p-4 space-y-3">
                        <div className="w-24 h-4 rounded skeleton-shimmer" />
                        <div className="w-16 h-8 rounded skeleton-shimmer" />
                      </div>
                    ))}
                  </div>
                  <div className="flex-1 rounded-2xl bg-slate-900/50 border border-slate-800 p-5 space-y-3">
                    {[1, 2, 3, 4].map((i) => (
                      <div key={i} className="h-12 rounded-xl skeleton-shimmer" />
                    ))}
                  </div>
                </>
              ) : (
                <div className="flex-1 flex flex-col items-center justify-center gap-5">
                  <div className="relative flex items-center justify-center">
                    <div className="absolute -inset-3 rounded-3xl border border-cyan-500/30 animate-ping opacity-30" />
                    <BrandLogo size={64} withText={false} animated={true} />
                  </div>
                  <div className="flex items-center gap-2 px-4 py-2 rounded-full bg-slate-900/90 border border-slate-800 shadow-lg">
                    <span className="w-2 h-2 rounded-full bg-cyan-400 animate-neural-dot-1" />
                    <span className="w-2 h-2 rounded-full bg-indigo-400 animate-neural-dot-2" />
                    <span className="w-2 h-2 rounded-full bg-emerald-400 animate-neural-dot-3" />
                    <span className="text-xs font-semibold text-slate-300 ml-1">{label}</span>
                  </div>
                </div>
              )}
            </div>
          </>
        )}
      </div>

      {/* Bottom Floating Loading Status Pill for Auth/Admin */}
      {variant !== 'studio' && (
        <div className="fixed bottom-5 right-5 z-50 px-4 py-2 rounded-full bg-slate-900/95 border border-slate-700/80 shadow-2xl flex items-center gap-2">
          <span className="w-2 h-2 rounded-full bg-cyan-400 animate-neural-dot-1" />
          <span className="w-2 h-2 rounded-full bg-indigo-400 animate-neural-dot-2" />
          <span className="w-2 h-2 rounded-full bg-emerald-400 animate-neural-dot-3" />
          <span className="text-xs font-semibold text-slate-200 ml-1">{label}</span>
        </div>
      )}
    </div>
  );
};
