// src/routes/notifications.ts
import { Router, Request, Response } from 'express';
import { db } from '../lib/firebase';

const router = Router();

// GET /api/notifications
router.get('/', async (req: Request, res: Response): Promise<void> => {
  try {
    const snap = await db()
      .collection('users').doc(req.user!.uid)
      .collection('notification_log')
      .orderBy('createdAt', 'desc')
      .limit(50)
      .get();
    res.json({ data: snap.docs.map((d) => ({ id: d.id, ...d.data() })) });
  } catch { res.status(500).json({ error: 'Failed to fetch notifications' }); }
});

// PATCH /api/notifications/mark-all-read  ← يجب قبل /:notifId/read
router.patch('/mark-all-read', async (req: Request, res: Response): Promise<void> => {
  try {
    const snap = await db()
      .collection('users').doc(req.user!.uid)
      .collection('notification_log')
      .where('read', '==', false)
      .get();
    const batch = db().batch();
    snap.docs.forEach((d) => batch.update(d.ref, { read: true }));
    await batch.commit();
    res.json({ success: true, updated: snap.size });
  } catch { res.status(500).json({ error: 'Failed' }); }
});

// PATCH /api/notifications/:notifId/read
router.patch('/:notifId/read', async (req: Request, res: Response): Promise<void> => {
  try {
    await db()
      .collection('users').doc(req.user!.uid)
      .collection('notification_log').doc(req.params.notifId)
      .update({ read: true });
    res.json({ success: true });
  } catch { res.status(500).json({ error: 'Failed to mark as read' }); }
});

// DELETE /api/notifications/:notifId
router.delete('/:notifId', async (req: Request, res: Response): Promise<void> => {
  try {
    await db()
      .collection('users').doc(req.user!.uid)
      .collection('notification_log').doc(req.params.notifId)
      .delete();
    res.json({ success: true });
  } catch { res.status(500).json({ error: 'Failed' }); }
});

// DELETE /api/notifications — مسح الكل
router.delete('/', async (req: Request, res: Response): Promise<void> => {
  try {
    const snap = await db()
      .collection('users').doc(req.user!.uid)
      .collection('notification_log').get();
    const batch = db().batch();
    snap.docs.forEach((d) => batch.delete(d.ref));
    await batch.commit();
    res.json({ success: true, deleted: snap.size });
  } catch { res.status(500).json({ error: 'Failed' }); }
});

export default router;
