'use client';

import { useState } from 'react';
import {
  Check,
  ChevronLeft,
  ChevronRight,
  Flame,
  Trophy,
  X,
} from 'lucide-react';
import { GoalIcon } from '@/components/IconMap';
import {
  addDays,
  formatMonthLabel,
  formatShortMonthDay,
  formatShortWeekday,
  getMonthCalendarCells,
  getMonthKey,
  parseDateKey,
  shiftMonthKey,
} from '@/lib/dates';
import {
  getDailyCompletion,
  getGoal30DayRate,
  getGoalStreak,
} from '@/lib/stats';
import type { CheckInStatus, DailyGoal, DayLog } from '@/types/goals';

interface HistoryViewProps {
  dailyGoals: DailyGoal[];
  dayLogs: Record<string, DayLog>;
  todayKey: string;
  onSetStatus: (dateKey: string, goalId: string, status: CheckInStatus) => void;
  onOpenDateOnDashboard: (dateKey: string) => void;
}

const WEEKDAY_HEADERS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

function nextCycleStatus(status: CheckInStatus): CheckInStatus {
  if (status === 'unlogged') return 'done';
  if (status === 'done') return 'missed';
  return 'unlogged';
}

export function HistoryView({
  dailyGoals,
  dayLogs,
  todayKey,
  onSetStatus,
  onOpenDateOnDashboard,
}: HistoryViewProps) {
  const [heatmapMonthKey, setHeatmapMonthKey] = useState(() =>
    getMonthKey(todayKey)
  );

  const activeGoals = [...dailyGoals]
    .filter((g) => !g.archived)
    .sort((a, b) => a.order - b.order);

  const last7Days = Array.from({ length: 7 }, (_, i) =>
    addDays(todayKey, i - 6)
  );
  const calendarCells = getMonthCalendarCells(heatmapMonthKey);
  const currentMonthKey = getMonthKey(todayKey);

  return (
    <div className="space-y-6">
      {/* 1. Streaks & 30-Day Consistency */}
      <section className="rounded-2xl border border-border-stone bg-surface p-5 shadow-xs sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="font-serif text-xl font-semibold text-ink">
              Streaks &amp; 30-Day Consistency
            </h2>
            <p className="text-xs text-muted">
              Current streak preserves today until logged; best streak reflects your longest run.
            </p>
          </div>
        </div>

        {activeGoals.length === 0 ? (
          <p className="mt-4 text-sm text-muted">
            No active daily goals to summarize.
          </p>
        ) : (
          <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {activeGoals.map((goal) => {
              const streak = getGoalStreak(goal.id, dayLogs, todayKey);
              const rate = getGoal30DayRate(goal.id, dayLogs, todayKey);

              return (
                <div
                  key={goal.id}
                  className="rounded-xl border border-border-stone bg-paper/60 p-4"
                >
                  <div className="flex items-center gap-2.5">
                    <div className="flex h-8 w-8 items-center justify-center rounded-lg border border-border-stone bg-surface text-sage">
                      <GoalIcon name={goal.icon} className="h-4 w-4" />
                    </div>
                    <div className="min-w-0">
                      <h3 className="truncate text-sm font-semibold text-ink">
                        {goal.title}
                      </h3>
                      <p className="text-[11px] text-muted">
                        {rate.done}/30 days ({rate.percent}%)
                      </p>
                    </div>
                  </div>

                  <div className="mt-3 flex items-center gap-4 text-xs">
                    <div className="flex items-center gap-1 text-ink">
                      <Flame className="h-3.5 w-3.5 text-sage" />
                      <span className="font-semibold">{streak.current}d</span>
                      <span className="text-muted">current</span>
                    </div>
                    <div className="flex items-center gap-1 text-ink">
                      <Trophy className="h-3.5 w-3.5 text-terracotta" />
                      <span className="font-semibold">{streak.best}d</span>
                      <span className="text-muted">best</span>
                    </div>
                  </div>

                  <div className="mt-3 h-1.5 w-full overflow-hidden rounded-full bg-border-stone/70">
                    <div
                      className="h-full rounded-full bg-sage transition-all"
                      style={{ width: `${rate.percent}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* 2. 7-Day Habit Matrix */}
      <section className="rounded-2xl border border-border-stone bg-surface p-5 shadow-xs sm:p-6">
        <div>
          <h2 className="font-serif text-xl font-semibold text-ink">
            7-Day Habit Matrix
          </h2>
          <p className="text-xs text-muted">
            Click any cell to cycle between Unlogged, Done, and Missed.
          </p>
        </div>

        <div className="mt-4 overflow-x-auto">
          <table className="w-full min-w-[540px] border-collapse text-left">
            <thead>
              <tr className="border-b border-border-stone text-[11px] font-semibold uppercase tracking-wider text-muted">
                <th className="py-2 pr-3">Habit</th>
                {last7Days.map((dateKey) => {
                  const isToday = dateKey === todayKey;
                  return (
                    <th key={dateKey} className="px-2 py-2 text-center">
                      <div className={isToday ? 'text-sage' : ''}>
                        {formatShortWeekday(dateKey)}
                      </div>
                      <div className="text-[10px] font-normal normal-case">
                        {formatShortMonthDay(dateKey)}
                      </div>
                    </th>
                  );
                })}
              </tr>
            </thead>
            <tbody className="divide-y divide-border-stone/60">
              {activeGoals.map((goal) => (
                <tr key={goal.id}>
                  <td className="py-2.5 pr-3">
                    <div className="flex items-center gap-2">
                      <GoalIcon
                        name={goal.icon}
                        className="h-4 w-4 shrink-0 text-muted"
                      />
                      <span className="text-sm font-medium text-ink">
                        {goal.title}
                      </span>
                    </div>
                  </td>
                  {last7Days.map((dateKey) => {
                    const status: CheckInStatus =
                      dayLogs[dateKey]?.statuses[goal.id] ?? 'unlogged';
                    return (
                      <td key={dateKey} className="px-2 py-2 text-center">
                        <button
                          type="button"
                          onClick={() =>
                            onSetStatus(
                              dateKey,
                              goal.id,
                              nextCycleStatus(status)
                            )
                          }
                          title={`${goal.title} on ${dateKey}: ${status}`}
                          className={`inline-flex h-8 w-8 items-center justify-center rounded-lg border transition-colors ${
                            status === 'done'
                              ? 'border-sage bg-sage text-white dark:text-paper'
                              : status === 'missed'
                                ? 'border-terracotta-border bg-terracotta-soft text-terracotta'
                                : 'border-border-stone bg-paper text-muted hover:border-ink/40'
                          }`}
                        >
                          {status === 'done' ? (
                            <Check className="h-4 w-4" />
                          ) : status === 'missed' ? (
                            <X className="h-4 w-4" />
                          ) : (
                            <span className="h-1.5 w-1.5 rounded-full bg-border-stone" />
                          )}
                        </button>
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* 3. Monthly Calendar Heatmap */}
      <section className="rounded-2xl border border-border-stone bg-surface p-5 shadow-xs sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <div className="flex items-center gap-2">
              <h2 className="font-serif text-xl font-semibold text-ink">
                Monthly Heatmap
              </h2>
              {heatmapMonthKey !== currentMonthKey && (
                <button
                  type="button"
                  onClick={() => setHeatmapMonthKey(currentMonthKey)}
                  className="rounded-full border border-border-stone bg-surface-muted px-2.5 py-0.5 text-[11px] font-medium text-ink hover:border-sage hover:text-sage"
                >
                  Current Month
                </button>
              )}
            </div>
            <p className="text-xs text-muted">
              {formatMonthLabel(heatmapMonthKey)} — click any day to open its check-in.
            </p>
          </div>

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() =>
                setHeatmapMonthKey((k) => shiftMonthKey(k, -1))
              }
              aria-label="Previous month"
              className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-border-stone bg-paper text-muted hover:text-ink"
            >
              <ChevronLeft className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={() =>
                setHeatmapMonthKey((k) => shiftMonthKey(k, 1))
              }
              aria-label="Next month"
              className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-border-stone bg-paper text-muted hover:text-ink"
            >
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>
        </div>

        <div className="mt-4 grid grid-cols-7 gap-1.5 text-center">
          {WEEKDAY_HEADERS.map((label) => (
            <div
              key={label}
              className="py-1 text-[11px] font-semibold uppercase text-muted"
            >
              {label}
            </div>
          ))}

          {calendarCells.map((cell) => {
            if (!cell.inMonth) {
              return (
                <div
                  key={cell.dateKey}
                  className="h-14 rounded-xl border border-transparent bg-paper/30 opacity-30"
                />
              );
            }

            const stats = getDailyCompletion(
              cell.dateKey,
              dailyGoals,
              dayLogs
            );
            const isToday = cell.dateKey === todayKey;
            const hasActivity = stats.done > 0 || stats.missed > 0;

            let toneClass = 'border-border-stone bg-paper/60 text-ink';
            if (stats.percent >= 80) {
              toneClass =
                'border-sage bg-sage/85 text-white dark:text-paper';
            } else if (stats.percent >= 40) {
              toneClass =
                'border-sage-border bg-sage/35 text-ink';
            } else if (stats.percent > 0) {
              toneClass =
                'border-sage-border bg-sage-soft text-ink';
            } else if (stats.missed > 0) {
              toneClass =
                'border-terracotta-border bg-terracotta-soft text-terracotta';
            }

            const dayNum = parseDateKey(cell.dateKey).getDate();

            return (
              <button
                key={cell.dateKey}
                type="button"
                onClick={() => onOpenDateOnDashboard(cell.dateKey)}
                title={`${cell.dateKey}: ${stats.done}/${stats.total} done`}
                className={`flex h-14 flex-col items-center justify-between rounded-xl border p-1.5 text-xs transition-transform hover:scale-[1.02] ${toneClass} ${
                  isToday ? 'ring-2 ring-ink/40 ring-offset-1 ring-offset-surface' : ''
                }`}
              >
                <span className="self-start font-semibold">{dayNum}</span>
                <span className="text-[10px] opacity-85">
                  {hasActivity ? `${stats.percent}%` : '—'}
                </span>
              </button>
            );
          })}
        </div>

        {/* Legend */}
        <div className="mt-4 flex flex-wrap items-center gap-3 text-[11px] text-muted">
          <span>Completion:</span>
          <span className="inline-flex items-center gap-1">
            <span className="h-3 w-3 rounded border border-border-stone bg-paper/60" />
            Unlogged
          </span>
          <span className="inline-flex items-center gap-1">
            <span className="h-3 w-3 rounded border border-terracotta-border bg-terracotta-soft" />
            Missed only
          </span>
          <span className="inline-flex items-center gap-1">
            <span className="h-3 w-3 rounded border border-sage-border bg-sage-soft" />
            1–39%
          </span>
          <span className="inline-flex items-center gap-1">
            <span className="h-3 w-3 rounded border border-sage-border bg-sage/35" />
            40–79%
          </span>
          <span className="inline-flex items-center gap-1">
            <span className="h-3 w-3 rounded border border-sage bg-sage/85" />
            80–100%
          </span>
        </div>
      </section>
    </div>
  );
}
