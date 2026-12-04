'use client';

import {
  Check,
  ChevronLeft,
  ChevronRight,
  Flame,
  NotebookPen,
  X,
} from 'lucide-react';
import { GoalIcon } from '@/components/IconMap';
import {
  addDays,
  formatDisplayDate,
  formatShortWeekday,
  getWeekDates,
  getWeekKey,
  parseDateKey,
} from '@/lib/dates';
import { getDailyCompletion, getGoalStreak } from '@/lib/stats';
import type { CheckInStatus, DailyGoal, DayLog } from '@/types/goals';

interface DailyCheckInSectionProps {
  selectedDate: string;
  todayKey: string;
  dailyGoals: DailyGoal[];
  dayLogs: Record<string, DayLog>;
  onSelectDate: (dateKey: string) => void;
  onSetStatus: (dateKey: string, goalId: string, status: CheckInStatus) => void;
  onSetNote: (dateKey: string, note: string) => void;
}

const CATEGORY_LABELS: Record<string, string> = {
  nutrition: 'Nutrition',
  hygiene: 'Hygiene',
  home: 'Home',
  wellness: 'Wellness',
  focus: 'Focus',
};

export function DailyCheckInSection({
  selectedDate,
  todayKey,
  dailyGoals,
  dayLogs,
  onSelectDate,
  onSetStatus,
  onSetNote,
}: DailyCheckInSectionProps) {
  const activeGoals = [...dailyGoals]
    .filter((g) => !g.archived)
    .sort((a, b) => a.order - b.order);

  const summary = getDailyCompletion(selectedDate, dailyGoals, dayLogs);
  const currentLog = dayLogs[selectedDate];
  const weekDates = getWeekDates(getWeekKey(selectedDate));
  const isToday = selectedDate === todayKey;

  const handleToggle = (goalId: string, targetStatus: 'done' | 'missed') => {
    const current = currentLog?.statuses[goalId] ?? 'unlogged';
    const next: CheckInStatus = current === targetStatus ? 'unlogged' : targetStatus;
    onSetStatus(selectedDate, goalId, next);
  };

  return (
    <section className="rounded-2xl border border-border-stone bg-surface p-5 shadow-xs sm:p-6">
      {/* Header & Date Switcher */}
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <div className="flex items-center gap-2">
            <span className="text-xs font-semibold uppercase tracking-wider text-muted">
              Daily Check-In
            </span>
            {isToday ? (
              <span className="rounded-full bg-sage-soft px-2 py-0.5 text-[11px] font-medium text-sage">
                Today
              </span>
            ) : (
              <button
                type="button"
                onClick={() => onSelectDate(todayKey)}
                className="rounded-full border border-border-stone bg-surface-muted px-2.5 py-0.5 text-[11px] font-medium text-ink transition-colors hover:border-sage hover:text-sage"
              >
                Jump to Today
              </button>
            )}
          </div>
          <h2 className="mt-1 font-serif text-xl font-semibold tracking-tight text-ink sm:text-2xl">
            {formatDisplayDate(selectedDate)}
          </h2>
        </div>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => onSelectDate(addDays(selectedDate, -1))}
            aria-label="Previous day"
            className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-border-stone bg-paper text-muted transition-colors hover:text-ink"
          >
            <ChevronLeft className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={() => onSelectDate(addDays(selectedDate, 1))}
            aria-label="Next day"
            className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-border-stone bg-paper text-muted transition-colors hover:text-ink"
          >
            <ChevronRight className="h-4 w-4" />
          </button>
        </div>
      </div>

      {/* Compact 7-Day Strip */}
      <div className="mt-4 grid grid-cols-7 gap-1.5">
        {weekDates.map((dateKey) => {
          const dayStats = getDailyCompletion(dateKey, dailyGoals, dayLogs);
          const isSelected = dateKey === selectedDate;
          const isCurrentToday = dateKey === todayKey;
          const dayNum = parseDateKey(dateKey).getDate();

          return (
            <button
              key={dateKey}
              type="button"
              onClick={() => onSelectDate(dateKey)}
              className={`flex flex-col items-center rounded-xl border px-1 py-2 text-center transition-all ${
                isSelected
                  ? 'border-ink bg-surface-muted shadow-xs'
                  : 'border-border-stone/70 bg-paper/60 hover:border-border-stone hover:bg-surface-muted/60'
              }`}
            >
              <span className="text-[10px] font-medium uppercase text-muted">
                {formatShortWeekday(dateKey)}
              </span>
              <span
                className={`mt-0.5 text-sm font-semibold ${
                  isCurrentToday ? 'text-sage' : 'text-ink'
                }`}
              >
                {dayNum}
              </span>
              <div className="mt-1.5 h-1.5 w-8 overflow-hidden rounded-full bg-border-stone/70">
                <div
                  className="h-full rounded-full bg-sage transition-all"
                  style={{ width: `${dayStats.percent}%` }}
                />
              </div>
            </button>
          );
        })}
      </div>

      {/* Daily Progress Summary */}
      <div className="mt-5 rounded-xl border border-border-stone/80 bg-paper p-3.5">
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
          <div className="flex items-center gap-3">
            <span className="font-semibold text-ink">
              {summary.done}/{summary.total} completed ({summary.percent}%)
            </span>
            {summary.missed > 0 && (
              <span className="text-terracotta font-medium">
                {summary.missed} missed
              </span>
            )}
            {summary.unlogged > 0 && (
              <span className="text-muted">{summary.unlogged} unlogged</span>
            )}
          </div>
        </div>
        <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-border-stone/70">
          <div
            className="h-full rounded-full bg-sage transition-all duration-300"
            style={{ width: `${summary.percent}%` }}
          />
        </div>
      </div>

      {/* Daily Goals List */}
      <div className="mt-4 space-y-2.5">
        {activeGoals.length === 0 ? (
          <div className="rounded-xl border border-dashed border-border-stone p-6 text-center text-sm text-muted">
            No active daily goals yet. Open Manage Goals to add or restore goals.
          </div>
        ) : (
          activeGoals.map((goal) => {
            const status: CheckInStatus = currentLog?.statuses[goal.id] ?? 'unlogged';
            const streak = getGoalStreak(goal.id, dayLogs, selectedDate);
            const isAvoidance = goal.polarity === 'avoidance';
            const doneLabel = isAvoidance ? 'Avoided' : 'Done';
            const missedLabel = 'Missed';

            return (
              <div
                key={goal.id}
                className={`flex flex-col gap-3 rounded-xl border p-3.5 transition-colors sm:flex-row sm:items-center sm:justify-between ${
                  status === 'done'
                    ? 'border-sage-border bg-sage-soft/50'
                    : status === 'missed'
                      ? 'border-terracotta-border bg-terracotta-soft/50'
                      : 'border-border-stone bg-paper/50'
                }`}
              >
                <div className="flex items-start gap-3">
                  <div
                    className={`mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border ${
                      status === 'done'
                        ? 'border-sage-border bg-surface text-sage'
                        : status === 'missed'
                          ? 'border-terracotta-border bg-surface text-terracotta'
                          : 'border-border-stone bg-surface text-muted'
                    }`}
                  >
                    <GoalIcon name={goal.icon} className="h-4 w-4" />
                  </div>

                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="text-sm font-semibold text-ink">
                        {goal.title}
                      </span>
                      <span className="rounded-md bg-surface-muted px-1.5 py-0.5 text-[10px] font-medium text-muted">
                        {CATEGORY_LABELS[goal.category] ?? goal.category}
                      </span>
                      {isAvoidance && (
                        <span className="rounded-md border border-border-stone px-1.5 py-0.5 text-[10px] font-medium text-muted">
                          Avoidance
                        </span>
                      )}
                      {streak.current > 0 && (
                        <span className="inline-flex items-center gap-0.5 rounded-full bg-sage-soft px-2 py-0.5 text-[10px] font-semibold text-sage">
                          <Flame className="h-3 w-3" />
                          {streak.current}d
                        </span>
                      )}
                    </div>
                    {goal.description && (
                      <p className="mt-0.5 text-xs text-muted">{goal.description}</p>
                    )}
                  </div>
                </div>

                {/* 3-State Control */}
                <div className="flex shrink-0 items-center gap-1.5 self-end sm:self-center">
                  <button
                    type="button"
                    aria-pressed={status === 'done'}
                    onClick={() => handleToggle(goal.id, 'done')}
                    className={`inline-flex items-center gap-1 rounded-lg border px-2.5 py-1.5 text-xs font-medium transition-all ${
                      status === 'done'
                        ? 'border-sage bg-sage text-white shadow-xs dark:text-paper'
                        : 'border-border-stone bg-surface text-muted hover:border-sage/60 hover:text-sage'
                    }`}
                  >
                    <Check className="h-3.5 w-3.5" />
                    <span>{doneLabel}</span>
                  </button>

                  <button
                    type="button"
                    aria-pressed={status === 'missed'}
                    onClick={() => handleToggle(goal.id, 'missed')}
                    className={`inline-flex items-center gap-1 rounded-lg border px-2.5 py-1.5 text-xs font-medium transition-all ${
                      status === 'missed'
                        ? 'border-terracotta bg-terracotta text-white shadow-xs dark:text-paper'
                        : 'border-border-stone bg-surface text-muted hover:border-terracotta/60 hover:text-terracotta'
                    }`}
                  >
                    <X className="h-3.5 w-3.5" />
                    <span>{missedLabel}</span>
                  </button>
                </div>
              </div>
            );
          })
        )}
      </div>

      {/* Quick Daily Note */}
      <div className="mt-5 rounded-xl border border-border-stone bg-paper p-3.5">
        <label
          htmlFor="daily-note-input"
          className="flex items-center gap-1.5 text-xs font-semibold text-muted"
        >
          <NotebookPen className="h-3.5 w-3.5" />
          <span>Daily Note</span>
        </label>
        <textarea
          id="daily-note-input"
          rows={2}
          value={currentLog?.note ?? ''}
          onChange={(e) => onSetNote(selectedDate, e.target.value)}
          placeholder="How did today go? Any reflections, wins, or triggers to note..."
          className="mt-2 w-full resize-none rounded-lg border border-border-stone bg-surface px-3 py-2 text-base text-ink placeholder:text-muted/70 focus:border-sage focus:outline-none sm:text-sm"
        />
      </div>
    </section>
  );
}
