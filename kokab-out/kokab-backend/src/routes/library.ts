// src/routes/library.ts
import { Router, Request, Response } from 'express';
import { db } from '../lib/firebase';

const router = Router();

// ─── Books ────────────────────────────────────────────────────────────────────

router.get('/books', async (req: Request, res: Response): Promise<void> => {
  try {
    const snap = await db().collection('users').doc(req.user!.uid).collection('library_books').orderBy('createdAt', 'desc').get();
    res.json({ data: snap.docs.map((d) => ({ id: d.id, ...d.data() })) });
  } catch { res.status(500).json({ error: 'Failed' }); }
});

router.post('/books', async (req: Request, res: Response): Promise<void> => {
  try {
    const { title, author, status, coverUrl, notes } = req.body;
    if (!title?.trim()) { res.status(400).json({ error: 'title required' }); return; }
    const payload = {
      title: title.trim(), author: author?.trim() ?? '',
      coverUrl: coverUrl ?? null, progress: status === 'completed' ? 100 : 0,
      status: status ?? 'want', startDate: null, endDate: null,
      rating: 0, notes: notes?.trim() ?? '', createdAt: Date.now(),
    };
    const ref = await db().collection('users').doc(req.user!.uid).collection('library_books').add(payload);
    res.status(201).json({ data: { id: ref.id, ...payload } });
  } catch { res.status(500).json({ error: 'Failed' }); }
});

router.patch('/books/:bookId', async (req: Request, res: Response): Promise<void> => {
  try {
    await db().collection('users').doc(req.user!.uid).collection('library_books')
      .doc(req.params.bookId).update({ ...req.body, updatedAt: Date.now() });
    res.json({ success: true });
  } catch { res.status(500).json({ error: 'Failed' }); }
});

router.delete('/books/:bookId', async (req: Request, res: Response): Promise<void> => {
  try {
    await db().collection('users').doc(req.user!.uid).collection('library_books').doc(req.params.bookId).delete();
    res.json({ success: true });
  } catch { res.status(500).json({ error: 'Failed' }); }
});

// ─── Courses ──────────────────────────────────────────────────────────────────

router.get('/courses', async (req: Request, res: Response): Promise<void> => {
  try {
    const snap = await db().collection('users').doc(req.user!.uid).collection('library_courses').orderBy('createdAt', 'desc').get();
    res.json({ data: snap.docs.map((d) => ({ id: d.id, ...d.data() })) });
  } catch { res.status(500).json({ error: 'Failed' }); }
});

router.post('/courses', async (req: Request, res: Response): Promise<void> => {
  try {
    const { title, platform } = req.body;
    if (!title?.trim()) { res.status(400).json({ error: 'title required' }); return; }
    const payload = { title: title.trim(), platform: platform?.trim() ?? 'غير محدد', progress: 0, status: 'active', createdAt: Date.now() };
    const ref = await db().collection('users').doc(req.user!.uid).collection('library_courses').add(payload);
    res.status(201).json({ data: { id: ref.id, ...payload } });
  } catch { res.status(500).json({ error: 'Failed' }); }
});

router.patch('/courses/:courseId', async (req: Request, res: Response): Promise<void> => {
  try {
    await db().collection('users').doc(req.user!.uid).collection('library_courses')
      .doc(req.params.courseId).update({ ...req.body, updatedAt: Date.now() });
    res.json({ success: true });
  } catch { res.status(500).json({ error: 'Failed' }); }
});

// ─── Hobbies ──────────────────────────────────────────────────────────────────

router.get('/hobbies', async (req: Request, res: Response): Promise<void> => {
  try {
    const snap = await db().collection('users').doc(req.user!.uid).collection('library_hobbies').orderBy('createdAt', 'desc').get();
    res.json({ data: snap.docs.map((d) => ({ id: d.id, ...d.data() })) });
  } catch { res.status(500).json({ error: 'Failed' }); }
});

router.post('/hobbies', async (req: Request, res: Response): Promise<void> => {
  try {
    const { name, icon, weeklyHours } = req.body;
    if (!name?.trim()) { res.status(400).json({ error: 'name required' }); return; }
    const payload = { name: name.trim(), icon: icon ?? '🎨', weeklyHours: weeklyHours ?? 2, loggedHours: 0, createdAt: Date.now() };
    const ref = await db().collection('users').doc(req.user!.uid).collection('library_hobbies').add(payload);
    res.status(201).json({ data: { id: ref.id, ...payload } });
  } catch { res.status(500).json({ error: 'Failed' }); }
});

router.patch('/hobbies/:hobbyId', async (req: Request, res: Response): Promise<void> => {
  try {
    await db().collection('users').doc(req.user!.uid).collection('library_hobbies')
      .doc(req.params.hobbyId).update({ ...req.body, updatedAt: Date.now() });
    res.json({ success: true });
  } catch { res.status(500).json({ error: 'Failed' }); }
});

export default router;
