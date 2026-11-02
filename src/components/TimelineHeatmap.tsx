import React, { useState, useMemo } from 'react';
import { Activity, AlertTriangle, Flame, Clock } from 'lucide-react';
import { CollisionAnalysis, CronSchedule } from '../core/collisionEngine';

interface TimelineHeatmapProps {
  analysis: CollisionAnalysis;
  schedules: CronSchedule[];
}

export const TimelineHeatmap: React.FC<TimelineHeatmapProps> = ({
  analysis,
  schedules,
}) => {
  const [selectedHour, setSelectedHour] = useState<number | null>(null);

  // Group the 1440 minute slots into 24 hour buckets
  const hourBuckets = useMemo(() => {
    const buckets: {
      hour: number;
      label: string;
      totalExecutions: number;
      peakConcurrency: number;
      hasCollision: boolean;
      slots: typeof analysis.slots;
    }[] = [];

    for (let h = 0; h < 24; h++) {
      const hourSlots = analysis.slots.slice(h * 60, (h + 1) * 60);
      const totalExecs = hourSlots.reduce((acc, slot) => acc + slot.jobCount, 0);
      const peak = Math.max(...hourSlots.map(s => s.jobCount), 0);
      const hasCollision = hourSlots.some(s => s.hasCollision);

      const period = h >= 12 ? 'PM' : 'AM';
      const displayH = h % 12 === 0 ? 12 : h % 12;
      const label = `${displayH}:00 ${period}`;

      buckets.push({
        hour: h,
        label,
        totalExecutions: totalExecs,
        peakConcurrency: peak,
        hasCollision,
        slots: hourSlots,
      });
    }

    return buckets;
  }, [analysis.slots]);

  const scheduleMap = useMemo(() => {
    return new Map(schedules.map(s => [s.id, s]));
  }, [schedules]);

  const activeDetailBucket = selectedHour !== null ? hourBuckets[selectedHour] : null;

  return (
    <div className="bg-neutral-900 border-b border-neutral-800 p-4 space-y-4">
      {/* Metric Cards Row */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3 text-xs">
        <div className="bg-neutral-950 border border-neutral-800 rounded-lg p-3">
          <div className="text-neutral-500 flex items-center gap-1.5 font-medium">
            <Activity className="w-3.5 h-3.5 text-blue-400" />
            <span>24h Total Executions</span>
          </div>
          <div className="text-xl font-bold text-white mt-1 font-mono">
            {analysis.totalExecutions}
          </div>
        </div>

        <div className="bg-neutral-950 border border-neutral-800 rounded-lg p-3">
          <div className="text-neutral-500 flex items-center gap-1.5 font-medium">
            <Flame className="w-3.5 h-3.5 text-orange-400" />
            <span>Peak Concurrency</span>
          </div>
          <div className="text-xl font-bold text-white mt-1 font-mono flex items-center gap-2">
            <span>{analysis.peakConcurrency} jobs</span>
            {analysis.peakTime && (
              <span className="text-xs text-neutral-400 font-normal">at {analysis.peakTime}</span>
            )}
          </div>
        </div>

        <div className="bg-neutral-950 border border-neutral-800 rounded-lg p-3">
          <div className="text-neutral-500 flex items-center gap-1.5 font-medium">
            <AlertTriangle className="w-3.5 h-3.5 text-red-400" />
            <span>Collision Minutes</span>
          </div>
          <div className="text-xl font-bold text-red-400 mt-1 font-mono">
            {analysis.collisionMinutesCount}
          </div>
        </div>

        <div className="bg-neutral-950 border border-neutral-800 rounded-lg p-3">
          <div className="text-neutral-500 flex items-center gap-1.5 font-medium">
            <Clock className="w-3.5 h-3.5 text-purple-400" />
            <span>Collision Contention Rate</span>
          </div>
          <div className="text-xl font-bold text-white mt-1 font-mono">
            {analysis.collisionRate}%
          </div>
        </div>
      </div>

      {/* 24-Hour Timeline Bar */}
      <div>
        <div className="flex items-center justify-between text-xs text-neutral-400 mb-2 font-medium">
          <span>24-Hour Concurrency Heatmap (Click any hour block to inspect minutes)</span>
          <div className="flex items-center gap-3 text-[11px]">
            <span className="flex items-center gap-1">
              <span className="w-2.5 h-2.5 rounded-sm bg-neutral-800" /> 0 jobs
            </span>
            <span className="flex items-center gap-1">
              <span className="w-2.5 h-2.5 rounded-sm bg-blue-500/40" /> 1 job
            </span>
            <span className="flex items-center gap-1">
              <span className="w-2.5 h-2.5 rounded-sm bg-amber-500/70" /> 2 colliding
            </span>
            <span className="flex items-center gap-1">
              <span className="w-2.5 h-2.5 rounded-sm bg-red-500" /> 3+ collision
            </span>
          </div>
        </div>

        <div className="grid grid-cols-6 sm:grid-cols-12 md:grid-cols-24 gap-1">
          {hourBuckets.map((b) => {
            let bg = 'bg-neutral-950 border-neutral-800 text-neutral-500';
            if (b.peakConcurrency === 1) {
              bg = 'bg-blue-950/40 border-blue-800/60 text-blue-300';
            } else if (b.peakConcurrency === 2) {
              bg = 'bg-amber-950/50 border-amber-600/70 text-amber-300';
            } else if (b.peakConcurrency >= 3) {
              bg = 'bg-red-950/70 border-red-500 text-red-200 shadow-sm shadow-red-900/50';
            }

            const isSelected = selectedHour === b.hour;

            return (
              <button
                key={b.hour}
                onClick={() => setSelectedHour(isSelected ? null : b.hour)}
                className={`flex flex-col items-center justify-center py-2 px-1 rounded-md border text-center transition select-none ${bg} ${
                  isSelected ? 'ring-2 ring-orange-500 ring-offset-1 ring-offset-neutral-950' : 'hover:scale-105'
                }`}
                title={`${b.label}: ${b.totalExecutions} total runs, peak ${b.peakConcurrency} jobs simultaneous`}
              >
                <span className="text-[10px] font-mono leading-none">{b.hour.toString().padStart(2, '0')}:00</span>
                <span className="text-xs font-bold font-mono mt-1 leading-none">{b.peakConcurrency}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Hour Minute-Drilldown Inspector */}
      {activeDetailBucket && (
        <div className="bg-neutral-950 border border-neutral-800 rounded-lg p-3.5 space-y-3 animate-in fade-in duration-150">
          <div className="flex items-center justify-between text-xs">
            <span className="font-bold text-white flex items-center gap-2">
              <Clock className="w-3.5 h-3.5 text-orange-400" />
              <span>Minute-by-Minute Breakdown: {activeDetailBucket.label}</span>
              <span className="font-mono text-neutral-400 text-[11px]">
                ({activeDetailBucket.totalExecutions} runs in this hour)
              </span>
            </span>
            <button
              onClick={() => setSelectedHour(null)}
              className="text-neutral-500 hover:text-neutral-300 text-[11px]"
            >
              Close
            </button>
          </div>

          <div className="grid grid-cols-10 sm:grid-cols-15 md:grid-cols-20 gap-1 text-[10px] font-mono">
            {activeDetailBucket.slots.map((slot) => {
              const minuteNum = slot.date.getMinutes();
              let cellBg = 'bg-neutral-900 border-neutral-800/80 text-neutral-500';
              if (slot.jobCount === 1) {
                cellBg = 'bg-blue-950/40 border-blue-700/60 text-blue-300';
              } else if (slot.jobCount === 2) {
                cellBg = 'bg-amber-950/60 border-amber-600 text-amber-200';
              } else if (slot.jobCount >= 3) {
                cellBg = 'bg-red-950 border-red-500 text-red-200 font-bold';
              }

              const jobNames = slot.jobIds.map(id => scheduleMap.get(id)?.name || id).join(', ');

              return (
                <div
                  key={slot.minuteOffset}
                  className={`p-1 rounded border text-center ${cellBg}`}
                  title={`:${minuteNum.toString().padStart(2, '0')} - ${slot.jobCount} job(s): ${jobNames || 'None'}`}
                >
                  <div>:{minuteNum.toString().padStart(2, '0')}</div>
                  <div className="text-[9px] opacity-80">{slot.jobCount}</div>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
};
