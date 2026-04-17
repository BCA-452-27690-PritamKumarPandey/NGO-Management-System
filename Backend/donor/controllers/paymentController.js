import Donation from '../../models/Donation.js';
import User from '../../models/User.js';
import mongoose from 'mongoose';
import {
  createPaymentIntent,
  confirmPayment,
  getPaymentIntent,
  processRefund,
  createCustomer,
  handleStripeWebhook,
  validateWebhookSignature
} from '../../services/paymentService.js';
import { createNotification } from '../../utils/notifications.js';

/**
 * Payment Controller
 * ----------------
 * Handles Paytm payment integration using Stripe
 * Manages payment processing, refunds, and payment status tracking
 */

// Create payment intent for donation
export const createDonationPayment = async (req, res) => {
  try {
    const { donationId, amount, paymentMethod = 'paytm', deliveryAddress } = req.body;
    const userId = req.user._id;

    if (!donationId || !amount) {
      return res.status(400).json({
        success: false,
        message: "Donation ID and amount are required"
      });
    }

    // Validate donation exists and belongs to user
    const donation = await Donation.findById(donationId);
    if (!donation) {
      return res.status(404).json({
        success: false,
        message: "Donation not found"
      });
    }

    // Check if donation belongs to user or user is admin
    if (donation.donorId.toString() !== userId && req.user.role.toLowerCase() !== 'admin') {
      return res.status(403).json({
        success: false,
        message: "Not authorized to make payment for this donation"
      });
    }

    // Check if payment already processed
    if (donation.paymentStatus === 'completed') {
      return res.status(400).json({
        success: false,
        message: "Payment already completed for this donation"
      });
    }

    let paymentData = {
      donationId: new mongoose.Types.ObjectId(donationId),
      paymentMethod,
      paymentAmount: amount,
      paymentCurrency: 'INR',
      paymentStatus: paymentMethod === 'cash' ? 'processing' : 'pending'
    };

    // Handle cash on delivery
    if (paymentMethod === 'cash') {
      if (!deliveryAddress) {
        return res.status(400).json({
          success: false,
          message: "Delivery address is required for cash on delivery"
        });
      }

      // Validate delivery address fields
      const requiredFields = ['name', 'phone', 'address', 'city', 'state', 'pincode'];
      const missingFields = requiredFields.filter(field => !deliveryAddress[field]);

      if (missingFields.length > 0) {
        return res.status(400).json({
          success: false,
          message: `Missing required delivery fields: ${missingFields.join(', ')}`
        });
      }

      paymentData.deliveryAddress = deliveryAddress;
      paymentData.paymentStatus = 'processing'; // Cash delivery is being processed
      paymentData.paymentDate = new Date();

      // Update donation directly for cash on delivery
      donation.paymentMethod = paymentMethod;
      donation.paymentStatus = 'processing';
      donation.paymentAmount = amount;
      donation.paymentCurrency = 'INR';
      donation.paymentDate = new Date();
      donation.deliveryAddress = deliveryAddress;
      donation.paymentGatewayResponse = {
        deliveryAddress,
        scheduledAt: new Date(),
        status: 'scheduled_for_delivery'
      };

      await donation.save();

      // Send confirmation email
      try {
        const user = await User.findById(userId);
        await sendMail({
          to: user.email,
          subject: `Cash Delivery Scheduled - Donation ${donationId}`,
          html: `
            <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
              <h2 style="color: #16a34a;">Cash Delivery Scheduled</h2>
              <p>Dear ${user.name},</p>
              <p>Your cash delivery for donation ${donationId} has been scheduled.</p>
              <div style="background: #f8f9fa; padding: 20px; border-radius: 8px; margin: 20px 0;">
                <h3 style="color: #333; margin-top: 0;">Delivery Details:</h3>
                <p><strong>Amount:</strong> ₹${amount}</p>
                <p><strong>Address:</strong> ${deliveryAddress.address}, ${deliveryAddress.city}, ${deliveryAddress.state} - ${deliveryAddress.pincode}</p>
                <p><strong>Phone:</strong> ${deliveryAddress.phone}</p>
                ${deliveryAddress.instructions ? `<p><strong>Instructions:</strong> ${deliveryAddress.instructions}</p>` : ''}
              </div>
              <p>Our representative will contact you within 24-48 hours to confirm the delivery time.</p>
              <p>Thank you for your donation!</p>
            </div>
          `
        });

        // Create notification
        await createNotification({
          recipientId: userId,
          title: 'Cash Delivery Scheduled',
          message: `Your cash delivery for donation ${donationId} has been scheduled. Our representative will contact you soon.`,
          type: 'cash_delivery_scheduled',
          data: { donationId, deliveryAddress },
          channel: 'inapp'
        });
      } catch (emailError) {
        console.error('Cash delivery email error:', emailError);
      }

      return res.json({
        success: true,
        message: "Cash delivery scheduled successfully",
        data: {
          paymentId: donation._id,
          amount,
          currency: 'INR',
          deliveryAddress,
          estimatedDelivery: '24-48 hours'
        }
      });
    }

    // Handle demo payment - instant success
    if (paymentMethod === 'demo') {
      const mockTransactionId = `demo_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;

      donation.paymentMethod = paymentMethod;
      donation.paymentStatus = 'completed';
      donation.paymentAmount = amount;
      donation.paymentCurrency = 'INR';
      donation.paymentId = mockTransactionId;
      donation.paymentDate = new Date();
      donation.paymentGatewayResponse = {
        transactionId: mockTransactionId,
        mode: 'demo_instant',
        processedAt: new Date()
      };
      await donation.save();

      // Send success email
      try {
        const user = await User.findById(userId);
        await sendMail({
          to: user.email,
          subject: `Demo Payment Successful - Donation ${donationId}`,
          html: `
            <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
              <h2 style="color: #16a34a;">Demo Payment Successful!</h2>
              <p>Dear ${user.name},</p>
              <p>Your demo payment of ₹${amount} for donation ${donationId} has been processed successfully.</p>
              <div style="background: #f8f9fa; padding: 20px; border-radius: 8px; margin: 20px 0;">
                <h3 style="color: #333; margin-top: 0;">Payment Details:</h3>
                <p><strong>Transaction ID:</strong> ${mockTransactionId}</p>
                <p><strong>Amount:</strong> ₹${amount}</p>
                <p><strong>Method:</strong> Demo Payment</p>
                <p><strong>Status:</strong> <span style="color: #16a34a;">Completed</span></p>
              </div>
              <p><strong>Note:</strong> This was a demo payment transaction for testing purposes.</p>
              <p>Thank you for your donation!</p>
            </div>
          `
        });

        // Create notification
        await createNotification({
          recipientId: userId,
          title: 'Demo Payment Successful',
          message: `Your demo payment of ₹${amount} for donation ${donationId} was successful.`,
          type: 'payment_success',
          data: { donationId, transactionId: mockTransactionId },
          channel: 'inapp'
        });
      } catch (emailError) {
        console.error('Demo payment email error:', emailError);
      }

      return res.json({
        success: true,
        message: 'Demo payment processed successfully',
        data: {
          paymentStatus: 'completed',
          donationId,
          amount,
          currency: 'INR',
          transactionId: mockTransactionId
        }
      });
    }

    // Create mock QR/UPI flow for Paytm (no gateway, dummy QR)
    if (paymentMethod === 'paytm') {
      try {
        const mockPaymentIntentId = `pi_mock_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
        const mockClientSecret = `pi_${mockPaymentIntentId}_secret_${Math.random().toString(36).substr(2, 9)}`;

        donation.paymentMethod = paymentMethod;
        donation.paymentStatus = 'processing';
        donation.paymentAmount = amount;
        donation.paymentCurrency = 'INR';
        donation.paymentId = mockPaymentIntentId;
        donation.paymentGatewayResponse = {
          clientSecret: mockClientSecret,
          paymentIntentId: mockPaymentIntentId,
          mode: 'qr_dummy'
        };
        await donation.save();

        return res.json({
          success: true,
          message: 'UPI QR initialized (dummy)',
          data: {
            clientSecret: mockClientSecret,
            paymentIntentId: mockPaymentIntentId,
            amount: Math.round(amount * 100),
            currency: 'inr',
            donationId
          }
        });
      } catch (paytmError) {
        console.error('Paytm payment initialization error:', paytmError);
        return res.status(500).json({
          success: false,
          message: "Failed to initialize Paytm payment"
        });
      }
    }

    // Create or get Stripe customer for online payments
    if (paymentMethod !== 'cash') {

      const user = await User.findById(userId);
      let customerId = user.stripeCustomerId;

      if (!customerId && process.env.STRIPE_SECRET_KEY) {
        const customerResult = await createCustomer(user.email, user.name, {
          user_id: userId,
          role: user.role
        });

        if (!customerResult.success) {
          return res.status(500).json({
            success: false,
            message: "Failed to create payment customer",
            error: customerResult.error
          });
        }

        customerId = customerResult.customer?.id;
        if (customerId) {
          // Save customer ID to user
          user.stripeCustomerId = customerId;
          await user.save();
        }
      }

      // Create payment intent
      const paymentResult = await createPaymentIntent(amount, 'INR', {
        donation_id: donationId,
        user_id: userId,
        payment_method: paymentMethod,
        donation_type: donation.type || 'general',
        ngo_name: 'Pritam Kumar Pandey'
      });

      if (!paymentResult.success) {
        return res.status(500).json({
          success: false,
          message: "Failed to create payment",
          error: paymentResult.error
        });
      }

      // Update donation with payment information
      donation.paymentMethod = paymentMethod;
      donation.paymentStatus = 'processing';
      donation.paymentAmount = amount;
      donation.paymentCurrency = 'INR';
      donation.paymentId = paymentResult.paymentIntentId;
      donation.paymentGatewayResponse = {
        clientSecret: paymentResult.clientSecret,
        paymentIntentId: paymentResult.paymentIntentId
      };
      await donation.save();

      res.json({
        success: true,
        message: "Payment intent created successfully",
        data: {
          clientSecret: paymentResult.clientSecret,
          paymentIntentId: paymentResult.paymentIntentId,
          amount: paymentResult.amount,
          currency: paymentResult.currency,
          donationId
        }
      });
    }
  } catch (error) {
    console.error('Create Donation Payment Error:', error);
    res.status(500).json({
      success: false,
      message: "Server error creating payment"
    });
  }
};

