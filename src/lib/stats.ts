import { addDays, getMonthDates, getWeekDates } from '@/lib/dates';
import type { DailyGoal, DayLog, PeriodGoal } from '@/types/goals';

export interface DailyCompletionSummary {
  done: number;
  missed: number;
  unlogged: number;
  total: number;
  percent: number;
}

export function getDailyCompletion(
  dateKey: string,
  dailyGoals: DailyGoal[],
  dayLogs: Record<string, DayLog>
): DailyCompletionSummary {
  const activeGoals = dailyGoals.filter((g) => !g.archived);
  const statuses = dayLogs[dateKey]?.statuses ?? {};

  let done = 0;
  let missed = 0;
  let unlogged = 0;

  for (const goal of activeGoals) {
    const status = statuses[goal.id] ?? 'unlogged';
    if (status === 'done') done += 1;
    else if (status === 'missed') missed += 1;
    else unlogged += 1;
  }

  const total = activeGoals.length;
  const percent = total === 0 ? 0 : Math.round((done / total) * 100);

  return { done, missed, unlogged, total, percent };
}

export interface GoalStreakResult {
  current: number;
  best: number;
}

export function getGoalStreak(
  goalId: string,
  dayLogs: Record<string, DayLog>,
  referenceDateKey: string
): GoalStreakResult {
  const refStatus = dayLogs[referenceDateKey]?.statuses[goalId] ?? 'unlogged';

  let current = 0;
  if (refStatus !== 'missed') {
    let cursor =
      refStatus === 'done' ? referenceDateKey : addDays(referenceDateKey, -1);
    while (dayLogs[cursor]?.statuses[goalId] === 'done') {
      current += 1;
      cursor = addDays(cursor, -1);
    }
  }

  // Compute best streak across all logged dates up to and including referenceDateKey
  const doneDates = Object.keys(dayLogs)
    .filter((d) => d <= referenceDateKey && dayLogs[d]?.statuses[goalId] === 'done')
    .sort();

  let best = 0;
  let run = 0;
  let prevDate: string | null = null;

  for (const d of doneDates) {
    if (prevDate && addDays(prevDate, 1) === d) {
      run += 1;
    } else {
      run = 1;
    }
    if (run > best) best = run;
    prevDate = d;
  }

  if (current > best) best = current;

  return { current, best };
}

export interface Goal30DayRate {
  done: number;
  logged: number;
  total: number;
  percent: number;
}

export function getGoal30DayRate(
  goalId: string,
  dayLogs: Record<string, DayLog>,
  referenceDateKey: string
): Goal30DayRate {
  const total = 30;
  let done = 0;
  let logged = 0;

  for (let i = 0; i < total; i++) {
    const key = addDays(referenceDateKey, -i);
    const status = dayLogs[key]?.statuses[goalId] ?? 'unlogged';
    if (status === 'done') {
      done += 1;
      logged += 1;
    } else if (status === 'missed') {
      logged += 1;
    }
  }

  const percent = Math.round((done / total) * 100);
  return { done, logged, total, percent };
}

export function makePeriodProgressKey(goalId: string, periodKey: string): string {
  return `${goalId}::${periodKey}`;
}

export interface PeriodGoalProgress {
  current: number;
  target: number;
  percent: number;
  isComplete: boolean;
}

export function getPeriodGoalProgress(
  goal: PeriodGoal,
  periodKey: string,
  dayLogs: Record<string, DayLog>,
  periodProgress: Record<string, number>
): PeriodGoalProgress {
  const target = Math.max(1, goal.target);
  let current = 0;

  if (goal.kind === 'daily_rollup' && goal.linkedDailyGoalId) {
    const dates =
      goal.period === 'weekly' ? getWeekDates(periodKey) : getMonthDates(periodKey);
    for (const dateKey of dates) {
      if (dayLogs[dateKey]?.statuses[goal.linkedDailyGoalId] === 'done') {
        current += 1;
      }
    }
  } else {
    const raw = periodProgress[makePeriodProgressKey(goal.id, periodKey)] ?? 0;
    current = goal.kind === 'checkbox' ? (raw >= 1 ? 1 : 0) : Math.max(0, raw);
  }

  const percent = Math.min(100, Math.round((current / target) * 100));
  const isComplete = current >= target;

  return { current, target, percent, isComplete };
}
