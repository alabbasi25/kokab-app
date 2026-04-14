// src/routes/religious.ts — Phase 3: Full Azkar + Sessions
import { Router, Request, Response } from 'express';
import { db } from '../lib/firebase';
import { sendToUser } from '../services/fcm.service';

const router = Router();

// POST /api/religious/session/start
router.post('/session/start', async (req: Request, res: Response): Promise<void> => {
  try {
    const { uid } = req.user!;
    const { coupleId, azkarType } = req.body;
    if (!coupleId || !azkarType) { res.status(400).json({ error: 'coupleId and azkarType required' }); return; }
    const sessionRef = db().collection('couples').doc(coupleId).collection('shared_sessions').doc();
    const session = {
      id: sessionRef.id, type: 'azkar', azkarType,
      initiatorId: uid,
      participants: { [uid]: { joined: true, counts: {}, completedAt: null } },
      status: 'waiting', createdAt: new Date().toISOString(),
    };
    await sessionRef.set(session);
    const userSnap  = await db().collection('users').doc(uid).get();
    const partnerId = userSnap.data()?.partnerId as string;
    const myName    = userSnap.data()?.name as string;
    if (partnerId) {
      await sendToUser(partnerId, {
        title: '🕌 دعوة جلسة أذكار',
        body: `${myName} يدعوك لجلسة أذكار ${azkarType === 'morning' ? 'الصباح' : 'المساء'}`,
        type: 'session_invite', targetScreen: `/religious`,
        data: { sessionId: sessionRef.id, coupleId },
      });
    }
    res.status(201).json({ session });
  } catch { res.status(500).json({ error: 'Failed to start session' }); }
});

// POST /api/religious/session/join
router.post('/session/join', async (req: Request, res: Response): Promise<void> => {
  try {
    const { uid } = req.user!;
    const { coupleId, sessionId } = req.body;
    await db().collection('couples').doc(coupleId).collection('shared_sessions').doc(sessionId)
      .update({ [`participants.${uid}`]: { joined: true, counts: {}, completedAt: null }, status: 'active' });
    res.json({ success: true });
  } catch { res.status(500).json({ error: 'Failed to join session' }); }
});

// PATCH /api/religious/session/count
router.patch('/session/count', async (req: Request, res: Response): Promise<void> => {
  try {
    const { uid } = req.user!;
    const { coupleId, sessionId, dhikrId, count } = req.body;
    await db().collection('couples').doc(coupleId).collection('shared_sessions').doc(sessionId)
      .update({ [`participants.${uid}.counts.${dhikrId}`]: count });
    res.json({ success: true });
  } catch { res.status(500).json({ error: 'Failed to update count' }); }
});

// GET /api/religious/azkar-data?type=morning|evening
router.get('/azkar-data', (_req: Request, res: Response): void => {
  const type = (_req.query.type as string) ?? 'morning';
  const morning = [
    { id:'a1', text:'أَعُوذُ بِاللهِ مِنَ الشَّيْطَانِ الرَّجِيمِ', count:1, category:'استعاذة' },
    { id:'a2', text:'أَصْبَحْنَا وَأَصْبَحَ الْمُلْكُ لِلَّهِ وَالْحَمْدُ لِلَّهِ، لَا إِلَهَ إِلَّا اللَّهُ وَحْدَهُ لَا شَرِيكَ لَهُ، لَهُ الْمُلْكُ وَلَهُ الْحَمْدُ وَهُوَ عَلَى كُلِّ شَيْءٍ قَدِيرٌ', count:1, category:'أذكار الصباح' },
    { id:'a3', text:'اللَّهُمَّ بِكَ أَصْبَحْنَا، وَبِكَ أَمْسَيْنَا، وَبِكَ نَحْيَا، وَبِكَ نَمُوتُ وَإِلَيْكَ النُّشُورُ', count:1, category:'أذكار الصباح' },
    { id:'a4', text:'سُبْحَانَ اللهِ وَبِحَمْدِهِ', count:100, category:'تسبيح' },
    { id:'a5', text:'لَا إِلَهَ إِلَّا اللَّهُ وَحْدَهُ لَا شَرِيكَ لَهُ، لَهُ الْمُلْكُ وَلَهُ الْحَمْدُ وَهُوَ عَلَى كُلِّ شَيْءٍ قَدِيرٌ', count:10, category:'تهليل' },
    { id:'a6', text:'اللَّهُمَّ صَلِّ وَسَلِّمْ عَلَى نَبِيِّنَا مُحَمَّدٍ', count:10, category:'صلاة على النبي' },
    { id:'a7', text:'حَسْبِيَ اللَّهُ لَا إِلَهَ إِلَّا هُوَ عَلَيْهِ تَوَكَّلْتُ وَهُوَ رَبُّ الْعَرْشِ الْعَظِيمِ', count:7, category:'توكل' },
  ];
  const evening = [
    { id:'e1', text:'أَعُوذُ بِاللهِ مِنَ الشَّيْطَانِ الرَّجِيمِ', count:1, category:'استعاذة' },
    { id:'e2', text:'أَمْسَيْنَا وَأَمْسَى الْمُلْكُ لِلَّهِ وَالْحَمْدُ لِلَّهِ، لَا إِلَهَ إِلَّا اللَّهُ وَحْدَهُ لَا شَرِيكَ لَهُ', count:1, category:'أذكار المساء' },
    { id:'e3', text:'اللَّهُمَّ بِكَ أَمْسَيْنَا، وَبِكَ أَصْبَحْنَا، وَبِكَ نَحْيَا، وَبِكَ نَمُوتُ وَإِلَيْكَ الْمَصِيرُ', count:1, category:'أذكار المساء' },
    { id:'e4', text:'سُبْحَانَ اللهِ وَبِحَمْدِهِ', count:100, category:'تسبيح' },
    { id:'e5', text:'لَا إِلَهَ إِلَّا اللَّهُ وَحْدَهُ لَا شَرِيكَ لَهُ، لَهُ الْمُلْكُ وَلَهُ الْحَمْدُ وَهُوَ عَلَى كُلِّ شَيْءٍ قَدِيرٌ', count:10, category:'تهليل' },
    { id:'e6', text:'اللَّهُمَّ صَلِّ وَسَلِّمْ عَلَى نَبِيِّنَا مُحَمَّدٍ', count:10, category:'صلاة على النبي' },
    { id:'e7', text:'أَعُوذُ بِكَلِمَاتِ اللَّهِ التَّامَّاتِ مِنْ شَرِّ مَا خَلَقَ', count:3, category:'تعوذ' },
  ];
  res.json({ azkar: type === 'morning' ? morning : evening });
});

export default router;
