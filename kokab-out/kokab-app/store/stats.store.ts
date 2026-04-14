// store/stats.store.ts
import { create } from 'zustand';

// ── Types ─────────────────────────────────────────────────────────────────────

export interface WeeklyActivity {
  day:   string;   // 'الأحد' | 'الاثنين' | ...
  tasks: number;
  azkar: number;
  mood:  number;   // 1-5
}

export interface CategoryStat {
  label: string;
  count: number;
  color: string;
  icon:  string;
}

export interface CoupleStats {
  daysTogether:        number;
  tasksCompletedTotal: number;
  tasksCompletedMine:  number;
  goalsActive:         number;
  goalsCompleted:      number;
  memoriesCount:       number;
  childrenCount:       number;
  azkarSessionsTotal:  number;
  problemsResolved:    number;
  booksRead:           number;
  financeSaved:        number;
  healthStreak:        number;
  level:               number;
  xp:                  number;
  xpToNextLevel:       number;
}

// ── State ─────────────────────────────────────────────────────────────────────

interface StatsState {
  coupleStats:    CoupleStats | null;
  weeklyActivity: WeeklyActivity[];
  categoryStats:  CategoryStat[];
  aiInsight:      string | null;
  insightLoading: boolean;
  isLoading:      boolean;
  lastFetched:    number | null;

  setCoupleStats:    (s: CoupleStats) => void;
  setWeeklyActivity: (w: WeeklyActivity[]) => void;
  setCategoryStats:  (c: CategoryStat[]) => void;
  setAiInsight:      (text: string | null) => void;
  setInsightLoading: (v: boolean) => void;
  setLoading:        (v: boolean) => void;
  setLastFetched:    (ts: number) => void;
}

// ── Store ─────────────────────────────────────────────────────────────────────

export const useStatsStore = create<StatsState>((set) => ({
  coupleStats:    null,
  weeklyActivity: [],
  categoryStats:  [],
  aiInsight:      null,
  insightLoading: false,
  isLoading:      false,
  lastFetched:    null,

  setCoupleStats:    (coupleStats)    => set({ coupleStats }),
  setWeeklyActivity: (weeklyActivity) => set({ weeklyActivity }),
  setCategoryStats:  (categoryStats)  => set({ categoryStats }),
  setAiInsight:      (text)           => set({ aiInsight: text }),
  setInsightLoading: (v)              => set({ insightLoading: v }),
  setLoading:        (v)              => set({ isLoading: v }),
  setLastFetched:    (ts)             => set({ lastFetched: ts }),
  clearAll:          ()               => set({ coupleStats: null, weeklyActivity: [], categoryStats: [], aiInsight: null }),
}));
