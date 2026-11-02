import { describe, it, expect } from 'vitest';
import { naturalLanguageToCron } from '../src/core/naturalLang';

describe('Natural Language to Cron Translator', () => {
  it('should translate interval minute phrases', () => {
    const res5 = naturalLanguageToCron('every 5 minutes');
    expect(res5?.cronExpression).toBe('*/5 * * * *');

    const res15 = naturalLanguageToCron('every 15 mins');
    expect(res15?.cronExpression).toBe('*/15 * * * *');
  });

  it('should translate interval hour phrases', () => {
    const res2 = naturalLanguageToCron('every 2 hours');
    expect(res2?.cronExpression).toBe('0 */2 * * *');
  });

  it('should translate daily and weekday time phrases', () => {
    const dailyMidnight = naturalLanguageToCron('daily at midnight');
    expect(dailyMidnight?.cronExpression).toBe('0 0 * * *');

    const daily2am = naturalLanguageToCron('daily at 2:00 am');
    expect(daily2am?.cronExpression).toBe('0 2 * * *');

    const weekdays = naturalLanguageToCron('weekdays at 9:30 am');
    expect(weekdays?.cronExpression).toBe('30 9 * * 1-5');

    const weekends = naturalLanguageToCron('weekends at 10pm');
    expect(weekends?.cronExpression).toBe('0 22 * * 0,6');
  });

  it('should translate specific day of week phrases', () => {
    const monday = naturalLanguageToCron('every monday at 8am');
    expect(monday?.cronExpression).toBe('0 8 * * 1');

    const sunday = naturalLanguageToCron('every sunday at midnight');
    expect(sunday?.cronExpression).toBe('0 0 * * 0');
  });

  it('should return null for unrecognized phrases', () => {
    expect(naturalLanguageToCron('something completely random')).toBeNull();
  });
});
