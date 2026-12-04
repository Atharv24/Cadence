'use client';

import { useRef, useState } from 'react';
import {
  Archive,
  ArchiveRestore,
  ArrowDown,
  ArrowUp,
  Download,
  Pencil,
  Plus,
  RotateCcw,
  Trash2,
  Upload,
} from 'lucide-react';
import { GoalIcon, ICON_OPTIONS } from '@/components/IconMap';
import type { NewDailyGoalInput, NewPeriodGoalInput } from '@/hooks/useGoalStore';
import type {
  DailyGoal,
  GoalCategory,
  GoalPolarity,
  PeriodGoal,
  PeriodGoalKind,
  PeriodType,
} from '@/types/goals';

interface ManageGoalsViewProps {
  dailyGoals: DailyGoal[];
  periodGoals: PeriodGoal[];
  onAddDailyGoal: (input: NewDailyGoalInput) => void;
  onUpdateDailyGoal: (
    id: string,
    patch: Partial<Omit<DailyGoal, 'id' | 'createdAt'>>
  ) => void;
  onReorderDailyGoal: (id: string, direction: 'up' | 'down') => void;
  onToggleArchiveDailyGoal: (id: string) => void;
  onAddPeriodGoal: (input: NewPeriodGoalInput) => void;
  onUpdatePeriodGoal: (
    id: string,
    patch: Partial<Omit<PeriodGoal, 'id' | 'createdAt'>>
  ) => void;
  onDeletePeriodGoal: (id: string) => void;
  onExportJson: () => void;
  onImportJsonFile: (file: File) => void;
  onResetDefaults: () => void;
}

const CATEGORIES: { value: GoalCategory; label: string }[] = [
  { value: 'nutrition', label: 'Nutrition' },
  { value: 'hygiene', label: 'Hygiene' },
  { value: 'home', label: 'Home' },
  { value: 'wellness', label: 'Wellness' },
  { value: 'focus', label: 'Focus' },
];

