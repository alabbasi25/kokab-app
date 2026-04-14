// store/religious.store.ts
import { create } from 'zustand';

export interface DhikrItem {
  id:       string;
  text:     string;
  count:    number;   // required count
  category: string;
}

export interface DhikrProgress {
  [dhikrId: string]: number; // current count for each dhikr
}

interface ReligiousState {
  // Azkar list from API
  morningAzkar: DhikrItem[];
  eveningAzkar: DhikrItem[];

  // Solo session state
  activeType:     'morning' | 'evening' | null;
  currentDhikrIdx: number;
  myProgress:     DhikrProgress;

  // Shared session state
  sharedSessionId:   string | null;
  sharedSessionActive: boolean;
  partnerProgress:   DhikrProgress;
  partnerOnline:     boolean;

  // AI text
  aiGreeting: string | null;

  // Actions
  setAzkar:           (type: 'morning' | 'evening', items: DhikrItem[]) => void;
  startSoloSession:   (type: 'morning' | 'evening') => void;
  tap:                (dhikrId: string) => void;
  nextDhikr:          () => void;
  resetSession:       () => void;
  setSharedSession:   (sessionId: string | null) => void;
  setPartnerProgress: (progress: DhikrProgress) => void;
  setPartnerOnline:   (online: boolean) => void;
  setAiGreeting:      (text: string) => void;
}

export const useReligiousStore = create<ReligiousState>((set, get) => ({
  morningAzkar:        [],
  eveningAzkar:        [],
  activeType:          null,
  currentDhikrIdx:     0,
  myProgress:          {},
  sharedSessionId:     null,
  sharedSessionActive: false,
  partnerProgress:     {},
  partnerOnline:       false,
  aiGreeting:          null,

  setAzkar: (type, items) =>
    set(type === 'morning' ? { morningAzkar: items } : { eveningAzkar: items }),

  startSoloSession: (type) =>
    set({ activeType: type, currentDhikrIdx: 0, myProgress: {} }),

  tap: (dhikrId) => {
    const { myProgress, activeType, currentDhikrIdx, morningAzkar, eveningAzkar } = get();
    const list = activeType === 'morning' ? morningAzkar : eveningAzkar;
    const dhikr = list[currentDhikrIdx];
    if (!dhikr || dhikr.id !== dhikrId) return;

    const current = (myProgress[dhikrId] ?? 0) + 1;
    const newProgress = { ...myProgress, [dhikrId]: current };
    set({ myProgress: newProgress });

    // Auto-advance when count reached
    if (current >= dhikr.count) {
      setTimeout(() => {
        const { currentDhikrIdx: idx } = get();
        if (idx < list.length - 1) {
          set({ currentDhikrIdx: idx + 1 });
        }
      }, 600);
    }
  },

  nextDhikr: () => {
    const { currentDhikrIdx, activeType, morningAzkar, eveningAzkar } = get();
    const list = activeType === 'morning' ? morningAzkar : eveningAzkar;
    if (currentDhikrIdx < list.length - 1) {
      set({ currentDhikrIdx: currentDhikrIdx + 1 });
    }
  },

  resetSession: () =>
    set({ activeType: null, currentDhikrIdx: 0, myProgress: {}, sharedSessionId: null, sharedSessionActive: false }),

  setSharedSession: (sessionId) =>
    set({ sharedSessionId: sessionId, sharedSessionActive: !!sessionId }),

  setPartnerProgress: (progress) =>
    set({ partnerProgress: progress }),

  setPartnerOnline: (online) =>
    set({ partnerOnline: online }),

  setAiGreeting: (text) =>
    set({ aiGreeting: text }),
  clearAll: () => set({ morningAzkar: [], eveningAzkar: [], myProgress: {}, partnerProgress: {}, sharedSessionId: null, sharedSessionActive: false }),
}));
