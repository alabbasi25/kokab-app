// store/achievements.store.ts
import { create } from 'zustand';

export type AchievementCategory =
  | 'religious' | 'tasks' | 'health' | 'finance'
  | 'communication' | 'romance' | 'reading' | 'goals';

export interface Achievement {
  id:          string;
  title:       string;
  description: string;
  icon:        string;
  category:    AchievementCategory;
  xpReward:    number;
  target:      number;
  current:     number;
  unlocked:    boolean;
  unlockedAt?: string;
}

interface AchievementsState {
  achievements: Achievement[];
  isLoading:    boolean;

  setAchievements: (items: Achievement[]) => void;
  updateProgress:  (id: string, current: number) => void;
  unlock:          (id: string) => void;
  setLoading:      (v: boolean) => void;

  getUnlocked: () => Achievement[];
  getLocked:   () => Achievement[];
  getTotalXP:  () => number;
  clearAll:    () => void;
}

const DEFAULT_ACHIEVEMENTS: Achievement[] = [
  {
    id: 'ach_fajr_30',
    title: 'الفجر الدائم',
    description: '30 يومًا متتالية بصلاة الفجر',
    icon: '🌅',
    category: 'religious',
    xpReward: 500,
    target: 30,
    current: 0,
    unlocked: false,
  },
  {
    id: 'ach_quran_100',
    title: 'قارئ القرآن',
    description: 'اقرأ القرآن 100 يوم متتالية',
    icon: '📖',
    category: 'religious',
    xpReward: 1000,
    target: 100,
    current: 0,
    unlocked: false,
  },
  {
    id: 'ach_tasks_50',
    title: 'المنجز',
    description: 'أنجز 50 مهمة',
    icon: '✅',
    category: 'tasks',
    xpReward: 300,
    target: 50,
    current: 0,
    unlocked: false,
  },
  {
    id: 'ach_tasks_200',
    title: 'مدير الوقت',
    description: 'أنجز 200 مهمة',
    icon: '⏰',
    category: 'tasks',
    xpReward: 800,
    target: 200,
    current: 0,
    unlocked: false,
  },
  {
    id: 'ach_water_30',
    title: 'مشروع الماء',
    description: 'اشرب الماء يومياً 30 يوم متتالية',
    icon: '💧',
    category: 'health',
    xpReward: 400,
    target: 30,
    current: 0,
    unlocked: false,
  },
  {
    id: 'ach_books_5',
    title: 'القارئ',
    description: 'اقرأ 5 كتب',
    icon: '📚',
    category: 'reading',
    xpReward: 600,
    target: 5,
    current: 0,
    unlocked: false,
  },
  {
    id: 'ach_books_12',
    title: 'عاشق الكتب',
    description: 'اقرأ 12 كتاب في سنة',
    icon: '🏛️',
    category: 'reading',
    xpReward: 1200,
    target: 12,
    current: 0,
    unlocked: false,
  },
  {
    id: 'ach_goals_5',
    title: 'صاحب الأهداف',
    description: 'أكمل 5 أهداف',
    icon: '🏆',
    category: 'goals',
    xpReward: 700,
    target: 5,
    current: 0,
    unlocked: false,
  },
  {
    id: 'ach_saving_1000',
    title: 'المدّخر الذكي',
    description: 'وفّر 1000 ريال',
    icon: '💰',
    category: 'finance',
    xpReward: 500,
    target: 1000,
    current: 0,
    unlocked: false,
  },
  {
    id: 'ach_romance_match',
    title: 'قلب واحد',
    description: 'تطابقا في التصنيف الرومانسي 10 مرات',
    icon: '💕',
    category: 'romance',
    xpReward: 600,
    target: 10,
    current: 0,
    unlocked: false,
  },
  {
    id: 'ach_memories_10',
    title: 'حارس الذكريات',
    description: 'سجّل 10 ذكريات',
    icon: '📸',
    category: 'communication',
    xpReward: 400,
    target: 10,
    current: 0,
    unlocked: false,
  },
  {
    id: 'ach_azkar_shared_20',
    title: 'الذاكران',
    description: 'أقيما 20 جلسة ذكر مشتركة',
    icon: '🤲',
    category: 'religious',
    xpReward: 800,
    target: 20,
    current: 0,
    unlocked: false,
  },
];

export const useAchievementsStore = create<AchievementsState>((set, get) => ({
  achievements: DEFAULT_ACHIEVEMENTS,
  isLoading:    false,

  setAchievements: (achievements) => set({ achievements }),

  updateProgress: (id, current) =>
    set((s) => ({
      achievements: s.achievements.map((a) => {
        if (a.id !== id) return a;
        const justUnlocked = current >= a.target && !a.unlocked;
        return {
          ...a,
          current:    Math.min(current, a.target),
          unlocked:   a.unlocked || justUnlocked,
          unlockedAt: justUnlocked ? new Date().toISOString() : a.unlockedAt,
        };
      }),
    })),

  unlock: (id) =>
    set((s) => ({
      achievements: s.achievements.map((a) =>
        a.id === id
          ? { ...a, unlocked: true, current: a.target, unlockedAt: new Date().toISOString() }
          : a
      ),
    })),

  setLoading: (v) => set({ isLoading: v }),
  clearAll:   ()  => set({ achievements: [] }),

  getUnlocked: () => get().achievements.filter((a) => a.unlocked),
  getLocked:   () => get().achievements.filter((a) => !a.unlocked),
  getTotalXP:  () =>
    get().achievements
      .filter((a) => a.unlocked)
      .reduce((sum, a) => sum + a.xpReward, 0),
}));
