// src/socket/azkar.ts — Phase 3: Full shared azkar session
import { Server, Socket } from 'socket.io';
import { db } from '../lib/firebase';

interface AzkarSession {
  participants: Record<string, { counts: Record<string, number>; completedAt: string | null }>;
  status: string;
  azkarType: string;
}

export function registerAzkarHandlers(io: Server, socket: Socket): void {

  // Join a shared azkar room
  socket.on('azkar:join', (data: { coupleId: string; userId: string; sessionId: string }) => {
    socket.join(`azkar:${data.coupleId}`);
    socket.to(`azkar:${data.coupleId}`).emit('azkar:user_joined', { userId: data.userId });
  });

  // User tapped counter
  socket.on('azkar:tap', (data: {
    coupleId: string; userId: string;
    dhikrId: string; count: number; sessionId: string;
  }) => {
    // Broadcast to partner
    socket.to(`azkar:${data.coupleId}`).emit('azkar:partner_count', {
      userId:   data.userId,
      dhikrId:  data.dhikrId,
      count:    data.count,
    });
  });

  // User completed a dhikr
  socket.on('azkar:dhikr_complete', async (data: {
    coupleId: string; userId: string; dhikrId: string; sessionId: string;
  }) => {
    io.to(`azkar:${data.coupleId}`).emit('azkar:dhikr_done', {
      userId:  data.userId,
      dhikrId: data.dhikrId,
    });

    // Check if both completed this dhikr
    try {
      const snap = await db()
        .collection('couples').doc(data.coupleId)
        .collection('shared_sessions').doc(data.sessionId)
        .get();

      if (!snap.exists) return;

      const session = snap.data() as AzkarSession;
      const allDone = Object.values(session.participants).every(
        (p) => p.counts?.[data.dhikrId] !== undefined
      );

      if (allDone) {
        io.to(`azkar:${data.coupleId}`).emit('azkar:both_complete', { dhikrId: data.dhikrId });
      }
    } catch {}
  });

  // Session fully completed
  socket.on('azkar:session_complete', async (data: {
    coupleId: string; sessionId: string; userId: string;
  }) => {
    try {
      await db()
        .collection('couples').doc(data.coupleId)
        .collection('shared_sessions').doc(data.sessionId)
        .update({ status: 'completed', completedAt: new Date().toISOString() });
    } catch {}

    io.to(`azkar:${data.coupleId}`).emit('azkar:session_done', {
      sessionId: data.sessionId,
      message: '🎉 أتممتما الأذكار معاً!',
    });
  });

  // User leaves session
  socket.on('azkar:leave', (data: { coupleId: string; userId: string }) => {
    socket.leave(`azkar:${data.coupleId}`);
    socket.to(`azkar:${data.coupleId}`).emit('azkar:user_left', { userId: data.userId });
  });
}
