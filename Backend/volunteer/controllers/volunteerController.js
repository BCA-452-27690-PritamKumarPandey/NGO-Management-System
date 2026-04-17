import Volunteer from "../../models/Volunteer.js";
import Donation from "../../models/Donation.js";
import mongoose from "mongoose";

/**
 * Volunteer Controller
 * --------------------
 * Manages volunteer profiles, assignments and feedback.
 * Functions include registering volunteer records, listing, assigning to donations,
 * feedback management and leaderboard aggregation.
 * Comments added to explain intent for students; code logic remains unchanged.
 */

// Volunteer self-register
export const registerVolunteer = async (req, res) => {
  try {
    const { skills, availability } = req.body;
    const volunteer = await Volunteer.create({
      userId: req.user._id, // Fixed: use _id instead of id
      skills,
      availability,
    });
    res.status(201).json(volunteer);
  } catch (error) {
    console.error('Error registering volunteer:', error);
    res.status(500).json({ message: "Error registering volunteer", error });
  }
};

// Admin: get all volunteers
export const getAllVolunteers = async (req, res) => {
  try {
    if (!req.user.role || req.user.role.toLowerCase() !== "admin") {
      return res
        .status(403)
        .json({ message: "Only admins can view all volunteers" });
    }
    const volunteers = await Volunteer.find().populate(
      "userId",
      "name email role"
    );
    res.json(volunteers);
  } catch (err) {
    res.status(500).json({ message: "Server error fetching volunteers" });
  }
};

// Admin: assign a volunteer to a donation
export const assignVolunteerToDonation = async (req, res) => {
  try {
    const { volunteerId, donationId } = req.body;

    const volunteer = await Volunteer.findById(volunteerId);
    if (!volunteer) {
      return res.status(404).json({ message: "Volunteer not found" });
    }

    const donation = await Donation.findById(donationId);
    if (!donation) {
      return res.status(404).json({ message: "Donation not found" });
    }

    donation.assignedTo = volunteer._id;
    await donation.save();

    res.json({
      message: "Volunteer assigned to donation successfully",
      donation,
    });
  } catch (error) {
    res
      .status(500)
      .json({ message: "Error assigning volunteer to donation", error });
  }
};

// Volunteer: get all donations assigned to them
export const getVolunteerDonations = async (req, res) => {
  try {
    const volunteer = await Volunteer.findOne({ userId: req.user._id });
    if (!volunteer) {
      return res.status(404).json({ message: "Volunteer not found" });
    }

    // FIX: Populate donorId with all needed fields
    const donations = await Donation.find({ assignedTo: volunteer._id })
      .populate("donorId", "name email phone location");

    res.json(donations);
  } catch (error) {
    res
      .status(500)
      .json({ message: "Error fetching volunteer donations", error });
  }
};

// Leaderboard: top volunteers by points
export const getLeaderboard = async (req, res) => {
  try {
    const volunteers = await Volunteer.find()
      .populate("userId", "name email")
      .sort({ points: -1 }) // highest points first
      .limit(5);

    res.json(volunteers);
  } catch (error) {
    res.status(500).json({ message: "Error fetching leaderboard", error });
  }
};

// ✅ Admin: Delete a volunteer (and unassign their donations)
export const deleteVolunteer = async (req, res) => {
  try {
    if (!req.user.role || req.user.role.toLowerCase() !== "admin") {
      return res.status(403).json({ message: "Only admins can delete volunteers" });
    }

    const { id } = req.params;
    const volunteer = await Volunteer.findById(id);
    if (!volunteer) {
      return res.status(404).json({ message: "Volunteer not found" });
    }

    // Unassign all donations where this volunteer was assigned
    await Donation.updateMany(
      { assignedTo: volunteer._id },
      { $unset: { assignedTo: "" }, status: "approved" } // reset to approved so admin can reassign
    );

    await Volunteer.findByIdAndDelete(id);
    res.json({ message: "Volunteer deleted and unassigned from donations" });
  } catch (error) {
    res.status(500).json({ message: "Error deleting volunteer", error });
  }
};

