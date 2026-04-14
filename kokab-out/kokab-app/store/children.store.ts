// store/children.store.ts
import { create } from 'zustand';

// ── Types ─────────────────────────────────────────────────────────────────────

export type ChildGender = 'male' | 'female';

export interface GrowthRecord {
  id:     string;
  date:   string;  // YYYY-MM-DD
  weight: number;  // kg
  height: number;  // cm
  notes:  string;
}

export interface Vaccine {
  id:      string;
  name:    string;
  dueDate: string;  // YYYY-MM-DD
  done:    boolean;
  doneAt:  string | null;
  notes:   string;
}

export interface Child {
  id:           string;
  coupleId:     string;
  name:         string;
  gender:       ChildGender;
  birthdate:    string;     // YYYY-MM-DD
  avatar:       string | null;
  bloodType:    string | null;
  notes:        string;
  growth:       GrowthRecord[];
  vaccines:     Vaccine[];
  achievements: string[];
  createdAt:    number;
}

// ── State ─────────────────────────────────────────────────────────────────────

interface ChildrenState {
  children:        Child[];
  selectedChildId: string | null;
  isLoading:       boolean;

  setChildren:      (c: Child[]) => void;
  addChild:         (c: Child) => void;
  updateChild:      (id: string, patch: Partial<Child>) => void;
  deleteChild:      (id: string) => void;
  setSelectedChild: (id: string | null) => void;
  addGrowthRecord:  (childId: string, record: GrowthRecord) => void;
  updateVaccine:    (childId: string, vaccineId: string, done: boolean) => void;
  addVaccine:       (childId: string, vaccine: Vaccine) => void;
  setLoading:       (v: boolean) => void;

  // Derived
  getSelectedChild:     () => Child | null;
  getDaysUntilBirthday: (birthdate: string) => number;
}

// ── Store ─────────────────────────────────────────────────────────────────────

export const useChildrenStore = create<ChildrenState>((set, get) => ({
  children:        [],
  selectedChildId: null,
  isLoading:       false,

  setChildren:      (children) => set({ children }),
  addChild:         (c)        => set((s) => ({ children: [...s.children, c] })),
  updateChild:      (id, patch)=> set((s) => ({
    children: s.children.map((c) => (c.id === id ? { ...c, ...patch } : c)),
  })),
  deleteChild:      (id)       => set((s) => ({
    children: s.children.filter((c) => c.id !== id),
  })),
  setSelectedChild: (id)       => set({ selectedChildId: id }),
  setLoading:       (v)        => set({ isLoading: v }),
  clearAll:         ()         => set({ children: [], selectedChildId: null }),

  addGrowthRecord: (childId, record) => set((s) => ({
    children: s.children.map((c) =>
      c.id === childId ? { ...c, growth: [...c.growth, record] } : c
    ),
  })),

  updateVaccine: (childId, vaccineId, done) => set((s) => ({
    children: s.children.map((c) =>
      c.id === childId
        ? {
            ...c,
            vaccines: c.vaccines.map((v) =>
              v.id === vaccineId
                ? { ...v, done, doneAt: done ? new Date().toISOString() : null }
                : v
            ),
          }
        : c
    ),
  })),

  addVaccine: (childId, vaccine) => set((s) => ({
    children: s.children.map((c) =>
      c.id === childId ? { ...c, vaccines: [...c.vaccines, vaccine] } : c
    ),
  })),

  getSelectedChild: () => {
    const { children, selectedChildId } = get();
    return children.find((c) => c.id === selectedChildId) ?? null;
  },

  getDaysUntilBirthday: (birthdate) => {
    const today = new Date();
    const bday  = new Date(birthdate);
    const next  = new Date(today.getFullYear(), bday.getMonth(), bday.getDate());
    if (next < today) next.setFullYear(today.getFullYear() + 1);
    return Math.ceil((next.getTime() - today.getTime()) / 86400000);
  },
}));
