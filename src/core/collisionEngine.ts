/**
 * Multi-Cron Timeline Simulator & Collision Engine for CronMatrix
 * 
 * Simulates concurrent cron schedules over a 24-hour / multi-day horizon,
 * detects peak concurrency spikes and resource collisions,
 * and calculates smart staggered offset proposals.
 */

import { parseCron, matchesDate, ParsedCron } from './cronParser';

export interface CronSchedule {
  id: string;
  name: string;
  cronExpression: string;
  service?: string;
  enabled: boolean;
}

export type CollisionSeverity = 'moderate' | 'high' | 'critical';

export interface CollisionHotspot {
  minuteTimestamp: number;
  date: Date;
  collidingJobs: { id: string; name: string; service?: string }[];
  severity: CollisionSeverity;
  formattedTime: string;
}

export interface MinuteTimelineSlot {
  minuteOffset: number; // 0 to horizonMinutes - 1
  date: Date;
  jobIds: string[];
  jobCount: number;
  hasCollision: boolean;
}

export interface CollisionAnalysis {
  slots: MinuteTimelineSlot[];
  hotspots: CollisionHotspot[];
  totalExecutions: number;
  collisionMinutesCount: number;
  peakConcurrency: number;
  peakTime?: string;
  collisionRate: number; // percentage of execution events that occur during collisions
}

export interface StaggerRecommendation {
  jobId: string;
  jobName: string;
  currentCron: string;
  recommendedCron: string;
  offsetMinutes: number;
  reason: string;
}

/**
 * Determine severity based on simultaneous job count
 */
export function getCollisionSeverity(count: number): CollisionSeverity {
  if (count >= 5) return 'critical';
  if (count >= 3) return 'high';
  return 'moderate';
}

/**
 * Simulate multi-cron execution timeline
 * 
 * @param schedules Array of cron schedules
 * @param horizonMinutes Number of minutes to simulate (default 1440 = 24 hours)
 * @param startDate Reference start time (rounded down to minute)
 */
export function simulateTimeline(
  schedules: CronSchedule[],
  horizonMinutes: number = 1440,
  startDate: Date = new Date()
): CollisionAnalysis {
  const activeSchedules = schedules.filter(s => s.enabled);
  const parsedMap = new Map<string, ParsedCron>();

  for (const s of activeSchedules) {
    parsedMap.set(s.id, parseCron(s.cronExpression));
  }

  // Base time rounded down to the minute
  const base = new Date(startDate.getTime());
  base.setSeconds(0, 0);

  const slots: MinuteTimelineSlot[] = [];
  const hotspots: CollisionHotspot[] = [];

  let totalExecutions = 0;
  let collisionMinutesCount = 0;
  let peakConcurrency = 0;
  let peakTime: string | undefined = undefined;
  let collidingExecutionsCount = 0;

  for (let offset = 0; offset < horizonMinutes; offset++) {
    const slotDate = new Date(base.getTime() + offset * 60 * 1000);
    const firingJobs: { id: string; name: string; service?: string }[] = [];

    for (const schedule of activeSchedules) {
      const parsed = parsedMap.get(schedule.id);
      if (parsed && parsed.isValid && matchesDate(parsed, slotDate)) {
        firingJobs.push({
          id: schedule.id,
          name: schedule.name,
          service: schedule.service,
        });
      }
    }

    const jobCount = firingJobs.length;
    totalExecutions += jobCount;

    if (jobCount > peakConcurrency) {
      peakConcurrency = jobCount;
      peakTime = slotDate.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    }

    const hasCollision = jobCount >= 2;
    if (hasCollision) {
      collisionMinutesCount++;
      collidingExecutionsCount += jobCount;

      hotspots.push({
        minuteTimestamp: slotDate.getTime(),
        date: slotDate,
        collidingJobs: firingJobs,
        severity: getCollisionSeverity(jobCount),
        formattedTime: slotDate.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      });
    }

    slots.push({
      minuteOffset: offset,
      date: slotDate,
      jobIds: firingJobs.map(j => j.id),
      jobCount,
      hasCollision,
    });
  }

  const collisionRate = totalExecutions === 0
    ? 0
    : Math.round((collidingExecutionsCount / totalExecutions) * 100);

  // Sort hotspots with worst concurrency first
  hotspots.sort((a, b) => b.collidingJobs.length - a.collidingJobs.length);

  return {
    slots,
    hotspots,
    totalExecutions,
    collisionMinutesCount,
    peakConcurrency,
    peakTime,
    collisionRate,
  };
}

/**
 * Generate smart staggered offsets to resolve peak collisions
 */
export function proposeStaggeredOffsets(
  schedules: CronSchedule[],
  analysis: CollisionAnalysis
): StaggerRecommendation[] {
  const recommendations: StaggerRecommendation[] = [];
  if (analysis.hotspots.length === 0) return recommendations;

  const modifiedMap = new Map<string, string>();

  // Process worst hotspots first
  for (const hotspot of analysis.hotspots) {
    if (hotspot.collidingJobs.length < 2) continue;

    // Leave the first job at current minute, stagger subsequent jobs
    for (let i = 1; i < hotspot.collidingJobs.length; i++) {
      const job = hotspot.collidingJobs[i];
      if (modifiedMap.has(job.id)) continue;

      const schedule = schedules.find(s => s.id === job.id);
      if (!schedule) continue;

      const parts = schedule.cronExpression.trim().split(/\s+/);
      if (parts.length !== 5) continue;

      const minuteField = parts[0];
      const parsedMin = parseInt(minuteField, 10);

      // Stagger by multiples of 5 minutes if fixed minute
      if (!isNaN(parsedMin) && !minuteField.includes(',') && !minuteField.includes('/')) {
        const offset = i * 5;
        const newMinute = (parsedMin + offset) % 60;
        const newCron = `${newMinute} ${parts[1]} ${parts[2]} ${parts[3]} ${parts[4]}`;

        recommendations.push({
          jobId: job.id,
          jobName: job.name,
          currentCron: schedule.cronExpression,
          recommendedCron: newCron,
          offsetMinutes: offset,
          reason: `Shifted by +${offset}m to resolve ${hotspot.collidingJobs.length}-job collision at ${hotspot.formattedTime}`,
        });

        modifiedMap.set(job.id, newCron);
      }
    }
  }

  return recommendations;
}