// Get volunteer record for current user
export const getMyVolunteer = async (req, res) => {
  try {
    const volunteer = await Volunteer.findOne({ userId: req.user._id }).populate('userId', 'name email phone location role');
    if (!volunteer) return res.status(404).json({ message: 'Volunteer not found' });
    res.json(volunteer);
  } catch (err) {
    res.status(500).json({ message: 'Error fetching volunteer', error: err.message });
  }
};

// Donor: add feedback for a volunteer
export const addFeedback = async (req, res) => {
  try {
    const volunteerId = req.params.id;
    const { rating, comment, donationId } = req.body;
    const donorId = req.user._id; // Fixed: use _id instead of id

    if (!rating || rating < 1 || rating > 5) {
      return res.status(400).json({ message: "Rating must be between 1 and 5" });
    }

    const volunteer = await Volunteer.findById(volunteerId);
    if (!volunteer) return res.status(404).json({ message: "Volunteer not found" });

    const feedback = { donorId: new mongoose.Types.ObjectId(donorId), donationId: donationId ? new mongoose.Types.ObjectId(donationId) : undefined, rating, comment };
    volunteer.feedbacks.push(feedback);

    // update aggregates
    volunteer.ratingsCount = volunteer.feedbacks.filter(f => f.visible !== false).length;
    const sum = volunteer.feedbacks.filter(f => f.visible !== false).reduce((acc, f) => acc + (f.rating || 0), 0);
    volunteer.averageRating = volunteer.ratingsCount ? sum / volunteer.ratingsCount : 0;

    await volunteer.save();
    res.status(201).json({ message: "Feedback added", feedback });
  } catch (err) {
    res.status(500).json({ message: "Error adding feedback", error: err.message });
  }
};

// Get feedbacks for a volunteer (admin or volunteer)
export const getFeedbacks = async (req, res) => {
  try {
    const volunteerId = req.params.id;
    const volunteer = await Volunteer.findById(volunteerId).populate('feedbacks.donorId', 'name email');
    if (!volunteer) return res.status(404).json({ message: 'Volunteer not found' });

    // if not admin and not the volunteer themselves, restrict visibility
    const user = req.user;
    if (user.role?.toLowerCase() !== 'admin' && String(volunteer.userId) !== user.id) {
      // only send visible feedbacks
      const visible = (volunteer.feedbacks || []).filter(f => f.visible !== false);
      return res.json(visible);
    }

    res.json(volunteer.feedbacks || []);
  } catch (err) {
    res.status(500).json({ message: 'Error fetching feedbacks', error: err.message });
  }
};

// Admin: delete or hide a feedback
export const moderateFeedback = async (req, res) => {
  try {
    if (req.user.role?.toLowerCase() !== 'admin') return res.status(403).json({ message: 'Only admins can moderate feedback' });
    const { id, feedbackId } = req.params; // id = volunteerId
    const { action } = req.body; // action: 'delete' | 'hide' | 'show'

    const volunteer = await Volunteer.findById(id);
    if (!volunteer) return res.status(404).json({ message: 'Volunteer not found' });

    const idx = volunteer.feedbacks.findIndex(f => String(f._id) === String(feedbackId));
    if (idx === -1) return res.status(404).json({ message: 'Feedback not found' });

    if (action === 'delete') {
      volunteer.feedbacks.splice(idx, 1);
    } else if (action === 'hide') {
      volunteer.feedbacks[idx].visible = false;
    } else if (action === 'show') {
      volunteer.feedbacks[idx].visible = true;
    } else {
      return res.status(400).json({ message: 'Invalid action' });
    }

    // recompute aggregates
    volunteer.ratingsCount = volunteer.feedbacks.filter(f => f.visible !== false).length;
    const sum = volunteer.feedbacks.filter(f => f.visible !== false).reduce((acc, f) => acc + (f.rating || 0), 0);
    volunteer.averageRating = volunteer.ratingsCount ? sum / volunteer.ratingsCount : 0;

    await volunteer.save();
    res.json({ message: 'Feedback moderated', feedbacks: volunteer.feedbacks });
  } catch (err) {
    res.status(500).json({ message: 'Error moderating feedback', error: err.message });
  }
};
