export type LogLevel = 'DEBUG' | 'INFO' | 'WARN' | 'ERROR';

export interface LogEntry {
  timestamp: string;
  level: LogLevel;
  context: string;
  message: string;
  data?: unknown;
}

export class LoggerService {
  private static instance: LoggerService;
  private logs: LogEntry[] = [];
  private readonly maxLogs: number = 150;
  private isProduction: boolean = typeof import.meta !== 'undefined' && Boolean(import.meta.env?.PROD);

  private constructor() {}

  public static getInstance(): LoggerService {
    if (!LoggerService.instance) {
      LoggerService.instance = new LoggerService();
    }
    return LoggerService.instance;
  }

  private record(level: LogLevel, context: string, message: string, data?: unknown) {
    const entry: LogEntry = {
      timestamp: new Date().toISOString(),
      level,
      context,
      message,
      data: data ? this.sanitizeData(data) : undefined,
    };

    this.logs.push(entry);
    if (this.logs.length > this.maxLogs) {
      this.logs.shift();
    }

    if (!this.isProduction || level === 'ERROR' || level === 'WARN') {
      const formatted = `[${entry.timestamp}] [${level}] [${context}]: ${message}`;
      if (level === 'ERROR') {
        console.error(formatted, data ?? '');
      } else if (level === 'WARN') {
        console.warn(formatted, data ?? '');
      } else {
        console.log(formatted, data ?? '');
      }
    }
  }

  public debug(context: string, message: string, data?: unknown) {
    this.record('DEBUG', context, message, data);
  }

  public info(context: string, message: string, data?: unknown) {
    this.record('INFO', context, message, data);
  }

  public warn(context: string, message: string, data?: unknown) {
    this.record('WARN', context, message, data);
  }

  public error(context: string, message: string, error?: unknown) {
    const errorDetails =
      error instanceof Error
        ? { name: error.name, message: error.message, stack: error.stack }
        : error;
    this.record('ERROR', context, message, errorDetails);
  }

  public getRecentLogs(): LogEntry[] {
    return [...this.logs];
  }

  public clearLogs(): void {
    this.logs = [];
  }

  public exportDiagnostics(): string {
    return JSON.stringify(
      {
        platform: 'MindLinks.ai',
        exportedAt: new Date().toISOString(),
        userAgent: typeof navigator !== 'undefined' ? navigator.userAgent : 'Unknown',
        logCount: this.logs.length,
        logs: this.logs,
      },
      null,
      2
    );
  }

  public exportLogs(): string {
    return this.exportDiagnostics();
  }

  private sanitizeData(data: unknown): unknown {
    try {
      if (typeof data === 'string' && data.length > 500) {
        return `${data.substring(0, 500)}... [truncated]`;
      }
      return JSON.parse(JSON.stringify(data));
    } catch {
      return '[Unserializable Data]';
    }
  }
}

export const logger = LoggerService.getInstance();
