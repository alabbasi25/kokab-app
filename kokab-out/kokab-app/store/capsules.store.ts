// store/capsules.store.ts
import { create } from 'zustand';
import { VisibilityMode } from '../shared/types/privacy';

// ── Types ─────────────────────────────────────────────────────────────────────

export type CapsuleStatus = 'locked' | 'ready' | 'opened';

export interface Capsule {
  id:          string;
  coupleId:    string;
  ownerId:     string;
  title:       string;
  message:     string;
  imageUrl:    string | null;
  openDate:    string;          // ISO 8601
  opened:      boolean;
  openedAt:    string | null;
  visibility:  VisibilityMode;
  aiSuggested: boolean;
  occasion:    string;
  createdAt:   number;
}

// ── State ─────────────────────────────────────────────────────────────────────

interface CapsulesState {
  capsules:          Capsule[];
  selectedId:        string | null;
  aiDraft:           string | null;
  aiDraftLoading:    boolean;
  isLoading:         boolean;

  setCapsules:       (c: Capsule[]) => void;
  addCapsule:        (c: Capsule) => void;
  updateCapsule:     (id: string, patch: Partial<Capsule>) => void;
  deleteCapsule:     (id: string) => void;
  setSelectedId:     (id: string | null) => void;
  setAiDraft:        (text: string | null) => void;
  setAiDraftLoading: (v: boolean) => void;
  setLoading:        (v: boolean) => void;

  // Derived helpers
  getStatus:         (capsule: Capsule) => CapsuleStatus;
  getReadyCapsules:  () => Capsule[];
  getLockedCapsules: () => Capsule[];
  getOpenedCapsules: () => Capsule[];
}

// ── Store ─────────────────────────────────────────────────────────────────────

export const useCapsulesStore = create<CapsulesState>((set, get) => ({
  capsules:        [],
  selectedId:      null,
  aiDraft:         null,
  aiDraftLoading:  false,
  isLoading:       false,

  setCapsules:       (capsules)  => set({ capsules }),
  addCapsule:        (c)         => set((s) => ({ capsules: [c, ...s.capsules] })),
  updateCapsule:     (id, patch) => set((s) => ({
    capsules: s.capsules.map((c) => (c.id === id ? { ...c, ...patch } : c)),
  })),
  deleteCapsule:     (id)        => set((s) => ({
    capsules: s.capsules.filter((c) => c.id !== id),
  })),
  setSelectedId:     (id)        => set({ selectedId: id }),
  setAiDraft:        (text)      => set({ aiDraft: text }),
  setAiDraftLoading: (v)         => set({ aiDraftLoading: v }),
  setLoading:        (v)         => set({ isLoading: v }),
  clearAll:          ()          => set({ capsules: [] }),

  getStatus: (capsule) => {
    if (capsule.opened) return 'opened';
    if (new Date(capsule.openDate) <= new Date()) return 'ready';
    return 'locked';
  },

  getReadyCapsules: () => {
    const now = new Date();
    return get().capsules.filter((c) => !c.opened && new Date(c.openDate) <= now);
  },

  getLockedCapsules: () => {
    const now = new Date();
    return get().capsules.filter((c) => !c.opened && new Date(c.openDate) > now);
  },

  getOpenedCapsules: () => get().capsules.filter((c) => c.opened),
}));