// Confirm payment after successful payment
export const confirmDonationPayment = async (req, res) => {
  try {
    const { paymentIntentId, donationId } = req.body;

    if (!paymentIntentId || !donationId) {
      return res.status(400).json({
        success: false,
        message: "Payment intent ID and donation ID are required"
      });
    }

    const donation = await Donation.findById(donationId);

    if (!donation) {
      return res.status(404).json({
        success: false,
        message: "Donation not found"
      });
    }

    const resolvedAmount = donation.paymentAmount || donation.quantity || 0;
    let paymentIntent = null;

    // Handle mock payment intents without Stripe
    const isMock = typeof paymentIntentId === 'string' && (paymentIntentId.startsWith('pi_mock_') || paymentIntentId.startsWith('demo_'));
    if (isMock) {
      paymentIntent = {
        id: paymentIntentId,
        status: 'succeeded',
        amount: resolvedAmount * 100,
        currency: 'inr'
      };
    } else {
      // Get payment intent details from Stripe
      const paymentResult = await getPaymentIntent(paymentIntentId);
      if (!paymentResult.success) {
        return res.status(500).json({
          success: false,
          message: "Failed to retrieve payment details"
        });
      }
      paymentIntent = paymentResult.paymentIntent;
    }

    if (paymentIntentId.startsWith('demo_')) {
      donation.paymentMethod = 'demo';
    } else if (paymentIntentId.startsWith('pi_mock_') && !donation.paymentMethod) {
      donation.paymentMethod = 'paytm';
    }

    // Update donation based on payment status
    if (paymentIntent.status === 'succeeded') {
      try {
        donation.paymentStatus = 'completed';
        donation.paymentDate = new Date();
        donation.status = 'created'; // Move to created status for approval workflow
        donation.paymentAmount = resolvedAmount;
        donation.paymentGatewayResponse = {
          ...donation.paymentGatewayResponse,
          paymentIntent: paymentIntent,
          confirmedAt: new Date()
        };
        await donation.save();

        // Send success email
        try {
          await sendMail({
            to: req.user.email,
            subject: `Payment Successful - Donation ${donationId}`,
            html: paymentSuccessEmailHtml(req.user.name, donationId, resolvedAmount, 'INR')
          });

          // Create notification
          await createNotification({
            recipientId: req.user._id,
            title: 'Payment Successful',
            message: `Your payment of ₹${resolvedAmount} for donation ${donationId} was successful.`,
            type: 'payment_success',
            data: { donationId, paymentIntentId },
            channel: 'inapp'
          });
        } catch (emailError) {
          console.error('Payment success email error:', emailError);
        }

        res.json({
          success: true,
          message: "Payment confirmed successfully",
          data: {
            paymentStatus: 'completed',
            donationId,
            amount: resolvedAmount,
            currency: paymentIntent.currency
          }
        });
      } catch (saveError) {
        console.error('Payment confirmation save error:', saveError);
        return res.status(500).json({
          success: false,
          message: "Failed to confirm payment"
        });
      }
    } else if (paymentIntent.status === 'requires_payment_method') {
      donation.paymentStatus = 'pending';
      await donation.save();

      res.json({
        success: false,
        message: "Payment requires additional payment method",
        data: {
          paymentStatus: 'requires_payment_method',
          lastPaymentError: paymentIntent.last_payment_error
        }
      });
    } else {
      donation.paymentStatus = 'failed';
      donation.paymentGatewayResponse = {
        ...donation.paymentGatewayResponse,
        paymentIntent: paymentIntent,
        failedAt: new Date()
      };
      await donation.save();

      // Send failure email
      try {
        await sendMail({
          to: req.user.email,
          subject: `Payment Failed - Donation ${donationId}`,
          html: paymentFailedEmailHtml(req.user.name, donationId, paymentIntent.last_payment_error?.message || 'Unknown error')
        });

        await createNotification({
          recipientId: req.user._id,
          title: 'Payment Failed',
          message: `Your payment for donation ${donationId} failed. Please try again.`,
          type: 'payment_failed',
          data: { donationId, paymentIntentId },
          channel: 'inapp'
        });
      } catch (emailError) {
        console.error('Payment failure email error:', emailError);
      }

      res.status(400).json({
        success: false,
        message: "Payment failed",
        data: {
          paymentStatus: 'failed',
          lastPaymentError: paymentIntent.last_payment_error
        }
      });
    }
  } catch (error) {
    console.error('Confirm Donation Payment Error:', error);
    res.status(500).json({
      success: false,
      message: "Server error confirming payment"
    });
  }
};

