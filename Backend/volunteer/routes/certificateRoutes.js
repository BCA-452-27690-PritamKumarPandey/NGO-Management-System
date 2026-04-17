import express from 'express';
import { authMiddleware } from '../../middleware/authMiddleware.js';
import * as certCtrl from '../controllers/certificateController.js';

const router = express.Router();

// Public verification endpoint
router.get('/verify/:uniqueId', certCtrl.verifyPublic);

// Generate certificate from donation (admin)
router.post('/from-donation/:donationId', authMiddleware, certCtrl.generateFromDonation);

// Generate certificate for volunteer from donation (admin)
router.post('/from-volunteer/:donationId', authMiddleware, certCtrl.generateFromVolunteer);

// Admin list
router.get('/', authMiddleware, certCtrl.listCertificates);

// My certificates
router.get('/mine', authMiddleware, certCtrl.myCertificates);

// Preview (protected - admin or recipient)
router.get('/:id/preview', authMiddleware, certCtrl.previewCertificate);

// Approve/issue (admin)
router.post('/:id/approve', authMiddleware, certCtrl.approveCertificate);

// Reject (admin)
router.post('/:id/reject', authMiddleware, certCtrl.rejectCertificate);

// Re-issue (admin)
router.post('/:id/reissue', authMiddleware, certCtrl.reissueCertificate);

// Download (recipient or admin)
router.get('/:id/download', authMiddleware, certCtrl.downloadCertificate);

export default router;
