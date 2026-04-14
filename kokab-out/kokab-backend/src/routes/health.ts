// src/routes/health.ts
import { Router, Request, Response } from 'express';
import { db } from '../lib/firebase';

const router = Router();

// GET /api/health/water?date=2025-01-15
router.get('/water', async (req: Request, res: Response) => {
  try {
    const uid = req.user!.uid;
    const date = (req.query.date as string) || new Date().toISOString().split('T')[0];
    const snap = await db().collection('users').doc(uid).collection('health_water').doc(date).get();
    res.json({ data: snap.exists ? snap.data() : { cups: 0, goal: 8, log: [] } });
  } catch (err: unknown) { res.status(500).json({ error: (err as Error).message }); }
});

// POST /api/health/water — add cup
router.post('/water', async (req: Request, res: Response) => {
  try {
    const uid = req.user!.uid;
    const { cups, date } = req.body;
    const waterDate = date || new Date().toISOString().split('T')[0];
    const now = new Date();
    const time = `${now.getHours().toString().padStart(2,'0')}:${now.getMinutes().toString().padStart(2,'0')}`;
    const ref = db().collection('users').doc(uid).collection('health_water').doc(waterDate);
    const snap = await ref.get();
    const data = snap.exists ? snap.data()! : { cups: 0, goal: 8, log: [] };
    data.cups = (data.cups || 0) + (cups || 1);
    data.log = [...(data.log || []), { time, cups: cups || 1 }];
    await ref.set({ ...data, updatedAt: Date.now() });
    res.json({ data });
  } catch (err: unknown) { res.status(500).json({ error: (err as Error).message }); }
});

// GET /api/health/exercises?date=2025-01-15
router.get('/exercises', async (req: Request, res: Response) => {
  try {
    const uid = req.user!.uid;
    const date = (req.query.date as string) || new Date().toISOString().split('T')[0];
    const snap = await db().collection('users').doc(uid).collection('health_exercises').doc(date).get();
    const defaults = [
      { id: '1', name: 'مشي سريع', duration: 30, icon: '🏃', completed: false },
      { id: '2', name: 'ضغطات',    duration: 15, icon: '💪', completed: false },
      { id: '3', name: 'تمدد',     duration: 10, icon: '🧘', completed: false },
    ];
    res.json({ data: snap.exists ? snap.data()?.exercises || defaults : defaults });
  } catch (err: unknown) { res.status(500).json({ error: (err as Error).message }); }
});

// PATCH /api/health/exercises/:id — toggle exercise
router.patch('/exercises/:id', async (req: Request, res: Response) => {
  try {
    const uid = req.user!.uid;
    const { date, completed } = req.body;
    const exerciseDate = date || new Date().toISOString().split('T')[0];
    const ref = db().collection('users').doc(uid).collection('health_exercises').doc(exerciseDate);
    const snap = await ref.get();
    const exercises = snap.data()?.exercises || [];
    const idx = exercises.findIndex((e: { id: string }) => e.id === req.params.id);
    if (idx >= 0) exercises[idx].completed = completed;
    await ref.set({ exercises, updatedAt: Date.now() });
    res.json({ success: true });
  } catch (err: unknown) { res.status(500).json({ error: (err as Error).message }); }
});

// GET /api/health/nutrition?date=2025-01-15
router.get('/nutrition', async (req: Request, res: Response) => {
  try {
    const uid = req.user!.uid;
    const date = (req.query.date as string) || new Date().toISOString().split('T')[0];
    const snap = await db().collection('users').doc(uid).collection('health_nutrition').where('date','==',date).get();
    res.json({ data: snap.docs.map((d) => ({ id: d.id, ...d.data() })) });
  } catch (err: unknown) { res.status(500).json({ error: (err as Error).message }); }
});

// POST /api/health/nutrition
router.post('/nutrition', async (req: Request, res: Response) => {
  try {
    const uid = req.user!.uid;
    const { meal, title, calories, time, date } = req.body;
    if (!meal || !title) {
      res.status(400).json({ error: 'meal and title required' });
      return;
    }
    const data = { meal, title, calories: calories || 0, time: time || '', date: date || new Date().toISOString().split('T')[0], ownerId: uid, createdAt: Date.now() };
    const ref = await db().collection('users').doc(uid).collection('health_nutrition').add(data);
    res.status(201).json({ data: { id: ref.id, ...data } });
  } catch (err: unknown) { res.status(500).json({ error: (err as Error).message }); }
});

export default router;
