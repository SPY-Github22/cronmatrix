import React from 'react';
import { Clock, Lock, Sparkles, Plus, AlertOctagon, Wand2 } from 'lucide-react';

interface HeaderProps {
  onLoadSample: (sampleKey: 'heavy' | 'clean' | 'microservices') => void;
  onOpenAddModal: () => void;
  onOpenOptimizerModal: () => void;
  collisionCount: number;
  peakConcurrency: number;
}

export const Header: React.FC<HeaderProps> = ({
  onLoadSample,
  onOpenAddModal,
  onOpenOptimizerModal,
  collisionCount,
  peakConcurrency,
}) => {
  return (
    <header className="border-b border-neutral-800 bg-neutral-900/90 backdrop-blur px-4 py-3 sticky top-0 z-40">
      <div className="max-w-7xl mx-auto flex flex-col md:flex-row items-center justify-between gap-3">
        {/* Brand & Security */}
        <div className="flex items-center gap-3">
          <div className="p-2 bg-orange-500/10 border border-orange-500/20 rounded-lg text-orange-400">
            <Clock className="w-6 h-6" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-lg font-bold tracking-tight text-white flex items-center gap-2">
                CronMatrix
                <span className="text-xs font-semibold px-2 py-0.5 rounded-full bg-orange-500/10 text-orange-400 border border-orange-500/20">
                  v1.0
                </span>
              </h1>
              {collisionCount > 0 ? (
                <span className="text-xs px-2 py-0.5 rounded font-mono font-medium bg-red-500/10 text-red-400 border border-red-500/20 flex items-center gap-1">
                  <AlertOctagon className="w-3 h-3" />
                  {collisionCount} Collision{collisionCount === 1 ? '' : 's'} (Peak {peakConcurrency})
                </span>
              ) : (
                <span className="text-xs px-2 py-0.5 rounded font-mono font-medium bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
                  Zero Collisions
                </span>
              )}
            </div>
            <p className="text-xs text-neutral-400 flex items-center gap-1.5">
              <Lock className="w-3 h-3 text-orange-400" />
              <span>100% Client-Side Engine</span>
              <span className="text-neutral-600">•</span>
              <span className="text-neutral-500">CSP Outbound Blocked</span>
            </p>
          </div>
        </div>

        {/* Quick Samples & Actions */}
        <div className="flex items-center flex-wrap gap-2 text-xs">
          <div className="flex items-center gap-1.5 bg-neutral-800/80 border border-neutral-700/60 rounded-md px-2 py-1">
            <Sparkles className="w-3.5 h-3.5 text-amber-400" />
            <span className="text-neutral-400 font-medium">Sample:</span>
            <button
              onClick={() => onLoadSample('heavy')}
              className="text-neutral-300 hover:text-white hover:underline px-1 py-0.5"
            >
              Heavy Collisions
            </button>
            <span className="text-neutral-600">|</span>
            <button
              onClick={() => onLoadSample('microservices')}
              className="text-neutral-300 hover:text-white hover:underline px-1 py-0.5"
            >
              Microservices
            </button>
            <span className="text-neutral-600">|</span>
            <button
              onClick={() => onLoadSample('clean')}
              className="text-neutral-300 hover:text-white hover:underline px-1 py-0.5"
            >
              Clean Staggered
            </button>
          </div>

          {collisionCount > 0 && (
            <button
              onClick={onOpenOptimizerModal}
              className="flex items-center gap-1.5 bg-neutral-800 hover:bg-neutral-700 text-orange-300 px-3 py-1.5 rounded-md border border-orange-500/40 transition"
              title="Auto-stagger concurrent jobs to resolve collisions"
            >
              <Wand2 className="w-3.5 h-3.5" />
              <span>Auto-Stagger ({collisionCount})</span>
            </button>
          )}

          <button
            onClick={onOpenAddModal}
            className="flex items-center gap-1.5 bg-orange-600 hover:bg-orange-500 text-white font-medium px-3 py-1.5 rounded-md shadow-sm transition"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Add Cron Job</span>
          </button>

          {/* GitHub link */}
          <a
            href="https://github.com/SPY-Github22/cronmatrix"
            target="_blank"
            rel="noreferrer"
            className="p-1.5 text-neutral-400 hover:text-white transition"
            title="View on GitHub"
          >
            <svg className="w-4 h-4 fill-current" viewBox="0 0 24 24">
              <path fillRule="evenodd" clipRule="evenodd" d="M12 2C6.477 2 2 6.484 2 12.017c0 4.425 2.865 8.18 6.839 9.504.5.092.682-.217.682-.483 0-.237-.008-.868-.013-1.703-2.782.605-3.369-1.343-3.369-1.343-.454-1.158-1.11-1.466-1.11-1.466-.908-.62.069-.608.069-.608 1.003.07 1.53 1.032 1.53 1.032.892 1.53 2.341 1.088 2.91.832.092-.647.35-1.088.636-1.338-2.22-.253-4.555-1.113-4.555-4.951 0-1.093.39-1.988 1.029-2.688-.103-.253-.446-1.272.098-2.65 0 0 .84-.27 2.75 1.026A9.564 9.564 0 0112 6.844c.85.004 1.705.115 2.504.337 1.909-1.296 2.747-1.027 2.747-1.027.546 1.379.202 2.398.1 2.651.64.7 1.028 1.595 1.028 2.688 0 3.848-2.339 4.695-4.566 4.943.359.309.678.92.678 1.855 0 1.338-.012 2.419-.012 2.747 0 .268.18.58.688.482A10.019 10.019 0 0022 12.017C22 6.484 17.522 2 12 2z" />
            </svg>
          </a>
        </div>
      </div>
    </header>
  );
};
