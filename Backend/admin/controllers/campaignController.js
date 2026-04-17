import mongoose from "mongoose";
import Campaign from "../../models/Campaign.js";
import Donation from "../../models/Donation.js";

/**
 * Campaign Controller
 * -------------------
 * Create, update, delete and query campaigns.
 * Includes analytics helper `getCampaignAnalytics` which aggregates donations
 * for simple progress reporting.
 *
 * Comments are added for clarity for students; no logic changed.
 */

export const createCampaign = async (req, res) => {
    try {
        if (!req.user.role || req.user.role.toLowerCase() !== "admin") {
            return res.status(403).json({ message: "Only admins can create campaigns" });
        }

        const { title, description, goalAmount, goalItems, isEmergency, startDate, endDate } = req.body;
        if (!title) return res.status(400).json({ message: "Title is required" });

        const campaign = new Campaign({
            title,
            description,
            goalAmount: goalAmount || 0,
            goalItems: goalItems || 0,
            isEmergency: !!isEmergency,
            startDate: startDate ? new Date(startDate) : undefined,
            endDate: endDate ? new Date(endDate) : undefined,
            createdBy: new mongoose.Types.ObjectId(req.user.id),
        });

        await campaign.save();
        res.status(201).json({ message: "Campaign created", campaign });
    } catch (err) {
        res.status(500).json({ message: "Error creating campaign" });
    }
};

export const updateCampaign = async (req, res) => {
    try {
        if (!req.user.role || req.user.role.toLowerCase() !== "admin") {
            return res.status(403).json({ message: "Only admins can update campaigns" });
        }
        const { id } = req.params;
        const updates = req.body;
        const campaign = await Campaign.findByIdAndUpdate(id, updates, { new: true });
        if (!campaign) return res.status(404).json({ message: "Campaign not found" });
        res.json({ message: "Campaign updated", campaign });
    } catch (err) {
        res.status(500).json({ message: "Error updating campaign" });
    }
};

export const deleteCampaign = async (req, res) => {
    try {
        if (!req.user.role || req.user.role.toLowerCase() !== "admin") {
            return res.status(403).json({ message: "Only admins can delete campaigns" });
        }
        const { id } = req.params;
        const campaign = await Campaign.findByIdAndDelete(id);
        if (!campaign) return res.status(404).json({ message: "Campaign not found" });
        // Note: We do not delete donations; they remain linked but campaignId will be orphaned.
        res.json({ message: "Campaign deleted" });
    } catch (err) {
        res.status(500).json({ message: "Error deleting campaign" });
    }
};

export const getAllCampaigns = async (req, res) => {
    try {
        const { emergency, active } = req.query;
        const filter = {};
        if (emergency === "true") filter.isEmergency = true;
        if (active === "true") {
            const now = new Date();
            filter.$and = [
                { $or: [{ startDate: { $exists: false } }, { startDate: { $lte: now } }] },
                { $or: [{ endDate: { $exists: false } }, { endDate: { $gte: now } }] },
            ];
        }
        const campaigns = await Campaign.find(filter).sort({ createdAt: -1 });
        res.json(campaigns);
    } catch (err) {
        res.status(500).json({ message: "Error fetching campaigns" });
    }
};

export const getCampaignById = async (req, res) => {
    try {
        const { id } = req.params;
        const campaign = await Campaign.findById(id);
        if (!campaign) return res.status(404).json({ message: "Campaign not found" });
        res.json(campaign);
    } catch (err) {
        res.status(500).json({ message: "Error fetching campaign" });
    }
};

export const getCampaignAnalytics = async (req, res) => {
    try {
        const { id } = req.params;
        const campaign = await Campaign.findById(id);
        if (!campaign) return res.status(404).json({ message: "Campaign not found" });

        // Aggregate donations linked to this campaign
        const donations = await Donation.find({ campaignId: campaign._id });
        let totalMoney = 0;
        let totalItems = 0;
        donations.forEach((d) => {
            if (d.type === "money") totalMoney += d.quantity || 0;
            else totalItems += d.quantity || 0;
        });

        const analytics = {
            totalDonations: donations.length,
            totalMoney,
            totalItems,
            goalAmount: campaign.goalAmount || 0,
            goalItems: campaign.goalItems || 0,
            amountProgress: campaign.goalAmount ? Math.min(((totalMoney / campaign.goalAmount) * 100), 100) : 0,
            itemsProgress: campaign.goalItems ? Math.min(((totalItems / campaign.goalItems) * 100), 100) : 0,
        };

        res.json(analytics);
    } catch (err) {
        res.status(500).json({ message: "Error computing analytics" });
    }
};
