// src/services/fcm.service.ts
import { getMessaging } from 'firebase-admin/messaging';
import { db } from '../lib/firebase';

export type NotificationType =
  | 'azkar_reminder'
  | 'partner_message'
  | 'session_invite'
  | 'capsule_opening'
  | 'task_reminder'
  | 'achievement'
  | 'arbitration';

interface NotificationPayload {
  title:        string;
  body:         string;
  type:         NotificationType;
  targetScreen: string;
  data?:        Record<string, string>;
}

// ── Get FCM token for a user ──────────────────────────────────────────────────
async function getUserFcmToken(userId: string): Promise<string | null> {
  const snap = await db().collection('users').doc(userId).get();
  return snap.exists ? (snap.data()?.fcmToken ?? null) : null;
}

// ── Send to single user ───────────────────────────────────────────────────────
export async function sendToUser(
  userId:       string,
  notification: NotificationPayload
): Promise<void> {
  const token = await getUserFcmToken(userId);
  if (!token) {
    console.warn(`No FCM token for user: ${userId}`);
    return;
  }

  const sounds: Record<NotificationType, string> = {
    azkar_reminder:  'adhan_soft',
    partner_message: 'chime_soft',
    session_invite:  'melody',
    capsule_opening: 'celebration',
    task_reminder:   'alert',
    achievement:     'achievement',
    arbitration:     'formal',
  };

  try {
    await getMessaging().send({
      token,
      notification: {
        title: notification.title,
        body:  notification.body,
      },
      data: {
        type:         notification.type,
        targetScreen: notification.targetScreen,
        ...(notification.data ?? {}),
      },
      android: {
        priority: 'high',
        notification: {
          sound: sounds[notification.type] ?? 'default',
          channelId: 'kokab_main',
        },
      },
      apns: {
        payload: {
          aps: {
            sound: `${sounds[notification.type]}.aiff`,
            badge: 1,
          },
        },
      },
    });
  } catch (err) {
    console.error(`FCM send error for ${userId}:`, err);
  }
}

// ── Send to couple (both users) ───────────────────────────────────────────────
export async function sendToCouple(
  coupleId:     string,
  notification: NotificationPayload,
  excludeUid?:  string
): Promise<void> {
  const coupleSnap = await db().collection('couples').doc(coupleId).get();
  if (!coupleSnap.exists) return;

  const { user1Id, user2Id } = coupleSnap.data() as { user1Id: string; user2Id: string };
  const targets = [user1Id, user2Id].filter((uid) => uid !== excludeUid);

  await Promise.all(targets.map((uid) => sendToUser(uid, notification)));
}
