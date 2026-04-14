// store/health.store.ts
import { create } from 'zustand';

export interface WaterEntry {
  time: string;
  cups: number;
}

export interface Exercise {
  id: string;
  name: string;
  duration: number;
  icon: string;
  completed: boolean;
}

export interface NutritionEntry {
  id: string;
  meal: 'breakfast' | 'lunch' | 'dinner' | 'snack';
  title: string;
  calories: number;
  time: string;
}

interface HealthState {
  waterCups: number;
  waterGoal: number;
  waterLog: WaterEntry[];
  exercises: Exercise[];
  nutrition: NutritionEntry[];
  selectedTab: 'exercise' | 'nutrition' | 'water' | 'general';
  weeklyExerciseDays: boolean[];

  setSelectedTab: (tab: HealthState['selectedTab']) => void;
  addWater: (cups?: number) => void;
  removeWater: () => void;
  toggleExercise: (id: string) => void;
  addNutrition: (entry: Omit<NutritionEntry, 'id'>) => void;
  setExercises: (exercises: Exercise[]) => void;
  setNutrition: (nutrition: NutritionEntry[]) => void;
  clearAll: () => void;
}

export const useHealthStore = create<HealthState>((set) => ({
  waterCups: 0,
  waterGoal: 8,
  waterLog: [],
  exercises: [],
  nutrition: [],
  selectedTab: 'water',
  weeklyExerciseDays: [false, false, false, false, false, false, false],

  setSelectedTab: (tab) => set({ selectedTab: tab }),
  setExercises: (exercises) => set({ exercises }),
  setNutrition: (nutrition) => set({ nutrition }),
  clearAll: () => set({ waterCups: 0, waterLog: [], exercises: [], nutrition: [], weeklyExerciseDays: [false,false,false,false,false,false,false] }),

  addWater: (cups = 1) =>
    set((state) => {
      const newCups = Math.min(state.waterCups + cups, state.waterGoal + 4);
      const now = new Date();
      const time = `${now.getHours().toString().padStart(2,'0')}:${now.getMinutes().toString().padStart(2,'0')}`;
      return { waterCups: newCups, waterLog: [...state.waterLog, { time, cups }] };
    }),

  removeWater: () =>
    set((state) => ({
      waterCups: Math.max(0, state.waterCups - 1),
      waterLog: state.waterLog.slice(0, -1),
    })),

  toggleExercise: (id) =>
    set((state) => ({
      exercises: state.exercises.map((e) =>
        e.id === id ? { ...e, completed: !e.completed } : e
      ),
    })),

  addNutrition: (entry) =>
    set((state) => ({
      nutrition: [...state.nutrition, { ...entry, id: Date.now().toString() }],
    })),
}));
