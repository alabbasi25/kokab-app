// store/notifications.store.ts
import { create } from 'zustand';

// ── Types ─────────────────────────────────────────────────────────────────────

export type NotificationType =
  | 'azkar_reminder'
  | 'partner_message'
  | 'session_invite'
  | 'capsule_opening'
  | 'task_reminder'
  | 'achievement'
  | 'arbitration';

export interface AppNotification {
  id:           string;
  type:         string;          // NotificationType
  title:        string;
  body:         string;
  read:         boolean;
  targetScreen: string;
  data:         Record<string, string>;
  createdAt:    number;
}

// ── State ─────────────────────────────────────────────────────────────────────

interface NotificationsState {
  notifications: AppNotification[];
  unreadCount:   number;
  isLoading:     boolean;

  setNotifications:   (n: AppNotification[]) => void;
  addNotification:    (n: AppNotification) => void;
  markRead:           (id: string) => void;
  markAllRead:        () => void;
  deleteNotification: (id: string) => void;
  clearAll:           () => void;
  setLoading:         (v: boolean) => void;
  computeUnread:      () => void;
}

// ── Store ─────────────────────────────────────────────────────────────────────

export const useNotificationsStore = create<NotificationsState>((set, get) => ({
  notifications: [],
  unreadCount:   0,
  isLoading:     false,

  setNotifications: (notifications) => {
    const unreadCount = notifications.filter((n) => !n.read).length;
    set({ notifications, unreadCount });
  },

  addNotification: (n) => set((s) => ({
    notifications: [n, ...s.notifications],
    unreadCount:   s.unreadCount + (n.read ? 0 : 1),
  })),

  markRead: (id) => set((s) => {
    const target = s.notifications.find((n) => n.id === id);
    const wasUnread = target && !target.read;
    return {
      notifications: s.notifications.map((n) =>
        n.id === id ? { ...n, read: true } : n
      ),
      unreadCount: Math.max(0, s.unreadCount - (wasUnread ? 1 : 0)),
    };
  }),

  markAllRead: () => set((s) => ({
    notifications: s.notifications.map((n) => ({ ...n, read: true })),
    unreadCount:   0,
  })),

  deleteNotification: (id) => set((s) => {
    const deleted = s.notifications.find((n) => n.id === id);
    return {
      notifications: s.notifications.filter((n) => n.id !== id),
      unreadCount:   Math.max(0, s.unreadCount - (deleted && !deleted.read ? 1 : 0)),
    };
  }),

  clearAll:     () => set({ notifications: [], unreadCount: 0 }),
  setLoading:   (v) => set({ isLoading: v }),
  computeUnread: () => set((s) => ({
    unreadCount: s.notifications.filter((n) => !n.read).length,
  })),
}));
