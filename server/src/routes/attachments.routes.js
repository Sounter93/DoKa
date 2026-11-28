import { Router } from 'express';
import { uploadAttachment } from '../controllers/attachments.controller.js';
import { uploadAttachmentFile } from '../middleware/upload.js';

const router = Router();

// Trasa jest za authenticateToken, więc niezalogowany nie zapisze nic na dysku
router.post('/', uploadAttachmentFile, uploadAttachment);

export default router;
