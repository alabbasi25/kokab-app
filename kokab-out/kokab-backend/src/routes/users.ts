// src/routes/users.ts
import { Router, Request, Response } from 'express';
import { db } from '../lib/firebase';

const router = Router();

/** GET /api/users/profile */
router.get('/profile', async (req: Request, res: Response): Promise<void> => {
  try {
    const { uid } = req.user!;
    const snap = await db().collection('users').doc(uid).get();
    if (!snap.exists) {
      res.status(404).json({ error: 'User not found' });
      return;
    }
    res.json({ user: snap.data() });
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

/** PATCH /api/users/profile */
router.patch('/profile', async (req: Request, res: Response): Promise<void> => {
  try {
    const { uid } = req.user!;
    const allowed = ['name', 'avatar', 'birthdate', 'marriageDate', 'theme', 'settings'];
    const updates: Record<string, unknown> = {};
    for (const key of allowed) {
      if (req.body[key] !== undefined) updates[key] = req.body[key];
    }
    updates.updatedAt = new Date().toISOString();
    await db().collection('users').doc(uid).update(updates);
    res.json({ success: true });
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

/** PATCH /api/users/fcm-token */
router.patch('/fcm-token', async (req: Request, res: Response): Promise<void> => {
  try {
    const { uid } = req.user!;
    const { fcmToken } = req.body;
    if (!fcmToken) {
      res.status(400).json({ error: 'fcmToken required' });
      return;
    }
    await db().collection('users').doc(uid).update({ fcmToken });
    res.json({ success: true });
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

export default router;
