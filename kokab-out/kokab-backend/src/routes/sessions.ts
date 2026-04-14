// src/routes/sessions.ts
import { Router } from 'express';
const router = Router();
router.get('/', (_, res) => res.json({ data: [], message: 'sessions - Coming in next phase' }));
export default router;
