import React, { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import {
  FiCreditCard,
  FiCheckCircle,
  FiXCircle,
  FiClock,
  FiRefreshCw,
  FiEye,
  FiDownload,
  FiAlertCircle,
  FiTrendingUp,
  FiCalendar,
  FiFilter
} from 'react-icons/fi';
import axios from 'axios';
import { API_BASE_URL } from '../../utils/apiBase';

const PaymentStatus = ({ donationId, amount, onPayNow }) => {
  const [paymentStatus, setPaymentStatus] = useState(null);
  const [loading, setLoading] = useState(false);
  const [showDetails, setShowDetails] = useState(false);
  const [transactions, setTransactions] = useState([]);

  useEffect(() => {
    if (donationId) {
      fetchPaymentStatus();
    }
  }, [donationId]);

  const fetchPaymentStatus = async () => {
    try {
      const storedUser = localStorage.getItem('user');
      if (!storedUser) return;

      const { token } = JSON.parse(storedUser);

      const response = await axios.get(
        `${API_BASE_URL}/api/payments/status/${donationId}`,
        {
          headers: { Authorization: `Bearer ${token}` }
        }
      );

      if (response.data.success) {
        setPaymentStatus(response.data.data);
      }
    } catch (error) {
      console.error('Failed to fetch payment status:', error);
    }
  };

  const getStatusColor = (status) => {
    switch (status) {
      case 'completed':
        return 'text-green-600 bg-green-50 border-green-200';
      case 'pending':
        return 'text-yellow-600 bg-yellow-50 border-yellow-200';
      case 'processing':
        return 'text-blue-600 bg-blue-50 border-blue-200';
      case 'failed':
        return 'text-red-600 bg-red-50 border-red-200';
      case 'refunded':
        return 'text-purple-600 bg-purple-50 border-purple-200';
      default:
        return 'text-gray-600 bg-gray-50 border-gray-200';
    }
  };

  const getStatusIcon = (status) => {
    switch (status) {
      case 'completed':
        return <FiCheckCircle className="w-4 h-4" />;
      case 'pending':
        return <FiClock className="w-4 h-4" />;
      case 'processing':
        return <FiRefreshCw className="w-4 h-4 animate-spin" />;
      case 'failed':
        return <FiXCircle className="w-4 h-4" />;
      case 'refunded':
        return <span className="text-sm font-semibold">₹</span>;
      default:
        return <FiAlertCircle className="w-4 h-4" />;
    }
  };

  const getPaymentMethodIcon = (method) => {
    switch (method) {
      case 'paytm':
        return '📱';
      case 'stripe':
        return '💳';
      case 'cash':
        return '₹';
      case 'bank_transfer':
        return '🏦';
      default:
        return '₹';
    }
  };

  const getPaymentMethodLabel = (method) => {
    switch (method) {
      case 'demo':
        return 'Demo Payment';
      case 'paytm':
        return 'UPI / QR';
      case 'stripe':
        return 'Card';
      case 'cash':
        return 'Cash';
      case 'bank_transfer':
        return 'Bank Transfer';
      default:
        return (method || 'Not Paid');
    }
  };

  const getPaymentMethodDescription = (method) => {
    switch (method) {
      case 'demo':
        return 'Instant local test payment';
      case 'paytm':
        return 'Scan QR and confirm after paying';
      case 'stripe':
        return 'Secure online card payment';
      case 'cash':
        return 'Cash pickup scheduled by our team';
      case 'bank_transfer':
        return 'Manual bank transfer';
      default:
        return 'Payment method not recorded';
    }
  };

  const downloadReceipt = () => {
    // Generate and download receipt
    const receiptData = {
      donationId,
      amount: paymentStatus?.paymentAmount || amount,
      status: paymentStatus?.paymentStatus,
      method: paymentStatus?.paymentMethod,
      date: paymentStatus?.paymentDate,
      transactionId: paymentStatus?.paymentId
    };

    const receiptContent = `
DONATION RECEIPT
================

Donation ID: ${receiptData.donationId}
Amount: ₹${receiptData.amount}
Status: ${receiptData.status?.toUpperCase()}
Payment Method: ${receiptData.method?.toUpperCase()}
Transaction ID: ${receiptData.transactionId || 'N/A'}
Date: ${receiptData.date ? new Date(receiptData.date).toLocaleString() : 'N/A'}

Generated on: ${new Date().toLocaleString()}
NGO: Pritam Kumar Pandey
    `;

    const blob = new Blob([receiptContent], { type: 'text/plain' });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `receipt_${donationId}_${Date.now()}.txt`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    window.URL.revokeObjectURL(url);
  };

  if (!paymentStatus) {
    return (
      <div className="bg-white rounded-xl border border-gray-200 p-6">
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-lg font-semibold text-gray-900">Payment Status</h3>
          <div className="animate-pulse">
            <FiRefreshCw className="w-5 h-5 text-gray-400" />
          </div>
        </div>
        <div className="text-center py-8">
          <div className="w-12 h-12 bg-gray-100 rounded-full flex items-center justify-center mx-auto mb-3">
            <FiCreditCard className="text-gray-400" />
          </div>
          <p className="text-gray-600">Loading payment status...</p>
        </div>
      </div>
    );
  }

  const isCashScheduled = paymentStatus.paymentMethod === 'cash' && paymentStatus.paymentStatus === 'processing';
  const isPaytmAwaiting = paymentStatus.paymentMethod === 'paytm' && paymentStatus.paymentStatus === 'processing';
  const isDemoPayment = paymentStatus.paymentMethod === 'demo';

  return (
    <div className="bg-white rounded-xl border border-gray-200 overflow-hidden">
      {/* Header */}
      <div className="bg-gradient-to-r from-blue-50 to-indigo-50 p-6 border-b border-gray-100">
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-lg font-semibold text-gray-900">Payment Status</h3>
          <button
            onClick={() => setShowDetails(!showDetails)}
            className="p-2 hover:bg-white rounded-lg transition-colors"
          >
            <FiEye className="w-4 h-4 text-gray-600" />
          </button>
        </div>

        <div className="flex items-center gap-4">
          <div className="flex items-center gap-2">
            <span className="text-2xl">{getPaymentMethodIcon(paymentStatus.paymentMethod)}</span>
            <div>
              <p className="text-sm text-gray-600">Payment Method</p>
              <p className="font-medium">{getPaymentMethodLabel(paymentStatus.paymentMethod)}</p>
              <p className="text-xs text-gray-500">{getPaymentMethodDescription(paymentStatus.paymentMethod)}</p>
            </div>
          </div>

          <div className="flex-1 text-right">
            <p className="text-sm text-gray-600">Amount</p>
            <p className="text-2xl font-bold text-gray-900">₹{paymentStatus.paymentAmount || amount}</p>
          </div>
        </div>
      </div>

      {/* Status Badge */}
      <div className="p-6">
        <div className={`inline-flex items-center gap-2 px-4 py-2 rounded-full border ${isCashScheduled ? 'text-green-600 bg-green-50 border-green-200' : isPaytmAwaiting ? 'text-blue-600 bg-blue-50 border-blue-200' : isDemoPayment && paymentStatus.paymentStatus === 'completed' ? 'text-purple-600 bg-purple-50 border-purple-200' : getStatusColor(paymentStatus.paymentStatus)}`}>
          {isCashScheduled ? <FiCheckCircle className="w-4 h-4" /> : isPaytmAwaiting ? <FiClock className="w-4 h-4" /> : isDemoPayment && paymentStatus.paymentStatus === 'completed' ? <FiCheckCircle className="w-4 h-4" /> : getStatusIcon(paymentStatus.paymentStatus)}
          <span className="font-medium capitalize">
            {isCashScheduled ? 'Cash Scheduled' : isPaytmAwaiting ? 'Awaiting UPI Confirmation' : isDemoPayment && paymentStatus.paymentStatus === 'completed' ? 'Demo Completed' : (paymentStatus.paymentStatus || 'Pending')}
          </span>
        </div>

        {/* Status Messages */}
        <div className="mt-4 space-y-2">
          {paymentStatus.paymentStatus === 'completed' && (
            <div className="bg-green-50 border border-green-200 rounded-lg p-4">
              <div className="flex items-start gap-3">
                <FiCheckCircle className="text-green-600 mt-0.5" />
                <div>
                  <p className="font-medium text-green-900">
                    {isDemoPayment ? 'Demo Payment Recorded' : 'Payment Successful'}
                  </p>
                  <p className="text-sm text-green-700">
                    {isDemoPayment
                      ? 'This donation was marked complete using the demo flow. The receipt is available below.'
                      : 'Your payment has been processed successfully. Thank you for your donation!'}
                  </p>
                </div>
              </div>
            </div>
          )}

          {!isCashScheduled && !isPaytmAwaiting && paymentStatus.paymentStatus === 'pending' && (
            <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-4">
              <div className="flex items-start gap-3">
                <FiClock className="text-yellow-600 mt-0.5" />
                <div>
                  <p className="font-medium text-yellow-900">Payment Pending</p>
                  <p className="text-sm text-yellow-700">
                    Your payment is being processed. This usually takes a few minutes.
                  </p>
                </div>
              </div>
            </div>
          )}

          {isCashScheduled && (
            <div className="bg-green-50 border border-green-200 rounded-lg p-4">
              <div className="flex items-start gap-3">
                <FiCheckCircle className="text-green-600 mt-0.5" />
                <div>
                  <p className="font-medium text-green-900">Cash Pickup Scheduled</p>
                  <p className="text-sm text-green-700">
                    Thank you! Your cash donation pickup has been scheduled. Our representative will contact you within 24–48 hours.
                  </p>
                  <p className="text-xs text-green-700 mt-2">Keep the exact amount ready. You’ll receive a confirmation call before arrival.</p>
                </div>
              </div>
            </div>
          )}

          {isPaytmAwaiting && (
            <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
              <div className="flex items-start gap-3">
                <FiClock className="text-blue-600 mt-0.5" />
                <div>
                  <p className="font-medium text-blue-900">UPI Payment Initialized</p>
                  <p className="text-sm text-blue-700">
                    Scan the QR in the payment popup and then click "I've Paid" to confirm.
                  </p>
                </div>
              </div>
            </div>
          )}

          {isDemoPayment && paymentStatus.paymentStatus !== 'completed' && (
            <div className="bg-purple-50 border border-purple-200 rounded-lg p-4">
              <div className="flex items-start gap-3">
                <FiAlertCircle className="text-purple-600 mt-0.5" />
                <div>
                  <p className="font-medium text-purple-900">Demo Payment</p>
                  <p className="text-sm text-purple-700">
                    This is a test-only payment flow. Complete it to simulate a successful donation.
                  </p>
                </div>
              </div>
            </div>
          )}

          {paymentStatus.paymentStatus === 'failed' && (
            <div className="bg-red-50 border border-red-200 rounded-lg p-4">
              <div className="flex items-start gap-3">
                <FiXCircle className="text-red-600 mt-0.5" />
                <div>
                  <p className="font-medium text-red-900">Payment Failed</p>
                  <p className="text-sm text-red-700">
                    Your payment could not be processed. Please try again or use a different payment method.
                  </p>
                  <button
                    onClick={onPayNow}
                    className="mt-3 px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 font-medium text-sm"
                  >
                    Try Again
                  </button>
                </div>
              </div>
            </div>
          )}

          {paymentStatus.paymentStatus === 'refunded' && (
            <div className="bg-purple-50 border border-purple-200 rounded-lg p-4">
              <div className="flex items-start gap-3">
                <span className="text-purple-600 mt-0.5 font-semibold">₹</span>
                <div>
                  <p className="font-medium text-purple-900">Payment Refunded</p>
                  <p className="text-sm text-purple-700">
                    Your payment has been refunded. The amount should reflect in your account within 3-5 business days.
                  </p>
                  {paymentStatus.refundAmount && (
                    <p className="text-sm font-medium mt-2">
                      Refund Amount: ₹{paymentStatus.refundAmount}
                    </p>
                  )}
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Action Buttons */}
        <div className="flex gap-3 mt-6">
          {paymentStatus.paymentStatus === 'completed' && (
            <button
              onClick={downloadReceipt}
              className="flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 font-medium"
            >
              <FiDownload />
              Download Receipt
            </button>
          )}

          {(!paymentStatus.paymentStatus || paymentStatus.paymentStatus === 'failed' || paymentStatus.paymentStatus === 'pending' || paymentStatus.paymentStatus === 'processing') && !isCashScheduled ? (
            <button
              onClick={onPayNow}
              className="flex items-center gap-2 px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 font-medium"
            >
              <span className="font-semibold">₹</span>
              {isPaytmAwaiting ? 'Continue Payment' : 'Pay Now'}
            </button>
          ) : null}

          <button
            onClick={fetchPaymentStatus}
            className="flex items-center gap-2 px-4 py-2 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 font-medium"
          >
            <FiRefreshCw />
            Refresh
          </button>
        </div>
      </div>

      {/* Detailed Information */}
      {showDetails && (
        <motion.div
          initial={{ height: 0, opacity: 0 }}
          animate={{ height: 'auto', opacity: 1 }}
          exit={{ height: 0, opacity: 0 }}
          className="border-t border-gray-200 bg-gray-50"
        >
          <div className="p-6 space-y-4">
            <h4 className="font-medium text-gray-900 mb-3">Payment Details</h4>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <p className="text-sm text-gray-600">Transaction ID</p>
                <p className="font-mono text-sm">{paymentStatus.paymentId || 'N/A'}</p>
              </div>
              <div>
                <p className="text-sm text-gray-600">Payment Date</p>
                <p className="text-sm">
                  {paymentStatus.paymentDate
                    ? new Date(paymentStatus.paymentDate).toLocaleString()
                    : 'N/A'
                  }
                </p>
              </div>
              <div>
                <p className="text-sm text-gray-600">Currency</p>
                <p className="text-sm">{paymentStatus.paymentCurrency || 'INR'}</p>
              </div>
              <div>
                <p className="text-sm text-gray-600">Status</p>
                <p className="text-sm capitalize">{paymentStatus.paymentStatus || 'Pending'}</p>
              </div>
            </div>

            {paymentStatus.refundId && (
              <div className="mt-4 p-4 bg-purple-50 rounded-lg">
                <h5 className="font-medium text-purple-900 mb-2">Refund Information</h5>
                <div className="grid grid-cols-2 gap-4 text-sm">
                  <div>
                    <p className="text-purple-700">Refund ID</p>
                    <p className="font-mono">{paymentStatus.refundId}</p>
                  </div>
                  <div>
                    <p className="text-purple-700">Refund Date</p>
                    <p>{new Date(paymentStatus.refundDate).toLocaleString()}</p>
                  </div>
                </div>
              </div>
            )}
          </div>
        </motion.div>
      )}
    </div>
  );
};

export default PaymentStatus;
