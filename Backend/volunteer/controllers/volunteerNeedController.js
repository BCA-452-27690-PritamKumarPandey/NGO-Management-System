import VolunteerNeed from "../../models/VolunteerNeed.js";

/**
 * Volunteer Need Controller
 * -------------------------
 * Handles submission and management of volunteer needs (requests for help/assistance).
 * Functions include submitting needs, volunteer completion submissions, and fetching
 * a volunteer's own needs. Error logging is retained to help learners trace flow.
 */

// Submit new need report
export const submitNeed = async (req, res) => {
    try {
        // If authenticated, prefer setting volunteerId/name from the token
        if (req.user) {
            if (!req.body.volunteerId) req.body.volunteerId = req.user.id;
            if (!req.body.volunteerName && req.user.name) req.body.volunteerName = req.user.name;
        }
        const need = await VolunteerNeed.create(req.body);
        res.status(201).json({ success: true, message: "Need submitted", data: need });
    } catch (err) {
        console.error(err);
        res.status(500).json({ success: false, message: "Server error" });
    }
};


// Volunteer: submit distribution proofs/feedback for admin approval
export const submitCompletionByVolunteer = async (req, res) => {
    try {
        if (!req.user) return res.status(401).json({ success: false, message: 'Authentication required' });
        const { id } = req.params;
        const { distributionProof, feedback } = req.body;

        const need = await VolunteerNeed.findById(id);
        if (!need) return res.status(404).json({ success: false, message: 'Need not found' });

        need.distribution = need.distribution || {};
        need.distribution.pendingApproval = {
            submittedBy: req.user.id || req.user._id || req.user.name || 'volunteer',
            submittedAt: new Date(),
            distributionProof: Array.isArray(distributionProof) ? distributionProof : (distributionProof ? [distributionProof] : []),
            feedback: feedback || null
        };

        await need.save();
        res.json({ success: true, message: 'Submission recorded, pending admin approval', data: need });
    } catch (err) {
        console.error(err);
        res.status(500).json({ success: false, message: 'Server error' });
    }
};



// Get needs submitted by the currently authenticated volunteer
export const getMyNeeds = async (req, res) => {
    try {
        if (!req.user) return res.status(401).json({ success: false, message: 'Authentication required' });
        const needs = await VolunteerNeed.find({ volunteerId: req.user.id }).sort({ timestamp: -1 });
        res.json({ success: true, data: needs });
    } catch (err) {
        console.error(err);
        res.status(500).json({ success: false, message: 'Server error' });
    }
};
