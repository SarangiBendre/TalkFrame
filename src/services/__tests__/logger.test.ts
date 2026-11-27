import { describe, it, expect } from 'vitest';
import { logger } from '../logger';

describe('LoggerService (Diagnostics & Telemetry Ring-Buffer)', () => {
  it('records logs with timestamps and levels', () => {
    logger.info('TestContext', 'Unit test log message', { metric: 42 });
    const logs = logger.getRecentLogs();
    expect(logs.length).toBeGreaterThan(0);

    const last = logs[logs.length - 1];
    expect(last.context).toBe('TestContext');
    expect(last.message).toBe('Unit test log message');
    expect(last.level).toBe('INFO');
  });

  it('safely handles Error objects and extracts stack traces', () => {
    const error = new Error('Simulated runtime error');
    logger.error('ErrorContext', 'Testing error capture', error);

    const logs = logger.getRecentLogs();
    const last = logs[logs.length - 1];
    expect(last.level).toBe('ERROR');
    expect((last.data as any)?.message).toBe('Simulated runtime error');
  });

  it('exports valid JSON diagnostic report', () => {
    const reportStr = logger.exportDiagnostics();
    expect(typeof reportStr).toBe('string');
    const parsed = JSON.parse(reportStr);
    expect(parsed.platform).toBe('MindLinks.ai');
    expect(Array.isArray(parsed.logs)).toBe(true);
  });
});
