'use client';

import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from 'react';
import type { User } from '@supabase/supabase-js';
import { fetchCloudState, upsertCloudState } from '@/lib/cloudSync';
import { createDefaultState } from '@/lib/defaults';
import { makePeriodProgressKey } from '@/lib/stats';
import { loadState, saveState } from '@/lib/storage';
import { getSupabaseClient, isSupabaseConfigured } from '@/lib/supabase';
import type {
  AppState,
  CheckInStatus,
  DailyGoal,
  GoalCategory,
  GoalPolarity,
  PeriodGoal,
  PeriodGoalKind,
  PeriodType,
} from '@/types/goals';

export type SyncStatus = 'local' | 'syncing' | 'synced' | 'error';

function createId(prefix: string): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return `${prefix}-${crypto.randomUUID().slice(0, 8)}`;
  }
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
}

export interface NewDailyGoalInput {
  title: string;
  description?: string;
  category: GoalCategory;
  polarity: GoalPolarity;
  icon: string;
}

export interface NewPeriodGoalInput {
  period: PeriodType;
  title: string;
  kind: PeriodGoalKind;
  target: number;
  linkedDailyGoalId?: string;
  isRecurring: boolean;
  periodKey?: string;
}

const SERVER_SNAPSHOT: AppState = createDefaultState();
let clientSnapshot: AppState | null = null;
const listeners = new Set<() => void>();

function subscribe(listener: () => void): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

function emptySubscribe(): () => void {
  return () => {};
}

function getSnapshot(): AppState {
  if (typeof window === 'undefined') {
    return SERVER_SNAPSHOT;
  }
  if (!clientSnapshot) {
    clientSnapshot = loadState();
  }
  return clientSnapshot;
}

function getServerSnapshot(): AppState {
  return SERVER_SNAPSHOT;
}

function writeSnapshot(next: AppState): void {
  clientSnapshot = next;
  saveState(next);
  listeners.forEach((listener) => listener());
}

