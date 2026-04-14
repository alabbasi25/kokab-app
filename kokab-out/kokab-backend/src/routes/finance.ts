// src/routes/finance.ts
import { Router, Request, Response } from 'express';
import * as admin from 'firebase-admin';
import { db } from '../lib/firebase';

const router = Router();

// GET /api/finance/summary?month=2025-01  ← static route أولاً
router.get('/summary', async (req: Request, res: Response) => {
  try {
    const uid = req.user!.uid;
    const month = (req.query.month as string) || new Date().toISOString().substring(0, 7);
    const snap = await db().collection('users').doc(uid).collection('finance')
      .where('month', '==', month).get();
    let income = 0, expense = 0, debt = 0;
    snap.docs.forEach((d) => {
      const tx = d.data();
      if (tx.type === 'income') income += tx.amount;
      else if (tx.type === 'expense') expense += tx.amount;
      else if (tx.type === 'debt') debt += tx.amount;
    });
    res.json({ data: { income, expense, debt, balance: income - expense, month } });
  } catch (err: unknown) { res.status(500).json({ error: (err as Error).message }); }
});

// GET /api/finance?type=expense&month=2025-01
router.get('/', async (req: Request, res: Response) => {
  try {
    const uid = req.user!.uid;
    const { type, month } = req.query;
    let query = db().collection('users').doc(uid).collection('finance')
      .orderBy('createdAt', 'desc') as admin.firestore.Query;
    if (type) query = query.where('type', '==', type);
    if (month) query = query.where('month', '==', month);
    const snap = await query.limit(200).get();
    res.json({ data: snap.docs.map((d) => ({ id: d.id, ...d.data() })) });
  } catch (err: unknown) { res.status(500).json({ error: (err as Error).message }); }
});

// POST /api/finance
router.post('/', async (req: Request, res: Response) => {
  try {
    const uid = req.user!.uid;
    const { type, category, title, amount, date, time, visibility, note } = req.body;
    if (!type || !title || !amount) {
      res.status(400).json({ error: 'type, title and amount required' });
      return;
    }
    const now = new Date();
    const txDate = date || now.toISOString().split('T')[0];
    const data = {
      type, category: category || 'other', title, amount: parseFloat(amount),
      date: txDate, time: time || now.toLocaleTimeString('ar', { hour: '2-digit', minute: '2-digit' }),
      month: txDate.substring(0, 7), visibility: visibility || 'private',
      note: note || null, ownerId: uid, createdAt: Date.now(),
    };
    const ref = await db().collection('users').doc(uid).collection('finance').add(data);
    res.status(201).json({ data: { id: ref.id, ...data } });
  } catch (err: unknown) { res.status(500).json({ error: (err as Error).message }); }
});

// DELETE /api/finance/:id
router.delete('/:id', async (req: Request, res: Response) => {
  try {
    const uid = req.user!.uid;
    await db().collection('users').doc(uid).collection('finance').doc(req.params.id).delete();
    res.json({ success: true });
  } catch (err: unknown) { res.status(500).json({ error: (err as Error).message }); }
});

export default router;
