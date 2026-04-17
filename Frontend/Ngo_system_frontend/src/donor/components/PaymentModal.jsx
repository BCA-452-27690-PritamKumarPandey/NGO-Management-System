import React, { useState, useEffect } from 'react';
import { loadStripe } from '@stripe/stripe-js';
import {
  Elements,
  CardElement,
  useStripe,
  useElements,
} from '@stripe/react-stripe-js';
import { motion, AnimatePresence } from 'framer-motion';
import {
  FiCreditCard,
  FiSmartphone,
  FiDollarSign,
  FiX,
  FiLoader,
  FiCheck,
  FiAlertCircle,
  FiRefreshCw,
  FiTruck,
  FiMapPin,
  FiUser,
  FiPhone,
  FiHome
} from 'react-icons/fi';
import axios from 'axios';
import { API_BASE_URL } from '../../utils/apiBase';

// Initialize Stripe with your publishable key
const stripePromise = loadStripe(import.meta.env.VITE_STRIPE_PUBLISHABLE_KEY || 'pk_test_51234567890abcdef').catch(err => {
  console.error('Failed to load Stripe:', err);
  return null;
});

const PaymentModal = ({
  isOpen,
  onClose,
  donationId,
  amount,
  donationType,
  onPaymentSuccess,
  onPaymentFailed
}) => {
  console.log('PaymentModal opened with props:', {
    isOpen,
    donationId,
    amount,
    donationType
  });

  const [paymentMethod, setPaymentMethod] = useState('demo');
  const [isProcessing, setIsProcessing] = useState(false);
  const [paymentStatus, setPaymentStatus] = useState('idle');
  const [errorMessage, setErrorMessage] = useState('');
  const [clientSecret, setClientSecret] = useState('');
  const [upiId, setUpiId] = useState('');
  const [showSuccess, setShowSuccess] = useState(false);

  // Cash on delivery states
  const [deliveryAddress, setDeliveryAddress] = useState({
    name: '',
    phone: '',
    address: '',
    city: '',
    state: '',
    pincode: '',
    instructions: ''
  });
  const [showDeliveryForm, setShowDeliveryForm] = useState(false);

  const updateDeliveryField = (field, value) => {
    setDeliveryAddress((prev) => {
      const safePrev = prev && typeof prev === 'object' ? prev : {};
      return {
        ...safePrev,
        [field]: value,
      };
    });
  };

  // Create payment intent when modal opens for online methods only (not cash/demo)
  useEffect(() => {
    if (isOpen && donationId && amount && (paymentMethod === 'paytm' || paymentMethod === 'stripe')) {
      createPaymentIntent();
    }
  }, [isOpen, donationId, amount, paymentMethod]);

  const createPaymentIntent = async () => {
    try {
      const storedUser = localStorage.getItem('user');
      if (!storedUser) {
        setErrorMessage('Please login to make payment');
        return;
      }

      const { token } = JSON.parse(storedUser);

      const requestData = {
        donationId,
        amount,
        paymentMethod
      };

      // Add delivery address for cash on delivery
      if (paymentMethod === 'cash') {
        requestData.deliveryAddress = deliveryAddress;
      }

      const response = await axios.post(
        `${API_BASE_URL}/api/payments/create`,
        requestData,
        {
          headers: { Authorization: `Bearer ${token}` }
        }
      );

      if (response.data.success) {
        setClientSecret(response.data.data.clientSecret);
        setPaymentStatus('ready');
      } else {
        setErrorMessage(response.data.message || 'Failed to initialize payment');
        setPaymentStatus('error');
      }
    } catch (error) {
      console.error('Payment Intent Creation Error:', error);
      setErrorMessage(error.response?.data?.message || 'Failed to initialize payment');
      setPaymentStatus('error');
    }
  };

  const confirmPayment = async () => {
    try {
      const storedUser = localStorage.getItem('user');
      const { token } = JSON.parse(storedUser);

      const response = await axios.post(
        `${API_BASE_URL}/api/payments/confirm`,
        {
          paymentIntentId: clientSecret.split('_secret')[0],
          donationId
        },
        {
          headers: { Authorization: `Bearer ${token}` }
        }
      );

      if (response.data.success) {
        setPaymentStatus('success');
        setShowSuccess(true);
        setTimeout(() => {
          onPaymentSuccess(response.data.data);
          handleClose();
        }, 2000);
      } else {
        setErrorMessage(response.data.message || 'Payment failed');
        setPaymentStatus('error');
        onPaymentFailed(response.data.message);
      }
    } catch (error) {
      console.error('Payment Confirmation Error:', error);
      setErrorMessage(error.response?.data?.message || 'Payment failed');
      setPaymentStatus('error');
    }
  };

  const handlePaymentSubmit = async (event) => {
    event.preventDefault();
    setIsProcessing(true);
    setErrorMessage('');

    try {
      const storedUser = localStorage.getItem('user');
      const { token } = JSON.parse(storedUser);

      if (paymentMethod === 'cash') {
        // Validate delivery address for cash on delivery
        if (!deliveryAddress.name || !deliveryAddress.phone || !deliveryAddress.address || !deliveryAddress.city || !deliveryAddress.state || !deliveryAddress.pincode) {
          setErrorMessage('Please fill in all required delivery information');
          setIsProcessing(false);
          return;
        }

        // Create cash on delivery order
        const response = await axios.post(
          `${API_BASE_URL}/api/payments/create`,
          {
            donationId,
            amount,
            paymentMethod: 'cash',
            deliveryAddress: deliveryAddress
          },
          {
            headers: { Authorization: `Bearer ${token}` }
          }
        );

        if (response.data.success) {
          setPaymentStatus('success');
          setShowSuccess(true);
          setTimeout(() => {
            onPaymentSuccess({
              ...response.data.data,
              deliveryAddress,
              paymentMethod: 'cash'
            });
            handleClose();
          }, 2000);
        } else {
          setErrorMessage(response.data.message || 'Failed to schedule cash delivery');
          setPaymentStatus('error');
          onPaymentFailed(response.data.message);
        }
      } else if (paymentMethod === 'paytm' || paymentMethod === 'stripe') {
        // For Paytm/Stripe - first create payment intent
        const response = await axios.post(
          `${API_BASE_URL}/api/payments/create`,
          {
            donationId,
            amount,
            paymentMethod
          },
          {
            headers: { Authorization: `Bearer ${token}` }
          }
        );

        if (response.data.success) {
          setClientSecret(response.data.data.clientSecret);
          setPaymentStatus('ready');
        } else {
          setErrorMessage(response.data.message || 'Failed to initialize payment');
          setPaymentStatus('error');
        }
      } else if (paymentMethod === 'demo') {
        // Instant demo payment - no gateway needed
        const mockTransactionId = `demo_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;

        // Update donation with demo payment
        const response = await axios.post(
          `${API_BASE_URL}/api/payments/confirm`,
          {
            paymentIntentId: mockTransactionId,
            donationId
          },
          {
            headers: { Authorization: `Bearer ${token}` }
          }
        );

        if (response.data.success) {
          setPaymentStatus('success');
          setShowSuccess(true);
          setTimeout(() => {
            onPaymentSuccess({
              ...response.data.data,
              paymentMethod: 'demo',
              transactionId: mockTransactionId
            });
            handleClose();
          }, 1500);
        } else {
          setErrorMessage(response.data.message || 'Demo payment failed');
          setPaymentStatus('error');
          onPaymentFailed(response.data.message);
        }
      } else {
        // For other payment methods (mock for now)
        setPaymentStatus('success');
        setShowSuccess(true);
        setTimeout(() => {
          onPaymentSuccess({ paymentMethod, amount });
          handleClose();
        }, 2000);
      }
    } catch (error) {
      console.error('Payment Submit Error:', error);
      setErrorMessage(error.response?.data?.message || 'Payment failed');
      setPaymentStatus('error');
      onPaymentFailed(error.response?.data?.message);
    } finally {
      setIsProcessing(false);
    }
  };

  const handleClose = () => {
    setPaymentStatus('idle');
    setErrorMessage('');
    setClientSecret('');
    setUpiId('');
    setShowSuccess(false);
    setShowDeliveryForm(false);
    setDeliveryAddress({
      name: '',
      phone: '',
      address: '',
      city: '',
      state: '',
      pincode: '',
      instructions: ''
    });
    onClose();
  };

  const PaymentForm = () => (
    <form onSubmit={handlePaymentSubmit} className="space-y-6">
      {/* Payment Method Selection */}
      <div className="space-y-3">
        <label className="text-sm font-medium text-gray-700">Payment Method</label>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          <button
            type="button"
            onClick={() => setPaymentMethod('paytm')}
            className={`p-4 rounded-xl border-2 transition-all ${paymentMethod === 'paytm'
              ? 'border-blue-500 bg-blue-50 text-blue-700'
              : 'border-gray-200 hover:border-gray-300'
              }`}
          >
            <div className="flex flex-col items-center gap-2">
              <FiSmartphone className="w-6 h-6" />
              <span className="text-sm font-medium">UPI / QR</span>
            </div>
          </button>

          <button
            type="button"
            onClick={() => setPaymentMethod('demo')}
            className={`p-4 rounded-xl border-2 transition-all ${paymentMethod === 'demo'
              ? 'border-purple-500 bg-purple-50 text-purple-700'
              : 'border-gray-200 hover:border-gray-300'
              }`}
          >
            <div className="flex flex-col items-center gap-2">
              <FiDollarSign className="w-6 h-6" />
              <span className="text-sm font-medium">Demo Payment</span>
              <span className="text-xs text-purple-600">⚡ Instant</span>
            </div>
          </button>

          {stripePromise && (
            <button
              type="button"
              onClick={() => setPaymentMethod('stripe')}
              className={`p-4 rounded-xl border-2 transition-all ${paymentMethod === 'stripe'
                ? 'border-indigo-500 bg-indigo-50 text-indigo-700'
                : 'border-gray-200 hover:border-gray-300'
                }`}
            >
              <div className="flex flex-col items-center gap-2">
                <FiCreditCard className="w-6 h-6" />
                <span className="text-sm font-medium">Credit Card</span>
                <span className="text-xs text-indigo-600">Powered by Stripe</span>
              </div>
            </button>
          )}

          <button
            type="button"
            onClick={() => {
              setPaymentMethod('cash');
              setShowDeliveryForm(true);
            }}
            className={`p-4 rounded-xl border-2 transition-all ${paymentMethod === 'cash'
              ? 'border-green-500 bg-green-50 text-green-700'
              : 'border-gray-200 hover:border-gray-300'
              }`}
          >
            <div className="flex flex-col items-center gap-2">
              <FiDollarSign className="w-6 h-6" />
              <span className="text-sm font-medium">Cash on Delivery</span>
            </div>
          </button>
        </div>
      </div>

      {/* Payment Details */}
      <div className="bg-gray-50 p-4 rounded-xl">
        <div className="flex justify-between items-center mb-2">
          <span className="text-sm text-gray-600">Donation Type:</span>
          <span className="font-medium capitalize">{donationType}</span>
        </div>
        <div className="flex justify-between items-center mb-2">
          <span className="text-sm text-gray-600">Amount:</span>
          <span className="font-bold text-lg">₹{amount}</span>
        </div>
        <div className="flex justify-between items-center">
          <span className="text-sm text-gray-600">Processing Fee:</span>
          <span className="font-medium">₹0</span>
        </div>
      </div>

      {/* Demo Payment Info */}
      {paymentMethod === 'demo' && (
        <div className="bg-purple-50 border border-purple-200 rounded-xl p-4">
          <p className="text-sm text-purple-800 font-medium mb-2">⚡ Demo Payment Mode</p>
          <p className="text-sm text-purple-700">This is an instant demo payment for testing purposes. No real transaction will be processed.</p>
        </div>
      )}

      {/* Payment Method Specific Fields */}
      {paymentMethod === 'paytm' && !clientSecret && (
        <div className="space-y-3">
          <label className="text-sm font-medium text-gray-700">Paytm UPI ID (Optional)</label>
          <input
            type="text"
            value={upiId}
            onChange={(e) => setUpiId(e.target.value)}
            placeholder="yourpaytm@paytm"
            className="w-full p-3 border-2 border-gray-200 rounded-xl focus:outline-none focus:border-blue-500"
          />
          <p className="text-xs text-gray-500">You can also pay directly through Paytm app after clicking Pay</p>
        </div>
      )}

      {/* QR block shown when paytm method is initialized (dummy) */}
      {paymentMethod === 'paytm' && clientSecret && (
        <div className="space-y-4">
          <div className="bg-blue-50 border border-blue-200 rounded-xl p-4">
            <p className="text-sm text-blue-800 font-medium mb-2">Scan QR to Pay</p>
            <p className="text-sm text-blue-700">Use any UPI app to scan and pay. This is a demo QR (no live gateway).</p>
          </div>
          <div className="flex items-center justify-center">
            {/* Use a public QR API to avoid extra deps */}
            <img
              alt="UPI QR"
              className="w-56 h-56 rounded-lg border"
              src={`https://api.qrserver.com/v1/create-qr-code/?size=220x220&data=${encodeURIComponent(`upi://pay?pa=demo@upi&pn=NGO&am=${amount}&tn=Donation%20${donationId}`)}`}
            />
          </div>
          <div className="text-center text-sm text-gray-600">Amount: ₹{amount} • Donation: {String(donationId).slice(-8)}</div>
        </div>
      )}

      {paymentMethod === 'stripe' && clientSecret && (
        <div className="space-y-3">
          <label className="text-sm font-medium text-gray-700">Card Details</label>
          <div className="p-4 border-2 border-gray-200 rounded-xl">
            {stripePromise ? (
              <Elements stripe={stripePromise}>
                <CardElement
                  options={{
                    style: {
                      base: {
                        fontSize: '16px',
                        color: '#424770',
                        '::placeholder': {
                          color: '#aab7c4',
                        },
                      },
                    },
                  }}
                />
              </Elements>
            ) : (
              <div className="text-center py-8">
                <div className="text-red-500 mb-2">
                  <FiCreditCard className="w-8 h-8 mx-auto mb-2" />
                </div>
                <p className="text-sm text-red-600">Payment service is currently unavailable</p>
                <p className="text-xs text-gray-500 mt-1">Please try another payment method</p>
              </div>
            )}
          </div>
        </div>
      )}

      {paymentMethod === 'stripe' && clientSecret && (
        <div className="bg-blue-50 border border-blue-200 rounded-xl p-4">
          <p className="text-sm text-blue-800 font-medium mb-2">Ready to Pay</p>
          <p className="text-sm text-blue-600">Click the "Pay Now" button to complete your payment securely.</p>
        </div>
      )}

      {/* Cash on Delivery Form */}
      {paymentMethod === 'cash' && (
        <div className="space-y-4">
          <div className="bg-green-50 border border-green-200 rounded-xl p-4">
            <div className="flex items-center gap-2 mb-3">
              <FiTruck className="text-green-600" />
              <h4 className="font-medium text-green-900">Cash on Delivery Details</h4>
            </div>
            <p className="text-sm text-green-700 mb-4">
              Our representative will collect the cash amount at your specified address.
              Please ensure someone is available at the delivery location.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-3">
              <div>
                <label className="text-sm font-medium text-gray-700 flex items-center gap-2">
                  <FiUser className="w-4 h-4" />
                  Full Name *
                </label>
                <input
                  type="text"
                  defaultValue={deliveryAddress?.name || ''}
                  onChange={(e) => updateDeliveryField('name', e.target.value)}
                  placeholder="John Doe"
                  className="w-full p-3 border-2 border-gray-200 rounded-xl focus:outline-none focus:border-green-500"
                  autoComplete="name"
                  required
                />
              </div>

              <div>
                <label className="text-sm font-medium text-gray-700 flex items-center gap-2">
                  <FiPhone className="w-4 h-4" />
                  Phone Number *
                </label>
                <input
                  type="tel"
                  defaultValue={deliveryAddress?.phone || ''}
                  onChange={(e) => updateDeliveryField('phone', e.target.value)}
                  placeholder="+91 98765 43210"
                  className="w-full p-3 border-2 border-gray-200 rounded-xl focus:outline-none focus:border-green-500"
                  inputMode="tel"
                  autoComplete="tel"
                  required
                />
              </div>
            </div>

            <div className="space-y-3">
              <div>
                <label className="text-sm font-medium text-gray-700 flex items-center gap-2">
                  <FiHome className="w-4 h-4" />
                  Street Address *
                </label>
                <input
                  type="text"
                  defaultValue={deliveryAddress?.address || ''}
                  onChange={(e) => updateDeliveryField('address', e.target.value)}
                  placeholder="123 Main Street, Apartment 4B"
                  className="w-full p-3 border-2 border-gray-200 rounded-xl focus:outline-none focus:border-green-500"
                  autoComplete="street-address"
                  required
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-sm font-medium text-gray-700">City *</label>
                  <input
                    type="text"
                    defaultValue={deliveryAddress?.city || ''}
                    onChange={(e) => updateDeliveryField('city', e.target.value)}
                    placeholder="Mumbai"
                    className="w-full p-3 border-2 border-gray-200 rounded-xl focus:outline-none focus:border-green-500"
                    autoComplete="address-level2"
                    required
                  />
                </div>

                <div>
                  <label className="text-sm font-medium text-gray-700">State *</label>
                  <input
                    type="text"
                    defaultValue={deliveryAddress?.state || ''}
                    onChange={(e) => updateDeliveryField('state', e.target.value)}
                    placeholder="Maharashtra"
                    className="w-full p-3 border-2 border-gray-200 rounded-xl focus:outline-none focus:border-green-500"
                    autoComplete="address-level1"
                    required
                  />
                </div>
              </div>

              <div>
                <label className="text-sm font-medium text-gray-700 flex items-center gap-2">
                  <FiMapPin className="w-4 h-4" />
                  PIN Code *
                </label>
                <input
                  type="text"
                  defaultValue={deliveryAddress?.pincode || ''}
                  onChange={(e) => updateDeliveryField('pincode', e.target.value)}
                  placeholder="400001"
                  className="w-full p-3 border-2 border-gray-200 rounded-xl focus:outline-none focus:border-green-500"
                  inputMode="numeric"
                  autoComplete="postal-code"
                  maxLength={6}
                  required
                />
              </div>
            </div>
          </div>

          <div>
            <label className="text-sm font-medium text-gray-700">Delivery Instructions (Optional)</label>
            <textarea
              defaultValue={deliveryAddress?.instructions || ''}
              onChange={(e) => updateDeliveryField('instructions', e.target.value)}
              placeholder="Ring the doorbell, call before arrival, leave at security desk, etc."
              rows={3}
              className="w-full p-3 border-2 border-gray-200 rounded-xl focus:outline-none focus:border-green-500 resize-none"
            />
          </div>

          <div className="bg-yellow-50 border border-yellow-200 rounded-xl p-4">
            <div className="flex items-start gap-3">
              <FiAlertCircle className="text-yellow-600 mt-0.5" />
              <div>
                <p className="text-sm font-medium text-yellow-900">Important Information</p>
                <ul className="text-sm text-yellow-700 mt-2 space-y-1">
                  <li>• Delivery will be scheduled within 24-48 hours</li>
                  <li>• Please keep exact cash amount ready</li>
                  <li>• Our representative will carry official ID</li>
                  <li>• You'll receive a confirmation call before delivery</li>
                </ul>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Error Message */}
      {errorMessage && (
        <div className="bg-red-50 border border-red-200 rounded-xl p-4 flex items-start gap-3">
          <FiAlertCircle className="text-red-500 mt-0.5" />
          <div>
            <p className="text-sm text-red-800 font-medium">Payment Error</p>
            <p className="text-sm text-red-600">{errorMessage}</p>
          </div>
        </div>
      )}

      {/* Action Buttons */}
      <div className="flex gap-3">
        <button
          type="button"
          onClick={handleClose}
          className="flex-1 px-6 py-3 border-2 border-gray-200 text-gray-700 rounded-xl hover:bg-gray-50 font-medium"
        >
          Cancel
        </button>

        {paymentMethod === 'cash' && (
          <button
            type="submit"
            disabled={isProcessing}
            className="flex-1 px-6 py-3 bg-gradient-to-r from-green-600 to-green-700 text-white rounded-xl hover:from-green-700 hover:to-green-800 font-medium disabled:opacity-50 flex items-center justify-center gap-2"
          >
            {isProcessing ? (
              <>
                <FiLoader className="animate-spin" />
                Processing...
              </>
            ) : (
              <>
                <FiTruck />
                Schedule Delivery
              </>
            )}
          </button>
        )}

        {paymentMethod === 'demo' && (
          <button
            type="button"
            onClick={confirmPayment}
            disabled={isProcessing}
            className="flex-1 px-6 py-3 bg-gradient-to-r from-purple-600 to-purple-700 text-white rounded-xl hover:from-purple-700 hover:to-purple-800 font-medium disabled:opacity-50 flex items-center justify-center gap-2"
          >
            {isProcessing ? (
              <>
                <FiLoader className="animate-spin" />
                Processing...
              </>
            ) : (
              <>
                <FiDollarSign />
                Pay ₹{amount} (Demo)
              </>
            )}
          </button>
        )}

        {(paymentMethod === 'paytm' || paymentMethod === 'stripe') && !clientSecret && (
          <button
            type="button"
            onClick={() => createPaymentIntent()}
            disabled={isProcessing}
            className="flex-1 px-6 py-3 bg-gradient-to-r from-blue-600 to-blue-700 text-white rounded-xl hover:from-blue-700 hover:to-blue-800 font-medium disabled:opacity-50 flex items-center justify-center gap-2"
          >
            {isProcessing ? (
              <>
                <FiLoader className="animate-spin" />
                Initializing...
              </>
            ) : (
              <>
                <FiCreditCard />
                Initialize Payment
              </>
            )}
          </button>
        )}

        {/* For QR (paytm) once initialized, show Mark as Paid instead of card charge */}
        {paymentMethod === 'paytm' && clientSecret && (
          <button
            type="button"
            onClick={confirmPayment}
            disabled={isProcessing}
            className="flex-1 px-6 py-3 bg-gradient-to-r from-blue-600 to-blue-700 text-white rounded-xl hover:from-blue-700 hover:to-blue-800 font-medium disabled:opacity-50 flex items-center justify-center gap-2"
          >
            {isProcessing ? (
              <>
                <FiLoader className="animate-spin" />
                Verifying...
              </>
            ) : (
              <>
                <FiCheck />
                I've Paid
              </>
            )}
          </button>
        )}

        {paymentMethod === 'stripe' && clientSecret && (
          <button
            type="button"
            onClick={confirmPayment}
            disabled={isProcessing}
            className="flex-1 px-6 py-3 bg-gradient-to-r from-blue-600 to-blue-700 text-white rounded-xl hover:from-blue-700 hover:to-blue-800 font-medium disabled:opacity-50 flex items-center justify-center gap-2"
          >
            {isProcessing ? (
              <>
                <FiLoader className="animate-spin" />
                Processing Payment...
              </>
            ) : (
              <>
                <FiDollarSign />
                Pay ₹{amount}
              </>
            )}
          </button>
        )}
      </div>
    </form>
  );

  const SuccessAnimation = () => (
    <div className="flex flex-col items-center justify-center py-12">
      <motion.div
        initial={{ scale: 0 }}
        animate={{ scale: 1 }}
        transition={{ duration: 0.5 }}
        className="w-20 h-20 bg-green-500 rounded-full flex items-center justify-center mb-4"
      >
        <FiCheck className="text-white text-3xl" />
      </motion.div>
      <h3 className="text-2xl font-bold text-gray-900 mb-2">Payment Successful!</h3>
      <p className="text-gray-600 text-center mb-6">
        Your payment of ₹{amount} has been processed successfully.
      </p>
      <div className="bg-green-50 border border-green-200 rounded-xl p-4 w-full">
        <div className="flex justify-between items-center mb-2">
          <span className="text-sm text-gray-600">Transaction ID:</span>
          <span className="font-mono text-sm">TXN{Date.now()}</span>
        </div>
        <div className="flex justify-between items-center">
          <span className="text-sm text-gray-600">Status:</span>
          <span className="text-green-600 font-medium">Completed</span>
        </div>
      </div>
    </div>
  );

  return (
    <AnimatePresence>
      {isOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          {/* Backdrop */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="absolute inset-0 bg-black bg-opacity-50"
            onClick={handleClose}
          />

          {/* Modal */}
          <motion.div
            initial={{ opacity: 0, scale: 0.95, y: 20 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95, y: 20 }}
            transition={{ duration: 0.2 }}
            className="relative bg-white rounded-2xl shadow-2xl max-w-md w-full max-h-[90vh] overflow-y-auto"
          >
            {/* Header */}
            <div className="flex items-center justify-between p-6 border-b border-gray-100">
              <div>
                <h2 className="text-xl font-bold text-gray-900">Complete Payment</h2>
                <p className="text-sm text-gray-600">UPI QR (Demo) • Card (Demo) • Cash on Delivery</p>
              </div>
              <button
                onClick={handleClose}
                className="p-2 hover:bg-gray-100 rounded-xl transition-colors"
              >
                <FiX className="text-gray-500" />
              </button>
            </div>

            {/* Content */}
            <div className="p-6">
              {/* Show form for all methods; Card details section is internally gated by clientSecret */}
              {!showSuccess && <PaymentForm />}

              {showSuccess && <SuccessAnimation />}

              {paymentStatus === 'error' && !showSuccess && (
                <div className="text-center py-12">
                  <div className="w-16 h-16 bg-red-100 rounded-full flex items-center justify-center mx-auto mb-4">
                    <FiAlertCircle className="text-red-500 text-2xl" />
                  </div>
                  <h3 className="text-lg font-bold text-gray-900 mb-2">Payment Failed</h3>
                  <p className="text-gray-600 mb-6">{errorMessage}</p>
                  <button
                    onClick={() => {
                      setPaymentStatus('idle');
                      setErrorMessage('');
                      createPaymentIntent();
                    }}
                    className="px-6 py-3 bg-blue-500 text-white rounded-xl hover:bg-blue-600 font-medium flex items-center gap-2 mx-auto"
                  >
                    <FiRefreshCw />
                    Try Again
                  </button>
                </div>
              )}
            </div>

            {/* Footer */}
            <div className="px-6 py-4 bg-gray-50 border-t border-gray-100 rounded-b-2xl">
              <div className="flex items-center justify-center gap-4 text-xs text-gray-500">
                <span>🔒 Secured by 256-bit SSL</span>
                <span>•</span>
                <span>PCI DSS Compliant</span>
                <span>•</span>
                <span>Powered by Stripe</span>
              </div>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
};

export default PaymentModal;
