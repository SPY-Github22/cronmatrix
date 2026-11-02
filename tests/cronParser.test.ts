import { describe, it, expect } from 'vitest';
import { parseCron, matchesDate, getNextRuns } from '../src/core/cronParser';

describe('Cron Parser', () => {
  it('should parse standard 5-part cron expressions', () => {
    const res = parseCron('0 0 * * *');
    expect(res.isValid).toBe(true);
    expect(res.humanDescription).toContain('12:00 AM');

    const every15 = parseCron('*/15 * * * *');
    expect(every15.isValid).toBe(true);
    expect(every15.humanDescription).toContain('Every 15 minutes');
  });

  it('should handle weekday and weekend ranges', () => {
    const weekdays = parseCron('30 9 * * 1-5');
    expect(weekdays.isValid).toBe(true);
    expect(weekdays.humanDescription).toContain('09:30 AM');
    expect(weekdays.humanDescription).toContain('on weekdays');
  });

  it('should flag syntax errors for invalid fields', () => {
    const invalidCount = parseCron('* * *');
    expect(invalidCount.isValid).toBe(false);

    const outOfBounds = parseCron('75 * * * *');
    expect(outOfBounds.isValid).toBe(false);
    expect(outOfBounds.error).toContain('outside allowed bounds');
  });

  it('should accurately calculate next run executions', () => {
    const hourly = parseCron('0 * * * *');
    const baseDate = new Date('2026-11-02T10:15:00Z');
    const nextRuns = getNextRuns(hourly, 3, baseDate);

    expect(nextRuns).toHaveLength(3);
    expect(nextRuns[0].getMinutes()).toBe(0);
    expect(nextRuns[1].getMinutes()).toBe(0);
  });

  it('should match specific dates accurately', () => {
    const cron = parseCron('15 14 * * 1'); // Monday 14:15
    const mondayMatch = new Date(2026, 10, 2, 14, 15, 0); // Nov 2 2026 is Monday
    expect(matchesDate(cron, mondayMatch)).toBe(true);

    const nonMatch = new Date(2026, 10, 2, 14, 16, 0);
    expect(matchesDate(cron, nonMatch)).toBe(false);
  });
});