// Get payment status
export const getPaymentStatus = async (req, res) => {
  try {
    const { donationId } = req.params;

    if (!donationId) {
      return res.status(400).json({
        success: false,
        message: "Donation ID is required"
      });
    }

    const donation = await Donation.findById(donationId);
    if (!donation) {
      return res.status(404).json({
        success: false,
        message: "Donation not found"
      });
    }

    // Check authorization
    if (donation.donorId.toString() !== req.user._id && req.user.role.toLowerCase() !== 'admin') {
      return res.status(403).json({
        success: false,
        message: "Not authorized to view payment status"
      });
    }

    let paymentDetails = null;
    if (donation.paymentId) {
      const paymentResult = await getPaymentIntent(donation.paymentId);
      if (paymentResult.success) {
        paymentDetails = paymentResult.paymentIntent;
      }
    }

    res.json({
      success: true,
      data: {
        donationId,
        paymentStatus: donation.paymentStatus,
        paymentMethod: donation.paymentMethod,
        paymentAmount: donation.paymentAmount,
        paymentCurrency: donation.paymentCurrency,
        paymentDate: donation.paymentDate,
        paymentId: donation.paymentId,
        paymentDetails
      }
    });
  } catch (error) {
    console.error('Get Payment Status Error:', error);
    res.status(500).json({
      success: false,
      message: "Server error fetching payment status"
    });
  }
};

