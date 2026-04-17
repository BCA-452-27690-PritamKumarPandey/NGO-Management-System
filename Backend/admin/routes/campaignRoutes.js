import express from "express";
import {
    createCampaign,
    updateCampaign,
    deleteCampaign,
    getAllCampaigns,
    getCampaignById,
    getCampaignAnalytics,
} from "../controllers/campaignController.js";
import authMiddleware from "../../middleware/authMiddleware.js";

const router = express.Router();

router.post("/", authMiddleware, createCampaign);
router.put("/:id", authMiddleware, updateCampaign);
router.delete("/:id", authMiddleware, deleteCampaign);
router.get("/", getAllCampaigns);
router.get("/:id", getCampaignById);
router.get("/:id/analytics", getCampaignAnalytics);

export default router;
