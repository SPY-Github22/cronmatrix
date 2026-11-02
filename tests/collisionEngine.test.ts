import { describe, it, expect } from 'vitest';
import { simulateTimeline, proposeStaggeredOffsets, getCollisionSeverity, CronSchedule } from '../src/core/collisionEngine';

describe('Multi-Cron Collision Engine', () => {
  it('should detect collisions when multiple jobs trigger at the exact same minute', () => {
    const schedules: CronSchedule[] = [
      { id: '1', name: 'Database Backup', cronExpression: '0 2 * * *', enabled: true },
      { id: '2', name: 'User Metrics Sync', cronExpression: '0 2 * * *', enabled: true },
      { id: '3', name: 'Billing Invoices', cronExpression: '0 2 * * *', enabled: true },
    ];

    const base = new Date('2026-11-02T00:00:00');
    const analysis = simulateTimeline(schedules, 1440, base);

    expect(analysis.peakConcurrency).toBe(3);
    expect(analysis.collisionMinutesCount).toBeGreaterThan(0);
    expect(analysis.hotspots.length).toBeGreaterThan(0);
    expect(analysis.hotspots[0].collidingJobs).toHaveLength(3);
    expect(analysis.hotspots[0].severity).toBe('high');
  });

  it('should accurately categorize collision severity', () => {
    expect(getCollisionSeverity(2)).toBe('moderate');
    expect(getCollisionSeverity(4)).toBe('high');
    expect(getCollisionSeverity(6)).toBe('critical');
  });

  it('should propose clean staggered offsets to eliminate concurrency collisions', () => {
    const schedules: CronSchedule[] = [
      { id: '1', name: 'Database Backup', cronExpression: '0 3 * * *', enabled: true },
      { id: '2', name: 'Analytics Rollup', cronExpression: '0 3 * * *', enabled: true },
      { id: '3', name: 'Cache Pre-warming', cronExpression: '0 3 * * *', enabled: true },
    ];

    const base = new Date('2026-11-02T00:00:00');
    const analysis = simulateTimeline(schedules, 1440, base);
    const recommendations = proposeStaggeredOffsets(schedules, analysis);

    expect(recommendations).toHaveLength(2);
    expect(recommendations[0].recommendedCron).toBe('5 3 * * *');
    expect(recommendations[1].recommendedCron).toBe('10 3 * * *');
  });

  it('should ignore disabled schedules during timeline simulation', () => {
    const schedules: CronSchedule[] = [
      { id: '1', name: 'Active Job A', cronExpression: '0 4 * * *', enabled: true },
      { id: '2', name: 'Disabled Job B', cronExpression: '0 4 * * *', enabled: false },
    ];

    const base = new Date('2026-11-02T00:00:00');
    const analysis = simulateTimeline(schedules, 1440, base);

    expect(analysis.peakConcurrency).toBe(1);
    expect(analysis.collisionMinutesCount).toBe(0);
  });
});
