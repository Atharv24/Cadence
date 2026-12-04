import { createDefaultState } from '@/lib/defaults';
import type { AppState, CheckInStatus, DailyGoal, DayLog, PeriodGoal } from '@/types/goals';

const STORAGE_KEY = 'goal-tracker:v1';

export interface StorageAdapter {
  load(): AppState;
  save(state: AppState): void;
}

function isObject(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function isValidStatus(value: unknown): value is CheckInStatus {
  return value === 'unlogged' || value === 'done' || value === 'missed';
}

export function validateAppState(data: unknown): AppState | null {
  if (!isObject(data)) return null;
  if (data.version !== 1) return null;
  if (!Array.isArray(data.dailyGoals) || !Array.isArray(data.periodGoals)) return null;
  if (!isObject(data.dayLogs) || !isObject(data.periodProgress)) return null;

  const dailyGoals: DailyGoal[] = [];
  for (const item of data.dailyGoals) {
    if (
      !isObject(item) ||
      typeof item.id !== 'string' ||
      typeof item.title !== 'string' ||
      typeof item.category !== 'string' ||
      (item.polarity !== 'positive' && item.polarity !== 'avoidance') ||
      typeof item.icon !== 'string' ||
      typeof item.order !== 'number' ||
      typeof item.archived !== 'boolean' ||
      typeof item.createdAt !== 'string'
    ) {
      return null;
    }
    dailyGoals.push({
      id: item.id,
      title: item.title,
      description: typeof item.description === 'string' ? item.description : undefined,
      category: item.category as DailyGoal['category'],
      polarity: item.polarity,
      icon: item.icon,
      order: item.order,
      archived: item.archived,
      createdAt: item.createdAt,
    });
  }

  const dayLogs: Record<string, DayLog> = {};
  for (const [dateKey, rawLog] of Object.entries(data.dayLogs)) {
    if (!isObject(rawLog) || typeof rawLog.date !== 'string' || !isObject(rawLog.statuses)) {
      return null;
    }
    const statuses: Record<string, CheckInStatus> = {};
    for (const [goalId, status] of Object.entries(rawLog.statuses)) {
      if (isValidStatus(status)) {
        statuses[goalId] = status;
      }
    }
    dayLogs[dateKey] = {
      date: rawLog.date,
      statuses,
      note: typeof rawLog.note === 'string' ? rawLog.note : '',
    };
  }

  const periodGoals: PeriodGoal[] = [];
  for (const item of data.periodGoals) {
    if (
      !isObject(item) ||
      typeof item.id !== 'string' ||
      (item.period !== 'weekly' && item.period !== 'monthly') ||
      typeof item.title !== 'string' ||
      (item.kind !== 'checkbox' && item.kind !== 'count' && item.kind !== 'daily_rollup') ||
      typeof item.target !== 'number' ||
      typeof item.isRecurring !== 'boolean' ||
      typeof item.archived !== 'boolean' ||
      typeof item.createdAt !== 'string'
    ) {
      return null;
    }
    periodGoals.push({
      id: item.id,
      period: item.period,
      title: item.title,
      kind: item.kind,
      target: Math.max(1, Math.round(item.target)),
      linkedDailyGoalId:
        typeof item.linkedDailyGoalId === 'string' ? item.linkedDailyGoalId : undefined,
      isRecurring: item.isRecurring,
      periodKey: typeof item.periodKey === 'string' ? item.periodKey : undefined,
      archived: item.archived,
      createdAt: item.createdAt,
    });
  }

  const periodProgress: Record<string, number> = {};
  for (const [k, v] of Object.entries(data.periodProgress)) {
    if (typeof v === 'number' && Number.isFinite(v) && v >= 0) {
      periodProgress[k] = v;
    }
  }

  const theme = data.theme === 'dark' ? 'dark' : 'light';

  return {
    version: 1,
    dailyGoals,
    dayLogs,
    periodGoals,
    periodProgress,
    theme,
  };
}

class LocalStorageAdapter implements StorageAdapter {
  load(): AppState {
    if (typeof window === 'undefined') {
      return createDefaultState();
    }
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      if (!raw) {
        return createDefaultState();
      }
      const parsed = JSON.parse(raw);
      const validated = validateAppState(parsed);
      return validated ?? createDefaultState();
    } catch {
      return createDefaultState();
    }
  }

  save(state: AppState): void {
    if (typeof window === 'undefined') return;
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // Ignore storage quota errors silently
    }
  }
}

export const storageAdapter: StorageAdapter = new LocalStorageAdapter();

export function loadState(): AppState {
  return storageAdapter.load();
}

export function saveState(state: AppState): void {
  storageAdapter.save(state);
}

export function exportStateJSON(state: AppState): string {
  return JSON.stringify(state, null, 2);
}

export function parseAndValidateImport(
  rawJson: string
): { ok: true; state: AppState } | { ok: false; error: string } {
  try {
    const parsed = JSON.parse(rawJson);
    const validated = validateAppState(parsed);
    if (!validated) {
      return {
        ok: false,
        error: 'The selected JSON file does not match the Cadence v1 goal tracker format.',
      };
    }
    return { ok: true, state: validated };
  } catch {
    return {
      ok: false,
      error: 'Invalid JSON syntax. Please choose a valid Cadence backup file.',
    };
  }
}
