/**
 * Standard & Extended Cron Parser for CronMatrix
 * 
 * Supports:
 * - 5-part cron syntax: [minute] [hour] [day of month] [month] [day of week]
 * - Ranges (1-5), lists (1,15,30), step values (* / 15, 1-20/5), wildcards (*)
 * - Human-readable English description generation
 * - Next execution timestamp calculation
 */

export interface ParsedCronField {
  raw: string;
  allowedValues: Set<number>;
  isWildcard: boolean;
}

export interface ParsedCron {
  expression: string;
  minute: ParsedCronField;
  hour: ParsedCronField;
  dayOfMonth: ParsedCronField;
  month: ParsedCronField;
  dayOfWeek: ParsedCronField;
  humanDescription: string;
  isValid: boolean;
  error?: string;
}

const MONTH_NAMES = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December'
];

const DAY_NAMES = [
  'Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'
];

/**
 * Parse a single cron field into a set of allowed integers
 */
export function parseField(fieldStr: string, min: number, max: number): ParsedCronField {
  const trimmed = fieldStr.trim();
  const allowed = new Set<number>();

  if (trimmed === '*') {
    for (let i = min; i <= max; i++) allowed.add(i);
    return { raw: trimmed, allowedValues: allowed, isWildcard: true };
  }

  const parts = trimmed.split(',');
  for (const part of parts) {
    if (part.includes('/')) {
      const [rangePart, stepPart] = part.split('/');
      const step = parseInt(stepPart, 10);
      if (isNaN(step) || step <= 0) {
        throw new Error(`Invalid step value in "${part}"`);
      }

      let start = min;
      let end = max;
      if (rangePart !== '*') {
        if (rangePart.includes('-')) {
          const [rStart, rEnd] = rangePart.split('-').map(n => parseInt(n, 10));
          start = Math.max(min, rStart);
          end = Math.min(max, rEnd);
        } else {
          start = parseInt(rangePart, 10);
        }
      }

      for (let i = start; i <= end; i += step) {
        if (i >= min && i <= max) allowed.add(i);
      }
    } else if (part.includes('-')) {
      const [rStart, rEnd] = part.split('-').map(n => parseInt(n, 10));
      if (isNaN(rStart) || isNaN(rEnd) || rStart > rEnd) {
        throw new Error(`Invalid range in "${part}"`);
      }
      for (let i = rStart; i <= rEnd; i++) {
        if (i >= min && i <= max) allowed.add(i);
      }
    } else {
      const num = parseInt(part, 10);
      if (isNaN(num) || num < min || num > max) {
        throw new Error(`Value ${part} outside allowed bounds [${min}-${max}]`);
      }
      allowed.add(num);
    }
  }

  return { raw: trimmed, allowedValues: allowed, isWildcard: false };
}

/**
 * Generates natural human-friendly description of a 5-part cron expression
 */
export function generateDescription(
  minute: ParsedCronField,
  hour: ParsedCronField,
  dayOfMonth: ParsedCronField,
  month: ParsedCronField,
  dayOfWeek: ParsedCronField
): string {
  let timeDesc = '';
  // Time description
  if (minute.isWildcard && hour.isWildcard) {
    timeDesc = 'Every minute';
  } else if (minute.raw.startsWith('*/') && hour.isWildcard) {
    const step = minute.raw.replace('*/', '');
    timeDesc = `Every ${step} minutes`;
  } else if (!minute.isWildcard && hour.isWildcard) {
    timeDesc = `At minute ${minute.raw} of every hour`;
  } else if (hour.raw.startsWith('*/') && !minute.isWildcard) {
    const step = hour.raw.replace('*/', '');
    timeDesc = `Every ${step} hours at minute ${minute.raw}`;
  } else if (!minute.isWildcard && !hour.isWildcard) {
    const hours = Array.from(hour.allowedValues).sort((a, b) => a - b);
    const minutes = Array.from(minute.allowedValues).sort((a, b) => a - b);

    const formattedTimes: string[] = [];
    for (const h of hours) {
      for (const m of minutes) {
        const period = h >= 12 ? 'PM' : 'AM';
        const rawH = h % 12 === 0 ? 12 : h % 12;
        const displayH = rawH.toString().padStart(2, '0');
        const displayM = m.toString().padStart(2, '0');
        formattedTimes.push(`${displayH}:${displayM} ${period}`);
      }
    }

    if (formattedTimes.length <= 3) {
      timeDesc = `At ${formattedTimes.join(', ')}`;
    } else {
      timeDesc = `At ${formattedTimes[0]} (+${formattedTimes.length - 1} other times)`;
    }
  } else {
    timeDesc = `At minute ${minute.raw}, hour ${hour.raw}`;
  }

  // Day of month description
  let domDesc = '';
  if (!dayOfMonth.isWildcard) {
    domDesc = ` on day ${dayOfMonth.raw} of the month`;
  }

  // Month description
  let monthDesc = '';
  if (!month.isWildcard) {
    const months = Array.from(month.allowedValues).map(m => MONTH_NAMES[m - 1]).filter(Boolean);
    monthDesc = ` in ${months.join(', ')}`;
  }

  // Day of week description
  let dowDesc = '';
  if (!dayOfWeek.isWildcard) {
    if (dayOfWeek.raw === '1-5') {
      dowDesc = ' on weekdays';
    } else if (dayOfWeek.raw === '0,6' || dayOfWeek.raw === '6,0') {
      dowDesc = ' on weekends';
    } else {
      const days = Array.from(dayOfWeek.allowedValues).map(d => DAY_NAMES[d % 7]).filter(Boolean);
      dowDesc = ` on ${days.join(', ')}`;
    }
  }

  return `${timeDesc}${domDesc}${dowDesc}${monthDesc}`;
}

