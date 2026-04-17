import React, { useState, useRef, useMemo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  FileText,
  Download,
  Mail,
  X,
  Calendar,
  User,
  DollarSign,
  Package,
  MapPin,
  Phone,
  CreditCard,
  CheckCircle
} from 'lucide-react';
import { API_BASE_URL } from '../../utils/apiBase';
import { calculateDonationAmount } from '../../utils/pricingConfig';

const Invoice = ({
  isOpen,
  onClose,
  donation,
  donorInfo,
  paymentInfo,
  onSendEmail,
  onDownload,
  showDownload = true
}) => {
  const invoiceRef = useRef(null);
  const [isSending, setIsSending] = useState(false);
  const [emailSent, setEmailSent] = useState(false);

  const invoiceNumber = `INV-${donation._id.slice(-8).toUpperCase()}`;
  const invoiceDate = new Date().toLocaleDateString();
  const dueDate = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toLocaleDateString();

  // Calculate total amount based on fixed pricing
  const totalAmount = useMemo(() => {
    return calculateDonationAmount(donation.type, donation.quantity, paymentInfo?.amount || donation.paymentAmount);
  }, [donation.type, donation.quantity, paymentInfo?.amount, donation.paymentAmount]);

  const handleSendEmail = async () => {
    setIsSending(true);
    try {
      await onSendEmail(donation._id);
      setEmailSent(true);
      setTimeout(() => setEmailSent(false), 3000);
    } catch (error) {
      console.error('Failed to send invoice:', error);
    } finally {
      setIsSending(false);
    }
  };

  const handleDownload = () => {
    if (invoiceRef.current) {
      onDownload(invoiceRef.current, `invoice-${donation._id.slice(-8)}.pdf`, {
        donation,
        donorInfo,
        paymentInfo,
        invoiceNumber,
        invoiceDate,
        dueDate,
        totalAmount,
      });
    }
  };

  if (!isOpen) return null;

  return (
    <AnimatePresence>
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        className="fixed inset-0 z-50 flex items-center justify-center p-4"
      >
        {/* Backdrop */}
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="absolute inset-0 bg-black bg-opacity-50"
          onClick={onClose}
        />

        {/* Modal */}
        <motion.div
          initial={{ opacity: 0, scale: 0.95, y: 20 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.95, y: 20 }}
          transition={{ duration: 0.2 }}
          className="relative bg-white rounded-2xl shadow-2xl max-w-4xl w-full max-h-[90vh] overflow-hidden"
        >
          {/* Header */}
          <div className="flex items-center justify-between p-6 border-b border-gray-100">
            <div className="flex items-center gap-3">
              <div className="bg-gradient-to-r from-blue-600 to-indigo-600 p-2 rounded-xl">
                <FileText className="w-5 h-5 text-white" />
              </div>
              <div>
                <h2 className="text-2xl font-bold text-gray-900">Invoice</h2>
                <p className="text-gray-600 text-sm">Invoice #{invoiceNumber}</p>
              </div>
            </div>
            <button
              onClick={onClose}
              className="p-2 hover:bg-gray-100 rounded-xl transition-colors"
            >
              <X className="text-gray-500 w-5 h-5" />
            </button>
          </div>

          {/* Invoice Content */}
          <div className="p-6 overflow-y-auto max-h-[calc(90vh-200px)]">
            <div ref={invoiceRef} className="bg-white p-8">
              {/* Invoice Header */}
              <div className="flex justify-between items-start mb-8">
                <div>
                  <h1 className="text-3xl font-bold text-gray-900 mb-2">INVOICE</h1>
                  <div className="space-y-1 text-sm text-gray-600">
                    <p>Invoice Number: <span className="font-medium text-gray-900">{invoiceNumber}</span></p>
                    <p>Invoice Date: <span className="font-medium text-gray-900">{invoiceDate}</span></p>
                    <p>Due Date: <span className="font-medium text-gray-900">{dueDate}</span></p>
                  </div>
                </div>
                <div className="text-right">
                  <div className="bg-gradient-to-r from-emerald-600 to-green-600 text-white p-4 rounded-xl">
                    <p className="text-sm font-medium mb-1">TOTAL AMOUNT</p>
                    <p className="text-3xl font-bold">₹{totalAmount}</p>
                  </div>
                </div>
              </div>

              {/* NGO Information */}
              <div className="mb-8">
                <h3 className="text-lg font-semibold text-gray-900 mb-4">From:</h3>
                <div className="bg-gray-50 p-4 rounded-xl">
                  <p className="font-semibold text-gray-900">NGO Organization</p>
                  <p className="text-sm text-gray-600 mt-1">123 NGO Street, Charity City</p>
                  <p className="text-sm text-gray-600">contact@ngo.org | +91 98765 43210</p>
                  <p className="text-sm text-gray-600">NGO Reg: NGO-123456</p>
                </div>
              </div>

              {/* Donor Information */}
              <div className="mb-8">
                <h3 className="text-lg font-semibold text-gray-900 mb-4">Bill To:</h3>
                <div className="bg-blue-50 p-4 rounded-xl">
                  <p className="font-semibold text-gray-900">{donorInfo?.name || 'Anonymous Donor'}</p>
                  <p className="text-sm text-gray-600 mt-1">{donorInfo?.email || 'N/A'}</p>
                  <p className="text-sm text-gray-600">{donorInfo?.phone || 'N/A'}</p>
                  <p className="text-sm text-gray-600">{donorInfo?.address || 'N/A'}</p>
                </div>
              </div>

              {/* Donation Details */}
              <div className="mb-8">
                <h3 className="text-lg font-semibold text-gray-900 mb-4">Donation Details:</h3>
                <div className="border border-gray-200 rounded-xl overflow-hidden">
                  <table className="w-full">
                    <thead className="bg-gray-50">
                      <tr>
                        <th className="px-4 py-3 text-left text-sm font-semibold text-gray-900">Description</th>
                        <th className="px-4 py-3 text-center text-sm font-semibold text-gray-900">Type</th>
                        <th className="px-4 py-3 text-center text-sm font-semibold text-gray-900">Quantity</th>
                        <th className="px-4 py-3 text-right text-sm font-semibold text-gray-900">Amount</th>
                      </tr>
                    </thead>
                    <tbody>
                      <tr className="border-t border-gray-200">
                        <td className="px-4 py-4">
                          <div>
                            <p className="font-medium text-gray-900">
                              {donation.type === 'money' ? 'Monetary Donation' : 'Item Donation'}
                            </p>
                            <p className="text-sm text-gray-500 mt-1">
                              {donation.type === 'money'
                                ? 'Cash donation for NGO causes'
                                : `Item: ${donation.itemType || 'General Items'}`
                              }
                            </p>
                            {donation.campaignId && (
                              <p className="text-xs text-amber-600 mt-1">
                                Campaign: {donation.campaignId.title}
                              </p>
                            )}
                          </div>
                        </td>
                        <td className="px-4 py-4 text-center">
                          <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${donation.type === 'money'
                            ? 'bg-green-100 text-green-800'
                            : 'bg-blue-100 text-blue-800'
                            }`}>
                            {donation.type === 'money' ? 'Money' : 'Items'}
                          </span>
                        </td>
                        <td className="px-4 py-4 text-center text-gray-900">
                          {donation.quantity}
                        </td>
                        <td className="px-4 py-4 text-right font-medium text-gray-900">
                          ₹{totalAmount}
                        </td>
                      </tr>
                    </tbody>
                  </table>
                </div>
              </div>

              {/* Payment Information */}
              {paymentInfo && (
                <div className="mb-8">
                  <h3 className="text-lg font-semibold text-gray-900 mb-4">Payment Information:</h3>
                  <div className="bg-green-50 p-4 rounded-xl">
                    <div className="grid grid-cols-2 gap-4 text-sm">
                      <div>
                        <p className="text-gray-600">Payment Method:</p>
                        <p className="font-medium text-gray-900 capitalize">{paymentInfo.method || donation.paymentMethod}</p>
                      </div>
                      <div>
                        <p className="text-gray-600">Payment Status:</p>
                        <p className="font-medium text-green-600 capitalize">{paymentInfo.status || donation.paymentStatus}</p>
                      </div>
                      <div>
                        <p className="text-gray-600">Transaction ID:</p>
                        <p className="font-medium text-gray-900 font-mono text-xs">
                          {paymentInfo.transactionId || donation.paymentId || 'N/A'}
                        </p>
                      </div>
                      <div>
                        <p className="text-gray-600">Payment Date:</p>
                        <p className="font-medium text-gray-900">
                          {paymentInfo.date ? new Date(paymentInfo.date).toLocaleDateString() :
                            donation.paymentDate ? new Date(donation.paymentDate).toLocaleDateString() :
                              invoiceDate}
                        </p>
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {/* Summary */}
              <div className="border-t border-gray-200 pt-4">
                <div className="flex justify-between items-center mb-2">
                  <span className="text-gray-600">Subtotal:</span>
                  <span className="font-medium text-gray-900">₹{totalAmount}</span>
                </div>
                <div className="flex justify-between items-center mb-2">
                  <span className="text-gray-600">Tax (0%):</span>
                  <span className="font-medium text-gray-900">₹0</span>
                </div>
                <div className="flex justify-between items-center pt-2 border-t border-gray-200">
                  <span className="text-lg font-semibold text-gray-900">Total:</span>
                  <span className="text-2xl font-bold text-gray-900">₹{totalAmount}</span>
                </div>
              </div>

              {/* Footer */}
              <div className="mt-8 pt-4 border-t border-gray-200 text-center text-sm text-gray-500">
                <p>Thank you for your generous donation!</p>
                <p className="mt-1">This invoice is automatically generated and serves as a receipt for your donation.</p>
              </div>
            </div>
          </div>

          {/* Action Buttons */}
          <div className="flex justify-between items-center p-6 border-t border-gray-100 bg-gray-50">
            <div className="flex items-center gap-3">
              {showDownload && (
                <button
                  onClick={handleDownload}
                  className="px-4 py-2 bg-blue-600 text-white rounded-xl hover:bg-blue-700 font-medium flex items-center gap-2 transition-colors"
                >
                  <Download className="w-4 h-4" />
                  Download PDF
                </button>
              )}
              <button
                onClick={handleSendEmail}
                disabled={isSending}
                className={`px-4 py-2 rounded-xl font-medium flex items-center gap-2 transition-colors ${emailSent
                  ? 'bg-green-100 text-green-700'
                  : 'bg-emerald-600 text-white hover:bg-emerald-700'
                  }`}
              >
                {isSending ? (
                  <>
                    <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                    Sending...
                  </>
                ) : emailSent ? (
                  <>
                    <CheckCircle className="w-4 h-4" />
                    Email Sent!
                  </>
                ) : (
                  <>
                    <Mail className="w-4 h-4" />
                    Send Email
                  </>
                )}
              </button>
            </div>
            <button
              onClick={onClose}
              className="px-4 py-2 bg-gray-200 text-gray-700 rounded-xl hover:bg-gray-300 font-medium transition-colors"
            >
              Close
            </button>
          </div>
        </motion.div>
      </motion.div>
    </AnimatePresence>
  );
};

export default Invoice;
