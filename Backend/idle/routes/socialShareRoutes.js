import express from "express";
import {
  generateShareContent,
  trackShareClick,
  trackReferral,
  getShareStats
} from "../controllers/socialShareController.js";

const router = express.Router();

// Generate shareable content
router.post("/generate", generateShareContent);

// Track share click
router.get("/track/:shareId", trackShareClick);

// Track referral conversion
router.get("/referral/:referralCode", trackReferral);

// Get user's share statistics
router.get("/stats", getShareStats);

export default router;
