import { Router } from 'express';
import * as admin from 'firebase-admin';
const router = Router();

const generateInviteCode = () => Math.random().toString(36).substring(2, 8).toUpperCase();

router.post('/register', async (req, res) => {
  try {
    const { name, role } = req.body;
    const authHeader = req.headers.authorization;
    if (!authHeader) return res.status(401).json({ error: 'No token' });
    const token = authHeader.split('Bearer ')[1];
    const decodedToken = await admin.auth().verifyIdToken(token);
    const userPayload = {
      uid: decodedToken.uid, name, role,
      email: decodedToken.email,
      inviteCode: generateInviteCode(),
      partnerConnected: false,
      createdAt: admin.firestore.FieldValue.serverTimestamp(),
    };
    await admin.firestore().collection('users').doc(decodedToken.uid).set(userPayload);
    const savedDoc = await admin.firestore().collection('users').doc(decodedToken.uid).get();
    res.json({ success: true, user: savedDoc.data() });
  } catch (error: any) { res.status(500).json({ error: error.message }); }
});

router.get('/me', async (req, res) => {
  try {
    const authHeader = req.headers.authorization;
    if (!authHeader) return res.status(401).json({ error: 'No token' });
    const token = authHeader.split('Bearer ')[1];
    const decodedToken = await admin.auth().verifyIdToken(token);
    const userDoc = await admin.firestore().collection('users').doc(decodedToken.uid).get();
    if (!userDoc.exists) return res.status(404).json({ error: 'User not found' });
    res.json({ success: true, user: userDoc.data() });
  } catch (error: any) { res.status(500).json({ error: error.message }); }
});

router.post('/connect-partner', async (req, res) => {
  try {
    const { inviteCode } = req.body;
    const authHeader = req.headers.authorization;
    if (!authHeader) return res.status(401).json({ error: 'No token' });
    const token = authHeader.split('Bearer ')[1];
    const decodedToken = await admin.auth().verifyIdToken(token);
    const myUid = decodedToken.uid;

    const partnerQuery = await admin.firestore().collection('users').where('inviteCode', '==', inviteCode).limit(1).get();
    if (partnerQuery.empty) return res.status(404).json({ error: 'كود الدعوة غير صحيح' });

    const partnerDoc = partnerQuery.docs[0];
    const partnerUid = partnerDoc.id;
    if (partnerUid === myUid) return res.status(400).json({ error: 'لا يمكنك ربط حسابك بنفسك' });

    const batch = admin.firestore().batch();
    batch.update(admin.firestore().collection('users').doc(myUid), { partnerId: partnerUid, partnerConnected: true });
    batch.update(admin.firestore().collection('users').doc(partnerUid), { partnerId: myUid, partnerConnected: true });
    await batch.commit();
    res.json({ success: true });
  } catch (error: any) { res.status(500).json({ error: error.message }); }
});

export default router;
