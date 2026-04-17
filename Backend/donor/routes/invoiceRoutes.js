import express from 'express';
import { sendInvoiceEmail } from '../controllers/invoiceController.js';
import authMiddleware from '../../middleware/authMiddleware.js';

const router = express.Router();

// Send invoice email
router.post('/send', authMiddleware, sendInvoiceEmail);

export default router;
