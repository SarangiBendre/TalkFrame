import { Component, type ReactNode, type ErrorInfo } from 'react';
import { logger } from '../services/logger';
import { AlertTriangle, RefreshCw, Download, LifeBuoy } from 'lucide-react';
import { BrandLogo } from './BrandLogo';

interface ErrorBoundaryProps {
  children: ReactNode;
  fallback?: ReactNode;
}

interface ErrorBoundaryState {
  hasError: boolean;
  error: Error | null;
  errorInfo: ErrorInfo | null;
}

export class ErrorBoundary extends Component<ErrorBoundaryProps, ErrorBoundaryState> {
  constructor(props: ErrorBoundaryProps) {
    super(props);
    this.state = {
      hasError: false,
      error: null,
      errorInfo: null,
    };
  }

  public static getDerivedStateFromError(error: Error): Partial<ErrorBoundaryState> {
    return { hasError: true, error };
  }

  public componentDidCatch(error: Error, errorInfo: ErrorInfo) {
    logger.error('ErrorBoundary', 'Uncaught component exception caught by boundary', {
      error: error.message,
      componentStack: errorInfo.componentStack,
    });
    this.setState({ errorInfo });
  }

  private handleReset = () => {
    // Clear potentially corrupted local session and reload safely
    try {
      localStorage.removeItem('talkframe_active_session');
    } catch {}
    this.setState({ hasError: false, error: null, errorInfo: null });
    window.location.reload();
  };

  private handleExportDiagnostics = () => {
    const report = logger.exportDiagnostics();
    const blob = new Blob([report], { type: 'application/json;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.download = `mindlinks-error-report-${Date.now()}.json`;
    link.href = url;
    link.click();
    URL.revokeObjectURL(url);
  };

  public render() {
    if (this.state.hasError) {
      if (this.props.fallback) {
        return this.props.fallback;
      }

      return (
        <div className="w-screen h-screen bg-[#070b14] text-slate-100 flex flex-col items-center justify-center p-6 select-none">
          <div className="w-full max-w-xl bg-slate-900 border border-slate-800 rounded-3xl p-8 shadow-2xl flex flex-col items-center text-center space-y-6">
            <BrandLogo size={56} withText={true} />

            <div className="w-16 h-16 rounded-2xl bg-red-500/10 border border-red-500/20 flex items-center justify-center text-red-400">
              <AlertTriangle className="w-8 h-8" />
            </div>

            <div className="space-y-2">
              <h2 className="text-xl font-bold text-white tracking-tight">
                Canvas Recovery Mode
              </h2>
              <p className="text-sm text-slate-400 max-w-md leading-relaxed">
                MindLinks.ai caught an unexpected rendering anomaly. Your session data is safely logged and can be restored.
              </p>
            </div>

            {/* Technical stack excerpt */}
            {this.state.error && (
              <div className="w-full text-left p-3.5 rounded-xl bg-slate-950/80 border border-slate-800/80 font-mono text-xs text-red-300 overflow-x-auto max-h-32">
                <span className="font-bold text-red-400">Error: </span>
                {this.state.error.message}
              </div>
            )}

            {/* Actions */}
            <div className="flex items-center gap-3 w-full pt-2">
              <button
                onClick={this.handleReset}
                className="flex-1 py-3 px-4 rounded-xl text-xs font-bold bg-cyan-600 hover:bg-cyan-500 text-white transition flex items-center justify-center gap-2 shadow-lg shadow-cyan-600/25"
              >
                <RefreshCw className="w-4 h-4" />
                <span>Reload & Restore Canvas</span>
              </button>

              <button
                onClick={this.handleExportDiagnostics}
                className="py-3 px-4 rounded-xl text-xs font-semibold bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white transition flex items-center justify-center gap-2 border border-slate-700"
              >
                <Download className="w-4 h-4" />
                <span>Export Diagnostics</span>
              </button>
            </div>

            <div className="flex items-center gap-2 text-[11px] text-slate-500">
              <LifeBuoy className="w-3.5 h-3.5 text-slate-400" />
              <span>TalkFrame Auto-Shield Protection Active</span>
            </div>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