export function useGoalStore() {
  const state = useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
  const isHydrated = useSyncExternalStore(
    emptySubscribe,
    () => true,
    () => false
  );

  const cloudConfigured = isSupabaseConfigured();
  const [user, setUser] = useState<User | null>(null);
  const [authLoading, setAuthLoading] = useState(false);
  const [syncStatus, setSyncStatus] = useState<SyncStatus>('local');
  const [syncError, setSyncError] = useState<string | null>(null);
  const [lastSyncedAt, setLastSyncedAt] = useState<string | null>(null);

  const activeUserIdRef = useRef<string | null>(null);
  const debounceTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const lastHydratedUserIdRef = useRef<string | null>(null);

  const hydrateFromCloud = useCallback(async (userId: string) => {
    setSyncStatus('syncing');
    setSyncError(null);
    try {
      const remote = await fetchCloudState(userId);
      if (remote) {
        writeSnapshot(remote.state);
        setLastSyncedAt(remote.updatedAt);
      } else {
        const pushed = await upsertCloudState(userId, getSnapshot());
        setLastSyncedAt(pushed.updatedAt);
      }
      setSyncStatus('synced');
    } catch (err) {
      setSyncStatus('error');
      setSyncError(
        err instanceof Error ? err.message : 'Failed to sync with cloud.'
      );
    }
  }, []);

  const scheduleCloudPush = useCallback((userId: string) => {
    if (debounceTimerRef.current) {
      clearTimeout(debounceTimerRef.current);
    }
    setSyncStatus('syncing');
    setSyncError(null);
    debounceTimerRef.current = setTimeout(async () => {
      debounceTimerRef.current = null;
      try {
        const result = await upsertCloudState(userId, getSnapshot());
        setLastSyncedAt(result.updatedAt);
        setSyncStatus('synced');
      } catch (err) {
        setSyncStatus('error');
        setSyncError(
          err instanceof Error ? err.message : 'Failed to save to cloud.'
        );
      }
    }, 500);
  }, []);

  const updateStore = useCallback(
    (updater: (prev: AppState) => AppState) => {
      const next = updater(getSnapshot());
      writeSnapshot(next);
      if (activeUserIdRef.current) {
        scheduleCloudPush(activeUserIdRef.current);
      }
    },
    [scheduleCloudPush]
  );

  useEffect(() => {
    if (typeof document === 'undefined') return;
    const root = document.documentElement;
    if (state.theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
  }, [state.theme]);

  useEffect(() => {
    if (!cloudConfigured) return;
    const supabase = getSupabaseClient();
    if (!supabase) return;

    let cancelled = false;

    const handleUserChange = (nextUser: User | null) => {
      if (cancelled) return;
      setUser(nextUser);
      activeUserIdRef.current = nextUser?.id ?? null;

      if (!nextUser) {
        lastHydratedUserIdRef.current = null;
        if (debounceTimerRef.current) {
          clearTimeout(debounceTimerRef.current);
          debounceTimerRef.current = null;
        }
        setSyncStatus('local');
        setSyncError(null);
        return;
      }

      if (lastHydratedUserIdRef.current !== nextUser.id) {
        lastHydratedUserIdRef.current = nextUser.id;
        void hydrateFromCloud(nextUser.id);
      }
    };

    supabase.auth
      .getSession()
      .then(({ data }) => {
        handleUserChange(data.session?.user ?? null);
      })
      .catch(() => {
        // Ignore initial session lookup failure; user can sign in manually
      });

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, session) => {
      handleUserChange(session?.user ?? null);
    });

    const handleVisibilityOrFocus = () => {
      if (
        typeof document !== 'undefined' &&
        document.visibilityState === 'hidden'
      ) {
        return;
      }
      if (activeUserIdRef.current && !debounceTimerRef.current) {
        void hydrateFromCloud(activeUserIdRef.current);
      }
    };

    window.addEventListener('focus', handleVisibilityOrFocus);
    document.addEventListener('visibilitychange', handleVisibilityOrFocus);

    return () => {
      cancelled = true;
      subscription.unsubscribe();
      window.removeEventListener('focus', handleVisibilityOrFocus);
      document.removeEventListener('visibilitychange', handleVisibilityOrFocus);
      if (debounceTimerRef.current) {
        clearTimeout(debounceTimerRef.current);
      }
    };
  }, [cloudConfigured, hydrateFromCloud]);

  const signInWithPassword = useCallback(
    async (email: string, password: string) => {
      const supabase = getSupabaseClient();
      if (!supabase) return { error: 'Supabase is not configured.' };
      setAuthLoading(true);
      try {
        const { error } = await supabase.auth.signInWithPassword({
          email: email.trim(),
          password,
        });
        return { error: error ? error.message : null };
      } finally {
        setAuthLoading(false);
      }
    },
    []
  );

  const signUpWithPassword = useCallback(
    async (email: string, password: string) => {
      const supabase = getSupabaseClient();
      if (!supabase) return { error: 'Supabase is not configured.' };
      setAuthLoading(true);
      try {
        const redirectTo =
          typeof window !== 'undefined' ? window.location.origin : undefined;
        const { data, error } = await supabase.auth.signUp({
          email: email.trim(),
          password,
          options: redirectTo ? { emailRedirectTo: redirectTo } : undefined,
        });
        return {
          error: error ? error.message : null,
          needsConfirmation: Boolean(data.user && !data.session),
        };
      } finally {
        setAuthLoading(false);
      }
    },
    []
  );

  const sendMagicLink = useCallback(async (email: string) => {
    const supabase = getSupabaseClient();
    if (!supabase) return { error: 'Supabase is not configured.' };
    setAuthLoading(true);
    try {
      const redirectTo =
        typeof window !== 'undefined' ? window.location.origin : undefined;
      const { error } = await supabase.auth.signInWithOtp({
        email: email.trim(),
        options: redirectTo ? { emailRedirectTo: redirectTo } : undefined,
      });
      return { error: error ? error.message : null };
    } finally {
      setAuthLoading(false);
    }
  }, []);

  const signOut = useCallback(async () => {
    const supabase = getSupabaseClient();
    if (!supabase) return;
    setAuthLoading(true);
    try {
      if (debounceTimerRef.current && activeUserIdRef.current) {
        clearTimeout(debounceTimerRef.current);
        debounceTimerRef.current = null;
        await upsertCloudState(activeUserIdRef.current, getSnapshot()).catch(
          () => {}
        );
      }
      await supabase.auth.signOut();
    } finally {
      setAuthLoading(false);
    }
  }, []);

  const syncNow = useCallback(async () => {
    const userId = activeUserIdRef.current;
    if (!userId) return;
    if (debounceTimerRef.current) {
      clearTimeout(debounceTimerRef.current);
      debounceTimerRef.current = null;
      setSyncStatus('syncing');
      setSyncError(null);
      try {
        const result = await upsertCloudState(userId, getSnapshot());
        setLastSyncedAt(result.updatedAt);
        setSyncStatus('synced');
      } catch (err) {
        setSyncStatus('error');
        setSyncError(
          err instanceof Error ? err.message : 'Failed to sync with cloud.'
        );
      }
      return;
    }
    await hydrateFromCloud(userId);
  }, [hydrateFromCloud]);

  const setDailyStatus = useCallback(
    (dateKey: string, goalId: string, status: CheckInStatus) => {
      updateStore((prev) => {
        const existingLog = prev.dayLogs[dateKey] ?? {
          date: dateKey,
          statuses: {},
          note: '',
        };
        return {
          ...prev,
          dayLogs: {
            ...prev.dayLogs,
            [dateKey]: {
              ...existingLog,
              statuses: {
                ...existingLog.statuses,
                [goalId]: status,
              },
            },
          },
        };
      });
    },
    [updateStore]
  );

  const setDailyNote = useCallback(
    (dateKey: string, note: string) => {
      updateStore((prev) => {
        const existingLog = prev.dayLogs[dateKey] ?? {
          date: dateKey,
          statuses: {},
          note: '',
        };
        return {
          ...prev,
          dayLogs: {
            ...prev.dayLogs,
            [dateKey]: {
              ...existingLog,
              note,
            },
          },
        };
      });
    },
    [updateStore]
  );

  const addDailyGoal = useCallback(
    (input: NewDailyGoalInput) => {
      updateStore((prev) => {
        const maxOrder = prev.dailyGoals.reduce(
          (max, g) => (g.order > max ? g.order : max),
          -1
        );
        const nextGoal: DailyGoal = {
          id: createId('dg'),
          title: input.title.trim(),
          description: input.description?.trim() || undefined,
          category: input.category,
          polarity: input.polarity,
          icon: input.icon,
          order: maxOrder + 1,
          archived: false,
          createdAt: new Date().toISOString(),
        };
        return {
          ...prev,
          dailyGoals: [...prev.dailyGoals, nextGoal],
        };
      });
    },
    [updateStore]
  );

  const updateDailyGoal = useCallback(
    (id: string, patch: Partial<Omit<DailyGoal, 'id' | 'createdAt'>>) => {
      updateStore((prev) => ({
        ...prev,
        dailyGoals: prev.dailyGoals.map((g) =>
          g.id === id ? { ...g, ...patch } : g
        ),
      }));
    },
    [updateStore]
  );

  const reorderDailyGoal = useCallback(
    (id: string, direction: 'up' | 'down') => {
      updateStore((prev) => {
        const sorted = [...prev.dailyGoals].sort((a, b) => a.order - b.order);
        const activeIndices = sorted
          .map((g, idx) => (!g.archived ? idx : -1))
          .filter((idx) => idx !== -1);
        const targetIdx = sorted.findIndex((g) => g.id === id);
        const posInActive = activeIndices.indexOf(targetIdx);
        if (posInActive === -1) return prev;

        const swapActivePos =
          direction === 'up' ? posInActive - 1 : posInActive + 1;
        if (swapActivePos < 0 || swapActivePos >= activeIndices.length)
          return prev;

        const swapIdx = activeIndices[swapActivePos];
        const temp = sorted[targetIdx];
        sorted[targetIdx] = sorted[swapIdx];
        sorted[swapIdx] = temp;

        const reindexed = sorted.map((g, idx) => ({ ...g, order: idx }));
        return {
          ...prev,
          dailyGoals: reindexed,
        };
      });
    },
    [updateStore]
  );

  const toggleArchiveDailyGoal = useCallback(
    (id: string) => {
      updateStore((prev) => ({
        ...prev,
        dailyGoals: prev.dailyGoals.map((g) =>
          g.id === id ? { ...g, archived: !g.archived } : g
        ),
      }));
    },
    [updateStore]
  );

  const addPeriodGoal = useCallback(
    (input: NewPeriodGoalInput) => {
      updateStore((prev) => {
        const nextGoal: PeriodGoal = {
          id: createId('pg'),
          period: input.period,
          title: input.title.trim(),
          kind: input.kind,
          target: input.kind === 'checkbox' ? 1 : Math.max(1, input.target),
          linkedDailyGoalId:
            input.kind === 'daily_rollup' ? input.linkedDailyGoalId : undefined,
          isRecurring: input.isRecurring,
          periodKey: input.isRecurring ? undefined : input.periodKey,
          archived: false,
          createdAt: new Date().toISOString(),
        };
        return {
          ...prev,
          periodGoals: [...prev.periodGoals, nextGoal],
        };
      });
    },
    [updateStore]
  );

  const updatePeriodGoal = useCallback(
    (id: string, patch: Partial<Omit<PeriodGoal, 'id' | 'createdAt'>>) => {
      updateStore((prev) => ({
        ...prev,
        periodGoals: prev.periodGoals.map((g) =>
          g.id === id ? { ...g, ...patch } : g
        ),
      }));
    },
    [updateStore]
  );

  const deletePeriodGoal = useCallback(
    (id: string) => {
      updateStore((prev) => {
        const nextProgress = { ...prev.periodProgress };
        for (const key of Object.keys(nextProgress)) {
          if (key.startsWith(`${id}::`)) {
            delete nextProgress[key];
          }
        }
        return {
          ...prev,
          periodGoals: prev.periodGoals.filter((g) => g.id !== id),
          periodProgress: nextProgress,
        };
      });
    },
    [updateStore]
  );

  const setPeriodGoalProgress = useCallback(
    (goalId: string, periodKey: string, value: number) => {
      updateStore((prev) => ({
        ...prev,
        periodProgress: {
          ...prev.periodProgress,
          [makePeriodProgressKey(goalId, periodKey)]: Math.max(0, value),
        },
      }));
    },
    [updateStore]
  );

  const incrementPeriodGoal = useCallback(
    (goalId: string, periodKey: string, delta: number) => {
      updateStore((prev) => {
        const key = makePeriodProgressKey(goalId, periodKey);
        const current = prev.periodProgress[key] ?? 0;
        const next = Math.max(0, current + delta);
        return {
          ...prev,
          periodProgress: {
            ...prev.periodProgress,
            [key]: next,
          },
        };
      });
    },
    [updateStore]
  );

  const setTheme = useCallback(
    (theme: 'light' | 'dark') => {
      updateStore((prev) => ({ ...prev, theme }));
    },
    [updateStore]
  );

  const importState = useCallback(
    (nextState: AppState) => {
      updateStore(() => nextState);
    },
    [updateStore]
  );

  const resetDefaults = useCallback(() => {
    updateStore((prev) => ({
      ...createDefaultState(),
      theme: prev.theme,
    }));
  }, [updateStore]);

  return {
    state,
    isHydrated,
    isCloudConfigured: cloudConfigured,
    user,
    authLoading,
    syncStatus,
    syncError,
    lastSyncedAt,
    signInWithPassword,
    signUpWithPassword,
    sendMagicLink,
    signOut,
    syncNow,
    setDailyStatus,
    setDailyNote,
    addDailyGoal,
    updateDailyGoal,
    reorderDailyGoal,
    toggleArchiveDailyGoal,
    addPeriodGoal,
    updatePeriodGoal,
    deletePeriodGoal,
    setPeriodGoalProgress,
    incrementPeriodGoal,
    setTheme,
    importState,
    resetDefaults,
  };
}
