// store/goals.store.ts
import { create } from 'zustand';
import { VisibilityMode } from '../shared/types/privacy';

export type GoalCategory = 'spiritual' | 'health' | 'financial' | 'education' | 'family' | 'personal';
export type GoalStatus = 'active' | 'completed' | 'paused';

export interface GoalMilestone {
  id: string;
  title: string;
  done: boolean;
}

export interface Goal {
  id: string;
  title: string;
  description?: string;
  category: GoalCategory;
  status: GoalStatus;
  progress: number; // 0-100
  target: number;
  current: number;
  unit: string;
  deadline?: string;
  visibility: VisibilityMode;
  ownerId: string;
  milestones: GoalMilestone[];
  icon: string;
  createdAt: number;
}

interface GoalsState {
  goals: Goal[];
  selectedCategory: GoalCategory | 'all';

  setSelectedCategory: (cat: GoalCategory | 'all') => void;
  addGoal: (goal: Omit<Goal, 'id' | 'createdAt' | 'progress'>) => void;
  updateProgress: (id: string, current: number) => void;
  toggleMilestone: (goalId: string, milestoneId: string) => void;
  deleteGoal: (id: string) => void;
  setGoals: (goals: Goal[]) => void;
  clearAll: () => void;
}

export const useGoalsStore = create<GoalsState>((set) => ({
  goals: [],
  selectedCategory: 'all',

  setSelectedCategory: (cat) => set({ selectedCategory: cat }),
  setGoals: (goals) => set({ goals }),
  clearAll: () => set({ goals: [] }),

  addGoal: (goal) =>
    set((state) => ({
      goals: [
        {
          ...goal,
          id: Date.now().toString(),
          createdAt: Date.now(),
          progress: goal.target > 0 ? Math.round((goal.current / goal.target) * 100) : 0,
        },
        ...state.goals,
      ],
    })),

  updateProgress: (id, current) =>
    set((state) => ({
      goals: state.goals.map((g) =>
        g.id === id
          ? {
              ...g,
              current,
              progress: g.target > 0 ? Math.round((current / g.target) * 100) : 0,
              status: current >= g.target ? 'completed' : g.status,
            }
          : g
      ),
    })),

  toggleMilestone: (goalId, milestoneId) =>
    set((state) => ({
      goals: state.goals.map((g) =>
        g.id === goalId
          ? {
              ...g,
              milestones: g.milestones.map((m) =>
                m.id === milestoneId ? { ...m, done: !m.done } : m
              ),
            }
          : g
      ),
    })),

  deleteGoal: (id) =>
    set((state) => ({ goals: state.goals.filter((g) => g.id !== id) })),
}));
