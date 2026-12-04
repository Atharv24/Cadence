export type CheckInStatus = 'unlogged' | 'done' | 'missed';

export type GoalPolarity = 'positive' | 'avoidance';

export type GoalCategory =
  | 'nutrition'
  | 'hygiene'
  | 'home'
  | 'wellness'
  | 'focus';

export interface DailyGoal {
  id: string;
  title: string;
  description?: string;
  category: GoalCategory;
  polarity: GoalPolarity;
  icon: string;
  order: number;
  archived: boolean;
  createdAt: string;
}

export interface DayLog {
  date: string;
  statuses: Record<string, CheckInStatus>;
  note: string;
}

export type PeriodType = 'weekly' | 'monthly';

export type PeriodGoalKind = 'checkbox' | 'count' | 'daily_rollup';

export interface PeriodGoal {
  id: string;
  period: PeriodType;
  title: string;
  kind: PeriodGoalKind;
  target: number;
  linkedDailyGoalId?: string;
  isRecurring: boolean;
  periodKey?: string;
  archived: boolean;
  createdAt: string;
}

export interface AppState {
  version: 1;
  dailyGoals: DailyGoal[];
  dayLogs: Record<string, DayLog>;
  periodGoals: PeriodGoal[];
  periodProgress: Record<string, number>;
  theme: 'light' | 'dark';
}
