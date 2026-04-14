// src/socket/arbitration.ts — Phase 3: Full arbitration session
import { Server, Socket } from 'socket.io';
import { db } from '../lib/firebase';
import { arbitrationAI } from '../services/gemini.service';
import { sendToUser } from '../services/fcm.service';

// In-memory store for session stories while waiting for both parties
const sessionStories: Record<string, { husband?: string; wife?: string; topic?: string }> = {};

export function registerArbitrationHandlers(io: Server, socket: Socket): void {

  // Request arbitration (initiator)
  socket.on('arbitration:request', async (data: {
    coupleId: string; requesterId: string; topic: string;
  }) => {
    socket.join(`arbitration:${data.coupleId}`);

    try {
      const userSnap   = await db().collection('users').doc(data.requesterId).get();
      const partnerId  = userSnap.data()?.partnerId as string;
      const myName     = userSnap.data()?.name as string;

      if (partnerId) {
        // Notify partner via FCM
        await sendToUser(partnerId, {
          title: '⚖️ طلب تحكيم',
          body:  `${myName} يطلب جلسة تحكيم: ${data.topic}`,
          type:  'arbitration',
          targetScreen: '/marital',
          data:  { coupleId: data.coupleId, topic: data.topic },
        });

        // Notify partner via socket
        io.to(`user:${partnerId}`).emit('arbitration:incoming', {
          requesterId: data.requesterId,
          requesterName: myName,
          topic: data.topic,
          coupleId: data.coupleId,
        });
      }
    } catch {}
  });

  // Partner accepts
  socket.on('arbitration:accept', (data: { coupleId: string; userId: string }) => {
    socket.join(`arbitration:${data.coupleId}`);
    io.to(`arbitration:${data.coupleId}`).emit('arbitration:session_start', {
      coupleId: data.coupleId,
      startedAt: new Date().toISOString(),
    });
  });

  // Submit story
  socket.on('arbitration:submit_story', async (data: {
    coupleId: string; userId: string; role: 'husband' | 'wife';
    story: string; topic: string;
  }) => {
    if (!sessionStories[data.coupleId]) sessionStories[data.coupleId] = {};
    sessionStories[data.coupleId][data.role] = data.story;
    sessionStories[data.coupleId].topic = data.topic;

    // Notify partner story received
    socket.to(`arbitration:${data.coupleId}`).emit('arbitration:partner_submitted', {
      role: data.role,
    });

    // Check if both submitted
    const stories = sessionStories[data.coupleId];
    if (stories.husband && stories.wife) {
      io.to(`arbitration:${data.coupleId}`).emit('arbitration:processing', {
        message: '⚖️ يتم تحليل الروايتين...',
      });

      try {
        const verdict = await arbitrationAI(stories.husband, stories.wife, stories.topic ?? 'خلاف');
        io.to(`arbitration:${data.coupleId}`).emit('arbitration:verdict', { verdict });

        // Save to Firestore
        await db().collection('couples').doc(data.coupleId)
          .collection('arbitrations').add({
            topic:    data.topic,
            stories:  { husband: stories.husband, wife: stories.wife },
            verdict,
            createdAt: new Date().toISOString(),
          });

        // Cleanup
        delete sessionStories[data.coupleId];
      } catch (err) {
        io.to(`arbitration:${data.coupleId}`).emit('arbitration:error', {
          message: 'حدث خطأ في التحكيم، حاول مجدداً',
        });
      }
    }
  });

  // User joins their personal room for notifications
  socket.on('user:join', (data: { userId: string }) => {
    socket.join(`user:${data.userId}`);
  });
}