// Process refund (Admin only)
export const processDonationRefund = async (req, res) => {
  try {
    if (req.user.role.toLowerCase() !== 'admin') {
      return res.status(403).json({
        success: false,
        message: "Only admins can process refunds"
      });
    }

    const { donationId, amount, reason } = req.body;

    if (!donationId) {
      return res.status(400).json({
        success: false,
        message: "Donation ID is required"
      });
    }

    const donation = await Donation.findById(donationId);
    if (!donation) {
      return res.status(404).json({
        success: false,
        message: "Donation not found"
      });
    }

    if (donation.paymentStatus !== 'completed') {
      return res.status(400).json({
        success: false,
        message: "Cannot refund donation that is not paid"
      });
    }

    if (!donation.paymentId) {
      return res.status(400).json({
        success: false,
        message: "No payment found for this donation"
      });
    }

    // Process refund through Stripe
    const refundResult = await processRefund(donation.paymentId, amount, reason);

    if (!refundResult.success) {
      return res.status(500).json({
        success: false,
        message: "Failed to process refund",
        error: refundResult.error
      });
    }

    // Update donation with refund information
    donation.paymentStatus = 'refunded';
    donation.refundId = refundResult.refundId;
    donation.refundAmount = refundResult.amount;
    donation.refundDate = new Date();
    donation.paymentGatewayResponse = {
      ...donation.paymentGatewayResponse,
      refund: refundResult.refund,
      refundedAt: new Date()
    };
    await donation.save();

    // Send refund email to donor
    try {
      const donor = await User.findById(donation.donorId);
      if (donor) {
        await sendMail({
          to: donor.email,
          subject: `Refund Processed - Donation ${donationId}`,
          html: refundProcessedEmailHtml(donor.name, donationId, refundResult.amount, reason)
        });

        await createNotification({
          recipientId: donation.donorId,
          title: 'Refund Processed',
          message: `A refund of ₹${refundResult.amount} has been processed for donation ${donationId}.`,
          type: 'refund_processed',
          data: { donationId, refundId: refundResult.refundId },
          channel: 'inapp'
        });
      }
    } catch (emailError) {
      console.error('Refund email error:', emailError);
    }

    res.json({
      success: true,
      message: "Refund processed successfully",
      data: {
        refundId: refundResult.refundId,
        refundAmount: refundResult.amount,
        refundStatus: refundResult.status,
        donationId
      }
    });
  } catch (error) {
    console.error('Process Donation Refund Error:', error);
    res.status(500).json({
      success: false,
      message: "Server error processing refund"
    });
  }
};

