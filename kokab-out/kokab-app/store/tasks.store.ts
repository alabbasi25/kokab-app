// store/tasks.store.ts
import { create } from 'zustand';
import { VisibilityMode } from '../shared/types/privacy';

export type TaskCategory = 'worship' | 'work' | 'home' | 'personal';
export type RepeatType = 'none' | 'daily' | 'weekly' | 'monthly';

export interface Task {
  id: string;
  title: string;
  category: TaskCategory;
  time?: string;
  repeat: RepeatType;
  completed: boolean;
  visibility: VisibilityMode;
  ownerId: string;
  date: string; // YYYY-MM-DD
  createdAt: number;
}

export interface Prayer {
  name: string;
  arabicName: string;
  time: string;
  done: boolean;
}

interface TasksState {
  tasks: Task[];
  prayers: Prayer[];
  selectedDate: string;

  setSelectedDate: (date: string) => void;
  addTask: (task: Omit<Task, 'id' | 'createdAt'>) => void;
  toggleTask: (id: string) => void;
  togglePrayer: (name: string) => void;
  deleteTask: (id: string) => void;
  setTasks: (tasks: Task[]) => void;
  clearAll: () => void;
}

const todayStr = () => new Date().toISOString().split('T')[0];

const DEFAULT_PRAYERS: Prayer[] = [
  { name: 'fajr',    arabicName: 'الفجر',   time: '05:20', done: false },
  { name: 'dhuhr',   arabicName: 'الظهر',   time: '12:30', done: false },
  { name: 'asr',     arabicName: 'العصر',   time: '03:45', done: false },
  { name: 'maghrib', arabicName: 'المغرب',  time: '06:10', done: false },
  { name: 'isha',    arabicName: 'العشاء',  time: '07:45', done: false },
];

export const useTasksStore = create<TasksState>((set) => ({
  tasks: [],
  prayers: DEFAULT_PRAYERS,
  selectedDate: todayStr(),

  setSelectedDate: (date) => set({ selectedDate: date }),
  setTasks: (tasks) => set({ tasks }),
  clearAll: () => set({ tasks: [], prayers: DEFAULT_PRAYERS }),

  addTask: (task) =>
    set((state) => ({
      tasks: [
        ...state.tasks,
        { ...task, id: Date.now().toString(), createdAt: Date.now() },
      ],
    })),

  toggleTask: (id) =>
    set((state) => ({
      tasks: state.tasks.map((t) =>
        t.id === id ? { ...t, completed: !t.completed } : t
      ),
    })),

  togglePrayer: (name) =>
    set((state) => ({
      prayers: state.prayers.map((p) =>
        p.name === name ? { ...p, done: !p.done } : p
      ),
    })),

  deleteTask: (id) =>
    set((state) => ({ tasks: state.tasks.filter((t) => t.id !== id) })),
}));
