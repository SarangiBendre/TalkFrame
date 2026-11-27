import React, { useEffect, useState } from 'react';
import { toastService, type ToastMessage } from '../services/toastService';
import { CheckCircle2, AlertTriangle, AlertCircle, Info, X } from 'lucide-react';

export const ToastContainer: React.FC = () => {
  const [toasts, setToasts] = useState<ToastMessage[]>([]);

  useEffect(() => {
    const unsubscribe = toastService.subscribe((updatedToasts) => {
      setToasts(updatedToasts);
    });
    return unsubscribe;
  }, []);

  if (toasts.length === 0) return null;

  return (
    <div className="fixed top-5 right-5 flex flex-col gap-2 z-50 pointer-events-none max-w-sm w-full">
      {toasts.map((toast) => {
        const icon = getToastIcon(toast.type);
        const style = getToastStyle(toast.type);

        return (
          <div
            key={toast.id}
            className={`pointer-events-auto p-3.5 rounded-2xl border shadow-2xl backdrop-blur-md flex items-start gap-3 animate-fadeIn transition-all duration-200 ${style}`}
          >
            <div className="shrink-0 mt-0.5">{icon}</div>
            <div className="flex-1 min-w-0">
              <h4 className="text-xs font-bold leading-tight text-white">{toast.title}</h4>
              {toast.message && (
                <p className="text-[11px] text-slate-300 mt-0.5 leading-snug break-words">
                  {toast.message}
                </p>
              )}
            </div>
            <button
              onClick={() => toastService.dismiss(toast.id)}
              className="text-slate-400 hover:text-white p-1 rounded-lg transition shrink-0"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        );
      })}
    </div>
  );
};

function getToastIcon(type: string) {
  switch (type) {
    case 'success':
      return <CheckCircle2 className="w-4 h-4 text-emerald-400" />;
    case 'warning':
      return <AlertTriangle className="w-4 h-4 text-amber-400" />;
    case 'error':
      return <AlertCircle className="w-4 h-4 text-rose-400" />;
    case 'info':
    default:
      return <Info className="w-4 h-4 text-cyan-400" />;
  }
}

function getToastStyle(type: string): string {
  switch (type) {
    case 'success':
      return 'bg-emerald-950/90 border-emerald-500/40 text-emerald-200';
    case 'warning':
      return 'bg-amber-950/90 border-amber-500/40 text-amber-200';
    case 'error':
      return 'bg-rose-950/90 border-rose-500/40 text-rose-200';
    case 'info':
    default:
      return 'bg-slate-900/90 border-cyan-500/40 text-cyan-200';
  }
}