/**
 * Parse a standard cron string
 */
export function parseCron(expression: string): ParsedCron {
  const trimmed = expression.trim();
  const fields = trimmed.split(/\s+/);

  if (fields.length !== 5) {
    return {
      expression,
      minute: { raw: '', allowedValues: new Set(), isWildcard: false },
      hour: { raw: '', allowedValues: new Set(), isWildcard: false },
      dayOfMonth: { raw: '', allowedValues: new Set(), isWildcard: false },
      month: { raw: '', allowedValues: new Set(), isWildcard: false },
      dayOfWeek: { raw: '', allowedValues: new Set(), isWildcard: false },
      humanDescription: 'Invalid cron format: exactly 5 whitespace-separated fields required',
      isValid: false,
      error: `Expected 5 fields (minute hour dom month dow), got ${fields.length}`,
    };
  }

  try {
    const minute = parseField(fields[0], 0, 59);
    const hour = parseField(fields[1], 0, 23);
    const dayOfMonth = parseField(fields[2], 1, 31);
    const month = parseField(fields[3], 1, 12);
    // Standard 0-7 where 0 and 7 are Sunday
    const dowClean = fields[4].replace(/7/g, '0');
    const dayOfWeek = parseField(dowClean, 0, 6);

    const humanDescription = generateDescription(minute, hour, dayOfMonth, month, dayOfWeek);

    return {
      expression: trimmed,
      minute,
      hour,
      dayOfMonth,
      month,
      dayOfWeek,
      humanDescription,
      isValid: true,
    };
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : 'Invalid cron expression';
    return {
      expression,
      minute: { raw: '', allowedValues: new Set(), isWildcard: false },
      hour: { raw: '', allowedValues: new Set(), isWildcard: false },
      dayOfMonth: { raw: '', allowedValues: new Set(), isWildcard: false },
      month: { raw: '', allowedValues: new Set(), isWildcard: false },
      dayOfWeek: { raw: '', allowedValues: new Set(), isWildcard: false },
      humanDescription: `Syntax Error: ${msg}`,
      isValid: false,
      error: msg,
    };
  }
}

/**
 * Check if a specific Date matches the parsed cron rules
 */
export function matchesDate(parsed: ParsedCron, date: Date): boolean {
  if (!parsed.isValid) return false;

  const min = date.getMinutes();
  const hr = date.getHours();
  const dom = date.getDate();
  const mon = date.getMonth() + 1; // 1-12
  const dow = date.getDay(); // 0-6

  if (!parsed.minute.allowedValues.has(min)) return false;
  if (!parsed.hour.allowedValues.has(hr)) return false;
  if (!parsed.month.allowedValues.has(mon)) return false;

  // Day of Month and Day of Week standard cron logic:
  // If both are specified (not wildcard), matching either is standard in POSIX cron
  const domSpecified = !parsed.dayOfMonth.isWildcard;
  const dowSpecified = !parsed.dayOfWeek.isWildcard;

  if (domSpecified && dowSpecified) {
    return parsed.dayOfMonth.allowedValues.has(dom) || parsed.dayOfWeek.allowedValues.has(dow);
  } else if (domSpecified) {
    return parsed.dayOfMonth.allowedValues.has(dom);
  } else if (dowSpecified) {
    return parsed.dayOfWeek.allowedValues.has(dow);
  }

  return true;
}

/**
 * Computes next N execution dates from a starting date
 */
export function getNextRuns(parsed: ParsedCron, count: number = 5, fromDate: Date = new Date()): Date[] {
  if (!parsed.isValid) return [];

  const results: Date[] = [];
  const current = new Date(fromDate.getTime());
  // Advance to next minute and zero out seconds/milliseconds
  current.setSeconds(0, 0);
  current.setMinutes(current.getMinutes() + 1);

  // Maximum search horizon: 5 years (in minutes) to prevent infinite loops
  const maxIterations = 60 * 24 * 365 * 5;
  let iterations = 0;

  while (results.length < count && iterations < maxIterations) {
    if (matchesDate(parsed, current)) {
      results.push(new Date(current.getTime()));
    }
    current.setMinutes(current.getMinutes() + 1);
    iterations++;
  }

  return results;
}
