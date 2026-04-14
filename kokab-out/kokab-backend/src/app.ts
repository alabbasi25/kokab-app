import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import dotenv from 'dotenv';
import * as admin from 'firebase-admin';
import { createServer } from 'http';
import { Server as SocketServer } from 'socket.io';

import authRoutes          from './routes/auth';
import usersRoutes         from './routes/users';
import tasksRoutes         from './routes/tasks';
import healthRoutes        from './routes/health';
import financeRoutes       from './routes/finance';
import goalsRoutes         from './routes/goals';
import chatRoutes          from './routes/chat';
import religiousRoutes     from './routes/religious';
import maritalRoutes       from './routes/marital';
import memoriesRoutes      from './routes/memories';
import capsulesRoutes      from './routes/capsules';
import childrenRoutes      from './routes/children';
import libraryRoutes       from './routes/library';
import statsRoutes         from './routes/stats';
import achievementsRoutes  from './routes/achievements';
import notificationsRoutes from './routes/notifications';
import aiRoutes            from './routes/ai';
import sessionsRoutes      from './routes/sessions';

import { authMiddleware }         from './middleware/auth';
import { setupChatSocket }        from './socket/chat';
import { setupAzkarSocket }       from './socket/azkar';
import { setupArbitrationSocket } from './socket/arbitration';
import { setupRomanceSocket }     from './socket/romance';
import { setupSessionsSocket }    from './socket/sessions';

dotenv.config();

if (!admin.apps.length) {
  admin.initializeApp({
    credential: admin.credential.cert({
      projectId:   process.env.FIREBASE_PROJECT_ID,
      clientEmail: process.env.FIREBASE_CLIENT_EMAIL,
      privateKey:  process.env.FIREBASE_PRIVATE_KEY?.replace(/\\n/g, '\n'),
    }),
  });
}

const app        = express();
const httpServer = createServer(app);
const io         = new SocketServer(httpServer, {
  cors: { origin: '*', methods: ['GET', 'POST'] },
});

app.use(helmet());
app.use(cors({ origin: '*' }));
app.use(express.json({ limit: '5mb' }));

// Public routes
app.use('/api/auth', authRoutes);
app.get('/api/status', (_, res) => res.json({ status: 'online', ts: Date.now() }));

// Protected routes
app.use('/api', authMiddleware);
app.use('/api/users',         usersRoutes);
app.use('/api/tasks',         tasksRoutes);
app.use('/api/health',        healthRoutes);
app.use('/api/finance',       financeRoutes);
app.use('/api/goals',         goalsRoutes);
app.use('/api/chat',          chatRoutes);
app.use('/api/religious',     religiousRoutes);
app.use('/api/marital',       maritalRoutes);
app.use('/api/memories',      memoriesRoutes);
app.use('/api/capsules',      capsulesRoutes);
app.use('/api/children',      childrenRoutes);
app.use('/api/library',       libraryRoutes);
app.use('/api/stats',         statsRoutes);
app.use('/api/achievements',  achievementsRoutes);
app.use('/api/notifications', notificationsRoutes);
app.use('/api/ai',            aiRoutes);
app.use('/api/sessions',      sessionsRoutes);

// Socket.io
setupChatSocket(io);
setupAzkarSocket(io);
setupArbitrationSocket(io);
setupRomanceSocket(io);
setupSessionsSocket(io);

const PORT = Number(process.env.PORT) || 3000;
httpServer.listen(PORT, '0.0.0.0', () => {
  console.log(`🚀 Kokab Backend running on port ${PORT}`);
});
