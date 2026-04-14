// src/socket/sessions.ts
import { Server, Socket } from 'socket.io';

export function registerSessionHandlers(io: Server, socket: Socket): void {
  socket.on('session:join', (data: { sessionId: string; userId: string }) => {
    socket.join(`session:${data.sessionId}`);
    socket.to(`session:${data.sessionId}`).emit('session:partner-joined', { userId: data.userId });
  });

  socket.on('session:leave', (data: { sessionId: string; userId: string }) => {
    socket.leave(`session:${data.sessionId}`);
    socket.to(`session:${data.sessionId}`).emit('session:partner-left', { userId: data.userId });
  });

  socket.on('session:update', (data: { sessionId: string; payload: unknown }) => {
    socket.to(`session:${data.sessionId}`).emit('session:updated', data.payload);
  });
}
