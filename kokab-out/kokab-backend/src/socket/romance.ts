// src/socket/romance.ts
import { Server, Socket } from 'socket.io';

// ─── In-memory category store (في الإنتاج استخدم Redis)
const coupleCategories: Record<string, Record<string, string>> = {};

export function registerRomanceHandlers(io: Server, socket: Socket): void {

  // ── الكود القديم ────────────────────────────────────────────────────────────
  socket.on('romance:love-tap', (data: { coupleId: string; userId: string }) => {
    socket.to(`chat:${data.coupleId}`).emit('romance:received-love-tap', { userId: data.userId });
  });

  socket.on('romance:mood', (data: { coupleId: string; userId: string; mood: string }) => {
    socket.to(`chat:${data.coupleId}`).emit('romance:partner-mood', data);
  });

  // ── الكود الجديد — المرحلة الرابعة ─────────────────────────────────────────

  // اختيار تصنيف الرومانسية
  socket.on('romance:select', (data: { coupleId: string; userId: string; category: string }) => {
    if (!coupleCategories[data.coupleId]) coupleCategories[data.coupleId] = {};
    coupleCategories[data.coupleId][data.userId] = data.category;

    // أعلم الشريك باختياري
    socket.to(`marital:${data.coupleId}`).emit('romance:partner_selected', {
      userId:   data.userId,
      category: data.category,
    });

    // تحقق من التطابق
    const selections = Object.values(coupleCategories[data.coupleId]);
    if (selections.length >= 2 && selections.every((c) => c === data.category)) {
      io.to(`marital:${data.coupleId}`).emit('romance:category_matched', {
        category: data.category,
      });
      // تنظيف بعد التطابق
      delete coupleCategories[data.coupleId];
    }
  });

  // الانضمام لغرفة الحياة الزوجية
  socket.on('marital:join', (data: { coupleId: string; userId: string }) => {
    socket.join(`marital:${data.coupleId}`);
  });

  socket.on('marital:leave', (data: { coupleId: string }) => {
    socket.leave(`marital:${data.coupleId}`);
  });
}
