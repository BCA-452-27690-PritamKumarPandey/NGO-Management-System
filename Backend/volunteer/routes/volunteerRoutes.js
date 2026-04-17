import express from "express";
import {
  registerVolunteer,
  getAllVolunteers,
  getLeaderboard,
  getVolunteerDonations, // fixed import
  getMyVolunteer,
} from "../controllers/volunteerController.js";
import { addFeedback, getFeedbacks, moderateFeedback } from "../controllers/volunteerController.js";
import { authMiddleware } from "../../middleware/authMiddleware.js";
import { deleteVolunteer } from "../controllers/volunteerController.js";

const router = express.Router();

// Volunteer self-register
router.post("/register", authMiddleware, registerVolunteer);

// Admin → view all volunteers
router.get("/", authMiddleware, getAllVolunteers);

// Volunteer → view their assigned donations
router.get("/assigned", authMiddleware, getVolunteerDonations);
// Volunteer → get own volunteer profile
router.get("/me", authMiddleware, getMyVolunteer);

// Donor: add feedback for a volunteer
router.post("/:id/feedback", authMiddleware, addFeedback);

// Get feedbacks for a volunteer (admin or volunteer or public limited)
router.get("/:id/feedbacks", authMiddleware, getFeedbacks);

// Admin: moderate feedback (hide/show/delete)
router.post("/:id/feedback/:feedbackId/moderate", authMiddleware, moderateFeedback);

// Leaderboard (all volunteers sorted by points)
router.get("/leaderboard", authMiddleware, getLeaderboard);
// Admin → delete a volunteer (and unassign their donations)
router.delete("/:id", authMiddleware, deleteVolunteer);

export default router;
