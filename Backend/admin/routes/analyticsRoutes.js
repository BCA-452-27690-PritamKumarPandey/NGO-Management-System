import express from "express";
import { getAnalytics, getDashboardMetrics } from "../controllers/analyticsController.js";

const router = express.Router();

// Get comprehensive analytics data
router.get("/", getAnalytics);

// Get real-time dashboard metrics
router.get("/dashboard", getDashboardMetrics);

export default router;
