'use client';

import { useRef } from 'react';
import type { User } from '@supabase/supabase-js';
import {
  AlertCircle,
  BarChart3,
  BookOpenCheck,
  CheckCircle2,
  Cloud,
  CloudOff,
  Download,
  LayoutDashboard,
  Moon,
  RefreshCw,
  SlidersHorizontal,
  Sun,
  Upload,
} from 'lucide-react';
import type { SyncStatus } from '@/hooks/useGoalStore';

export type NavTab = 'dashboard' | 'history' | 'manage';

interface TopNavProps {
  activeTab: NavTab;
  onSelectTab: (tab: NavTab) => void;
  theme: 'light' | 'dark';
  onToggleTheme: () => void;
  onExportJson: () => void;
  onImportJsonFile: (file: File) => void;
  isCloudConfigured: boolean;
  user: User | null;
  syncStatus: SyncStatus;
  onOpenSyncModal: () => void;
}

const TABS: { id: NavTab; label: string; icon: typeof LayoutDashboard }[] = [
  { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { id: 'history', label: 'History & Streaks', icon: BarChart3 },
  { id: 'manage', label: 'Manage Goals', icon: SlidersHorizontal },
];

export function TopNav({
  activeTab,
  onSelectTab,
  theme,
  onToggleTheme,
  onExportJson,
  onImportJsonFile,
  isCloudConfigured,
  user,
  syncStatus,
  onOpenSyncModal,
}: TopNavProps) {
  const fileInputRef = useRef<HTMLInputElement>(null);

  let syncLabel = 'Local Only';
  let syncPillClass =
    'border-border-stone bg-surface text-muted hover:text-ink';
  let SyncIcon = CloudOff;
  let spinIcon = false;

  if (isCloudConfigured && !user) {
    syncLabel = 'Sign In';
    syncPillClass =
      'border-sage-border bg-sage-soft/70 text-sage hover:bg-sage-soft';
    SyncIcon = Cloud;
  } else if (user) {
    if (syncStatus === 'syncing') {
      syncLabel = 'Syncing…';
      syncPillClass = 'border-border-stone bg-surface-muted text-ink';
      SyncIcon = RefreshCw;
      spinIcon = true;
    } else if (syncStatus === 'error') {
      syncLabel = 'Sync Error';
      syncPillClass =
        'border-terracotta-border bg-terracotta-soft text-terracotta';
      SyncIcon = AlertCircle;
    } else {
      syncLabel = 'Synced';
      syncPillClass = 'border-sage-border bg-sage-soft text-sage';
      SyncIcon = CheckCircle2;
    }
  }

  return (
    <header className="sticky top-0 z-30 border-b border-border-stone bg-paper/90 backdrop-blur-md">
      <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-6">
        <div className="flex min-w-0 shrink items-center gap-3">
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-border-stone bg-surface text-sage shadow-xs">
            <BookOpenCheck className="h-5 w-5" />
          </div>
          <div className="min-w-0">
            <h1 className="font-serif text-lg font-semibold leading-tight tracking-tight text-ink">
              Cadence
            </h1>
            <p className="hidden text-xs text-muted sm:block">
              Personal Goal Journal
            </p>
          </div>
        </div>

        <nav
          aria-label="Primary"
          className="order-3 flex w-full items-center gap-1 rounded-xl border border-border-stone bg-surface p-1 sm:order-2 sm:w-auto"
        >
          {TABS.map((tab) => {
            const Icon = tab.icon;
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => onSelectTab(tab.id)}
                className={`flex flex-1 items-center justify-center gap-1.5 whitespace-nowrap rounded-lg px-2 py-1.5 text-xs font-medium transition-colors sm:flex-initial sm:px-3 sm:text-sm ${
                  isActive
                    ? 'bg-surface-muted text-ink shadow-xs'
                    : 'text-muted hover:text-ink'
                }`}
              >
                <Icon className="h-4 w-4" />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </nav>

        <div className="order-2 flex shrink-0 items-center gap-1.5 sm:order-3">
          <button
            type="button"
            onClick={onOpenSyncModal}
            title="Cloud sync & account"
            className={`inline-flex min-w-[96px] shrink-0 items-center justify-center gap-1.5 whitespace-nowrap rounded-lg border px-2.5 py-1.5 text-xs font-medium transition-colors ${syncPillClass}`}
          >
            <SyncIcon
              className={`h-3.5 w-3.5 shrink-0 ${spinIcon ? 'animate-spin' : ''}`}
            />
            <span>{syncLabel}</span>
          </button>

          <button
            type="button"
            onClick={onExportJson}
            title="Export JSON backup"
            className="hidden items-center gap-1.5 rounded-lg border border-border-stone bg-surface px-2.5 py-1.5 text-xs font-medium text-muted transition-colors hover:text-ink sm:inline-flex"
          >
            <Download className="h-3.5 w-3.5" />
            <span className="hidden md:inline">Export</span>
          </button>

          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            title="Import JSON backup"
            className="hidden items-center gap-1.5 rounded-lg border border-border-stone bg-surface px-2.5 py-1.5 text-xs font-medium text-muted transition-colors hover:text-ink sm:inline-flex"
          >
            <Upload className="h-3.5 w-3.5" />
            <span className="hidden md:inline">Import</span>
          </button>

          <input
            ref={fileInputRef}
            type="file"
            accept="application/json,.json"
            className="hidden"
            onChange={(e) => {
              const file = e.target.files?.[0];
              if (file) {
                onImportJsonFile(file);
                e.target.value = '';
              }
            }}
          />

          <button
            type="button"
            onClick={onToggleTheme}
            aria-label={
              theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'
            }
            title={theme === 'dark' ? 'Light mode' : 'Dark mode'}
            className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-border-stone bg-surface text-muted transition-colors hover:text-ink"
          >
            {theme === 'dark' ? (
              <Sun className="h-4 w-4" />
            ) : (
              <Moon className="h-4 w-4" />
            )}
          </button>
        </div>
      </div>
    </header>
  );
}
