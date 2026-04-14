// src/routes/achievements.ts
import { Router, Request, Response } from 'express';
import { db } from '../lib/firebase';

const router = Router();

const XP_REWARDS: Record<string, number> = {
  ach_fajr_30:         500,
  ach_quran_100:       1000,
  ach_tasks_50:        300,
  ach_tasks_200:       800,
  ach_water_30:        400,
  ach_books_5:         600,
  ach_books_12:        1200,
  ach_goals_5:         700,
  ach_saving_1000:     500,
  ach_romance_match:   600,
  ach_memories_10:     400,
  ach_azkar_shared_20: 800,
};

/**
 * GET /api/achievements
 * يجلب تقدم الإنجازات المحفوظ للمستخدم
 */
router.get('/', async (req: Request, res: Response): Promise<void> => {
  try {
    const { uid } = req.user!;
    const snap = await db()
      .collection('users').doc(uid)
      .collection('achievements')
      .get();

    const progress: Record<string, number> = {};
    snap.docs.forEach((d) => {
      progress[d.id] = (d.data().current as number) ?? 0;
    });

    res.json({ progress });
  } catch {
    res.status(500).json({ error: 'Failed to fetch achievements' });
  }
});

/**
 * PATCH /api/achievements/:achievementId
 * يحدّث تقدم إنجاز معين
 */
router.patch('/:achievementId', async (req: Request, res: Response): Promise<void> => {
  try {
    const { uid }           = req.user!;
    const { achievementId } = req.params;
    const { current, unlocked } = req.body;

    await db()
      .collection('users').doc(uid)
      .collection('achievements')
      .doc(achievementId)
      .set(
        {
          current:    current   ?? 0,
          unlocked:   unlocked  ?? false,
          unlockedAt: unlocked  ? new Date().toISOString() : null,
          updatedAt:  new Date().toISOString(),
        },
        { merge: true }
      );

    // إذا فُتح الإنجاز → أضف XP للمستخدم
    if (unlocked) {
      const xpGain = XP_REWARDS[achievementId] ?? 0;
      if (xpGain > 0) {
        const userRef  = db().collection('users').doc(uid);
        const userSnap = await userRef.get();
        const currentXP = (userSnap.data()?.stats?.xp as number) ?? 0;
        await userRef.update({ 'stats.xp': currentXP + xpGain });
      }
    }

    res.json({ success: true });
  } catch {
    res.status(500).json({ error: 'Failed to update achievement' });
  }
});

export default router;