// Get all payment transactions (Admin only)
export const getAllPaymentTransactions = async (req, res) => {
  try {
    if (req.user.role.toLowerCase() !== 'admin') {
      return res.status(403).json({
        success: false,
        message: "Only admins can view all payment transactions"
      });
    }

    const { page = 1, limit = 50, status, paymentMethod, startDate, endDate } = req.query;
    const skip = (page - 1) * limit;

    // Build filter
    const filter = {};
    if (status) filter.paymentStatus = status;
    if (paymentMethod) filter.paymentMethod = paymentMethod;
    if (startDate || endDate) {
      filter.paymentDate = {};
      if (startDate) filter.paymentDate.$gte = new Date(startDate);
      if (endDate) filter.paymentDate.$lte = new Date(endDate);
    }

    const donations = await Donation.find(filter)
      .populate('donorId', 'name email phone')
      .populate('campaignId', 'name')
      .sort({ paymentDate: -1 })
      .skip(skip)
      .limit(parseInt(limit));

    const total = await Donation.countDocuments(filter);

    res.json({
      success: true,
      data: {
        transactions: donations,
        pagination: {
          currentPage: parseInt(page),
          totalPages: Math.ceil(total / limit),
          totalTransactions: total,
          hasNext: page * limit < total,
          hasPrev: page > 1
        }
      }
    });
  } catch (error) {
    console.error('Get All Payment Transactions Error:', error);
    res.status(500).json({
      success: false,
      message: "Server error fetching payment transactions"
    });
  }
};

