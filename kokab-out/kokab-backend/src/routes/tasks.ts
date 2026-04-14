// src/routes/tasks.ts
import { Router, Request, Response } from 'express';
import * as admin from 'firebase-admin';
import { db } from '../lib/firebase';

const router = Router();

// GET /api/tasks/prayers  ← static route أولاً
router.get('/prayers', async (req: Request, res: Response) => {
  try {
    const uid = req.user!.uid;
    const date = (req.query.date as string) || new Date().toISOString().split('T')[0];
    const snap = await db().collection('users').doc(uid).collection('prayers').doc(date).get();
    const defaults = [
      { name: 'fajr',    arabicName: 'الفجر', time: '05:20', done: false },
      { name: 'dhuhr',   arabicName: 'الظهر', time: '12:30', done: false },
      { name: 'asr',     arabicName: 'العصر', time: '03:45', done: false },
      { name: 'maghrib', arabicName: 'المغرب', time: '06:10', done: false },
      { name: 'isha',    arabicName: 'العشاء', time: '07:45', done: false },
    ];
    res.json({ data: snap.exists ? (snap.data()?.prayers || defaults) : defaults });
  } catch (err: unknown) { res.status(500).json({ error: (err as Error).message }); }
});

// POST /api/tasks/prayers
router.post('/prayers', async (req: Request, res: Response) => {
  try {
    const uid = req.user!.uid;
    const { prayerName, done, date } = req.body;
    const prayerDate = date || new Date().toISOString().split('T')[0];
    const ref = db().collection('users').doc(uid).collection('prayers').doc(prayerDate);
    const snap = await ref.get();
    const prayers = (snap.data()?.prayers || []) as { name: string; done: boolean }[];
    const idx = prayers.findIndex((p) => p.name === prayerName);
    if (idx >= 0) prayers[idx].done = done;
    else prayers.push({ name: prayerName, done });
    await ref.set({ prayers, updatedAt: Date.now() });
    res.json({ success: true });
  } catch (err: unknown) { res.status(500).json({ error: (err as Error).message }); }
});

// GET /api/tasks
router.get('/', async (req: Request, res: Response) => {
  try {
    const uid = req.user!.uid;
    const { date } = req.query;
    let query = db().collection('users').doc(uid).collection('tasks')
      .orderBy('createdAt', 'desc') as admin.firestore.Query;
    if (date) query = query.where('date', '==', date);
    const snap = await query.limit(100).get();
    res.json({ data: snap.docs.map((d) => ({ id: d.id, ...d.data() })) });
  } catch (err: unknown) { res.status(500).json({ error: (err as Error).message }); }
});

// POST /api/tasks
router.post('/', async (req: Request, res: Response) => {
  try {
    const uid = req.user!.uid;
    const { title, category, time, repeat, visibility, date } = req.body;
    if (!title || !category) {
      res.status(400).json({ error: 'title and category are required' });
      return;
    }
    const taskData = {
      title, category, time: time || null, repeat: repeat || 'none',
      completed: false, visibility: visibility || 'private',
      ownerId: uid, date: date || new Date().toISOString().split('T')[0], createdAt: Date.now(),
    };
    const ref = await db().collection('users').doc(uid).collection('tasks').add(taskData);
    res.status(201).json({ data: { id: ref.id, ...taskData } });
  } catch (err: unknown) { res.status(500).json({ error: (err as Error).message }); }
});

// PATCH /api/tasks/:id
router.patch('/:id', async (req: Request, res: Response) => {
  try {
    const uid = req.user!.uid;
    const updates = { ...req.body };
    delete updates.ownerId; delete updates.createdAt;
    await db().collection('users').doc(uid).collection('tasks').doc(req.params.id)
      .update({ ...updates, updatedAt: Date.now() });
    res.json({ success: true });
  } catch (err: unknown) { res.status(500).json({ error: (err as Error).message }); }
});

// DELETE /api/tasks/:id
router.delete('/:id', async (req: Request, res: Response) => {
  try {
    const uid = req.user!.uid;
    await db().collection('users').doc(uid).collection('tasks').doc(req.params.id).delete();
    res.json({ success: true });
  } catch (err: unknown) { res.status(500).json({ error: (err as Error).message }); }
});

export default router;
