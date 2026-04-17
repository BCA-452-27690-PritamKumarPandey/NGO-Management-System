import { Router } from 'express';
import { upload, uploadImageToCloudinary } from '../controllers/uploadController.js';

const router = Router();

// POST /api/uploads/image
router.post('/image', upload.single('file'), uploadImageToCloudinary);

export default router;
