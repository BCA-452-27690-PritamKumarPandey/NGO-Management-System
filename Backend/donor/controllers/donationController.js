import mongoose from "mongoose";
import streamifier from 'streamifier';
import cloudinary from '../../config/cloudinary.js';
import Donation from "../../models/Donation.js";
import Volunteer from "../../models/Volunteer.js";
import Campaign from "../../models/Campaign.js";
import User from "../../models/User.js";
import Certificate from '../../models/Certificate.js';
import { createNotification } from '../../utils/notifications.js';
import { sendMail, donationAssignedEmailHtml, donationCreatedEmailHtml, newDonationAlertEmailHtml } from '../../utils/email.js';

/**
 * Donation Controller
 */

// Create donation
export const createDonation = async (req, res) => {
  try {
    const {
      type,
      quantity,
      customType,
      description,
      urgency,
      address,
      city,
      campaignId,
      images,
      pickupDate,
      pickupTime
    } = req.body;

    const donorId = req.user?._id;

    // Validate required fields
    if (!type || !quantity || !donorId) {
      return res.status(400).json({ message: 'Type, quantity, and authenticated donor are required' });
    }

    // Handle image uploads
    let imageUrls = [];
    if (images && images.length > 0) {
      for (const image of images) {
        try {
          const result = await cloudinary.uploader.upload(image);
          imageUrls.push(result.secure_url);
        } catch (uploadError) {
          console.error('Image upload failed:', uploadError);
        }
      }
    }

    // Create donation object
    const donation = await Donation.create({
      type,
      quantity,
      customType: type === 'others' ? customType : undefined,
      description,
      urgency: urgency || 'medium',
      address,
      city,
      donorId,
      campaignId,
      images: imageUrls,
      pickupDate: pickupDate ? new Date(pickupDate) : undefined,
      pickupTime: pickupTime,
      status: 'pending'
    });

    // Populate related data
    await donation.populate('donorId', 'name email phone address');
    await donation.populate('campaignId', 'title');

    // Send confirmation email to donor
    if (donation.donorId && donation.donorId.email) {
      try {
        const emailHtml = donationCreatedEmailHtml(
          donation.donorId.name || 'Donor',
          donation.type,
          donation.quantity,
          process.env.NGO_NAME || 'NGO System'
        );

        await sendMail({
          to: donation.donorId.email,
          subject: 'Your Donation Has Been Received',
          html: emailHtml
        });

        console.log(`Donation confirmation email sent to ${donation.donorId.email}`);
      } catch (emailError) {
        console.error('Failed to send donation confirmation email:', emailError.message);
      }
    }

    // Create notifications and send emails to admins
    try {
      const admins = await User.find({ role: /admin/i }).select('name email');
      const donorName = donation.donorId?.name || 'a donor';
      const displayType = donation.type === 'others' ? (donation.customType || 'Other') : donation.type;

      for (const admin of admins) {
        // Create in-app notification
        await createNotification({
          recipientId: admin._id,
          title: `New Donation Alert - ${donation._id}`,
          message: `New donation created: ${displayType} - ${donation.quantity}`,
          type: 'donation_created',
          data: { donationId: donation._id },
          channel: 'in_app'
        });

        // Send email alert to admin
        try {
          const adminEmailHtml = newDonationAlertEmailHtml(
            donation.donorId?.name || 'Anonymous',
            donation.donorId?.email || 'N/A',
            donation.type,
            donation.quantity,
            donation.description,
            process.env.NGO_NAME || 'NGO System'
          );

          await sendMail({
            to: admin.email,
            subject: `New Donation - ${displayType} (${donation.quantity} units)`,
            html: adminEmailHtml
          });

          console.log(`Donation alert email sent to admin ${admin.email}`);
        } catch (adminEmailError) {
          console.error(`Failed to send admin alert to ${admin.email}:`, adminEmailError.message);
        }
      }
    } catch (e) {
      console.error('Notify admins failed', e);
    }

    res.status(201).json({ message: "Donation created successfully", donation });
  } catch (err) {
    res.status(500).json({ message: "Server error creating donation" });
  }
};

