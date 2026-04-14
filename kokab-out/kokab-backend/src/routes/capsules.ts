// src/routes/capsules.ts
import { Router, Request, Response } from 'express';
import { db } from '../lib/firebase';
import { sendToUser } from '../services/fcm.service';

const router = Router();

// GET /api/capsules?coupleId=xxx
router.get('/', async (req: Request, res: Response): Promise<void> => {
  try {
    const { coupleId } = req.query as { coupleId?: string };
    if (!coupleId) { res.status(400).json({ error: 'coupleId required' }); return; }
    const snap = await db()
      .collection('couples').doc(coupleId)
      .collection('capsules')
      .orderBy('openDate', 'asc')
      .get();
    res.json({ data: snap.docs.map((d) => ({ id: d.id, ...d.data() })) });
  } catch { res.status(500).json({ error: 'Failed to fetch capsules' }); }
});

// POST /api/capsules
router.post('/', async (req: Request, res: Response): Promise<void> => {
  try {
    const { coupleId, title, message, openDate, occasion, visibility, imageUrl } = req.body;
    if (!coupleId || !title?.trim() || !message?.trim() || !openDate) {
      res.status(400).json({ error: 'coupleId, title, message, openDate required' });
      return;
    }
    if (new Date(openDate) <= new Date()) {
      res.status(400).json({ error: 'openDate must be in the future' });
      return;
    }
    const userSnap = await db().collection('users').doc(req.user!.uid).get();
    if (userSnap.data()?.coupleId !== coupleId) {
      res.status(403).json({ error: 'Forbidden' });
      return;
    }
    const payload = {
      coupleId,
      title:       title.trim(),
      message:     message.trim(),
      imageUrl:    imageUrl ?? null,
      openDate,
      opened:      false,
      openedAt:    null,
      visibility:  visibility ?? 'shared',
      aiSuggested: req.body.aiSuggested ?? false,
      occasion:    occasion ?? 'custom',
      ownerId:     req.user!.uid,
      createdAt:   Date.now(),
    };
    const ref = await db()
      .collection('couples').doc(coupleId)
      .collection('capsules').add(payload);
    res.status(201).json({ data: { id: ref.id, ...payload } });
  } catch { res.status(500).json({ error: 'Failed to create capsule' }); }
});

// PATCH /api/capsules/:coupleId/:capsuleId/open
router.patch('/:coupleId/:capsuleId/open', async (req: Request, res: Response): Promise<void> => {
  try {
    const ref = db()
      .collection('couples').doc(req.params.coupleId)
      .collection('capsules').doc(req.params.capsuleId);
    const snap = await ref.get();
    if (!snap.exists) { res.status(404).json({ error: 'Not found' }); return; }
    const capsule = snap.data()!;
    if (capsule.opened) { res.status(400).json({ error: 'Already opened' }); return; }
    if (new Date(capsule.openDate) > new Date()) {
      res.status(400).json({ error: 'Not ready to open yet' });
      return;
    }
    const openedAt = new Date().toISOString();
    await ref.update({ opened: true, openedAt });

    // إشعار الشريك
    try {
      const userSnap  = await db().collection('users').doc(req.user!.uid).get();
      const partnerId = userSnap.data()?.partnerId as string;
      if (partnerId) {
        await sendToUser(partnerId, {
          title:        '⏳ كبسولة زمنية فُتحت!',
          body:         `تمّ فتح كبسولة "${capsule.title}"`,
          type:         'capsule_opening',
          targetScreen: '/capsules',
        });
      }
    } catch { /* FCM failure is non-critical */ }

    res.json({ success: true, openedAt });
  } catch { res.status(500).json({ error: 'Failed to open capsule' }); }
});

// DELETE /api/capsules/:coupleId/:capsuleId
router.delete('/:coupleId/:capsuleId', async (req: Request, res: Response): Promise<void> => {
  try {
    const ref  = db()
      .collection('couples').doc(req.params.coupleId)
      .collection('capsules').doc(req.params.capsuleId);
    const snap = await ref.get();
    if (!snap.exists) { res.status(404).json({ error: 'Not found' }); return; }
    if (snap.data()?.ownerId !== req.user!.uid) {
      res.status(403).json({ error: 'Forbidden' });
      return;
    }
    await ref.delete();
    res.json({ success: true });
  } catch { res.status(500).json({ error: 'Failed to delete capsule' }); }
});

export default router;
