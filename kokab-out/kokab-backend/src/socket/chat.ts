// src/socket/chat.ts — Phase 3: Full real-time chat
import { Server, Socket } from 'socket.io';
import { db } from '../lib/firebase';

export function registerChatHandlers(io: Server, socket: Socket): void {

  // Join couple's chat room
  socket.on('chat:join', (data: { coupleId: string; userId: string }) => {
    socket.join(`chat:${data.coupleId}`);
    socket.to(`chat:${data.coupleId}`).emit('chat:partner_online', {
      userId: data.userId,
      timestamp: new Date().toISOString(),
    });
  });

  // New message (emitted after REST POST succeeded)
  socket.on('chat:new_message', (data: {
    coupleId: string; message: Record<string, unknown>;
  }) => {
    socket.to(`chat:${data.coupleId}`).emit('chat:message_received', data.message);
  });

  // Typing indicator
  socket.on('chat:typing', (data: {
    coupleId: string; userId: string; isTyping: boolean;
  }) => {
    socket.to(`chat:${data.coupleId}`).emit('chat:partner_typing', {
      userId:   data.userId,
      isTyping: data.isTyping,
    });
  });

  // Message read receipt
  socket.on('chat:read', async (data: {
    coupleId: string; messageId: string;
  }) => {
    try {
      await db()
        .collection('couples').doc(data.coupleId)
        .collection('chat').doc(data.messageId)
        .update({ read: true, readAt: new Date().toISOString() });

      socket.to(`chat:${data.coupleId}`).emit('chat:message_read', {
        messageId: data.messageId,
      });
    } catch {}
  });

  // Reaction (emitted after REST POST succeeded)
  socket.on('chat:reaction', (data: {
    coupleId: string; messageId: string; userId: string; emoji: string;
  }) => {
    socket.to(`chat:${data.coupleId}`).emit('chat:reaction_updated', {
      messageId: data.messageId,
      userId:    data.userId,
      emoji:     data.emoji,
    });
  });

  // Message deleted
  socket.on('chat:message_deleted', (data: {
    coupleId: string; messageId: string;
  }) => {
    socket.to(`chat:${data.coupleId}`).emit('chat:message_removed', {
      messageId: data.messageId,
    });
  });

  // Love tap 💕
  socket.on('chat:love_tap', (data: { coupleId: string; userId: string }) => {
    socket.to(`chat:${data.coupleId}`).emit('chat:received_love_tap', {
      userId: data.userId,
    });
  });

  // Leave
  socket.on('chat:leave', (data: { coupleId: string; userId: string }) => {
    socket.leave(`chat:${data.coupleId}`);
    socket.to(`chat:${data.coupleId}`).emit('chat:partner_offline', {
      userId: data.userId,
    });
  });
}
