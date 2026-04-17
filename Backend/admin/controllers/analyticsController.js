import Analytics from "../../models/Analytics.js";
import Donation from "../../models/Donation.js";
import User from "../../models/User.js";
import Campaign from "../../models/Campaign.js";
import VolunteerNeed from "../../models/VolunteerNeed.js";

/**
 * Get comprehensive analytics data
 */
export const getAnalytics = async (req, res) => {
  try {
    const { timeframe = '30days', type = 'all' } = req.query;
    
    // Calculate date range
    const endDate = new Date();
    const startDate = new Date();
    
    switch (timeframe) {
      case '7days':
        startDate.setDate(startDate.getDate() - 7);
        break;
      case '30days':
        startDate.setDate(startDate.getDate() - 30);
        break;
      case '90days':
        startDate.setDate(startDate.getDate() - 90);
        break;
      case '1year':
        startDate.setFullYear(startDate.getFullYear() - 1);
        break;
      default:
        startDate.setDate(startDate.getDate() - 30);
    }

    // Get donation analytics
    const donationStats = await Donation.aggregate([
      {
        $match: {
          createdAt: { $gte: startDate, $lte: endDate }
        }
      },
      {
        $group: {
          _id: {
            date: { $dateToString: { format: "%Y-%m-%d", date: "$createdAt" } },
            type: "$type"
          },
          totalAmount: { $sum: "$amount" },
          count: { $sum: 1 }
        }
      },
      { $sort: { "_id.date": 1 } }
    ]);

    // Get user analytics
    const userStats = await User.aggregate([
      {
        $match: {
          createdAt: { $gte: startDate, $lte: endDate }
        }
      },
      {
        $group: {
          _id: {
            date: { $dateToString: { format: "%Y-%m-%d", date: "$createdAt" } },
            role: "$role"
          },
          count: { $sum: 1 }
        }
      },
      { $sort: { "_id.date": 1 } }
    ]);

    // Get campaign analytics
    const campaignStats = await Campaign.aggregate([
      {
        $match: {
          createdAt: { $gte: startDate, $lte: endDate }
        }
      },
      {
        $group: {
          _id: {
            date: { $dateToString: { format: "%Y-%m-%d", date: "$createdAt" } },
            isEmergency: "$isEmergency"
          },
          count: { $sum: 1 },
          totalGoal: { $sum: "$goalAmount" }
        }
      },
      { $sort: { "_id.date": 1 } }
    ]);

    // Get volunteer needs analytics
    const volunteerStats = await VolunteerNeed.aggregate([
      {
        $match: {
          createdAt: { $gte: startDate, $lte: endDate }
        }
      },
      {
        $group: {
          _id: {
            date: { $dateToString: { format: "%Y-%m-%d", date: "$createdAt" } },
            urgency: "$urgency"
          },
          count: { $sum: 1 }
        }
      },
      { $sort: { "_id.date": 1 } }
    ]);

    // Get overall summary
    const summary = {
      totalDonations: await Donation.countDocuments(),
      totalAmount: (await Donation.aggregate([
        { $group: { _id: null, total: { $sum: "$amount" } } }
      ]))[0]?.total || 0,
      totalUsers: await User.countDocuments(),
      totalCampaigns: await Campaign.countDocuments(),
      activeVolunteers: await User.countDocuments({ role: "Volunteer", isVerified: true }),
      totalVolunteerNeeds: await VolunteerNeed.countDocuments()
    };

    res.status(200).json({
      success: true,
      data: {
        donationStats,
        userStats,
        campaignStats,
        volunteerStats,
        summary,
        timeframe,
        dateRange: { startDate, endDate }
      }
    });
  } catch (error) {
    console.error("Error fetching analytics:", error);
    res.status(500).json({
      success: false,
      message: "Failed to fetch analytics data"
    });
  }
};

/**
 * Get real-time dashboard metrics
 */
export const getDashboardMetrics = async (req, res) => {
  try {
    const today = new Date();
    const thisMonth = new Date(today.getFullYear(), today.getMonth(), 1);
    const lastMonth = new Date(today.getFullYear(), today.getMonth() - 1, 1);

    // Today's metrics
    const todayDonations = await Donation.countDocuments({
      createdAt: { $gte: new Date(today.setHours(0, 0, 0, 0)) }
    });

    const todayAmount = (await Donation.aggregate([
      {
        $match: {
          createdAt: { $gte: new Date(today.setHours(0, 0, 0, 0)) }
        }
      },
      { $group: { _id: null, total: { $sum: "$amount" } } }
    ]))[0]?.total || 0;

    // This month metrics
    const monthDonations = await Donation.countDocuments({
      createdAt: { $gte: thisMonth }
    });

    const monthAmount = (await Donation.aggregate([
      {
        $match: {
          createdAt: { $gte: thisMonth }
        }
      },
      { $group: { _id: null, total: { $sum: "$amount" } } }
    ]))[0]?.total || 0;

    // Growth calculations
    const lastMonthAmount = (await Donation.aggregate([
      {
        $match: {
          createdAt: { $gte: lastMonth, $lt: thisMonth }
        }
      },
      { $group: { _id: null, total: { $sum: "$amount" } } }
    ]))[0]?.total || 0;

    const monthGrowth = lastMonthAmount > 0 
      ? ((monthAmount - lastMonthAmount) / lastMonthAmount) * 100 
      : 0;

    // User metrics
    const newUsersThisMonth = await User.countDocuments({
      createdAt: { $gte: thisMonth }
    });

    const activeUsers = await User.countDocuments({
      lastLogin: { $gte: new Date(Date.now() - 30 * 24 * 60 * 60 * 1000) }
    });

    // Campaign metrics
    const activeCampaigns = await Campaign.countDocuments({
      endDate: { $gte: today }
    });

    const emergencyCampaigns = await Campaign.countDocuments({
      isEmergency: true,
      endDate: { $gte: today }
    });

    res.status(200).json({
      success: true,
      data: {
        today: {
          donations: todayDonations,
          amount: todayAmount
        },
        month: {
          donations: monthDonations,
          amount: monthAmount,
          growth: monthGrowth.toFixed(2)
        },
        users: {
          newThisMonth: newUsersThisMonth,
          active: activeUsers
        },
        campaigns: {
          active: activeCampaigns,
          emergency: emergencyCampaigns
        }
      }
    });
  } catch (error) {
    console.error("Error fetching dashboard metrics:", error);
    res.status(500).json({
      success: false,
      message: "Failed to fetch dashboard metrics"
    });
  }
};
