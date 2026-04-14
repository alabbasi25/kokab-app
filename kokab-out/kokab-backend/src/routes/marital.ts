// src/routes/marital.ts
import { Router, Request, Response } from 'express';
import { db } from '../lib/firebase';

const router = Router();

// ─── Problems ─────────────────────────────────────────────────────────────────

// GET /api/marital/problems/:coupleId
router.get('/problems/:coupleId', async (req: Request, res: Response): Promise<void> => {
  try {
    const snap = await db()
      .collection('couples')
      .doc(req.params.coupleId)
      .collection('problems')
      .orderBy('createdAt', 'desc')
      .get();
    const problems = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
    res.json({ problems });
  } catch {
    res.status(500).json({ error: 'Failed to fetch problems' });
  }
});

// POST /api/marital/problems
router.post('/problems', async (req: Request, res: Response): Promise<void> => {
  try {
    const { coupleId, title, notes, visibility } = req.body;
    if (!title?.trim()) { res.status(400).json({ error: 'title required' }); return; }
    if (!coupleId)       { res.status(400).json({ error: 'coupleId required' }); return; }
    const payload = {
      title:      title.trim(),
      notes:      notes?.trim() ?? '',
      visibility: visibility ?? 'private',
      aiAdvice:   null,
      resolved:   false,
      ownerId:    req.user!.uid,
      createdAt:  Date.now(),
    };
    const ref = await db()
      .collection('couples')
      .doc(coupleId)
      .collection('problems')
      .add(payload);
    res.status(201).json({ problem: { id: ref.id, ...payload } });
  } catch {
    res.status(500).json({ error: 'Failed to create problem' });
  }
});

// PATCH /api/marital/problems/:coupleId/:problemId
router.patch('/problems/:coupleId/:problemId', async (req: Request, res: Response): Promise<void> => {
  try {
    const { resolved, notes, aiAdvice } = req.body;
    const updates: Record<string, unknown> = { updatedAt: Date.now() };
    if (resolved !== undefined) updates.resolved = resolved;
    if (notes    !== undefined) updates.notes    = notes;
    if (aiAdvice !== undefined) updates.aiAdvice = aiAdvice;
    await db()
      .collection('couples')
      .doc(req.params.coupleId)
      .collection('problems')
      .doc(req.params.problemId)
      .update(updates);
    res.json({ success: true });
  } catch {
    res.status(500).json({ error: 'Failed to update problem' });
  }
});

// DELETE /api/marital/problems/:coupleId/:problemId
router.delete('/problems/:coupleId/:problemId', async (req: Request, res: Response): Promise<void> => {
  try {
    await db()
      .collection('couples')
      .doc(req.params.coupleId)
      .collection('problems')
      .doc(req.params.problemId)
      .delete();
    res.json({ success: true });
  } catch {
    res.status(500).json({ error: 'Failed to delete problem' });
  }
});

// ─── Arbitration ──────────────────────────────────────────────────────────────

// POST /api/marital/arbitration/start
router.post('/arbitration/start', async (req: Request, res: Response): Promise<void> => {
  try {
    const { coupleId, topic } = req.body;
    if (!coupleId || !topic) { res.status(400).json({ error: 'coupleId and topic required' }); return; }
    const payload = {
      topic,
      status:    'pending',
      stories:   {},
      verdict:   null,
      startedBy: req.user!.uid,
      createdAt: new Date().toISOString(),
    };
    const ref = await db()
      .collection('couples').doc(coupleId)
      .collection('arbitrations').add(payload);
    res.status(201).json({ arbitrationId: ref.id, ...payload });
  } catch {
    res.status(500).json({ error: 'Failed to start arbitration' });
  }
});

// POST /api/marital/arbitration/story
router.post('/arbitration/story', async (req: Request, res: Response): Promise<void> => {
  try {
    const { coupleId, userId, story } = req.body;
    if (!coupleId || !userId || !story) { res.status(400).json({ error: 'Missing fields' }); return; }

    // Find active arbitration
    const snap = await db()
      .collection('couples').doc(coupleId)
      .collection('arbitrations')
      .where('status', '==', 'pending')
      .orderBy('createdAt', 'desc').limit(1).get();

    if (snap.empty) { res.status(404).json({ error: 'No active arbitration' }); return; }

    const doc  = snap.docs[0];
    const data = doc.data();
    const stories = { ...(data.stories ?? {}), [userId]: story };
    await doc.ref.update({ stories, updatedAt: new Date().toISOString() });

    // Check if both submitted — if so, trigger verdict via gemini
    const storiesArr = Object.values(stories) as string[];
    if (storiesArr.length >= 2) {
      // Mark processing
      await doc.ref.update({ status: 'processing' });
      // Gemini verdict is handled by socket/arbitration.ts on the socket layer
    }

    res.json({ success: true, bothSubmitted: storiesArr.length >= 2 });
  } catch {
    res.status(500).json({ error: 'Failed to submit story' });
  }
});

// GET /api/marital/arbitrations/:coupleId
router.get('/arbitrations/:coupleId', async (req: Request, res: Response): Promise<void> => {
  try {
    const snap = await db()
      .collection('couples')
      .doc(req.params.coupleId)
      .collection('arbitrations')
      .orderBy('createdAt', 'desc')
      .limit(20)
      .get();
    const arbitrationHistory = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
    res.json({ arbitrationHistory });
  } catch {
    res.status(500).json({ error: 'Failed to fetch arbitrations' });
  }
});

export default router;
