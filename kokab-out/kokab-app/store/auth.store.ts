// store/auth.store.ts
import { create } from 'zustand';
import type { KokabUser } from '../shared/types/user';

// Re-export for convenience across the app
export type { KokabUser };

interface AuthState {
  user:        KokabUser | null;
  isLoading:   boolean;
  isReady:     boolean;
  firebaseUid: string | null;

  setUser:        (user: KokabUser | null) => void;
  setFirebaseUid: (uid: string | null) => void;
  setLoading:     (v: boolean) => void;
  setReady:       (v: boolean) => void;
  updateUser:     (patch: Partial<KokabUser>) => void;
  reset:          () => void;
}

export const useAuthStore = create<AuthState>((set) => ({
  user:        null,
  isLoading:   false,
  isReady:     false,
  firebaseUid: null,

  setUser:        (user)        => set({ user }),
  setFirebaseUid: (firebaseUid) => set({ firebaseUid }),
  setLoading:     (isLoading)   => set({ isLoading }),
  setReady:       (isReady)     => set({ isReady }),
  updateUser:     (patch)       => set((s) => ({ user: s.user ? { ...s.user, ...patch } : null })),
  reset:          ()            => set({ user: null, isLoading: false, firebaseUid: null, isReady: false }),
}));
