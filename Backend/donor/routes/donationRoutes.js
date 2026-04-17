import express from "express";
import { upload as memoryUpload } from "../../idle/controllers/uploadController.js";
import {
  createDonation,
  deleteDonation,
  getAllDonations,
  getMyDonations,
  approveDonation,
  assignDonation,
  approveDonationCompletion,
  markDonationComplete,
  getDonationById,
} from "../controllers/donationController.js";
import { authMiddleware } from "../../middleware/authMiddleware.js";

const router = express.Router();

// Donor creates donation
router.post("/", authMiddleware, createDonation);

// Get all donations (admin)
router.get("/", authMiddleware, getAllDonations);

// Donor gets own donations
router.get("/my", authMiddleware, getMyDonations);

// Admin actions
router.patch("/:id/approve", authMiddleware, approveDonation);
router.patch("/:id/assign", authMiddleware, assignDonation);
router.post("/:id/approveCompletion", authMiddleware, approveDonationCompletion);
router.post("/:id/complete", (req, res, next) => {
  console.log('Route hit for donation completion:', req.params.id);
  console.log('Request headers:', Object.keys(req.headers));
  console.log('Content-Type:', req.headers['content-type']);
  next();
}, authMiddleware, (req, res, next) => {
  console.log('After auth middleware');
  console.log('User:', req.user);
  next();
}, memoryUpload.single("photo"), (req, res, next) => {
  console.log('After upload middleware');
  console.log('File received:', req.file ? 'YES' : 'NO');
  if (req.file) {
    console.log('File details:', {
      originalname: req.file.originalname,
      size: req.file.size,
      mimetype: req.file.mimetype,
      fieldname: req.file.fieldname
    });
  }
  next();
}, markDonationComplete);
router.delete("/:id", authMiddleware, deleteDonation);

// Health check
router.get("/health", (req, res) => {
  res.json({ status: "OK", message: "Donation routes are working" });
});

// Get donation by ID
router.get("/:id", getDonationById);

export default router;
