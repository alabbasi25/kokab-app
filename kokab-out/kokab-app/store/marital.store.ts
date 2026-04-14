// store/marital.store.ts
import { create } from 'zustand';
import { VisibilityMode } from '../shared/types/privacy';

// ── Types ─────────────────────────────────────────────────────────────────────

export type RomanceCategory =
  | 'games'
  | 'romance'
  | 'entertainment'
  | 'questions'
  | 'jokes'
  | 'ideas';

export interface Problem {
  id:          string;
  title:       string;
  notes:       string;
  visibility:  VisibilityMode;
  aiAdvice:    string | null;
  resolved:    boolean;
  createdAt:   number;
}

export interface ArbitrationRecord {
  id:        string;
  topic:     string;
  verdict:   string;
  createdAt: string;
}

// ── State ─────────────────────────────────────────────────────────────────────

interface MaritalState {
  // ── Romance tab ──────────────────────────────────────────────────
  myCategory:          RomanceCategory | null;
  partnerCategory:     RomanceCategory | null;
  aiSuggestion:        string | null;
  aiSuggestionLoading: boolean;
  waitingForPartner:   boolean;
  loveMessage:         string;

  // ── Arbitration ──────────────────────────────────────────────────
  arbitrationActive:     boolean;
  arbitrationTopic:      string;
  myStorySubmitted:      boolean;
  partnerStorySubmitted: boolean;
  arbitrationProcessing: boolean;
  verdict:               string | null;
  arbitrationHistory:    ArbitrationRecord[];

  // ── Problems ─────────────────────────────────────────────────────
  problems:  Problem[];
  isLoading: boolean;

  // ── Actions ──────────────────────────────────────────────────────
  setMyCategory:             (cat: RomanceCategory | null) => void;
  setPartnerCategory:        (cat: RomanceCategory | null) => void;
  setAiSuggestion:           (text: string | null) => void;
  setAiSuggestionLoading:    (v: boolean) => void;
  setWaitingForPartner:      (v: boolean) => void;
  setLoveMessage:            (msg: string) => void;

  startArbitration:          (topic: string) => void;
  setMyStorySubmitted:       (v: boolean) => void;
  setPartnerStorySubmitted:  (v: boolean) => void;
  setArbitrationProcessing:  (v: boolean) => void;
  setVerdict:                (text: string) => void;
  resetArbitration:          () => void;
  addArbitrationRecord:      (record: ArbitrationRecord) => void;

  setProblems:               (p: Problem[]) => void;
  addProblem:                (p: Problem) => void;
  updateProblem:             (id: string, patch: Partial<Problem>) => void;
  deleteProblem:             (id: string) => void;
  setLoading:                (v: boolean) => void;
  resetRomance:              () => void;
}

// ── Store ─────────────────────────────────────────────────────────────────────

export const useMaritalStore = create<MaritalState>((set) => ({
  myCategory:            null,
  partnerCategory:       null,
  aiSuggestion:          null,
  aiSuggestionLoading:   false,
  waitingForPartner:     false,
  loveMessage:           '',

  arbitrationActive:     false,
  arbitrationTopic:      '',
  myStorySubmitted:      false,
  partnerStorySubmitted: false,
  arbitrationProcessing: false,
  verdict:               null,
  arbitrationHistory:    [],

  problems:  [],
  isLoading: false,

  setMyCategory:           (cat)  => set({ myCategory: cat, waitingForPartner: !!cat }),
  setPartnerCategory:      (cat)  => set({ partnerCategory: cat }),
  setAiSuggestion:         (text) => set({ aiSuggestion: text }),
  setAiSuggestionLoading:  (v)    => set({ aiSuggestionLoading: v }),
  setWaitingForPartner:    (v)    => set({ waitingForPartner: v }),
  setLoveMessage:          (msg)  => set({ loveMessage: msg }),

  startArbitration: (topic) => set({
    arbitrationActive:     true,
    arbitrationTopic:      topic,
    myStorySubmitted:      false,
    partnerStorySubmitted: false,
    verdict:               null,
    arbitrationProcessing: false,
  }),
  setMyStorySubmitted:     (v)    => set({ myStorySubmitted: v }),
  setPartnerStorySubmitted:(v)    => set({ partnerStorySubmitted: v }),
  setArbitrationProcessing:(v)    => set({ arbitrationProcessing: v }),
  setVerdict:              (text) => set({ verdict: text, arbitrationProcessing: false }),
  resetArbitration:        ()     => set({
    arbitrationActive:     false,
    arbitrationTopic:      '',
    verdict:               null,
    myStorySubmitted:      false,
    partnerStorySubmitted: false,
  }),
  addArbitrationRecord: (r) => set((s) => ({
    arbitrationHistory: [r, ...s.arbitrationHistory],
  })),

  setProblems:   (problems) => set({ problems }),
  addProblem:    (p)        => set((s) => ({ problems: [p, ...s.problems] })),
  updateProblem: (id, patch)=> set((s) => ({
    problems: s.problems.map((p) => (p.id === id ? { ...p, ...patch } : p)),
  })),
  deleteProblem: (id)       => set((s) => ({
    problems: s.problems.filter((p) => p.id !== id),
  })),
  setLoading:    (v)        => set({ isLoading: v }),
  clearAll:      ()         => set({ problems: [], arbitrationHistory: [], myCategory: null, partnerCategory: null, aiSuggestion: null }),
  resetRomance:  ()         => set({
    myCategory:   null,
    partnerCategory: null,
    aiSuggestion: null,
    waitingForPartner: false,
  }),
}));
