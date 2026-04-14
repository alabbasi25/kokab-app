// store/chat.store.ts
import { create } from 'zustand';

export interface ChatMessage {
  id:        string;
  senderId:  string;
  text:      string;
  type:      'text' | 'session_invite' | 'image';
  replyTo:   string | null;
  reactions: Record<string, string>; // { userId: emoji }
  pinned:    boolean;
  createdAt: string;
  read:      boolean;
}

interface ChatState {
  messages:        ChatMessage[];
  partnerTyping:   boolean;
  partnerOnline:   boolean;
  isLoading:       boolean;
  replyingTo:      ChatMessage | null;

  setMessages:       (msgs: ChatMessage[]) => void;
  addMessage:        (msg: ChatMessage) => void;
  updateReaction:    (messageId: string, userId: string, emoji: string) => void;
  removeMessage:     (messageId: string) => void;
  setPartnerTyping:  (typing: boolean) => void;
  setPartnerOnline:  (online: boolean) => void;
  setLoading:        (loading: boolean) => void;
  setReplyingTo:     (msg: ChatMessage | null) => void;
  markRead:          (messageId: string) => void;
}

export const useChatStore = create<ChatState>((set) => ({
  messages:       [],
  partnerTyping:  false,
  partnerOnline:  false,
  isLoading:      false,
  replyingTo:     null,

  setMessages: (messages) => set({ messages }),

  addMessage: (msg) =>
    set((s) => ({
      messages: [...s.messages, msg],
    })),

  updateReaction: (messageId, userId, emoji) =>
    set((s) => ({
      messages: s.messages.map((m) =>
        m.id === messageId
          ? { ...m, reactions: { ...m.reactions, [userId]: emoji } }
          : m
      ),
    })),

  removeMessage: (messageId) =>
    set((s) => ({
      messages: s.messages.filter((m) => m.id !== messageId),
    })),

  setPartnerTyping: (partnerTyping) => set({ partnerTyping }),
  setPartnerOnline: (partnerOnline) => set({ partnerOnline }),
  setLoading:       (isLoading)     => set({ isLoading }),
  setReplyingTo:    (replyingTo)    => set({ replyingTo }),

  markRead: (messageId) =>
    set((s) => ({
      messages: s.messages.map((m) =>
        m.id === messageId ? { ...m, read: true } : m
      ),
    })),
  clearAll: () => set({ messages: [], partnerTyping: false, partnerOnline: false }),
}));
