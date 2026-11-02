import React, { useState, useEffect } from 'react';
import { X, Sparkles, Check, Clock, AlertCircle } from 'lucide-react';
import { CronSchedule } from '../core/collisionEngine';
import { parseCron, getNextRuns } from '../core/cronParser';
import { naturalLanguageToCron, getCommonPresets } from '../core/naturalLang';

interface AddScheduleModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSave: (schedule: { name: string; cronExpression: string; service?: string }) => void;
  editSchedule?: CronSchedule | null;
}

export const AddScheduleModal: React.FC<AddScheduleModalProps> = ({
  isOpen,
  onClose,
  onSave,
  editSchedule,
}) => {
  const [name, setName] = useState('');
  const [service, setService] = useState('');
  const [cronExpression, setCronExpression] = useState('0 2 * * *');
  const [naturalInput, setNaturalInput] = useState('');

  useEffect(() => {
    if (editSchedule) {
      setName(editSchedule.name);
      setService(editSchedule.service || '');
      setCronExpression(editSchedule.cronExpression);
      setNaturalInput('');
    } else {
      setName('');
      setService('');
      setCronExpression('0 2 * * *');
      setNaturalInput('');
    }
  }, [editSchedule, isOpen]);

  if (!isOpen) return null;

  const parsed = parseCron(cronExpression);
  const nextRuns = getNextRuns(parsed, 5);

  const handleNaturalChange = (val: string) => {
    setNaturalInput(val);
    const translated = naturalLanguageToCron(val);
    if (translated) {
      setCronExpression(translated.cronExpression);
    }
  };

  const handleApplyPreset = (cron: string) => {
    setCronExpression(cron);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !parsed.isValid) return;

    onSave({
      name: name.trim(),
      service: service.trim() || undefined,
      cronExpression: cronExpression.trim(),
    });
    onClose();
  };

  const presets = getCommonPresets().slice(0, 8);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-sm animate-in fade-in duration-150">
      <div className="bg-neutral-900 border border-neutral-800 rounded-xl w-full max-w-2xl max-h-[90vh] flex flex-col shadow-2xl overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-neutral-800 bg-neutral-900/90">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-orange-500/10 border border-orange-500/20 rounded-lg text-orange-400">
              <Clock className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base font-bold text-white">
                {editSchedule ? 'Edit Cron Schedule' : 'Add New Cron Schedule'}
              </h2>
              <p className="text-xs text-neutral-400">
                Configure execution syntax, target service, and preview execution timeline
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

        {/* Modal Form */}
        <form onSubmit={handleSubmit} className="flex-1 overflow-y-auto p-6 space-y-4 text-xs">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-[11px] font-medium text-neutral-300 mb-1">
                Job Name *
              </label>
              <input
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g. Nightly Database Vacuum"
                className="w-full bg-neutral-950 border border-neutral-800 rounded-md px-3 py-1.5 text-neutral-200 outline-none focus:border-orange-500"
              />
            </div>

            <div>
              <label className="block text-[11px] font-medium text-neutral-300 mb-1">
                Service / Tag (Optional)
              </label>
              <input
                type="text"
                value={service}
                onChange={(e) => setService(e.target.value)}
                placeholder="e.g. db-infra, analytics, billing"
                className="w-full bg-neutral-950 border border-neutral-800 rounded-md px-3 py-1.5 text-neutral-200 outline-none focus:border-orange-500 font-mono"
              />
            </div>
          </div>

          {/* Natural Language Translator Bar */}
          <div className="bg-neutral-950 border border-neutral-800 rounded-lg p-3 space-y-2">
            <div className="flex items-center gap-1.5 font-semibold text-neutral-300">
              <Sparkles className="w-3.5 h-3.5 text-amber-400" />
              <span>Natural Language Input</span>
            </div>
            <input
              type="text"
              value={naturalInput}
              onChange={(e) => handleNaturalChange(e.target.value)}
              placeholder='e.g. "every 15 minutes", "daily at 2am", "weekdays at 9:30am"'
              className="w-full bg-neutral-900 border border-neutral-800 rounded-md px-3 py-1.5 text-neutral-200 outline-none focus:border-orange-500 placeholder-neutral-500"
            />
            {/* Quick Presets */}
            <div className="flex flex-wrap gap-1.5 pt-1">
              {presets.map((p, idx) => (
                <button
                  type="button"
                  key={idx}
                  onClick={() => handleApplyPreset(p.cron)}
                  className="text-[10px] bg-neutral-900 hover:bg-neutral-800 text-neutral-400 hover:text-white px-2 py-0.5 rounded border border-neutral-800 transition"
                >
                  {p.phrase}
                </button>
              ))}
            </div>
          </div>

          {/* Cron Expression Manual Input */}
          <div>
            <label className="block text-[11px] font-medium text-neutral-300 mb-1">
              5-Part Cron Expression *
            </label>
            <input
              type="text"
              required
              value={cronExpression}
              onChange={(e) => setCronExpression(e.target.value)}
              className="w-full bg-neutral-950 border border-neutral-800 rounded-md px-3 py-2 text-sm text-orange-400 font-mono font-bold outline-none focus:border-orange-500"
            />
            <div className="flex items-center justify-between text-[10px] text-neutral-500 font-mono mt-1 px-1">
              <span>minute (0-59)</span>
              <span>hour (0-23)</span>
              <span>day of month (1-31)</span>
              <span>month (1-12)</span>
              <span>day of week (0-6)</span>
            </div>
          </div>

          {/* Translation Result Card */}
          <div className={`p-3 rounded-lg border ${
            parsed.isValid
              ? 'bg-neutral-950 border-neutral-800 text-neutral-200'
              : 'bg-red-950/30 border-red-900/50 text-red-400'
          }`}>
            <div className="font-semibold text-xs flex items-center gap-1.5">
              {parsed.isValid ? (
                <>
                  <Check className="w-3.5 h-3.5 text-emerald-400" />
                  <span>{parsed.humanDescription}</span>
                </>
              ) : (
                <>
                  <AlertCircle className="w-3.5 h-3.5 text-red-400" />
                  <span>{parsed.error}</span>
                </>
              )}
            </div>
          </div>

          {/* Next 5 Upcoming Executions Preview */}
          {parsed.isValid && nextRuns.length > 0 && (
            <div className="bg-neutral-950 border border-neutral-800 rounded-lg p-3 space-y-1.5">
              <span className="font-semibold text-neutral-400 block text-[11px]">
                Upcoming Next 5 Executions:
              </span>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-1 font-mono text-[11px] text-neutral-300">
                {nextRuns.map((d, idx) => (
                  <div key={idx} className="flex items-center gap-1.5">
                    <span className="text-neutral-600 font-semibold">{idx + 1}.</span>
                    <span>{d.toLocaleString([], { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' })}</span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Footer Submit */}
          <div className="pt-2 flex justify-end gap-2 border-t border-neutral-800">
            <button
              type="button"
              onClick={onClose}
              className="px-3.5 py-1.5 rounded-md bg-neutral-800 hover:bg-neutral-700 text-neutral-300 font-medium transition"
            >
              Cancel
            </button>

            <button
              type="submit"
              disabled={!parsed.isValid || !name.trim()}
              className="px-4 py-1.5 rounded-md bg-orange-600 hover:bg-orange-500 disabled:opacity-40 disabled:pointer-events-none text-white font-medium shadow-sm transition"
            >
              {editSchedule ? 'Save Changes' : 'Create Schedule'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