// Get all donations
export const getAllDonations = async (req, res) => {
  try {
    const role = String(req.user?.role || '').toLowerCase();
    if (role !== 'admin') {
      return res.status(403).json({ message: "Only admins can view all donations" });
    }

    const { status, city, type, page = 1, limit = 10 } = req.query;

    // Build filter
    const filter = {};
    filter.deleted = { $ne: true };
    if (status) filter.status = status;
    if (city) filter.city = city;
    if (type) filter.type = type;

    const donations = await Donation.find(filter)
      .populate('donorId', 'name email phone address')
      .populate({ path: 'assignedTo', populate: { path: 'userId', select: 'name email phone location' } })
      .populate('campaignId', 'title')
      .sort({ createdAt: -1 })
      .limit(limit * 1)
      .skip((page - 1) * limit);

    const total = await Donation.countDocuments(filter);

    res.json({
      donations,
      pagination: {
        current: parseInt(page),
        pageSize: parseInt(limit),
        total,
        pages: Math.ceil(total / limit)
      }
    });
  } catch (err) {
    res.status(500).json({ message: "Error fetching donations" });
  }
};

// Get donations created by current donor
export const getMyDonations = async (req, res) => {
  try {
    const donorId = req.user?._id;
    if (!donorId) {
      return res.status(401).json({ message: "Unauthorized" });
    }

    const donations = await Donation.find({ donorId, deleted: { $ne: true } })
      .populate({ path: 'assignedTo', populate: { path: 'userId', select: 'name email phone location' } })
      .populate('campaignId', 'title')
      .sort({ createdAt: -1 });

    return res.json(donations);
  } catch (err) {
    console.error('Error fetching donor donations:', err);
    return res.status(500).json({ message: "Error fetching donor donations" });
  }
};

// Admin: approve a donation
export const approveDonation = async (req, res) => {
  try {
    const role = String(req.user?.role || '').toLowerCase();
    if (role !== 'admin') {
      return res.status(403).json({ message: 'Only admins can approve donations' });
    }

    const { id } = req.params;
    const donation = await Donation.findOne({ _id: id, deleted: { $ne: true } });
    if (!donation) return res.status(404).json({ message: 'Donation not found' });

    donation.status = 'approved';
    donation.statusHistory.push({
      status: 'approved',
      actor: req.user._id,
      actorRole: req.user.role,
      note: 'Approved by admin',
    });
    await donation.save();

    return res.json({ message: 'Donation approved successfully', donation });
  } catch (err) {
    console.error('Approve donation error:', err);
    return res.status(500).json({ message: 'Failed to approve donation' });
  }
};

// Admin: assign donation to a volunteer
export const assignDonation = async (req, res) => {
  try {
    const role = String(req.user?.role || '').toLowerCase();
    if (role !== 'admin') {
      return res.status(403).json({ message: 'Only admins can assign donations' });
    }

    const { id } = req.params;
    const { volunteerId } = req.body;
    if (!volunteerId) return res.status(400).json({ message: 'volunteerId is required' });

    const volunteer = await Volunteer.findById(volunteerId).populate('userId', 'email name');
    if (!volunteer) return res.status(404).json({ message: 'Volunteer not found' });

    const donation = await Donation.findOne({ _id: id, deleted: { $ne: true } });
    if (!donation) return res.status(404).json({ message: 'Donation not found' });

    donation.assignedTo = volunteer._id;
    donation.status = 'assigned';
    donation.statusHistory.push({
      status: 'assigned',
      actor: req.user._id,
      actorRole: req.user.role,
      note: `Assigned to volunteer ${volunteer._id}`,
    });
    await donation.save();

    // Send email notification to volunteer
    if (volunteer.userId && volunteer.userId.email) {
      try {
        const emailHtml = donationAssignedEmailHtml(
          volunteer.userId.name || 'Volunteer',
          process.env.NGO_NAME || 'NGO System'
        );

        await sendMail({
          to: volunteer.userId.email,
          subject: '✅ New Donation Assigned to You',
          html: emailHtml
        });

        console.log(`Assignment notification sent to ${volunteer.userId.email}`);
      } catch (emailError) {
        console.error('Failed to send assignment email:', emailError.message);
        // Don't fail the assignment if email fails
      }
    }

    return res.json({ message: 'Donation assigned successfully', donation });
  } catch (err) {
    console.error('Assign donation error:', err);
    return res.status(500).json({ message: 'Failed to assign donation' });
  }
};

