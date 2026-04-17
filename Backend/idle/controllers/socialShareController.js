import SocialShare from "../../models/SocialShare.js";
import User from "../../models/User.js";
import Campaign from "../../models/Campaign.js";
import Donation from "../../models/Donation.js";
import { createNotification } from "./notificationController.js";
import crypto from "crypto";

/**
 * Generate shareable content
 */
export const generateShareContent = async (req, res) => {
  try {
    const { type, itemId, platform } = req.body;
    const userId = req.user._id;

    let shareData = {};
    let title = "";
    let description = "";
    let imageUrl = "";
    let shareUrl = "";

    // Get content based on type
    switch (type) {
      case "campaign":
        const campaign = await Campaign.findById(itemId);
        if (!campaign) {
          return res.status(404).json({
            success: false,
            message: "Campaign not found"
          });
        }
        title = campaign.title;
        description = campaign.description;
        shareUrl = `${process.env.FRONTEND_URL}/campaign/${itemId}`;
        break;

      case "donation":
        const donation = await Donation.findById(itemId).populate("donorId");
        if (!donation) {
          return res.status(404).json({
            success: false,
            message: "Donation not found"
          });
        }
        title = "Support our cause";
        description = `Join ${donation.donorId.name} in making a difference`;
        shareUrl = `${process.env.FRONTEND_URL}/donate?ref=${itemId}`;
        break;

      case "volunteer":
        shareUrl = `${process.env.FRONTEND_URL}/volunteer?ref=${itemId}`;
        title = "Volunteer with us";
        description = "Make a difference in your community";
        break;

      default:
        return res.status(400).json({
          success: false,
          message: "Invalid share type"
        });
    }

    // Generate referral code
    const referralCode = crypto.randomBytes(8).toString("hex").toUpperCase();

    // Create share record
    const socialShare = new SocialShare({
      userId,
      type,
      itemId,
      platform,
      shareUrl,
      title,
      description,
      imageUrl,
      referralCode,
      expiresAt: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000), // 30 days
    });

    await socialShare.save();

    // Generate platform-specific share URLs
    const platformUrls = generatePlatformUrls(shareUrl, title, description, platform);

    res.status(200).json({
      success: true,
      data: {
        shareId: socialShare._id,
        referralCode,
        shareUrl,
        platformUrls,
        title,
        description,
        imageUrl
      }
    });
  } catch (error) {
    console.error("Error generating share content:", error);
    res.status(500).json({
      success: false,
      message: "Failed to generate share content"
    });
  }
};

/**
 * Track share click
 */
export const trackShareClick = async (req, res) => {
  try {
    const { shareId } = req.params;

    const socialShare = await SocialShare.findById(shareId);
    if (!socialShare) {
      return res.status(404).json({
        success: false,
        message: "Share not found"
      });
    }

    socialShare.clicks += 1;
    await socialShare.save();

    res.status(200).json({
      success: true,
      data: { redirectUrl: socialShare.shareUrl }
    });
  } catch (error) {
    console.error("Error tracking share click:", error);
    res.status(500).json({
      success: false,
      message: "Failed to track share click"
    });
  }
};

/**
 * Track conversion from referral
 */
export const trackReferral = async (req, res) => {
  try {
    const { referralCode } = req.params;

    const socialShare = await SocialShare.findOne({ referralCode });
    if (!socialShare) {
      return res.status(404).json({
        success: false,
        message: "Invalid referral code"
      });
    }

    socialShare.conversions += 1;
    await socialShare.save();

    // Award points to referrer
    const referrer = await User.findById(socialShare.userId);
    if (referrer) {
      // Add reward points or benefits
      await createNotification({
        userId: socialShare.userId,
        title: "Referral Success",
        message: "Someone used your referral code! Thank you for spreading the word.",
        type: "success"
      });
    }

    res.status(200).json({
      success: true,
      message: "Referral tracked successfully"
    });
  } catch (error) {
    console.error("Error tracking referral:", error);
    res.status(500).json({
      success: false,
      message: "Failed to track referral"
    });
  }
};

/**
 * Get user's share statistics
 */
export const getShareStats = async (req, res) => {
  try {
    const userId = req.user._id;

    const stats = await SocialShare.aggregate([
      { $match: { userId } },
      {
        $group: {
          _id: "$platform",
          totalShares: { $sum: 1 },
          totalClicks: { $sum: "$clicks" },
          totalConversions: { $sum: "$conversions" }
        }
      },
      { $sort: { totalClicks: -1 } }
    ]);

    const totalStats = await SocialShare.aggregate([
      { $match: { userId } },
      {
        $group: {
          _id: null,
          totalShares: { $sum: 1 },
          totalClicks: { $sum: "$clicks" },
          totalConversions: { $sum: "$conversions" }
        }
      }
    ]);

    res.status(200).json({
      success: true,
      data: {
        byPlatform: stats,
        total: totalStats[0] || { totalShares: 0, totalClicks: 0, totalConversions: 0 }
      }
    });
  } catch (error) {
    console.error("Error fetching share stats:", error);
    res.status(500).json({
      success: false,
      message: "Failed to fetch share statistics"
    });
  }
};

/**
 * Generate platform-specific share URLs
 */
function generatePlatformUrls(baseUrl, title, description, platform) {
  const encodedUrl = encodeURIComponent(baseUrl);
  const encodedTitle = encodeURIComponent(title);
  const encodedDescription = encodeURIComponent(description);

  const urls = {
    facebook: `https://www.facebook.com/sharer/sharer.php?u=${encodedUrl}`,
    twitter: `https://twitter.com/intent/tweet?url=${encodedUrl}&text=${encodedTitle}`,
    linkedin: `https://www.linkedin.com/sharing/share-offsite/?url=${encodedUrl}`,
    whatsapp: `https://wa.me/?text=${encodedTitle}%20${encodedUrl}`,
    email: `mailto:?subject=${encodedTitle}&body=${encodedDescription}%20${encodedUrl}`,
    copy_link: baseUrl
  };

  return platform ? { [platform]: urls[platform] } : urls;
}