export function ManageGoalsView({
  dailyGoals,
  periodGoals,
  onAddDailyGoal,
  onUpdateDailyGoal,
  onReorderDailyGoal,
  onToggleArchiveDailyGoal,
  onAddPeriodGoal,
  onUpdatePeriodGoal,
  onDeletePeriodGoal,
  onExportJson,
  onImportJsonFile,
  onResetDefaults,
}: ManageGoalsViewProps) {
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Add Daily Goal state
  const [showAddDaily, setShowAddDaily] = useState(false);
  const [newTitle, setNewTitle] = useState('');
  const [newDesc, setNewDesc] = useState('');
  const [newCategory, setNewCategory] = useState<GoalCategory>('wellness');
  const [newPolarity, setNewPolarity] = useState<GoalPolarity>('positive');
  const [newIcon, setNewIcon] = useState('check-circle');

  // Edit Daily Goal state
  const [editingDailyId, setEditingDailyId] = useState<string | null>(null);
  const [editTitle, setEditTitle] = useState('');
  const [editDesc, setEditDesc] = useState('');
  const [editCategory, setEditCategory] = useState<GoalCategory>('wellness');
  const [editPolarity, setEditPolarity] = useState<GoalPolarity>('positive');
  const [editIcon, setEditIcon] = useState('check-circle');

  // Add Period Goal state
  const [showAddPeriod, setShowAddPeriod] = useState(false);
  const [pPeriod, setPPeriod] = useState<PeriodType>('weekly');
  const [pTitle, setPTitle] = useState('');
  const [pKind, setPKind] = useState<PeriodGoalKind>('checkbox');
  const [pTarget, setPTarget] = useState(3);
  const [pLinkedDailyId, setPLinkedDailyId] = useState('');
  const [pRecurring, setPRecurring] = useState(true);

  // Edit Period Goal state
  const [editingPeriodId, setEditingPeriodId] = useState<string | null>(null);
  const [editPeriodTitle, setEditPeriodTitle] = useState('');
  const [editPeriodTarget, setEditPeriodTarget] = useState(1);
  const [editPeriodRecurring, setEditPeriodRecurring] = useState(true);

  const [confirmReset, setConfirmReset] = useState(false);

  const sortedActiveDaily = [...dailyGoals]
    .filter((g) => !g.archived)
    .sort((a, b) => a.order - b.order);
  const archivedDaily = dailyGoals.filter((g) => g.archived);

  const handleCreateDaily = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTitle.trim()) return;
    onAddDailyGoal({
      title: newTitle,
      description: newDesc,
      category: newCategory,
      polarity: newPolarity,
      icon: newIcon,
    });
    setNewTitle('');
    setNewDesc('');
    setShowAddDaily(false);
  };

  const startEditDaily = (g: DailyGoal) => {
    setEditingDailyId(g.id);
    setEditTitle(g.title);
    setEditDesc(g.description ?? '');
    setEditCategory(g.category);
    setEditPolarity(g.polarity);
    setEditIcon(g.icon);
  };

  const saveEditDaily = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingDailyId || !editTitle.trim()) return;
    onUpdateDailyGoal(editingDailyId, {
      title: editTitle.trim(),
      description: editDesc.trim() || undefined,
      category: editCategory,
      polarity: editPolarity,
      icon: editIcon,
    });
    setEditingDailyId(null);
  };

  const handleCreatePeriod = (e: React.FormEvent) => {
    e.preventDefault();
    if (!pTitle.trim()) return;
    onAddPeriodGoal({
      period: pPeriod,
      title: pTitle,
      kind: pKind,
      target: pKind === 'checkbox' ? 1 : pTarget,
      linkedDailyGoalId:
        pKind === 'daily_rollup'
          ? pLinkedDailyId || sortedActiveDaily[0]?.id
          : undefined,
      isRecurring: pRecurring,
    });
    setPTitle('');
    setShowAddPeriod(false);
  };

  const startEditPeriod = (pg: PeriodGoal) => {
    setEditingPeriodId(pg.id);
    setEditPeriodTitle(pg.title);
    setEditPeriodTarget(pg.target);
    setEditPeriodRecurring(pg.isRecurring);
  };

  const saveEditPeriod = (e: React.FormEvent, goal: PeriodGoal) => {
    e.preventDefault();
    if (!editPeriodTitle.trim()) return;
    onUpdatePeriodGoal(goal.id, {
      title: editPeriodTitle.trim(),
      target: goal.kind === 'checkbox' ? 1 : Math.max(1, editPeriodTarget),
      isRecurring: editPeriodRecurring,
    });
    setEditingPeriodId(null);
  };

  return (
    <div className="space-y-6">
      {/* Daily Goals CRUD */}
      <section className="rounded-2xl border border-border-stone bg-surface p-5 shadow-xs sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="font-serif text-xl font-semibold text-ink">
              Daily Goals
            </h2>
            <p className="text-xs text-muted">
              Customize, reorder, or archive the habits tracked on your daily sheet.
            </p>
          </div>
          <button
            type="button"
            onClick={() => setShowAddDaily((v) => !v)}
            className="inline-flex items-center gap-1.5 rounded-xl bg-sage px-3.5 py-2 text-xs font-semibold text-white shadow-xs dark:text-paper"
          >
            <Plus className="h-4 w-4" />
            <span>Add Daily Goal</span>
          </button>
        </div>

        {showAddDaily && (
          <form
            onSubmit={handleCreateDaily}
            className="mt-4 space-y-3 rounded-xl border border-border-stone bg-paper p-4"
          >
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <label className="block text-xs font-medium text-muted">
                  Title
                </label>
                <input
                  type="text"
                  required
                  value={newTitle}
                  onChange={(e) => setNewTitle(e.target.value)}
                  placeholder="e.g. Morning sunlight"
                  className="mt-1 w-full rounded-lg border border-border-stone bg-surface px-3 py-1.5 text-base text-ink focus:border-sage focus:outline-none sm:text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-muted">
                  Subtitle / cue (optional)
                </label>
                <input
                  type="text"
                  value={newDesc}
                  onChange={(e) => setNewDesc(e.target.value)}
                  placeholder="e.g. 10 minutes outside after waking"
                  className="mt-1 w-full rounded-lg border border-border-stone bg-surface px-3 py-1.5 text-base text-ink focus:border-sage focus:outline-none sm:text-sm"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
              <div>
                <label className="block text-xs font-medium text-muted">
                  Category
                </label>
                <select
                  value={newCategory}
                  onChange={(e) =>
                    setNewCategory(e.target.value as GoalCategory)
                  }
                  className="mt-1 w-full rounded-lg border border-border-stone bg-surface px-2.5 py-1.5 text-base text-ink focus:border-sage focus:outline-none sm:text-xs"
                >
                  {CATEGORIES.map((c) => (
                    <option key={c.value} value={c.value}>
                      {c.label}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium text-muted">
                  Goal type
                </label>
                <select
                  value={newPolarity}
                  onChange={(e) =>
                    setNewPolarity(e.target.value as GoalPolarity)
                  }
                  className="mt-1 w-full rounded-lg border border-border-stone bg-surface px-2.5 py-1.5 text-base text-ink focus:border-sage focus:outline-none sm:text-xs"
                >
                  <option value="positive">Positive habit (Done / Missed)</option>
                  <option value="avoidance">Avoidance (Avoided / Missed)</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium text-muted">
                  Icon
                </label>
                <select
                  value={newIcon}
                  onChange={(e) => setNewIcon(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-border-stone bg-surface px-2.5 py-1.5 text-base text-ink focus:border-sage focus:outline-none sm:text-xs"
                >
                  {ICON_OPTIONS.map((ic) => (
                    <option key={ic.key} value={ic.key}>
                      {ic.label}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setShowAddDaily(false)}
                className="rounded-lg border border-border-stone px-3 py-1.5 text-xs font-medium text-muted hover:text-ink"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="rounded-lg bg-sage px-3.5 py-1.5 text-xs font-semibold text-white dark:text-paper"
              >
                Create Goal
              </button>
            </div>
          </form>
        )}

        <div className="mt-4 space-y-2">
          {sortedActiveDaily.map((goal, idx) => {
            const isEditing = editingDailyId === goal.id;
            return (
              <div
                key={goal.id}
                className="rounded-xl border border-border-stone bg-paper/60 p-3.5"
              >
                {isEditing ? (
                  <form onSubmit={saveEditDaily} className="space-y-3">
                    <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                      <input
                        type="text"
                        required
                        value={editTitle}
                        onChange={(e) => setEditTitle(e.target.value)}
                        className="rounded-lg border border-border-stone bg-surface px-3 py-1.5 text-base text-ink focus:border-sage focus:outline-none sm:text-sm"
                      />
                      <input
                        type="text"
                        value={editDesc}
                        onChange={(e) => setEditDesc(e.target.value)}
                        placeholder="Subtitle (optional)"
                        className="rounded-lg border border-border-stone bg-surface px-3 py-1.5 text-base text-ink focus:border-sage focus:outline-none sm:text-sm"
                      />
                    </div>
                    <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3">
                      <select
                        value={editCategory}
                        onChange={(e) =>
                          setEditCategory(e.target.value as GoalCategory)
                        }
                        className="rounded-lg border border-border-stone bg-surface px-2.5 py-1.5 text-base text-ink sm:text-xs"
                      >
                        {CATEGORIES.map((c) => (
                          <option key={c.value} value={c.value}>
                            {c.label}
                          </option>
                        ))}
                      </select>
                      <select
                        value={editPolarity}
                        onChange={(e) =>
                          setEditPolarity(e.target.value as GoalPolarity)
                        }
                        className="rounded-lg border border-border-stone bg-surface px-2.5 py-1.5 text-base text-ink sm:text-xs"
                      >
                        <option value="positive">Positive habit</option>
                        <option value="avoidance">Avoidance habit</option>
                      </select>
                      <select
                        value={editIcon}
                        onChange={(e) => setEditIcon(e.target.value)}
                        className="rounded-lg border border-border-stone bg-surface px-2.5 py-1.5 text-base text-ink sm:text-xs"
                      >
                        {ICON_OPTIONS.map((ic) => (
                          <option key={ic.key} value={ic.key}>
                            {ic.label}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div className="flex justify-end gap-2">
                      <button
                        type="button"
                        onClick={() => setEditingDailyId(null)}
                        className="rounded-lg border border-border-stone px-3 py-1 text-xs text-muted hover:text-ink"
                      >
                        Cancel
                      </button>
                      <button
                        type="submit"
                        className="rounded-lg bg-sage px-3 py-1 text-xs font-semibold text-white dark:text-paper"
                      >
                        Save
                      </button>
                    </div>
                  </form>
                ) : (
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-3">
                      <div className="flex h-8 w-8 items-center justify-center rounded-lg border border-border-stone bg-surface text-sage">
                        <GoalIcon name={goal.icon} className="h-4 w-4" />
                      </div>
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="text-sm font-semibold text-ink">
                            {goal.title}
                          </span>
                          <span className="rounded bg-surface-muted px-1.5 py-0.5 text-[10px] text-muted">
                            {goal.category}
                          </span>
                          {goal.polarity === 'avoidance' && (
                            <span className="rounded border border-border-stone px-1.5 py-0.5 text-[10px] text-muted">
                              avoidance
                            </span>
                          )}
                        </div>
                        {goal.description && (
                          <p className="text-xs text-muted">{goal.description}</p>
                        )}
                      </div>
                    </div>

                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        disabled={idx === 0}
                        onClick={() => onReorderDailyGoal(goal.id, 'up')}
                        aria-label="Move up"
                        className="inline-flex h-7 w-7 items-center justify-center rounded-lg border border-border-stone bg-surface text-muted hover:text-ink disabled:opacity-35"
                      >
                        <ArrowUp className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        disabled={idx === sortedActiveDaily.length - 1}
                        onClick={() => onReorderDailyGoal(goal.id, 'down')}
                        aria-label="Move down"
                        className="inline-flex h-7 w-7 items-center justify-center rounded-lg border border-border-stone bg-surface text-muted hover:text-ink disabled:opacity-35"
                      >
                        <ArrowDown className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => startEditDaily(goal)}
                        aria-label="Edit goal"
                        className="inline-flex h-7 w-7 items-center justify-center rounded-lg border border-border-stone bg-surface text-muted hover:text-ink"
                      >
                        <Pencil className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => onToggleArchiveDailyGoal(goal.id)}
                        title="Archive goal"
                        aria-label="Archive goal"
                        className="inline-flex h-7 w-7 items-center justify-center rounded-lg border border-border-stone bg-surface text-muted hover:text-terracotta"
                      >
                        <Archive className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>

        {archivedDaily.length > 0 && (
          <div className="mt-5 border-t border-border-stone pt-4">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-muted">
              Archived Daily Goals ({archivedDaily.length})
            </h3>
            <div className="mt-2 space-y-2">
              {archivedDaily.map((goal) => (
                <div
                  key={goal.id}
                  className="flex items-center justify-between rounded-xl border border-border-stone/70 bg-paper/40 px-3.5 py-2.5 opacity-80"
                >
                  <div className="flex items-center gap-2.5">
                    <GoalIcon name={goal.icon} className="h-4 w-4 text-muted" />
                    <span className="text-sm text-ink">{goal.title}</span>
                  </div>
                  <button
                    type="button"
                    onClick={() => onToggleArchiveDailyGoal(goal.id)}
                    className="inline-flex items-center gap-1 rounded-lg border border-border-stone bg-surface px-2.5 py-1 text-xs font-medium text-ink hover:border-sage hover:text-sage"
                  >
                    <ArchiveRestore className="h-3.5 w-3.5" />
                    <span>Restore</span>
                  </button>
                </div>
              ))}
            </div>
          </div>
        )}
      </section>

      {/* Weekly & Monthly Goals CRUD */}
      <section className="rounded-2xl border border-border-stone bg-surface p-5 shadow-xs sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="font-serif text-xl font-semibold text-ink">
              Weekly &amp; Monthly Goals
            </h2>
            <p className="text-xs text-muted">
              Configure standalone targets or auto-linked rollups from daily habits.
            </p>
          </div>
          <button
            type="button"
            onClick={() => setShowAddPeriod((v) => !v)}
            className="inline-flex items-center gap-1.5 rounded-xl bg-sage px-3.5 py-2 text-xs font-semibold text-white shadow-xs dark:text-paper"
          >
            <Plus className="h-4 w-4" />
            <span>Add Period Goal</span>
          </button>
        </div>

        {showAddPeriod && (
          <form
            onSubmit={handleCreatePeriod}
            className="mt-4 space-y-3 rounded-xl border border-border-stone bg-paper p-4"
          >
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <label className="block text-xs font-medium text-muted">
                  Timeframe
                </label>
                <select
                  value={pPeriod}
                  onChange={(e) => setPPeriod(e.target.value as PeriodType)}
                  className="mt-1 w-full rounded-lg border border-border-stone bg-surface px-2.5 py-1.5 text-base text-ink sm:text-xs"
                >
                  <option value="weekly">Weekly</option>
                  <option value="monthly">Monthly</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium text-muted">
                  Title
                </label>
                <input
                  type="text"
                  required
                  value={pTitle}
                  onChange={(e) => setPTitle(e.target.value)}
                  placeholder="e.g. Cook 5 days this week"
                  className="mt-1 w-full rounded-lg border border-border-stone bg-surface px-3 py-1.5 text-base text-ink focus:border-sage focus:outline-none sm:text-sm"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
              <div>
                <label className="block text-xs font-medium text-muted">
                  Type
                </label>
                <select
                  value={pKind}
                  onChange={(e) => setPKind(e.target.value as PeriodGoalKind)}
                  className="mt-1 w-full rounded-lg border border-border-stone bg-surface px-2.5 py-1.5 text-base text-ink sm:text-xs"
                >
                  <option value="checkbox">Checkbox</option>
                  <option value="count">Count target</option>
                  <option value="daily_rollup">Daily habit rollup</option>
                </select>
              </div>
              {pKind !== 'checkbox' && (
                <div>
                  <label className="block text-xs font-medium text-muted">
                    Target
                  </label>
                  <input
                    type="number"
                    min={1}
                    max={pPeriod === 'weekly' ? 7 : 31}
                    value={pTarget}
                    onChange={(e) =>
                      setPTarget(Math.max(1, Number(e.target.value)))
                    }
                    className="mt-1 w-full rounded-lg border border-border-stone bg-surface px-2.5 py-1.5 text-base text-ink sm:text-xs"
                  />
                </div>
              )}
              {pKind === 'daily_rollup' && (
                <div>
                  <label className="block text-xs font-medium text-muted">
                    Linked daily goal
                  </label>
                  <select
                    value={pLinkedDailyId}
                    onChange={(e) => setPLinkedDailyId(e.target.value)}
                    className="mt-1 w-full rounded-lg border border-border-stone bg-surface px-2.5 py-1.5 text-base text-ink sm:text-xs"
                  >
                    {sortedActiveDaily.map((dg) => (
                      <option key={dg.id} value={dg.id}>
                        {dg.title}
                      </option>
                    ))}
                  </select>
                </div>
              )}
            </div>

            <label className="flex items-center gap-2 text-xs text-muted">
              <input
                type="checkbox"
                checked={pRecurring}
                onChange={(e) => setPRecurring(e.target.checked)}
                className="accent-sage"
              />
              <span>Repeat automatically every period</span>
            </label>

            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setShowAddPeriod(false)}
                className="rounded-lg border border-border-stone px-3 py-1.5 text-xs text-muted hover:text-ink"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="rounded-lg bg-sage px-3.5 py-1.5 text-xs font-semibold text-white dark:text-paper"
              >
                Create Period Goal
              </button>
            </div>
          </form>
        )}

        <div className="mt-4 grid grid-cols-1 gap-4 md:grid-cols-2">
          {(['weekly', 'monthly'] as PeriodType[]).map((period) => {
            const list = periodGoals.filter((g) => g.period === period);
            return (
              <div
                key={period}
                className="rounded-xl border border-border-stone bg-paper/50 p-4"
              >
                <h3 className="text-xs font-semibold uppercase tracking-wider text-muted">
                  {period === 'weekly' ? 'Weekly Goals' : 'Monthly Goals'} (
                  {list.length})
                </h3>
                <div className="mt-3 space-y-2">
                  {list.length === 0 ? (
                    <p className="text-xs text-muted">None configured.</p>
                  ) : (
                    list.map((pg) => {
                      const isEditing = editingPeriodId === pg.id;
                      return (
                        <div
                          key={pg.id}
                          className="rounded-lg border border-border-stone bg-surface p-3"
                        >
                          {isEditing ? (
                            <form
                              onSubmit={(e) => saveEditPeriod(e, pg)}
                              className="space-y-2"
                            >
                              <input
                                type="text"
                                required
                                value={editPeriodTitle}
                                onChange={(e) =>
                                  setEditPeriodTitle(e.target.value)
                                }
                                className="w-full rounded-lg border border-border-stone bg-paper px-2.5 py-1 text-base text-ink sm:text-sm"
                              />
                              <div className="flex flex-wrap items-center justify-between gap-2">
                                {pg.kind !== 'checkbox' && (
                                  <label className="flex items-center gap-1.5 text-xs text-muted">
                                    <span>Target:</span>
                                    <input
                                      type="number"
                                      min={1}
                                      max={pg.period === 'weekly' ? 7 : 31}
                                      value={editPeriodTarget}
                                      onChange={(e) =>
                                        setEditPeriodTarget(
                                          Math.max(1, Number(e.target.value))
                                        )
                                      }
                                      className="w-16 rounded border border-border-stone bg-paper px-2 py-0.5 text-xs text-ink"
                                    />
                                  </label>
                                )}
                                <label className="flex items-center gap-1.5 text-xs text-muted">
                                  <input
                                    type="checkbox"
                                    checked={editPeriodRecurring}
                                    onChange={(e) =>
                                      setEditPeriodRecurring(e.target.checked)
                                    }
                                    className="accent-sage"
                                  />
                                  <span>Recurring</span>
                                </label>
                              </div>
                              <div className="flex justify-end gap-1.5">
                                <button
                                  type="button"
                                  onClick={() => setEditingPeriodId(null)}
                                  className="rounded border border-border-stone px-2.5 py-1 text-xs text-muted"
                                >
                                  Cancel
                                </button>
                                <button
                                  type="submit"
                                  className="rounded bg-sage px-2.5 py-1 text-xs font-semibold text-white dark:text-paper"
                                >
                                  Save
                                </button>
                              </div>
                            </form>
                          ) : (
                            <div className="flex items-center justify-between gap-2">
                              <div>
                                <div className="text-sm font-medium text-ink">
                                  {pg.title}
                                </div>
                                <div className="text-[11px] text-muted">
                                  {pg.kind === 'daily_rollup'
                                    ? `Auto rollup (${pg.target}d)`
                                    : pg.kind === 'count'
                                      ? `Count (${pg.target}x)`
                                      : 'Checkbox'}
                                  {' · '}
                                  {pg.isRecurring ? 'Recurring' : 'One-time'}
                                </div>
                              </div>
                              <div className="flex items-center gap-1">
                                <button
                                  type="button"
                                  onClick={() => startEditPeriod(pg)}
                                  aria-label="Edit period goal"
                                  className="inline-flex h-7 w-7 items-center justify-center rounded-lg border border-border-stone bg-paper text-muted hover:text-ink"
                                >
                                  <Pencil className="h-3.5 w-3.5" />
                                </button>
                                <button
                                  type="button"
                                  onClick={() => onDeletePeriodGoal(pg.id)}
                                  aria-label="Delete period goal"
                                  className="inline-flex h-7 w-7 items-center justify-center rounded-lg border border-border-stone bg-paper text-muted hover:text-terracotta"
                                >
                                  <Trash2 className="h-3.5 w-3.5" />
                                </button>
                              </div>
                            </div>
                          )}
                        </div>
                      );
                    })
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Data Management */}
      <section className="rounded-2xl border border-border-stone bg-surface p-5 shadow-xs sm:p-6">
        <h2 className="font-serif text-xl font-semibold text-ink">
          Data &amp; Backups
        </h2>
        <p className="mt-1 text-xs text-muted">
          Everything lives locally in your browser&apos;s storage. Export JSON backups anytime to safeguard or transfer your journal.
        </p>

        <div className="mt-4 flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={onExportJson}
            className="inline-flex items-center gap-1.5 rounded-xl border border-border-stone bg-paper px-3.5 py-2 text-xs font-semibold text-ink hover:border-sage hover:text-sage"
          >
            <Download className="h-4 w-4" />
            <span>Export JSON Backup</span>
          </button>

          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="inline-flex items-center gap-1.5 rounded-xl border border-border-stone bg-paper px-3.5 py-2 text-xs font-semibold text-ink hover:border-sage hover:text-sage"
          >
            <Upload className="h-4 w-4" />
            <span>Import JSON Backup</span>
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

          {confirmReset ? (
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  onResetDefaults();
                  setConfirmReset(false);
                }}
                className="inline-flex items-center gap-1.5 rounded-xl bg-terracotta px-3.5 py-2 text-xs font-semibold text-white dark:text-paper"
              >
                <RotateCcw className="h-4 w-4" />
                <span>Click to confirm reset</span>
              </button>
              <button
                type="button"
                onClick={() => setConfirmReset(false)}
                className="rounded-xl border border-border-stone px-3 py-2 text-xs text-muted hover:text-ink"
              >
                Cancel
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => setConfirmReset(true)}
              className="inline-flex items-center gap-1.5 rounded-xl border border-terracotta-border bg-terracotta-soft px-3.5 py-2 text-xs font-semibold text-terracotta"
            >
              <RotateCcw className="h-4 w-4" />
              <span>Reset to Defaults</span>
            </button>
          )}
        </div>
      </section>
    </div>
  );
}
