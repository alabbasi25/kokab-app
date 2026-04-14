// src/routes/stats.ts
import { Router, Request, Response } from 'express';
import { db } from '../lib/firebase';

const router = Router();

// GET /api/stats?coupleId=xxx
router.get('/', async (req: Request, res: Response): Promise<void> => {
  try {
    const { coupleId } = req.query as { coupleId?: string };
    if (!coupleId) { res.status(400).json({ error: 'coupleId required' }); return; }

    const userSnap = await db().collection('users').doc(req.user!.uid).get();
    if (userSnap.data()?.coupleId !== coupleId) {
      res.status(403).json({ error: 'Forbidden' });
      return;
    }

    const [
      memoriesSnap,
      childrenSnap,
      capsuleSnap,
      arbitrationsSnap,
    ] = await Promise.all([
      db().collection('couples').doc(coupleId).collection('memories').count().get(),
      db().collection('couples').doc(coupleId).collection('children').count().get(),
      db().collection('couples').doc(coupleId).collection('capsules').count().get(),
      db().collection('couples').doc(coupleId).collection('arbitrations').count().get(),
    ]);

    const userData  = userSnap.data()!;
    const partnerId = userData.partnerId as string;
    const partnerSnap = partnerId
      ? await db().collection('users').doc(partnerId).get()
      : null;
    const partnerData = partnerSnap?.data();

    const azkarSessionsTotal =
      (userData.stats?.totalAzkar ?? 0) + (partnerData?.stats?.totalAzkar ?? 0);

    res.json({
      data: {
        memoriesCount:     memoriesSnap.data().count,
        childrenCount:     childrenSnap.data().count,
        capsulesCount:     capsuleSnap.data().count,
        arbitrationsCount: arbitrationsSnap.data().count,
        azkarSessionsTotal,
        myLevel:           userData.stats?.level    ?? 1,
        myXp:              userData.stats?.xp        ?? 0,
        myTotalTasks:      userData.stats?.totalTasks ?? 0,
        partnerLevel:      partnerData?.stats?.level ?? 1,
        partnerXp:         partnerData?.stats?.xp    ?? 0,
      },
    });
  } catch {
    res.status(500).json({ error: 'Failed to fetch stats' });
  }
});

export default router;
