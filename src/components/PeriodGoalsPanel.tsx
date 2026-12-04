'use client';

import { useState } from 'react';
import {
  Check,
  ChevronLeft,
  ChevronRight,
  Link2,
  Minus,
  Plus,
} from 'lucide-react';
import type { NewPeriodGoalInput } from '@/hooks/useGoalStore';
import { formatMonthLabel, formatWeekRange } from '@/lib/dates';
import { getPeriodGoalProgress } from '@/lib/stats';
import type {
  DailyGoal,
  DayLog,
  PeriodGoal,
  PeriodGoalKind,
  PeriodType,
} from '@/types/goals';

interface PeriodGoalsPanelProps {
  period: PeriodType;
  periodKey: string;
  currentPeriodKey: string;
  goals: PeriodGoal[];
  dailyGoals: DailyGoal[];
  dayLogs: Record<string, DayLog>;
  periodProgress: Record<string, number>;
  onShiftPeriod: (delta: number) => void;
  onJumpCurrent: () => void;
  onAddPeriodGoal: (input: NewPeriodGoalInput) => void;
  onSetProgress: (goalId: string, periodKey: string, value: number) => void;
  onIncrementProgress: (goalId: string, periodKey: string, delta: number) => void;
}

export function PeriodGoalsPanel({
  period,
  periodKey,
  currentPeriodKey,
  goals,
  dailyGoals,
  dayLogs,
  periodProgress,
  onShiftPeriod,
  onJumpCurrent,
  onAddPeriodGoal,
  onSetProgress,
  onIncrementProgress,
}: PeriodGoalsPanelProps) {
  const activeDailyGoals = dailyGoals.filter((g) => !g.archived);
  const [isAdding, setIsAdding] = useState(false);
  const [title, setTitle] = useState('');
  const [kind, setKind] = useState<PeriodGoalKind>('checkbox');
  const [target, setTarget] = useState(period === 'weekly' ? 3 : 10);
  const [linkedDailyGoalId, setLinkedDailyGoalId] = useState(
    activeDailyGoals[0]?.id ?? ''
  );
  const [isRecurring, setIsRecurring] = useState(true);

  const visibleGoals = goals.filter(
    (g) =>
      !g.archived &&
      g.period === period &&
      (g.isRecurring || g.periodKey === periodKey)
  );

  const periodTitle = period === 'weekly' ? 'Weekly Goals' : 'Monthly Goals';
  const periodLabel =
    period === 'weekly' ? formatWeekRange(periodKey) : formatMonthLabel(periodKey);
  const isCurrentPeriod = periodKey === currentPeriodKey;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;
    onAddPeriodGoal({
      period,
      title,
      kind,
      target: kind === 'checkbox' ? 1 : target,
      linkedDailyGoalId:
        kind === 'daily_rollup'
          ? linkedDailyGoalId || activeDailyGoals[0]?.id
          : undefined,
      isRecurring,
      periodKey: isRecurring ? undefined : periodKey,
    });
    setTitle('');
    setIsAdding(false);
  };

  return (
    <section className="rounded-2xl border border-border-stone bg-surface p-5 shadow-xs">
      {/* Header */}
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <div className="flex items-center gap-2">
            <h3 className="font-serif text-lg font-semibold text-ink">
              {periodTitle}
            </h3>
            {!isCurrentPeriod && (
              <button
                type="button"
                onClick={onJumpCurrent}
                className="rounded-full border border-border-stone bg-surface-muted px-2 py-0.5 text-[11px] font-medium text-ink hover:border-sage hover:text-sage"
              >
                Current
              </button>
            )}
          </div>
          <p className="text-xs text-muted">{periodLabel}</p>
        </div>

        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={() => onShiftPeriod(-1)}
            aria-label={`Previous ${period === 'weekly' ? 'week' : 'month'}`}
            className="inline-flex h-7 w-7 items-center justify-center rounded-lg border border-border-stone bg-paper text-muted hover:text-ink"
          >
            <ChevronLeft className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            onClick={() => onShiftPeriod(1)}
            aria-label={`Next ${period === 'weekly' ? 'week' : 'month'}`}
            className="inline-flex h-7 w-7 items-center justify-center rounded-lg border border-border-stone bg-paper text-muted hover:text-ink"
          >
            <ChevronRight className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            onClick={() => setIsAdding((prev) => !prev)}
            className="ml-1 inline-flex items-center gap-1 rounded-lg border border-border-stone bg-paper px-2.5 py-1 text-xs font-medium text-ink transition-colors hover:border-sage hover:text-sage"
          >
            <Plus className="h-3.5 w-3.5" />
            <span>Add</span>
          </button>
        </div>
      </div>

      {/* Inline Creator */}
      {isAdding && (
        <form
          onSubmit={handleSubmit}
          className="mt-4 space-y-3 rounded-xl border border-border-stone bg-paper p-3.5"
        >
          <div>
            <label className="block text-xs font-medium text-muted">
              Goal title
            </label>
            <input
              type="text"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder={
                period === 'weekly'
                  ? 'e.g. Run 3 times this week'
                  : 'e.g. Finish 1 book'
              }
              className="mt-1 w-full rounded-lg border border-border-stone bg-surface px-3 py-1.5 text-base text-ink focus:border-sage focus:outline-none sm:text-sm"
            />
          </div>

          <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-medium text-muted">Type</label>
              <select
                value={kind}
                onChange={(e) => setKind(e.target.value as PeriodGoalKind)}
                className="mt-1 w-full rounded-lg border border-border-stone bg-surface px-2.5 py-1.5 text-base text-ink focus:border-sage focus:outline-none sm:text-xs"
              >
                <option value="checkbox">Checkbox (once)</option>
                <option value="count">Count target (e.g. 3x)</option>
                <option value="daily_rollup">Auto from daily habit</option>
              </select>
            </div>

            {kind !== 'checkbox' && (
              <div>
                <label className="block text-xs font-medium text-muted">
                  Target ({kind === 'daily_rollup' ? 'days' : 'times'})
                </label>
                <input
                  type="number"
                  min={1}
                  max={period === 'weekly' ? 7 : 31}
                  value={target}
                  onChange={(e) => setTarget(Math.max(1, Number(e.target.value)))}
                  className="mt-1 w-full rounded-lg border border-border-stone bg-surface px-2.5 py-1.5 text-base text-ink focus:border-sage focus:outline-none sm:text-xs"
                />
              </div>
            )}
          </div>

          {kind === 'daily_rollup' && (
            <div>
              <label className="block text-xs font-medium text-muted">
                Linked daily goal
              </label>
              <select
                value={linkedDailyGoalId}
                onChange={(e) => setLinkedDailyGoalId(e.target.value)}
                className="mt-1 w-full rounded-lg border border-border-stone bg-surface px-2.5 py-1.5 text-base text-ink focus:border-sage focus:outline-none sm:text-xs"
              >
                {activeDailyGoals.map((dg) => (
                  <option key={dg.id} value={dg.id}>
                    {dg.title}
                  </option>
                ))}
              </select>
            </div>
          )}

          <label className="flex items-center gap-2 text-xs text-muted">
            <input
              type="checkbox"
              checked={isRecurring}
              onChange={(e) => setIsRecurring(e.target.checked)}
              className="rounded border-border-stone accent-sage"
            />
            <span>
              Repeat every {period === 'weekly' ? 'week' : 'month'}
            </span>
          </label>

          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setIsAdding(false)}
              className="rounded-lg border border-border-stone px-3 py-1 text-xs font-medium text-muted hover:text-ink"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="rounded-lg bg-sage px-3 py-1 text-xs font-medium text-white dark:text-paper"
            >
              Save Goal
            </button>
          </div>
        </form>
      )}

      {/* Goals List */}
      <div className="mt-4 space-y-2.5">
        {visibleGoals.length === 0 ? (
          <p className="rounded-xl border border-dashed border-border-stone p-4 text-center text-xs text-muted">
            No {period} goals for this period yet.
          </p>
        ) : (
          visibleGoals.map((goal) => {
            const progress = getPeriodGoalProgress(
              goal,
              periodKey,
              dayLogs,
              periodProgress
            );
            const linkedGoal = goal.linkedDailyGoalId
              ? dailyGoals.find((d) => d.id === goal.linkedDailyGoalId)
              : undefined;

            return (
              <div
                key={goal.id}
                className={`rounded-xl border p-3 transition-colors ${
                  progress.isComplete
                    ? 'border-sage-border bg-sage-soft/40'
                    : 'border-border-stone bg-paper/50'
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span
                        className={`text-sm font-medium ${
                          progress.isComplete
                            ? 'text-sage'
                            : 'text-ink'
                        }`}
                      >
                        {goal.title}
                      </span>
                      {goal.kind === 'daily_rollup' && (
                        <span className="inline-flex items-center gap-1 rounded-full bg-surface-muted px-2 py-0.5 text-[10px] font-medium text-muted">
                          <Link2 className="h-2.5 w-2.5" />
                          Auto from daily
                        </span>
                      )}
                      {!goal.isRecurring && (
                        <span className="rounded-full border border-border-stone px-2 py-0.5 text-[10px] text-muted">
                          One-time
                        </span>
                      )}
                    </div>
                    {linkedGoal && (
                      <p className="mt-0.5 text-[11px] text-muted">
                        Tracks &ldquo;{linkedGoal.title}&rdquo;
                      </p>
                    )}
                  </div>

                  {/* Action Controls */}
                  <div className="flex shrink-0 items-center gap-1.5">
                    {goal.kind === 'checkbox' && (
                      <button
                        type="button"
                        aria-pressed={progress.isComplete}
                        onClick={() =>
                          onSetProgress(
                            goal.id,
                            periodKey,
                            progress.isComplete ? 0 : 1
                          )
                        }
                        className={`inline-flex items-center gap-1 rounded-lg border px-2.5 py-1 text-xs font-medium transition-colors ${
                          progress.isComplete
                            ? 'border-sage bg-sage text-white dark:text-paper'
                            : 'border-border-stone bg-surface text-muted hover:border-sage hover:text-sage'
                        }`}
                      >
                        <Check className="h-3.5 w-3.5" />
                        <span>{progress.isComplete ? 'Done' : 'Mark'}</span>
                      </button>
                    )}

                    {goal.kind === 'count' && (
                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() =>
                            onIncrementProgress(goal.id, periodKey, -1)
                          }
                          aria-label="Decrease progress"
                          disabled={progress.current <= 0}
                          className="inline-flex h-7 w-7 items-center justify-center rounded-lg border border-border-stone bg-surface text-muted hover:text-ink disabled:opacity-40"
                        >
                          <Minus className="h-3 w-3" />
                        </button>
                        <span className="min-w-[2.5rem] text-center text-xs font-semibold text-ink">
                          {progress.current}/{progress.target}
                        </span>
                        <button
                          type="button"
                          onClick={() =>
                            onIncrementProgress(goal.id, periodKey, 1)
                          }
                          aria-label="Increase progress"
                          className="inline-flex h-7 w-7 items-center justify-center rounded-lg border border-border-stone bg-surface text-muted hover:text-ink"
                        >
                          <Plus className="h-3 w-3" />
                        </button>
                      </div>
                    )}

                    {goal.kind === 'daily_rollup' && (
                      <span className="text-xs font-semibold text-ink">
                        {progress.current}/{progress.target}d
                      </span>
                    )}
                  </div>
                </div>

                {/* Progress Bar */}
                <div className="mt-2.5 h-1.5 w-full overflow-hidden rounded-full bg-border-stone/70">
                  <div
                    className="h-full rounded-full bg-sage transition-all duration-300"
                    style={{ width: `${progress.percent}%` }}
                  />
                </div>
              </div>
            );
          })
        )}
      </div>
    </section>
  );
}
