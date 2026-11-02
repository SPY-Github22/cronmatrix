/**
 * Natural Language to Cron Translator for CronMatrix
 * 
 * Converts colloquial English expressions into standard 5-part cron expressions.
 */

export interface NaturalLanguageResult {
  cronExpression: string;
  matchedPattern: string;
  confidence: 'high' | 'medium';
}

const COMMON_PRESETS: { phrase: string; cron: string }[] = [
  { phrase: 'Every minute', cron: '* * * * *' },
  { phrase: 'Every 5 minutes', cron: '*/5 * * * *' },
  { phrase: 'Every 10 minutes', cron: '*/10 * * * *' },
  { phrase: 'Every 15 minutes', cron: '*/15 * * * *' },
  { phrase: 'Every 30 minutes', cron: '*/30 * * * *' },
  { phrase: 'Every hour on the hour', cron: '0 * * * *' },
  { phrase: 'Every 2 hours', cron: '0 */2 * * *' },
  { phrase: 'Every 6 hours', cron: '0 */6 * * *' },
  { phrase: 'Daily at midnight', cron: '0 0 * * *' },
  { phrase: 'Daily at 2:00 AM', cron: '0 2 * * *' },
  { phrase: 'Daily at 9:00 AM', cron: '0 9 * * *' },
  { phrase: 'Weekdays at 9:00 AM', cron: '0 9 * * 1-5' },
  { phrase: 'Weekdays at 6:00 PM', cron: '0 18 * * 1-5' },
  { phrase: 'Every Sunday at midnight', cron: '0 0 * * 0' },
  { phrase: 'First day of month at midnight', cron: '0 0 1 * *' },
];

export function getCommonPresets(): { phrase: string; cron: string }[] {
  return COMMON_PRESETS;
}

/**
 * Parses time string like "9am", "9:30pm", "14:00", "midnight", "noon"
 */
function parseTime(timeStr: string): { hour: number; minute: number } | null {
  const clean = timeStr.trim().toLowerCase();
  if (clean === 'midnight') return { hour: 0, minute: 0 };
  if (clean === 'noon') return { hour: 12, minute: 0 };

  const match = clean.match(/^(\d{1,2})(?::(\d{2}))?\s*(am|pm)?$/);
  if (!match) return null;

  let hour = parseInt(match[1], 10);
  const minute = match[2] ? parseInt(match[2], 10) : 0;
  const period = match[3];

  if (period === 'pm' && hour < 12) hour += 12;
  if (period === 'am' && hour === 12) hour = 0;

  if (hour < 0 || hour > 23 || minute < 0 || minute > 59) return null;

  return { hour, minute };
}

/**
 * Translates natural English string to cron expression
 */
export function naturalLanguageToCron(input: string): NaturalLanguageResult | null {
  const text = input.trim().toLowerCase();
  if (!text) return null;

  // 1. Direct match with preset list
  const preset = COMMON_PRESETS.find(p => p.phrase.toLowerCase() === text);
  if (preset) {
    return {
      cronExpression: preset.cron,
      matchedPattern: preset.phrase,
      confidence: 'high',
    };
  }

  // 2. "every X minutes" / "every X mins"
  const minIntervalMatch = text.match(/every\s+(\d+)\s*(?:m|min|mins|minute|minutes)/);
  if (minIntervalMatch) {
    const interval = parseInt(minIntervalMatch[1], 10);
    if (interval >= 1 && interval <= 59) {
      return {
        cronExpression: `*/${interval} * * * *`,
        matchedPattern: `Every ${interval} minutes`,
        confidence: 'high',
      };
    }
  }

  // 3. "every X hours"
  const hrIntervalMatch = text.match(/every\s+(\d+)\s*(?:h|hr|hrs|hour|hours)/);
  if (hrIntervalMatch) {
    const interval = parseInt(hrIntervalMatch[1], 10);
    if (interval >= 1 && interval <= 23) {
      return {
        cronExpression: `0 */${interval} * * *`,
        matchedPattern: `Every ${interval} hours`,
        confidence: 'high',
      };
    }
  }

  // 4. "daily at <time>" or "every day at <time>"
  const dailyMatch = text.match(/(?:daily|every day)\s+at\s+([0-9:apm\s]+)/);
  if (dailyMatch) {
    const time = parseTime(dailyMatch[1]);
    if (time) {
      return {
        cronExpression: `${time.minute} ${time.hour} * * *`,
        matchedPattern: `Daily at ${dailyMatch[1].trim()}`,
        confidence: 'high',
      };
    }
  }

  // 5. "weekdays at <time>"
  const weekdayMatch = text.match(/weekdays\s+at\s+([0-9:apm\s]+)/);
  if (weekdayMatch) {
    const time = parseTime(weekdayMatch[1]);
    if (time) {
      return {
        cronExpression: `${time.minute} ${time.hour} * * 1-5`,
        matchedPattern: `Weekdays at ${weekdayMatch[1].trim()}`,
        confidence: 'high',
      };
    }
  }

  // 6. "weekends at <time>"
  const weekendMatch = text.match(/weekends\s+at\s+([0-9:apm\s]+)/);
  if (weekendMatch) {
    const time = parseTime(weekendMatch[1]);
    if (time) {
      return {
        cronExpression: `${time.minute} ${time.hour} * * 0,6`,
        matchedPattern: `Weekends at ${weekendMatch[1].trim()}`,
        confidence: 'high',
      };
    }
  }

  // 7. "every <day_of_week> at <time>"
  const dowMap: Record<string, number> = {
    sunday: 0,
    monday: 1,
    tuesday: 2,
    wednesday: 3,
    thursday: 4,
    friday: 5,
    saturday: 6,
  };

  const dowMatch = text.match(/every\s+(sunday|monday|tuesday|wednesday|thursday|friday|saturday)\s+at\s+([0-9:apm\s]+)/);
  if (dowMatch) {
    const dowNum = dowMap[dowMatch[1]];
    const time = parseTime(dowMatch[2]);
    if (time && dowNum !== undefined) {
      return {
        cronExpression: `${time.minute} ${time.hour} * * ${dowNum}`,
        matchedPattern: `Every ${dowMatch[1]} at ${dowMatch[2].trim()}`,
        confidence: 'high',
      };
    }
  }

  // 8. "first day of the month at <time>"
  const monthlyMatch = text.match(/(?:first day of (?:the )?month|monthly)\s+at\s+([0-9:apm\s]+)/);
  if (monthlyMatch) {
    const time = parseTime(monthlyMatch[1]);
    if (time) {
      return {
        cronExpression: `${time.minute} ${time.hour} 1 * *`,
        matchedPattern: `Day 1 of month at ${monthlyMatch[1].trim()}`,
        confidence: 'high',
      };
    }
  }

  return null;
}
