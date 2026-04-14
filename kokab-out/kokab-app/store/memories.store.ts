// store/memories.store.ts
import { create } from 'zustand';
import { VisibilityMode } from '../shared/types/privacy';

// ── Types ─────────────────────────────────────────────────────────────────────

export type MemoryCategory =
  | 'romantic'
  | 'trip'
  | 'achievement'
  | 'family'
  | 'funny'
  | 'religious';

export interface Memory {
  id:          string;
  coupleId:    string;
  title:       string;
  description: string;
  imageUrl:    string | null;
  category:    MemoryCategory;
  rating:      1 | 2 | 3 | 4 | 5;
  visibility:  VisibilityMode;
  ownerId:     string;
  createdAt:   number;
}

// ── State ─────────────────────────────────────────────────────────────────────

interface MemoriesState {
  memories:         Memory[];
  filter:           'all' | 'shared' | 'mine';
  aiNarrative:      string | null;
  narrativeLoading: boolean;
  isLoading:        boolean;

  setMemories:        (m: Memory[]) => void;
  addMemory:          (m: Memory) => void;
  removeMemory:       (id: string) => void;
  updateMemory:       (id: string, patch: Partial<Memory>) => void;
  setFilter:          (f: 'all' | 'shared' | 'mine') => void;
  setNarrative:       (text: string | null) => void;
  setNarrativeLoading:(v: boolean) => void;
  setLoading:         (v: boolean) => void;
  clearAll: () => void;

  // Derived
  getFiltered: (myUid: string) => Memory[];
}

// ── Store ─────────────────────────────────────────────────────────────────────

export const useMemoriesStore = create<MemoriesState>((set, get) => ({
  memories:         [],
  filter:           'all',
  aiNarrative:      null,
  narrativeLoading: false,
  isLoading:        false,

  setMemories:        (memories) => set({ memories }),
  addMemory:          (m)        => set((s) => ({ memories: [m, ...s.memories] })),
  removeMemory:       (id)       => set((s) => ({
    memories: s.memories.filter((m) => m.id !== id),
  })),
  updateMemory:       (id, patch)=> set((s) => ({
    memories: s.memories.map((m) => (m.id === id ? { ...m, ...patch } : m)),
  })),
  setFilter:          (filter)   => set({ filter }),
  setNarrative:       (text)     => set({ aiNarrative: text }),
  setNarrativeLoading:(v)        => set({ narrativeLoading: v }),
  setLoading:         (v)        => set({ isLoading: v }),
  clearAll: () => set({ memories: [], aiNarrative: null }),

  getFiltered: (myUid) => {
    const { memories, filter } = get();
    if (filter === 'shared') return memories.filter((m) => m.visibility === 'shared');
    if (filter === 'mine')   return memories.filter((m) => m.ownerId === myUid);
    return memories;
  },
}));
