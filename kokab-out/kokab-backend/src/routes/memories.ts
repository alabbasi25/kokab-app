// src/routes/memories.ts
import { Router, Request, Response } from 'express';
import * as admin from 'firebase-admin';
import { db } from '../lib/firebase';

const router = Router();

// GET /api/memories?coupleId=xxx&filter=all|shared|mine
router.get('/', async (req: Request, res: Response): Promise<void> => {
  try {
    const { coupleId, filter } = req.query as { coupleId?: string; filter?: string };
    if (!coupleId) { res.status(400).json({ error: 'coupleId required' }); return; }

    let query = db()
      .collection('couples')
      .doc(coupleId)
      .collection('memories')
      .orderBy('createdAt', 'desc') as admin.firestore.Query;

    if (filter === 'shared') {
      query = query.where('visibility', '==', 'shared');
    } else if (filter === 'mine') {
      query = query.where('ownerId', '==', req.user!.uid);
    }

    const snap = await query.limit(100).get();
    const data = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
    res.json({ data });
  } catch {
    res.status(500).json({ error: 'Failed to fetch memories' });
  }
});

// POST /api/memories
router.post('/', async (req: Request, res: Response): Promise<void> => {
  try {
    const { coupleId, title, description, imageUrl, category, rating, visibility } = req.body;
    if (!coupleId || !title?.trim()) { res.status(400).json({ error: 'coupleId and title required' }); return; }

    // Verify user belongs to couple
    const userSnap = await db().collection('users').doc(req.user!.uid).get();
    if (userSnap.data()?.coupleId !== coupleId) { res.status(403).json({ error: 'Forbidden' }); return; }

    const payload = {
      title:       title.trim(),
      description: description?.trim() ?? '',
      imageUrl:    imageUrl ?? null,
      category:    category ?? 'romantic',
      rating:      rating ?? 5,
      visibility:  visibility ?? 'shared',
      ownerId:     req.user!.uid,
      coupleId,
      createdAt:   Date.now(),
    };
    const ref = await db()
      .collection('couples')
      .doc(coupleId)
      .collection('memories')
      .add(payload);
    res.status(201).json({ data: { id: ref.id, ...payload } });
  } catch {
    res.status(500).json({ error: 'Failed to create memory' });
  }
});

// DELETE /api/memories/:coupleId/:memoryId
router.delete('/:coupleId/:memoryId', async (req: Request, res: Response): Promise<void> => {
  try {
    const memRef = db()
      .collection('couples')
      .doc(req.params.coupleId)
      .collection('memories')
      .doc(req.params.memoryId);
    const snap = await memRef.get();
    if (!snap.exists) { res.status(404).json({ error: 'Not found' }); return; }
    if (snap.data()?.ownerId !== req.user!.uid) { res.status(403).json({ error: 'Forbidden' }); return; }
    await memRef.delete();
    res.json({ success: true });
  } catch {
    res.status(500).json({ error: 'Failed to delete memory' });
  }
});

export default router;