// Get payment statistics (Admin only)
export const getPaymentStatistics = async (req, res) => {
  try {
    if (req.user.role.toLowerCase() !== 'admin') {
      return res.status(403).json({
        success: false,
        message: "Only admins can view payment statistics"
      });
    }

    const { startDate, endDate } = req.query;
    const matchStage = {};

    if (startDate || endDate) {
      matchStage.paymentDate = {};
      if (startDate) matchStage.paymentDate.$gte = new Date(startDate);
      if (endDate) matchStage.paymentDate.$lte = new Date(endDate);
    }

    const statistics = await Donation.aggregate([
      { $match: matchStage },
      {
        $group: {
          _id: null,
          totalTransactions: { $sum: 1 },
          totalAmount: { $sum: '$paymentAmount' },
          completedTransactions: {
            $sum: { $cond: [{ $eq: ['$paymentStatus', 'completed'] }, 1, 0] }
          },
          failedTransactions: {
            $sum: { $cond: [{ $eq: ['$paymentStatus', 'failed'] }, 1, 0] }
          },
          refundedTransactions: {
            $sum: { $cond: [{ $eq: ['$paymentStatus', 'refunded'] }, 1, 0] }
          },
          totalRefundedAmount: { $sum: '$refundAmount' },
          averageAmount: { $avg: '$paymentAmount' }
        }
      },
      {
        $group: {
          _id: '$paymentMethod',
          count: { $sum: 1 },
          totalAmount: { $sum: '$paymentAmount' }
        }
      }
    ]);

    const overallStats = await Donation.aggregate([
      { $match: matchStage },
      {
        $group: {
          _id: null,
          totalTransactions: { $sum: 1 },
          totalAmount: { $sum: '$paymentAmount' },
          completedTransactions: {
            $sum: { $cond: [{ $eq: ['$paymentStatus', 'completed'] }, 1, 0] }
          },
          failedTransactions: {
            $sum: { $cond: [{ $eq: ['$paymentStatus', 'failed'] }, 1, 0] }
          },
          refundedTransactions: {
            $sum: { $cond: [{ $eq: ['$paymentStatus', 'refunded'] }, 1, 0] }
          },
          totalRefundedAmount: { $sum: '$refundAmount' },
          averageAmount: { $avg: '$paymentAmount' }
        }
      }
    ]);

    res.json({
      success: true,
      data: {
        overall: overallStats[0] || {
          totalTransactions: 0,
          totalAmount: 0,
          completedTransactions: 0,
          failedTransactions: 0,
          refundedTransactions: 0,
          totalRefundedAmount: 0,
          averageAmount: 0
        },
        byPaymentMethod: statistics
      }
    });
  } catch (error) {
    console.error('Get Payment Statistics Error:', error);
    res.status(500).json({
      success: false,
      message: "Server error fetching payment statistics"
    });
  }
};

// Handle Stripe webhooks
export const handlePaymentWebhook = async (req, res) => {
  try {
    const sig = req.headers['stripe-signature'];
    const webhookSecret = process.env.STRIPE_WEBHOOK_SECRET;

    if (!sig || !webhookSecret) {
      return res.status(400).json({
        success: false,
        message: "Webhook signature or secret missing"
      });
    }

    const event = validateWebhookSignature(req.body, sig, webhookSecret);

    if (!event) {
      return res.status(400).json({
        success: false,
        message: "Invalid webhook signature"
      });
    }

    const webhookResult = handleStripeWebhook(event);

    if (webhookResult.type === 'payment_success') {
      const { paymentIntentId, amount, metadata } = webhookResult.data;

      // Update donation payment status
      await Donation.findOneAndUpdate(
        { paymentId: paymentIntentId },
        {
          paymentStatus: 'completed',
          paymentDate: new Date(),
          paymentGatewayResponse: {
            webhook: event,
            processedAt: new Date()
          }
        }
      );
    } else if (webhookResult.type === 'payment_failed') {
      const { paymentIntentId } = webhookResult.data;

      await Donation.findOneAndUpdate(
        { paymentId: paymentIntentId },
        {
          paymentStatus: 'failed',
          paymentGatewayResponse: {
            webhook: event,
            processedAt: new Date()
          }
        }
      );
    }

    res.json({ received: true });
  } catch (error) {
    console.error('Webhook Handler Error:', error);
    res.status(500).json({
      success: false,
      message: "Webhook processing failed"
    });
  }
};

export default {
  createDonationPayment,
  confirmDonationPayment,
  getPaymentStatus,
  processDonationRefund,
  getAllPaymentTransactions,
  getPaymentStatistics,
  handlePaymentWebhook
};
