import Stripe from 'stripe';

// Initialize Stripe only when a real secret key is provided
const stripeSecret = process.env.STRIPE_SECRET_KEY;
const stripe = stripeSecret ? new Stripe(stripeSecret) : null;

// Check if Stripe is properly configured
const isStripeConfigured = () => {
  return Boolean(stripeSecret);
};

// Mock payment service for testing when Stripe is not configured
const mockPaymentService = {
  createPaymentIntent: async (amount, currency = 'INR', metadata = {}) => {
    // Simulate payment intent creation
    const mockPaymentIntentId = `pi_mock_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;

    return {
      success: true,
      clientSecret: `pi_${mockPaymentIntentId}_secret_${Math.random().toString(36).substr(2, 9)}`,
      paymentIntentId: mockPaymentIntentId,
      amount: Math.round(amount * 100), // Convert to cents/paise
      currency: currency.toLowerCase(),
      mock: true
    };
  },

  confirmPayment: async (paymentIntentId, paymentMethodId) => {
    return {
      success: true,
      paymentIntent: {
        id: paymentIntentId,
        status: 'succeeded'
      }
    };
  }
};

/**
 * Payment Service for Paytm integration using Stripe
 * Handles payment processing, refunds, and payment status tracking
 */

// Create a payment intent for Paytm/Stripe integration
export const createPaymentIntent = async (amount, currency = 'INR', metadata = {}) => {
  try {
    // Check if Stripe is configured, if not, use mock service
    if (!isStripeConfigured()) {
      console.log('Using mock payment service for testing');
      return mockPaymentService.createPaymentIntent(amount, currency, metadata);
    }

    // Create payment intent with Stripe
    const paymentIntent = await stripe.paymentIntents.create({
      amount: Math.round(amount * 100), // Convert to cents/paise
      currency: currency.toLowerCase(),
      payment_method_types: ['card', 'upi'], // UPI for Paytm integration
      metadata: {
        ...metadata,
        payment_gateway: 'stripe_paytm_integration',
        source: 'ngo_donation_platform'
      },
      automatic_payment_methods: {
        enabled: true,
        allow_redirects: 'never'
      }
    });

    return {
      success: true,
      clientSecret: paymentIntent.client_secret,
      paymentIntentId: paymentIntent.id,
      amount: paymentIntent.amount,
      currency: paymentIntent.currency
    };
  } catch (error) {
    console.error('Payment Intent Creation Error:', error);
    return {
      success: false,
      error: error.message,
      code: error.code
    };
  }
};

// Confirm payment with payment method
export const confirmPayment = async (paymentIntentId, paymentMethodId) => {
  try {
    // Support mock confirmation when Stripe isn't configured
    if (!isStripeConfigured() && typeof paymentIntentId === 'string' && paymentIntentId.startsWith('pi_mock_')) {
      return {
        success: true,
        paymentIntent: { id: paymentIntentId, status: 'succeeded' },
        status: 'succeeded'
      };
    }

    const paymentIntent = await stripe.paymentIntents.confirm(paymentIntentId, {
      payment_method: paymentMethodId
    });

    return {
      success: true,
      paymentIntent,
      status: paymentIntent.status
    };
  } catch (error) {
    console.error('Payment Confirmation Error:', error);
    return {
      success: false,
      error: error.message,
      code: error.code
    };
  }
};

// Retrieve payment intent details
export const getPaymentIntent = async (paymentIntentId) => {
  try {
    // Return mocked intent when not configured and id is mock
    if (!isStripeConfigured() && typeof paymentIntentId === 'string' && paymentIntentId.startsWith('pi_mock_')) {
      return {
        success: true,
        paymentIntent: { id: paymentIntentId, status: 'succeeded', amount: 0, currency: 'inr' }
      };
    }

    const paymentIntent = await stripe.paymentIntents.retrieve(paymentIntentId);

    return {
      success: true,
      paymentIntent
    };
  } catch (error) {
    console.error('Payment Intent Retrieval Error:', error);
    return {
      success: false,
      error: error.message,
      code: error.code
    };
  }
};

// Process refund
export const processRefund = async (paymentIntentId, amount = null, reason = 'Requested by customer') => {
  try {
    if (!isStripeConfigured()) {
      return {
        success: false,
        error: 'Stripe is not configured',
        code: 'stripe_not_configured'
      };
    }
    // Get the payment intent first
    const paymentIntent = await stripe.paymentIntents.retrieve(paymentIntentId);

    if (!paymentIntent.charges.data.length) {
      return {
        success: false,
        error: 'No charge found for this payment intent'
      };
    }

    const chargeId = paymentIntent.charges.data[0].id;

    // Create refund
    const refund = await stripe.refunds.create({
      charge: chargeId,
      amount: amount ? Math.round(amount * 100) : undefined, // Convert to cents/paise
      reason: 'requested_by_customer',
      metadata: {
        payment_intent_id: paymentIntentId,
        refund_reason: reason
      }
    });

    return {
      success: true,
      refund,
      refundId: refund.id,
      amount: refund.amount / 100, // Convert back to rupees
      status: refund.status
    };
  } catch (error) {
    console.error('Refund Processing Error:', error);
    return {
      success: false,
      error: error.message,
      code: error.code
    };
  }
};

// Get payment methods for a customer
export const getPaymentMethods = async (customerId) => {
  try {
    const paymentMethods = await stripe.paymentMethods.list({
      customer: customerId,
      type: 'card'
    });

    return {
      success: true,
      paymentMethods: paymentMethods.data
    };
  } catch (error) {
    console.error('Payment Methods Retrieval Error:', error);
    return {
      success: false,
      error: error.message,
      code: error.code
    };
  }
};

// Create customer
export const createCustomer = async (email, name, metadata = {}) => {
  try {
    const customer = await stripe.customers.create({
      email,
      name,
      metadata: {
        ...metadata,
        source: 'ngo_donation_platform'
      }
    });

    return {
      success: true,
      customer
    };
  } catch (error) {
    console.error('Customer Creation Error:', error);
    return {
      success: false,
      error: error.message,
      code: error.code
    };
  }
};

// Webhook handler for Stripe events
export const handleStripeWebhook = async (event) => {
  try {
    switch (event.type) {
      case 'payment_intent.succeeded':
        const paymentIntent = event.data.object;
        return {
          type: 'payment_success',
          data: {
            paymentIntentId: paymentIntent.id,
            amount: paymentIntent.amount / 100,
            currency: paymentIntent.currency,
            status: paymentIntent.status,
            metadata: paymentIntent.metadata
          }
        };

      case 'payment_intent.payment_failed':
        const failedPayment = event.data.object;
        return {
          type: 'payment_failed',
          data: {
            paymentIntentId: failedPayment.id,
            amount: failedPayment.amount / 100,
            currency: failedPayment.currency,
            status: failedPayment.status,
            last_payment_error: failedPayment.last_payment_error,
            metadata: failedPayment.metadata
          }
        };

      case 'payment_intent.canceled':
        const canceledPayment = event.data.object;
        return {
          type: 'payment_canceled',
          data: {
            paymentIntentId: canceledPayment.id,
            amount: canceledPayment.amount / 100,
            currency: canceledPayment.currency,
            status: canceledPayment.status,
            metadata: canceledPayment.metadata
          }
        };

      case 'charge.succeeded':
        const charge = event.data.object;
        return {
          type: 'charge_success',
          data: {
            chargeId: charge.id,
            paymentIntentId: charge.payment_intent,
            amount: charge.amount / 100,
            currency: charge.currency,
            payment_method: charge.payment_method,
            metadata: charge.metadata
          }
        };

      case 'charge.failed':
        const failedCharge = event.data.object;
        return {
          type: 'charge_failed',
          data: {
            chargeId: failedCharge.id,
            paymentIntentId: failedCharge.payment_intent,
            amount: failedCharge.amount / 100,
            currency: failedCharge.currency,
            failure_code: failedCharge.failure_code,
            failure_message: failedCharge.failure_message,
            metadata: failedCharge.metadata
          }
        };

      case 'charge.refunded':
        const refund = event.data.object;
        return {
          type: 'charge_refunded',
          data: {
            chargeId: refund.charge,
            refundId: refund.id,
            amount: refund.amount / 100,
            currency: refund.currency,
            reason: refund.reason,
            metadata: refund.metadata
          }
        };

      default:
        return {
          type: 'unhandled_event',
          data: {
            eventType: event.type,
            eventId: event.id
          }
        };
    }
  } catch (error) {
    console.error('Webhook Processing Error:', error);
    return {
      type: 'webhook_error',
      error: error.message
    };
  }
};

// Validate webhook signature
export const validateWebhookSignature = (payload, signature, secret) => {
  try {
    return stripe.webhooks.constructEvent(payload, signature, secret);
  } catch (error) {
    console.error('Webhook Signature Validation Error:', error);
    return null;
  }
};

export default {
  createPaymentIntent,
  confirmPayment,
  getPaymentIntent,
  processRefund,
  getPaymentMethods,
  createCustomer,
  handleStripeWebhook,
  validateWebhookSignature
};
