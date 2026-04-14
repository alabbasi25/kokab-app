// src/routes/goals.ts
import { Router, Request, Response } from 'express';
import { db } from '../lib/firebase';
import * as admin from 'firebase-admin';

const router = Router();

// GET /api/goals
router.get('/', async (req: Request, res: Response): Promise<void> => {
  try {
    const uid = req.user!.uid;
    const { category, status } = req.query;

    let query: admin.firestore.Query = db()
      .collection('users').doc(uid).collection('goals')
      .orderBy('createdAt', 'desc');

    if (category && category !== 'all') query = query.where('category', '==', category);
    if (status)                          query = query.where('status',   '==', status);

    const snap = await query.limit(50).get();
    res.json({ data: snap.docs.map((d) => ({ id: d.id, ...d.data() })) });
  } catch (err: unknown) {
    res.status(500).json({ error: err instanceof Error ? err.message : 'Server error' });
  }
});

// POST /api/goals
router.post('/', async (req: Request, res: Response): Promise<void> => {
  try {
    const uid = req.user!.uid;
    const { title, description, category, target, unit, deadline, visibility, icon } = req.body;

    if (!title || !target) {
      res.status(400).json({ error: 'title and target are required' });
      return;
    }

    const data = {
      title,
      description:  description  ?? null,
      category:     category     ?? 'personal',
      status:       'active',
      progress:     0,
      target:       parseFloat(target),
      current:      0,
      unit:         unit         ?? 'وحدة',
      deadline:     deadline     ?? null,
      visibility:   visibility   ?? 'private',
      icon:         icon         ?? '🎯',
      ownerId:      uid,
      milestones:   [],
      createdAt:    Date.now(),
    };

    const ref = await db().collection('users').doc(uid).collection('goals').add(data);
    res.status(201).json({ data: { id: ref.id, ...data } });
  } catch (err: unknown) {
    res.status(500).json({ error: err instanceof Error ? err.message : 'Server error' });
  }
});

// PATCH /api/goals/:id
router.patch('/:id', async (req: Request, res: Response): Promise<void> => {
  try {
    const uid = req.user!.uid;
    const updates = { ...req.body };
    delete updates.ownerId;
    delete updates.createdAt;

    if (updates.current !== undefined && updates.target !== undefined) {
      updates.progress = Math.min(100, Math.round((updates.current / updates.target) * 100));
      if (updates.current >= updates.target) updates.status = 'completed';
    }

    await db()
      .collection('users').doc(uid)
      .collection('goals').doc(req.params.id)
      .update({ ...updates, updatedAt: Date.now() });

    res.json({ success: true });
  } catch (err: unknown) {
    res.status(500).json({ error: err instanceof Error ? err.message : 'Server error' });
  }
});

// PATCH /api/goals/:id/milestone/:milestoneId
router.patch('/:id/milestone/:milestoneId', async (req: Request, res: Response): Promise<void> => {
  try {
    const uid = req.user!.uid;
    const { done } = req.body;
    const ref  = db().collection('users').doc(uid).collection('goals').doc(req.params.id);
    const snap = await ref.get();

    if (!snap.exists) {
      res.status(404).json({ error: 'Goal not found' });
      return;
    }

    const milestones = ((snap.data()!.milestones ?? []) as Array<{ id: string; done: boolean }>);
    const idx = milestones.findIndex((m) => m.id === req.params.milestoneId);
    if (idx >= 0) milestones[idx].done = !!done;

    await ref.update({ milestones, updatedAt: Date.now() });
    res.json({ success: true });
  } catch (err: unknown) {
    res.status(500).json({ error: err instanceof Error ? err.message : 'Server error' });
  }
});

// DELETE /api/goals/:id
router.delete('/:id', async (req: Request, res: Response): Promise<void> => {
  try {
    const uid = req.user!.uid;
    await db()
      .collection('users').doc(uid)
      .collection('goals').doc(req.params.id)
      .delete();
    res.json({ success: true });
  } catch (err: unknown) {
    res.status(500).json({ error: err instanceof Error ? err.message : 'Server error' });
  }
});

export default router;
