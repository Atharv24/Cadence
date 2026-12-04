'use client';

import { useState, useSyncExternalStore } from 'react';
import { AuthSyncModal } from '@/components/AuthSyncModal';
import { DailyCheckInSection } from '@/components/DailyCheckInSection';
import { HistoryView } from '@/components/HistoryView';
import { ManageGoalsView } from '@/components/ManageGoalsView';
import { PeriodGoalsPanel } from '@/components/PeriodGoalsPanel';
import { TopNav, type NavTab } from '@/components/TopNav';
import { useGoalStore } from '@/hooks/useGoalStore';
import {
  getMonthKey,
  getTodayKey,
  getWeekKey,
  shiftMonthKey,
  shiftWeekKey,
} from '@/lib/dates';
import { exportStateJSON, parseAndValidateImport } from '@/lib/storage';

function emptySubscribe(): () => void {
  return () => {};
}

export default function HomePage() {
  const {
    state,
    isHydrated,
    isCloudConfigured,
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
  } = useGoalStore();

  const todayKey = useSyncExternalStore(
    emptySubscribe,
    getTodayKey,
    () => ''
  );

  const [activeTab, setActiveTab] = useState<NavTab>('dashboard');
  const [syncModalOpen, setSyncModalOpen] = useState(false);
  const [selectedDate, setSelectedDate] = useState<string | null>(null);
  const [selectedWeekKey, setSelectedWeekKey] = useState<string | null>(null);
  const [selectedMonthKey, setSelectedMonthKey] = useState<string | null>(null);
  const [notice, setNotice] = useState<{
    kind: 'success' | 'error';
    text: string;
  } | null>(null);

  const currentWeekKey = todayKey ? getWeekKey(todayKey) : '';
  const currentMonthKey = todayKey ? getMonthKey(todayKey) : '';

  const effectiveDate = selectedDate ?? todayKey;
  const effectiveWeekKey = selectedWeekKey ?? currentWeekKey;
  const effectiveMonthKey = selectedMonthKey ?? currentMonthKey;

  const handleSelectDate = (dateKey: string) => {
    setSelectedDate(dateKey);
    setSelectedWeekKey(getWeekKey(dateKey));
    setSelectedMonthKey(getMonthKey(dateKey));
  };

  const handleExportJson = () => {
    const json = exportStateJSON(state);
    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `cadence-goals-backup-${todayKey || 'export'}.json`;
    a.click();
    URL.revokeObjectURL(url);
    setNotice({
      kind: 'success',
      text: `Exported backup (${todayKey || 'export'}).`,
    });
  };

  const handleImportJsonFile = async (file: File) => {
    try {
      const text = await file.text();
      const result = parseAndValidateImport(text);
      if (!result.ok) {
        setNotice({ kind: 'error', text: result.error });
        return;
      }
      importState(result.state);
      setNotice({
        kind: 'success',
        text: `Imported backup from "${file.name}".`,
      });
    } catch {
      setNotice({
        kind: 'error',
        text: 'Could not read the selected file.',
      });
    }
  };

  return (
    <div className="min-h-screen bg-paper text-ink">
      <TopNav
        activeTab={activeTab}
        onSelectTab={setActiveTab}
        theme={state.theme}
        onToggleTheme={() =>
          setTheme(state.theme === 'dark' ? 'light' : 'dark')
        }
        onExportJson={handleExportJson}
        onImportJsonFile={handleImportJsonFile}
        isCloudConfigured={isCloudConfigured}
        user={user}
        syncStatus={syncStatus}
        onOpenSyncModal={() => setSyncModalOpen(true)}
      />

      <main className="mx-auto max-w-6xl px-4 py-6 pb-[max(2rem,env(safe-area-inset-bottom))] sm:px-6 sm:py-8">
        {notice && (
          <div
            role="status"
            className={`mb-5 flex items-center justify-between rounded-xl border px-4 py-2.5 text-xs font-medium ${
              notice.kind === 'success'
                ? 'border-sage-border bg-sage-soft text-sage'
                : 'border-terracotta-border bg-terracotta-soft text-terracotta'
            }`}
          >
            <span>{notice.text}</span>
            <button
              type="button"
              onClick={() => setNotice(null)}
              className="ml-4 underline opacity-80 hover:opacity-100"
            >
              Dismiss
            </button>
          </div>
        )}

        {!isHydrated || !todayKey ? (
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
            <div className="h-[520px] animate-pulse rounded-2xl border border-border-stone bg-surface lg:col-span-7" />
            <div className="space-y-6 lg:col-span-5">
              <div className="h-60 animate-pulse rounded-2xl border border-border-stone bg-surface" />
              <div className="h-60 animate-pulse rounded-2xl border border-border-stone bg-surface" />
            </div>
          </div>
        ) : activeTab === 'dashboard' ? (
          <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-12">
            <div className="lg:col-span-7">
              <DailyCheckInSection
                selectedDate={effectiveDate}
                todayKey={todayKey}
                dailyGoals={state.dailyGoals}
                dayLogs={state.dayLogs}
                onSelectDate={handleSelectDate}
                onSetStatus={setDailyStatus}
                onSetNote={setDailyNote}
              />
            </div>

            <div className="space-y-6 lg:col-span-5">
              <PeriodGoalsPanel
                period="weekly"
                periodKey={effectiveWeekKey}
                currentPeriodKey={currentWeekKey}
                goals={state.periodGoals}
                dailyGoals={state.dailyGoals}
                dayLogs={state.dayLogs}
                periodProgress={state.periodProgress}
                onShiftPeriod={(delta) =>
                  setSelectedWeekKey((k) =>
                    shiftWeekKey(k ?? currentWeekKey, delta)
                  )
                }
                onJumpCurrent={() => setSelectedWeekKey(currentWeekKey)}
                onAddPeriodGoal={addPeriodGoal}
                onSetProgress={setPeriodGoalProgress}
                onIncrementProgress={incrementPeriodGoal}
              />

              <PeriodGoalsPanel
                period="monthly"
                periodKey={effectiveMonthKey}
                currentPeriodKey={currentMonthKey}
                goals={state.periodGoals}
                dailyGoals={state.dailyGoals}
                dayLogs={state.dayLogs}
                periodProgress={state.periodProgress}
                onShiftPeriod={(delta) =>
                  setSelectedMonthKey((k) =>
                    shiftMonthKey(k ?? currentMonthKey, delta)
                  )
                }
                onJumpCurrent={() => setSelectedMonthKey(currentMonthKey)}
                onAddPeriodGoal={addPeriodGoal}
                onSetProgress={setPeriodGoalProgress}
                onIncrementProgress={incrementPeriodGoal}
              />
            </div>
          </div>
        ) : activeTab === 'history' ? (
          <HistoryView
            dailyGoals={state.dailyGoals}
            dayLogs={state.dayLogs}
            todayKey={todayKey}
            onSetStatus={setDailyStatus}
            onOpenDateOnDashboard={(dateKey) => {
              handleSelectDate(dateKey);
              setActiveTab('dashboard');
            }}
          />
        ) : (
          <ManageGoalsView
            dailyGoals={state.dailyGoals}
            periodGoals={state.periodGoals}
            onAddDailyGoal={addDailyGoal}
            onUpdateDailyGoal={updateDailyGoal}
            onReorderDailyGoal={reorderDailyGoal}
            onToggleArchiveDailyGoal={toggleArchiveDailyGoal}
            onAddPeriodGoal={addPeriodGoal}
            onUpdatePeriodGoal={updatePeriodGoal}
            onDeletePeriodGoal={deletePeriodGoal}
            onExportJson={handleExportJson}
            onImportJsonFile={handleImportJsonFile}
            onResetDefaults={() => {
              resetDefaults();
              setNotice({
                kind: 'success',
                text: 'Reset to default daily, weekly, and monthly goals.',
              });
            }}
          />
        )}
      </main>

      <AuthSyncModal
        isOpen={syncModalOpen}
        onClose={() => setSyncModalOpen(false)}
        isCloudConfigured={isCloudConfigured}
        user={user}
        authLoading={authLoading}
        syncStatus={syncStatus}
        syncError={syncError}
        lastSyncedAt={lastSyncedAt}
        onSignInWithPassword={signInWithPassword}
        onSignUpWithPassword={signUpWithPassword}
        onSendMagicLink={sendMagicLink}
        onSignOut={signOut}
        onSyncNow={syncNow}
      />
    </div>
  );
}
