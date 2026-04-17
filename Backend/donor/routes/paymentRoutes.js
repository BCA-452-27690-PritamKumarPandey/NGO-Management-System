import express from "express";
import {
  createDonationPayment,
  confirmDonationPayment,
  getPaymentStatus,
  processDonationRefund,
  getAllPaymentTransactions,
  getPaymentStatistics,
  handlePaymentWebhook
} from "../controllers/paymentController.js";
import { authMiddleware } from "../../middleware/authMiddleware.js";

const router = express.Router();

// Create payment intent for donation
router.post("/create", authMiddleware, createDonationPayment);

// Confirm payment after successful payment
router.post("/confirm", authMiddleware, confirmDonationPayment);

// Get payment status for a donation
router.get("/status/:donationId", authMiddleware, getPaymentStatus);

// Process refund (Admin only)
router.post("/refund", authMiddleware, processDonationRefund);

// Get all payment transactions (Admin only)
router.get("/transactions", authMiddleware, getAllPaymentTransactions);

// Get payment statistics (Admin only)
router.get("/statistics", authMiddleware, getPaymentStatistics);

// Handle Stripe webhooks
router.post("/webhook", express.raw({ type: 'application/json' }), handlePaymentWebhook);

export default router;
