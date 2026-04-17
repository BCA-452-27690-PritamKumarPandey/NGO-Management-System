import express from "express";
import {
  submitNeed,
  submitCompletionByVolunteer,
  getMyNeeds,
} from "../controllers/volunteerNeedController.js";
import { authMiddleware } from "../../middleware/authMiddleware.js";

const router = express.Router();

// Submit new need (anyone can submit, but auth users get auto-filled volunteer info)
router.post("/", submitNeed);

// Volunteer submits completion proof/feedback
router.post("/:id/complete", authMiddleware, submitCompletionByVolunteer);

// Volunteer gets their own submitted needs
router.get("/my", authMiddleware, getMyNeeds);

// Health check
router.get("/health", (req, res) => {
  res.json({ status: "OK", message: "Volunteer need routes are working" });
});

export default router;
