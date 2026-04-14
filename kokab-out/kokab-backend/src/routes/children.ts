// src/routes/children.ts
import { Router, Request, Response } from 'express';
import { db } from '../lib/firebase';

const router = Router();

// GET /api/children/:coupleId  (also supports ?coupleId= query)
router.get('/:coupleId', async (req: Request, res: Response): Promise<void> => {
  try {
    const coupleId = req.params.coupleId ?? (req.query.coupleId as string);
    if (!coupleId) { res.status(400).json({ error: 'coupleId required' }); return; }
    const snap = await db().collection('couples').doc(coupleId).collection('children').orderBy('createdAt', 'asc').get();
    res.json({ children: snap.docs.map((d) => ({ id: d.id, ...d.data() })) });
  } catch { res.status(500).json({ error: 'Failed' }); }
});

// GET /api/children (query param fallback)
router.get('/', async (req: Request, res: Response): Promise<void> => {
  try {
    const { coupleId } = req.query as { coupleId?: string };
    if (!coupleId) { res.status(400).json({ error: 'coupleId required' }); return; }
    const snap = await db().collection('couples').doc(coupleId).collection('children').orderBy('createdAt', 'asc').get();
    res.json({ children: snap.docs.map((d) => ({ id: d.id, ...d.data() })) });
  } catch { res.status(500).json({ error: 'Failed' }); }
});

// POST /api/children
router.post('/', async (req: Request, res: Response): Promise<void> => {
  try {
    const { coupleId, name, gender, birthdate, bloodType, notes } = req.body;
    if (!coupleId || !name?.trim() || !birthdate) { res.status(400).json({ error: 'coupleId, name, birthdate required' }); return; }
    const userSnap = await db().collection('users').doc(req.user!.uid).get();
    if (userSnap.data()?.coupleId !== coupleId) { res.status(403).json({ error: 'Forbidden' }); return; }
    const payload = {
      name, gender: gender ?? 'male', birthdate,
      bloodType: bloodType ?? null, notes: notes ?? '',
      avatar: null, growth: [], vaccines: [], achievements: [],
      coupleId, createdAt: Date.now(),
    };
    const ref = await db().collection('couples').doc(coupleId).collection('children').add(payload);
    res.status(201).json({ child: { id: ref.id, ...payload } });
  } catch { res.status(500).json({ error: 'Failed' }); }
});

// PATCH /api/children/:coupleId/:childId
router.patch('/:coupleId/:childId', async (req: Request, res: Response): Promise<void> => {
  try {
    const { growth, vaccines, achievements, ...rest } = req.body;
    const updates: Record<string, unknown> = { ...rest, updatedAt: Date.now() };
    if (growth)       updates.growth       = growth;
    if (vaccines)     updates.vaccines     = vaccines;
    if (achievements) updates.achievements = achievements;
    await db().collection('couples').doc(req.params.coupleId).collection('children')
      .doc(req.params.childId).update(updates);
    res.json({ success: true });
  } catch { res.status(500).json({ error: 'Failed' }); }
});

// DELETE /api/children/:coupleId/:childId
router.delete('/:coupleId/:childId', async (req: Request, res: Response): Promise<void> => {
  try {
    await db().collection('couples').doc(req.params.coupleId).collection('children')
      .doc(req.params.childId).delete();
    res.json({ success: true });
  } catch { res.status(500).json({ error: 'Failed' }); }
});

export default router;
