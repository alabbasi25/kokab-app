// src/routes/chat.ts
import { Router, Request, Response } from 'express';
import { db } from '../lib/firebase';
import { sendToUser } from '../services/fcm.service';
import * as admin from 'firebase-admin';

const router = Router();

// GET /api/chat/messages/:coupleId
router.get('/messages/:coupleId', async (req: Request, res: Response): Promise<void> => {
  try {
    const { coupleId } = req.params;
    const limit = parseInt(req.query.limit as string) || 50;
    const snap = await db()
      .collection('couples').doc(coupleId)
      .collection('chat')
      .orderBy('createdAt', 'desc')
      .limit(limit)
      .get();
    const messages = snap.docs.map((d) => ({ id: d.id, ...d.data() })).reverse();
    res.json({ messages });
  } catch { res.status(500).json({ error: 'Failed to fetch messages' }); }
});

// POST /api/chat/messages
router.post('/messages', async (req: Request, res: Response): Promise<void> => {
  try {
    const { uid } = req.user!;
    const { coupleId, text, type = 'text', replyTo } = req.body;
    if (!coupleId || !text?.trim()) { res.status(400).json({ error: 'coupleId and text required' }); return; }
    const userSnap = await db().collection('users').doc(uid).get();
    if (userSnap.data()?.coupleId !== coupleId) { res.status(403).json({ error: 'Forbidden' }); return; }
    const msgRef = db().collection('couples').doc(coupleId).collection('chat').doc();
    const message = {
      id: msgRef.id, senderId: uid, text: text.trim(), type,
      replyTo: replyTo || null, reactions: {}, pinned: false,
      createdAt: new Date().toISOString(), read: false,
    };
    await msgRef.set(message);
    const partnerId = userSnap.data()?.partnerId as string;
    if (partnerId) {
      await sendToUser(partnerId, {
        title: userSnap.data()?.name ?? 'رسالة جديدة',
        body: text.trim().substring(0, 80),
        type: 'partner_message',
        targetScreen: `/chat/${coupleId}`,
      });
    }
    res.status(201).json({ message });
  } catch { res.status(500).json({ error: 'Failed to send message' }); }
});

// POST /api/chat/react
router.post('/react', async (req: Request, res: Response): Promise<void> => {
  try {
    const { uid } = req.user!;
    const { coupleId, messageId, emoji } = req.body;
    const msgRef = db().collection('couples').doc(coupleId).collection('chat').doc(messageId);
    await msgRef.update({ [`reactions.${uid}`]: emoji || admin.firestore.FieldValue.delete() });
    res.json({ success: true });
  } catch { res.status(500).json({ error: 'Failed to react' }); }
});

// DELETE /api/chat/messages/:coupleId/:messageId
router.delete('/messages/:coupleId/:messageId', async (req: Request, res: Response): Promise<void> => {
  try {
    const { uid } = req.user!;
    const { coupleId, messageId } = req.params;
    const msgRef = db().collection('couples').doc(coupleId).collection('chat').doc(messageId);
    const msgSnap = await msgRef.get();
    if (!msgSnap.exists || msgSnap.data()?.senderId !== uid) { res.status(403).json({ error: 'Forbidden' }); return; }
    await msgRef.delete();
    res.json({ success: true });
  } catch { res.status(500).json({ error: 'Failed to delete' }); }
});

// POST /api/chat/pin
router.post('/pin', async (req: Request, res: Response): Promise<void> => {
  try {
    const { coupleId, messageId, pinned } = req.body;
    await db().collection('couples').doc(coupleId).collection('chat').doc(messageId).update({ pinned: !!pinned });
    res.json({ success: true });
  } catch { res.status(500).json({ error: 'Failed to pin' }); }
});

export default router;
