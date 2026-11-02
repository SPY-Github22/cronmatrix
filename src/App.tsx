import { useState, useMemo } from 'react';
import { Header } from './components/Header';
import { TimelineHeatmap } from './components/TimelineHeatmap';
import { ScheduleList } from './components/ScheduleList';
import { AddScheduleModal } from './components/AddScheduleModal';
import { CollisionOptimizerModal } from './components/CollisionOptimizerModal';
import {
  CronSchedule,
  simulateTimeline,
  proposeStaggeredOffsets,
  StaggerRecommendation
} from './core/collisionEngine';

const PRESET_HEAVY_COLLISIONS: CronSchedule[] = [
  { id: '1', name: 'PostgreSQL Full Database Backup', cronExpression: '0 2 * * *', service: 'db-infra', enabled: true },
  { id: '2', name: 'User Metrics Daily Rollup', cronExpression: '0 2 * * *', service: 'analytics', enabled: true },
  { id: '3', name: 'Monthly Recurring Billing Invoices', cronExpression: '0 2 * * *', service: 'billing', enabled: true },
  { id: '4', name: 'Elasticsearch Re-indexing', cronExpression: '0 2 * * *', service: 'search', enabled: true },
  { id: '5', name: 'Stripe Account Balance Reconciliation', cronExpression: '0 2 * * *', service: 'finance', enabled: true },
  { id: '6', name: 'Cache Pre-warming Worker', cronExpression: '0 4 * * *', service: 'cache', enabled: true },
  { id: '7', name: 'S3 Cold Storage Archival', cronExpression: '0 4 * * *', service: 'storage', enabled: true },
  { id: '8', name: 'Weekly Newsletter Dispatcher', cronExpression: '0 9 * * 1', service: 'marketing', enabled: true },
];

const PRESET_MICROSERVICES: CronSchedule[] = [
  { id: '1', name: 'API Gateway Cache Flush', cronExpression: '*/15 * * * *', service: 'gateway', enabled: true },
  { id: '2', name: 'Auth Session Expiry Sweeper', cronExpression: '*/30 * * * *', service: 'auth', enabled: true },
  { id: '3', name: 'Webhook Retry Queue Processor', cronExpression: '*/10 * * * *', service: 'webhooks', enabled: true },
  { id: '4', name: 'Push Notification Dispatcher', cronExpression: '*/5 * * * *', service: 'notifications', enabled: true },
  { id: '5', name: 'Dead Letter Queue Monitor', cronExpression: '0 * * * *', service: 'infra', enabled: true },
];

const PRESET_CLEAN_STAGGERED: CronSchedule[] = [
  { id: '1', name: 'Database Maintenance', cronExpression: '0 2 * * *', service: 'db-infra', enabled: true },
  { id: '2', name: 'User Rollup Aggregation', cronExpression: '15 2 * * *', service: 'analytics', enabled: true },
  { id: '3', name: 'Billing Invoices Sync', cronExpression: '30 2 * * *', service: 'billing', enabled: true },
  { id: '4', name: 'Index Optimization', cronExpression: '45 2 * * *', service: 'search', enabled: true },
];

const STORAGE_KEY = 'cronmatrix_schedules_v1';

export function App() {
  const [schedules, setSchedules] = useState<CronSchedule[]>(() => {
    try {
      const stored = localStorage.getItem(STORAGE_KEY);
      return stored ? JSON.parse(stored) : PRESET_HEAVY_COLLISIONS;
    } catch {
      return PRESET_HEAVY_COLLISIONS;
    }
  });

  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [editingSchedule, setEditingSchedule] = useState<CronSchedule | null>(null);
  const [isOptimizerModalOpen, setIsOptimizerModalOpen] = useState(false);

  // Sync schedules to localStorage
  const updateSchedules = (newSchedules: CronSchedule[]) => {
    setSchedules(newSchedules);
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(newSchedules));
    } catch {
      // ignore
    }
  };

  // Run 24-hour simulation
  const analysis = useMemo(() => {
    return simulateTimeline(schedules, 1440);
  }, [schedules]);

  // Compute recommendations
  const recommendations = useMemo(() => {
    return proposeStaggeredOffsets(schedules, analysis);
  }, [schedules, analysis]);

  // Colliding job IDs for visual badges
  const collidingJobIds = useMemo(() => {
    const ids = new Set<string>();
    for (const spot of analysis.hotspots) {
      for (const job of spot.collidingJobs) {
        ids.add(job.id);
      }
    }
    return ids;
  }, [analysis.hotspots]);

  // Actions
  const handleLoadSample = (sampleKey: 'heavy' | 'clean' | 'microservices') => {
    let chosen = PRESET_HEAVY_COLLISIONS;
    if (sampleKey === 'clean') chosen = PRESET_CLEAN_STAGGERED;
    if (sampleKey === 'microservices') chosen = PRESET_MICROSERVICES;
    updateSchedules(chosen);
  };

  const handleToggleEnable = (id: string) => {
    const updated = schedules.map(s => (s.id === id ? { ...s, enabled: !s.enabled } : s));
    updateSchedules(updated);
  };

  const handleDelete = (id: string) => {
    const updated = schedules.filter(s => s.id !== id);
    updateSchedules(updated);
  };

  const handleSaveSchedule = (data: { name: string; cronExpression: string; service?: string }) => {
    if (editingSchedule) {
      const updated = schedules.map(s =>
        s.id === editingSchedule.id
          ? { ...s, name: data.name, cronExpression: data.cronExpression, service: data.service }
          : s
      );
      updateSchedules(updated);
      setEditingSchedule(null);
    } else {
      const newJob: CronSchedule = {
        id: `job_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`,
        name: data.name,
        cronExpression: data.cronExpression,
        service: data.service,
        enabled: true,
      };
      updateSchedules([...schedules, newJob]);
    }
  };

  const handleApplyStaggerRecommendations = (recs: StaggerRecommendation[]) => {
    const recMap = new Map(recs.map(r => [r.jobId, r.recommendedCron]));
    const updated = schedules.map(s => {
      const newCron = recMap.get(s.id);
      if (newCron) {
        return { ...s, cronExpression: newCron };
      }
      return s;
    });
    updateSchedules(updated);
  };

  return (
    <div className="min-h-screen bg-neutral-950 flex flex-col">
      <Header
        onLoadSample={handleLoadSample}
        onOpenAddModal={() => {
          setEditingSchedule(null);
          setIsAddModalOpen(true);
        }}
        onOpenOptimizerModal={() => setIsOptimizerModalOpen(true)}
        collisionCount={analysis.hotspots.length}
        peakConcurrency={analysis.peakConcurrency}
      />

      <TimelineHeatmap
        analysis={analysis}
        schedules={schedules}
      />

      <ScheduleList
        schedules={schedules}
        collidingJobIds={collidingJobIds}
        onToggleEnable={handleToggleEnable}
        onEdit={(schedule) => {
          setEditingSchedule(schedule);
          setIsAddModalOpen(true);
        }}
        onDelete={handleDelete}
      />

      {/* Modals */}
      <AddScheduleModal
        isOpen={isAddModalOpen}
        onClose={() => {
          setIsAddModalOpen(false);
          setEditingSchedule(null);
        }}
        onSave={handleSaveSchedule}
        editSchedule={editingSchedule}
      />

      <CollisionOptimizerModal
        isOpen={isOptimizerModalOpen}
        onClose={() => setIsOptimizerModalOpen(false)}
        hotspots={analysis.hotspots}
        recommendations={recommendations}
        onApplyRecommendations={handleApplyStaggerRecommendations}
      />
    </div>
  );
}