// Admin: approve completion and award volunteer points
export const approveDonationCompletion = async (req, res) => {
  try {
    const role = String(req.user?.role || '').toLowerCase();
    if (role !== 'admin') {
      return res.status(403).json({ message: 'Only admins can approve completion' });
    }

    const { id } = req.params;
    const points = Number(req.body?.points) || 10;

    const donation = await Donation.findOne({ _id: id, deleted: { $ne: true } });
    if (!donation) return res.status(404).json({ message: 'Donation not found' });

    donation.status = 'approvedByAdmin';
    donation.verified = true;
    donation.verifiedBy = req.user._id;
    donation.verifiedAt = new Date();
    donation.pointsAwarded = points;
    donation.statusHistory.push({
      status: 'approvedByAdmin',
      actor: req.user._id,
      actorRole: req.user.role,
      note: `Completion approved, points awarded: ${points}`,
    });
    await donation.save();

    if (donation.assignedTo) {
      await Volunteer.findByIdAndUpdate(donation.assignedTo, { $inc: { points } });
    }

    return res.json({ message: 'Donation completion approved successfully', donation });
  } catch (err) {
    console.error('Approve completion error:', err);
    return res.status(500).json({ message: 'Failed to approve completion' });
  }
};

// Delete donation (admin any donation, donor own pending donation)
export const deleteDonation = async (req, res) => {
  try {
    const { id } = req.params;
    const role = String(req.user?.role || '').toLowerCase();
    const userId = String(req.user?._id || '');

    const donation = await Donation.findOne({ _id: id, deleted: { $ne: true } });
    if (!donation) return res.status(404).json({ message: 'Donation not found' });

    const isOwner = String(donation.donorId) === userId;
    const canDelete = role === 'admin' || (isOwner && donation.status === 'pending');
    if (!canDelete) {
      return res.status(403).json({ message: 'Not allowed to delete this donation' });
    }

    donation.deleted = true;
    donation.deletedAt = new Date();
    donation.deletedBy = req.user._id;
    await donation.save();

    return res.json({ message: 'Donation deleted successfully' });
  } catch (err) {
    console.error('Delete donation error:', err);
    return res.status(500).json({ message: 'Failed to delete donation' });
  }
};

