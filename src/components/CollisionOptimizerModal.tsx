import React from 'react';
import { X, Wand2, ArrowRight, ShieldCheck, Check } from 'lucide-react';
import { CollisionHotspot, StaggerRecommendation } from '../core/collisionEngine';

interface CollisionOptimizerModalProps {
  isOpen: boolean;
  onClose: () => void;
  hotspots: CollisionHotspot[];
  recommendations: StaggerRecommendation[];
  onApplyRecommendations: (recommendations: StaggerRecommendation[]) => void;
}

export const CollisionOptimizerModal: React.FC<CollisionOptimizerModalProps> = ({
  isOpen,
  onClose,
  hotspots,
  recommendations,
  onApplyRecommendations,
}) => {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-sm animate-in fade-in duration-150">
      <div className="bg-neutral-900 border border-neutral-800 rounded-xl w-full max-w-3xl max-h-[85vh] flex flex-col shadow-2xl overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-neutral-800 bg-neutral-900/90">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-orange-500/10 border border-orange-500/20 rounded-lg text-orange-400">
              <Wand2 className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base font-bold text-white flex items-center gap-2">
                Concurrency Collision Optimizer
                <span className="text-xs px-2 py-0.5 rounded-full bg-red-500/20 text-red-300 border border-red-500/30">
                  {hotspots.length} Hotspot{hotspots.length === 1 ? '' : 's'}
                </span>
              </h2>
              <p className="text-xs text-neutral-400">
                Stagger concurrent executions to prevent database connection spikes and thread starvation
              </p>
            </div>
          </div>

          <button
            onClick={onClose}
            className="p-1.5 text-neutral-400 hover:text-white rounded-lg hover:bg-neutral-800 transition"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Modal Body */}
        <div className="flex-1 overflow-y-auto p-6 space-y-6 text-xs">
          {/* Active Hotspots Overview */}
          <div className="space-y-2">
            <span className="font-semibold text-neutral-300 uppercase tracking-wider text-[11px]">
              Detected Collision Hotspots
            </span>
            <div className="space-y-2">
              {hotspots.slice(0, 5).map((spot, idx) => (
                <div
                  key={idx}
                  className="bg-neutral-950 border border-red-900/40 rounded-lg p-3 text-neutral-300 flex items-center justify-between"
                >
                  <div className="space-y-1">
                    <div className="flex items-center gap-2">
                      <span className="font-bold text-red-400 font-mono text-sm">
                        {spot.formattedTime}
                      </span>
                      <span className="text-[10px] bg-red-950 text-red-300 px-2 py-0.5 rounded border border-red-800/60 font-semibold">
                        {spot.collidingJobs.length} Jobs Firing Concurrently ({spot.severity})
                      </span>
                    </div>
                    <div className="text-[11px] text-neutral-400">
                      Colliding jobs: <span className="text-neutral-200">{spot.collidingJobs.map(j => j.name).join(', ')}</span>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Stagger Recommendations */}
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <span className="font-semibold text-neutral-300 uppercase tracking-wider text-[11px]">
                Proposed Staggered Schedule Offsets ({recommendations.length})
              </span>
            </div>

            {recommendations.length === 0 ? (
              <div className="p-6 bg-neutral-950 border border-neutral-800 rounded-lg text-center text-neutral-500">
                <Check className="w-6 h-6 text-emerald-400 mx-auto mb-1" />
                <span>All schedules are smoothly distributed with no stagger adjustments required.</span>
              </div>
            ) : (
              <div className="space-y-2">
                {recommendations.map((rec) => (
                  <div
                    key={rec.jobId}
                    className="bg-neutral-950 border border-neutral-800 rounded-lg p-3.5 flex items-center justify-between gap-4"
                  >
                    <div>
                      <div className="font-bold text-white text-xs">{rec.jobName}</div>
                      <div className="text-[11px] text-neutral-400 mt-0.5">{rec.reason}</div>
                    </div>

                    <div className="flex items-center gap-2 font-mono">
                      <span className="text-neutral-500 line-through bg-neutral-900 px-2 py-1 rounded">
                        {rec.currentCron}
                      </span>
                      <ArrowRight className="w-3.5 h-3.5 text-orange-400" />
                      <span className="text-orange-400 font-bold bg-orange-950/60 border border-orange-800/60 px-2 py-1 rounded">
                        {rec.recommendedCron}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Footer */}
        <div className="px-6 py-3 border-t border-neutral-800 bg-neutral-900 flex items-center justify-between">
          <span className="text-[11px] text-neutral-400 flex items-center gap-1.5">
            <ShieldCheck className="w-3.5 h-3.5 text-emerald-400" />
            <span>Eliminates sudden database connection saturation</span>
          </span>

          <div className="flex items-center gap-2">
            <button
              onClick={onClose}
              className="px-3.5 py-1.5 rounded-md bg-neutral-800 hover:bg-neutral-700 text-neutral-300 text-xs font-medium transition"
            >
              Cancel
            </button>

            {recommendations.length > 0 && (
              <button
                onClick={() => {
                  onApplyRecommendations(recommendations);
                  onClose();
                }}
                className="flex items-center gap-1.5 px-4 py-1.5 rounded-md bg-orange-600 hover:bg-orange-500 text-white text-xs font-medium shadow-sm transition"
              >
                <Wand2 className="w-3.5 h-3.5" />
                <span>Apply All Staggers ({recommendations.length})</span>
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
