// src/routes/ai.ts
import { Router, Request, Response } from 'express';
import {
  religiousAI,
  arbitrationAI,
  romanceAI,
  journeyNarrative,
  capsuleSuggestion,
  statsInsight,
} from '../services/gemini.service';
import { db } from '../lib/firebase';

const router = Router();

// ── POST /api/ai/religious ────────────────────────────────────────────────────
router.post('/religious', async (req: Request, res: Response): Promise<void> => {
  try {
    const { uid } = req.user!;
    const { type, context } = req.body;
    const userSnap = await db().collection('users').doc(uid).get();
    const userRole = (userSnap.data()?.role as string) ?? 'husband';
    const text = await religiousAI(type ?? 'general', userRole, context);
    res.json({ text });
  } catch (err) {
    res.status(500).json({ error: err instanceof Error ? err.message : 'AI error' });
  }
});

// ── POST /api/ai/arbitration ──────────────────────────────────────────────────
router.post('/arbitration', async (req: Request, res: Response): Promise<void> => {
  try {
    const { husbandStory, wifeStory, topic } = req.body;
    if (!husbandStory || !wifeStory) { res.status(400).json({ error: 'Both stories are required' }); return; }
    const verdict = await arbitrationAI(husbandStory, wifeStory, topic ?? 'خلاف عام');
    res.json({ verdict });
  } catch (err) {
    res.status(500).json({ error: err instanceof Error ? err.message : 'AI error' });
  }
});

// ── POST /api/ai/romance ──────────────────────────────────────────────────────
router.post('/romance', async (req: Request, res: Response): Promise<void> => {
  try {
    const { uid } = req.user!;
    const { category } = req.body;
    const userSnap    = await db().collection('users').doc(uid).get();
    const userData    = userSnap.data();
    const partnerSnap = await db().collection('users').doc(userData?.partnerId ?? '').get();
    const daysTogether = Math.floor((Date.now() - new Date(userData?.stats?.daysTogetherStart ?? Date.now()).getTime()) / 86400000);
    const myName = (userData?.name as string) ?? 'أنت';
    const partnerName = (partnerSnap.data()?.name as string) ?? 'شريكك';
    const [h, w] = userData?.role === 'husband' ? [myName, partnerName] : [partnerName, myName];
    const suggestion = await romanceAI(category, daysTogether, h, w);
    res.json({ suggestion });
  } catch (err) {
    res.status(500).json({ error: err instanceof Error ? err.message : 'AI error' });
  }
});

// ── POST /api/ai/journey ──────────────────────────────────────────────────────
router.post('/journey', async (req: Request, res: Response): Promise<void> => {
  try {
    const { uid } = req.user!;
    const { memories } = req.body;
    const userSnap    = await db().collection('users').doc(uid).get();
    const userData    = userSnap.data();
    const partnerSnap = await db().collection('users').doc(userData?.partnerId ?? '').get();
    const daysTogether = Math.floor((Date.now() - new Date(userData?.stats?.daysTogetherStart ?? Date.now()).getTime()) / 86400000);
    const myName = (userData?.name as string) ?? 'الزوج';
    const partnerName = (partnerSnap.data()?.name as string) ?? 'الزوجة';
    const [h, w] = userData?.role === 'husband' ? [myName, partnerName] : [partnerName, myName];
    const narrative = await journeyNarrative(memories ?? [], h, w, daysTogether);
    res.json({ narrative });
  } catch (err) {
    res.status(500).json({ error: err instanceof Error ? err.message : 'AI error' });
  }
});

// ── POST /api/ai/capsule-suggestion ──────────────────────────────────────────
router.post('/capsule-suggestion', async (req: Request, res: Response): Promise<void> => {
  try {
    const { uid } = req.user!;
    const { occasion, openDate } = req.body;
    const userSnap    = await db().collection('users').doc(uid).get();
    const partnerSnap = await db().collection('users').doc(userSnap.data()?.partnerId ?? '').get();
    const coupleName  = `${userSnap.data()?.name ?? ''} و${partnerSnap.data()?.name ?? ''}`;
    const text = await capsuleSuggestion(occasion ?? 'مناسبة خاصة', openDate ?? '', coupleName);
    res.json({ text });
  } catch (err) {
    res.status(500).json({ error: err instanceof Error ? err.message : 'AI error' });
  }
});


// ── POST /api/ai/stats-insight ────────────────────────────────────────────────
router.post('/stats-insight', async (req: Request, res: Response): Promise<void> => {
  try {
    const {
      daysTogether, tasksCompletedTotal, goalsCompleted,
      memoriesCount, problemsResolved, booksRead, azkarSessionsTotal,
    } = req.body;
    const insight = await statsInsight({
      daysTogether:        daysTogether        ?? 0,
      tasksCompletedTotal: tasksCompletedTotal ?? 0,
      goalsCompleted:      goalsCompleted      ?? 0,
      memoriesCount:       memoriesCount       ?? 0,
      problemsResolved:    problemsResolved    ?? 0,
      booksRead:           booksRead           ?? 0,
      azkarSessionsTotal:  azkarSessionsTotal  ?? 0,
    });
    res.json({ insight });
  } catch (err) {
    res.status(500).json({ error: err instanceof Error ? err.message : 'AI error' });
  }
});

export default router;
