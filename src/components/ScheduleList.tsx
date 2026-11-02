import React from 'react';
import { Play, Pause, Trash2, Edit3, AlertTriangle, Calendar, Tag } from 'lucide-react';
import { CronSchedule } from '../core/collisionEngine';
import { parseCron, getNextRuns } from '../core/cronParser';

interface ScheduleListProps {
  schedules: CronSchedule[];
  collidingJobIds: Set<string>;
  onToggleEnable: (id: string) => void;
  onEdit: (schedule: CronSchedule) => void;
  onDelete: (id: string) => void;
}

export const ScheduleList: React.FC<ScheduleListProps> = ({
  schedules,
  collidingJobIds,
  onToggleEnable,
  onEdit,
  onDelete,
}) => {
  if (schedules.length === 0) {
    return (
      <div className="p-12 text-center text-neutral-500 text-xs">
        No cron schedules configured. Click "Add Cron Job" above or load a sample preset!
      </div>
    );
  }

  const now = new Date();

  return (
    <div className="p-4 flex-1 overflow-auto bg-neutral-950 space-y-2.5">
      <div className="flex items-center justify-between text-xs font-semibold text-neutral-400 px-1">
        <span>Active Cron Schedules ({schedules.length})</span>
        <span className="text-[11px] text-neutral-500 font-normal">
          Times rendered in local browser timezone ({Intl.DateTimeFormat().resolvedOptions().timeZone})
        </span>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
        {schedules.map((schedule) => {
          const parsed = parseCron(schedule.cronExpression);
          const nextRuns = getNextRuns(parsed, 1, now);
          const nextRun = nextRuns[0];

          let nextRunLabel = 'No upcoming runs';
          if (nextRun) {
            const diffMs = nextRun.getTime() - now.getTime();
            const diffMins = Math.floor(diffMs / 60000);
            const hrs = Math.floor(diffMins / 60);
            const mins = diffMins % 60;
            const timeStr = nextRun.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });

            if (hrs > 24) {
              const days = Math.floor(hrs / 24);
              nextRunLabel = `in ${days}d at ${timeStr}`;
            } else if (hrs > 0) {
              nextRunLabel = `in ${hrs}h ${mins}m (${timeStr})`;
            } else {
              nextRunLabel = `in ${mins}m (${timeStr})`;
            }
          }

          const hasCollision = collidingJobIds.has(schedule.id) && schedule.enabled;

          return (
            <div
              key={schedule.id}
              className={`p-3.5 rounded-lg border transition ${
                schedule.enabled
                  ? hasCollision
                    ? 'bg-neutral-900 border-red-900/60 shadow-sm shadow-red-950/40'
                    : 'bg-neutral-900 border-neutral-800 hover:border-neutral-700'
                  : 'bg-neutral-950/60 border-neutral-900 opacity-60'
              }`}
            >
              <div className="flex items-start justify-between gap-2">
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <span className="font-bold text-white text-xs">{schedule.name}</span>
                    {schedule.service && (
                      <span className="text-[10px] bg-neutral-800 text-neutral-400 px-1.5 py-0.2 rounded border border-neutral-700 flex items-center gap-1 font-mono">
                        <Tag className="w-2.5 h-2.5" />
                        {schedule.service}
                      </span>
                    )}
                  </div>

                  <div className="flex items-center gap-2">
                    <span className="text-xs font-mono font-bold text-orange-400 bg-orange-950/40 border border-orange-800/60 px-2 py-0.5 rounded">
                      {schedule.cronExpression}
                    </span>
                    <span className="text-[11px] text-neutral-300">
                      {parsed.humanDescription}
                    </span>
                  </div>
                </div>

                {/* Quick Actions */}
                <div className="flex items-center gap-1">
                  <button
                    onClick={() => onToggleEnable(schedule.id)}
                    className={`p-1.5 rounded transition ${
                      schedule.enabled
                        ? 'text-emerald-400 hover:bg-neutral-800'
                        : 'text-neutral-500 hover:bg-neutral-800'
                    }`}
                    title={schedule.enabled ? 'Pause schedule' : 'Enable schedule'}
                  >
                    {schedule.enabled ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
                  </button>

                  <button
                    onClick={() => onEdit(schedule)}
                    className="p-1.5 rounded text-neutral-400 hover:text-white hover:bg-neutral-800 transition"
                    title="Edit schedule"
                  >
                    <Edit3 className="w-3.5 h-3.5" />
                  </button>

                  <button
                    onClick={() => onDelete(schedule.id)}
                    className="p-1.5 rounded text-neutral-500 hover:text-red-400 hover:bg-neutral-800 transition"
                    title="Delete schedule"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>

              {/* Status and Next Execution Footer */}
              <div className="mt-2.5 pt-2 border-t border-neutral-800/80 flex items-center justify-between text-[11px]">
                <div className="flex items-center gap-1.5 text-neutral-400 font-mono">
                  <Calendar className="w-3 h-3 text-neutral-500" />
                  <span>Next: {schedule.enabled ? nextRunLabel : 'Paused'}</span>
                </div>

                {hasCollision && (
                  <span className="text-[10px] bg-red-500/20 text-red-300 font-medium px-1.5 py-0.2 rounded border border-red-500/30 flex items-center gap-1">
                    <AlertTriangle className="w-2.5 h-2.5" />
                    <span>Collides with other jobs</span>
                  </span>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