// Volunteer: mark donation as complete with proof
export const markDonationComplete = async (req, res) => {
  try {
    const { id } = req.params;
    console.log('Mark complete request:', { id, user: req.user._id, role: req.user.role });
    
    // Try multiple ways to find the volunteer
    let volunteer = await Volunteer.findOne({ userId: req.user._id });
    
    // If not found, try with direct _id match (some systems might store user ID differently)
    if (!volunteer) {
      volunteer = await Volunteer.findOne({ _id: req.user._id });
    }
    
    // If still not found, try to find any volunteer record for this user
    if (!volunteer) {
      const allVolunteers = await Volunteer.find({});
      console.log('All volunteers:', allVolunteers.map(v => ({ _id: v._id, userId: v.userId })));
      
      volunteer = allVolunteers.find(v => 
        String(v.userId) === String(req.user._id) || 
        String(v._id) === String(req.user._id)
      );
    }
    
    if (!volunteer) {
      console.log('Volunteer not found for user:', req.user._id);
      return res.status(404).json({ message: 'Volunteer profile not found. Please complete your volunteer profile first.' });
    }

    console.log('Found volunteer:', volunteer._id);

    const donation = await Donation.findOne({ _id: id, deleted: { $ne: true } });
    if (!donation) {
      return res.status(404).json({ message: 'Donation not found' });
    }

    console.log('Donation found:', { _id: donation._id, assignedTo: donation.assignedTo, status: donation.status });

    // Only assigned volunteer can mark as complete
    if (String(donation.assignedTo) !== String(volunteer._id)) {
      console.log('Assignment mismatch:', { donationAssignedTo: donation.assignedTo, volunteerId: volunteer._id });
      return res.status(403).json({ message: 'Only assigned volunteer can mark as complete' });
    }

    // Handle proof photo upload
    let proofUrl = null;
    if (req.file) {
      console.log('File received:', { filename: req.file.originalname, size: req.file.size, mimetype: req.file.mimetype });
      
      try {
        // First try Cloudinary upload
        const stream = streamifier.createReadStream(req.file.buffer);
        const result = await new Promise((resolve, reject) => {
          const uploadStream = cloudinary.uploader.upload_stream(
            { 
              folder: 'donation_proof', 
              resource_type: 'auto',
              public_id: `donation_${id}_${Date.now()}`,
              timeout: 30000 // 30 second timeout
            },
            (error, result) => {
              if (error) {
                console.error('Cloudinary upload error:', error);
                reject(error);
              } else {
                console.log('Cloudinary upload success:', result.secure_url);
                resolve(result);
              }
            }
          );
          stream.pipe(uploadStream);
        });
        proofUrl = result.secure_url;
      } catch (uploadError) {
        console.error('Cloudinary upload failed, trying fallback:', uploadError);
        
        // Fallback: Save file locally and create a local URL
        try {
          const fs = require('fs').promises;
          const path = require('path');
          
          // Create uploads directory if it doesn't exist
          const uploadsDir = path.join(process.cwd(), 'uploads', 'donation_proof');
          await fs.mkdir(uploadsDir, { recursive: true });
          
          // Generate unique filename
          const filename = `donation_${id}_${Date.now()}_${req.file.originalname}`;
          const filepath = path.join(uploadsDir, filename);
          
          // Write file to disk
          await fs.writeFile(filepath, req.file.buffer);
          
          // Create local URL
          proofUrl = `/uploads/donation_proof/${filename}`;
          console.log('Fallback upload successful, local URL:', proofUrl);
          
        } catch (fallbackError) {
          console.error('Fallback upload also failed:', fallbackError);
          return res.status(500).json({ 
            message: 'Failed to upload proof image. Both Cloudinary and local storage failed.',
            cloudinaryError: uploadError.message,
            fallbackError: fallbackError.message
          });
        }
      }
    } else {
      console.log('No file received in request');
      return res.status(400).json({ message: 'Proof photo is required to mark donation as complete' });
    }

    // Update donation with completion info
    donation.status = 'completed';
    donation.completionProof = proofUrl;
    donation.completedAt = new Date();
    donation.statusHistory.push({
      status: 'completed',
      actor: req.user._id,
      actorRole: 'volunteer',
      note: 'Marked as completed by assigned volunteer with proof photo',
    });
    await donation.save();

    console.log('Donation updated successfully');
    return res.json({ message: 'Donation marked as complete successfully', donation });
  } catch (err) {
    console.error('Mark complete error:', err);
    return res.status(500).json({ message: 'Failed to mark donation as complete: ' + err.message });
  }
};

// Get donation by ID
export const getDonationById = async (req, res) => {
  try {
    const { id } = req.params;
    const donation = await Donation.findOne({ _id: id, deleted: { $ne: true } })
      .populate('donorId', 'name email phone address')
      .populate({ path: 'assignedTo', populate: { path: 'userId', select: 'name email phone location' } })
      .populate('campaignId', 'title');

    if (!donation) {
      return res.status(404).json({ message: "Donation not found" });
    }

    res.json({ donation });
  } catch (err) {
    res.status(500).json({ message: "Error fetching donation" });
  }
};
