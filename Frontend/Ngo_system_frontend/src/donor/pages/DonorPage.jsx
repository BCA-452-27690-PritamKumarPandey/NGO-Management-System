import React, { useEffect, useRef, useState } from "react";
import axios from "axios";
import { API_BASE_URL } from '../../utils/apiBase';
import DonationForm from "./DonationForm";
import PaymentModal from "../components/PaymentModal";
import PaymentStatus from "../components/PaymentStatus";
import Invoice from "../components/Invoice";
import { motion, AnimatePresence } from "framer-motion";
import { AiFillHeart } from "react-icons/ai";
import {
  AiOutlineGift,
  AiOutlineCheckCircle,
  AiOutlineClockCircle,
  AiOutlineDelete,
  AiOutlinePlus,
  AiOutlineComment,
  AiOutlineEye,
  AiOutlineCalendar,
  AiOutlineFileText,
} from "react-icons/ai";


function DonorPage() {
  const [donations, setDonations] = useState([]);
  const [certificates, setCertificates] = useState([]);
  const [showForm, setShowForm] = useState(false);
  const [popupMessage, setPopupMessage] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [activeFilter, setActiveFilter] = useState("all");
  const [feedbackOpen, setFeedbackOpen] = useState({});
  const [feedbackRating, setFeedbackRating] = useState({});
  const [feedbackComment, setFeedbackComment] = useState({});
  const [feedbackMsg, setFeedbackMsg] = useState({});
  const [feedbackSubmitting, setFeedbackSubmitting] = useState({});
  const [token, setToken] = useState(null);
  const [retryCount, setRetryCount] = useState(0);
  const [isBackendDown, setIsBackendDown] = useState(false);
  const donationsSignatureRef = useRef("");
  const certificatesSignatureRef = useRef("");

  const dedupeDonationsById = (list = []) => {
    const map = new Map();
    list.forEach((d) => {
      if (d?._id && !map.has(d._id)) map.set(d._id, d);
    });
    return Array.from(map.values());
  };

  const getDonationsSignature = (list = []) =>
    list
      .map((d) => `${d?._id || ''}:${d?.status || ''}:${d?.updatedAt || ''}:${d?.paymentStatus || ''}`)
      .join('|');

  const getCertificatesSignature = (list = []) =>
    list
      .map((c) => `${c?._id || ''}:${c?.status || ''}:${c?.updatedAt || ''}`)
      .join('|');

  // Payment related states
  const [showPaymentModal, setShowPaymentModal] = useState(false);
  const [selectedDonation, setSelectedDonation] = useState(null);
  const [paymentAmount, setPaymentAmount] = useState(0);

  // Invoice related states
  const [showInvoice, setShowInvoice] = useState(false);
  const [selectedDonationForInvoice, setSelectedDonationForInvoice] = useState(null);

  // Check backend connection
  const checkBackendConnection = async () => {
    try {
      // Try donations health endpoint first
      const response = await axios.get(`${API_BASE_URL}/api/donations/health`, { timeout: 5000 });
      return response.status === 200;
    } catch (error) {
      // If donations health fails, try basic server check
      try {
        const response = await axios.get(`${API_BASE_URL}/api/donations`, { timeout: 5000 });
        return response.status === 200;
      } catch (err) {
        return false;
      }
    }
  };

  const getStoredToken = () => {
    try {
      const user = JSON.parse(localStorage.getItem("user") || "null");
      return user?.token || localStorage.getItem('token') || null;
    } catch {
      return localStorage.getItem('token') || null;
    }
  };

  // Get token from localStorage and set it in state
  useEffect(() => {
    setToken(getStoredToken());
  }, []);

  // Listen for storage changes (login/logout)
  useEffect(() => {
    const handleStorageChange = () => {
      setToken(getStoredToken());
    };

    window.addEventListener('storage', handleStorageChange);
    window.addEventListener('userChanged', handleStorageChange);

    return () => {
      window.removeEventListener('storage', handleStorageChange);
      window.removeEventListener('userChanged', handleStorageChange);
    };
  }, []);

  useEffect(() => {
    if (token) {
      fetchDonations();
      fetchCertificates();
    }
  }, [token]);

  const fetchDonations = async ({ silent = false } = {}) => {
    if (!token) {
      setIsLoading(false);
      return;
    }

    if (!silent) setIsLoading(true);
    setIsBackendDown(false);

    try {
      const res = await axios.get(`${API_BASE_URL}/api/donations/my`, {
        headers: { Authorization: `Bearer ${token}` },
        timeout: 10000 // 10 second timeout
      });

      const donationsData = Array.isArray(res.data) ? res.data : [];
      const deduped = dedupeDonationsById(donationsData);
      const nextSignature = getDonationsSignature(deduped);
      if (nextSignature !== donationsSignatureRef.current) {
        donationsSignatureRef.current = nextSignature;
        setDonations(deduped);
      }
      setRetryCount(0); // Reset retry count on success

      if (!silent && donationsData.length === 0) {
        showPopup("No donations found. Create your first donation!");
      }
    } catch (err) {
      console.error('Failed to fetch donations:', err);
      setIsBackendDown(true);
      setRetryCount(prev => prev + 1);

      if (silent) {
        return;
      }

      if (err.response?.status === 403) {
        showPopup("You don't have permission to view donations.");
      } else if (err.response?.status === 404) {
        showPopup("No donations found.");
      } else {
        showPopup(
          "Error fetching donations: " +
          (err.response?.data?.message || err.message)
        );
      }
    } finally {
      if (!silent) setIsLoading(false);
    }
  };

  const fetchCertificates = async ({ silent = false } = {}) => {
    if (!token) {
      console.log('No token found, skipping certificate fetch');
      return;
    }

    try {
      console.log('Fetching donor certificates...');
      const res = await axios.get(`${API_BASE_URL}/api/certificates/mine`, {
        headers: { Authorization: `Bearer ${token}` },
      });

      const certificatesData = Array.isArray(res.data) ? res.data : [];
      const nextSignature = getCertificatesSignature(certificatesData);
      if (nextSignature !== certificatesSignatureRef.current) {
        certificatesSignatureRef.current = nextSignature;
        setCertificates(certificatesData);
      }
      console.log('Donor certificates fetched successfully:', certificatesData.length, 'certificates');
      console.log('Certificate data:', certificatesData);
    } catch (err) {
      if (silent) return;
      console.error('Failed to fetch certificates:', err.response?.data?.message || err.message);
      console.error('Full error:', err);
    }
  };

  const deleteDonation = async (id) => {
    if (!token) {
      showPopup("Please login to delete donations");
      return;
    }

    try {
      await axios.delete(`${API_BASE_URL}/api/donations/${id}`, {
        headers: { Authorization: `Bearer ${token}` },
      });

      setDonations((prev) => prev.filter((d) => d._id !== id));
      showPopup("Donation deleted successfully!");
    } catch (err) {
      console.error('Error deleting donation:', err);

      // Handle different error types
      if (err.code === 'ERR_NETWORK') {
        showPopup("Unable to connect to server. Please check your internet connection and try again.");
      } else if (err.response?.status === 401) {
        showPopup("Session expired. Please login again.");
        localStorage.removeItem('user');
        window.location.href = '/login';
      } else if (err.response?.status === 403) {
        showPopup("You don't have permission to delete this donation.");
      } else if (err.response?.status === 404) {
        showPopup("Donation not found.");
      } else {
        showPopup(
          "Error deleting donation: " +
          (err.response?.data?.message || err.message)
        );
      }
    }
  };

  const showPopup = (message) => {
    setPopupMessage(message);
    setTimeout(() => setPopupMessage(""), 3000);
  };

  const handleDonationSubmit = (newDonation) => {
    setDonations((prev) => dedupeDonationsById([newDonation, ...prev]));
    setShowForm(false);
    showPopup("Donation submitted successfully!");

    // Also trigger a refresh to ensure data consistency
    setTimeout(() => {
      fetchDonations();
    }, 1000);
  };

  // Manual retry function
  const handleRetry = () => {
    setRetryCount(0);
    fetchDonations();
  };

  // Manual refresh function
  const handleRefresh = () => {
    window.location.reload();
  };

  // Payment handler functions
  const handlePayNow = (donation) => {
    console.log('handlePayNow called with donation:', donation);

    const amount = Number(donation?.quantity) || 0;
    if (amount <= 0) {
      showPopup("Invalid donation amount for payment.");
      return;
    }

    setSelectedDonation(donation);
    setPaymentAmount(amount); // Use quantity as amount for money donations
    setShowPaymentModal(true);

    console.log('Payment modal should open with:', {
      donationId: donation._id,
      amount: amount,
      donationType: donation.type
    });
  };

  const handlePaymentSuccess = (paymentData) => {
    showPopup("Payment successful! Your donation is now being processed.");
    fetchDonations(); // Refresh donations to update status
    setShowPaymentModal(false);
    setSelectedDonation(null);
  };

  const handlePaymentFailed = (errorMessage) => {
    showPopup(`Payment failed: ${errorMessage}`);
  };

  // Invoice handler functions
  const handleGenerateInvoice = (donation) => {
    setSelectedDonationForInvoice(donation);
    setShowInvoice(true);
  };

  const handleSendInvoiceEmail = async (donationId) => {
    try {
      const res = await axios.post(`${API_BASE_URL}/api/invoices/send`, {
        donationId
      }, {
        headers: { Authorization: `Bearer ${token}` }
      });

      if (res.data.success) {
        showPopup("Invoice sent successfully to your email!");
      } else {
        showPopup(res.data.message || 'Failed to send invoice');
      }
    } catch (err) {
      console.error('Invoice email error:', err);
      showPopup('Failed to send invoice');
    }
  };

  const handleDownloadInvoice = async (element, filename, invoiceData = null) => {
    try {
      // Import html2canvas and jsPDF dynamically
      const html2canvas = (await import('html2canvas')).default;
      const jsPDF = (await import('jspdf')).default;

      const canvas = await html2canvas(element, {
        scale: 2,
        useCORS: true,
        backgroundColor: '#ffffff'
      });

      const imgData = canvas.toDataURL('image/png');
      const pdf = new jsPDF('p', 'mm', 'a4');

      const imgWidth = 210;
      const pageHeight = 297;
      const imgHeight = (canvas.height * imgWidth) / canvas.width;
      let heightLeft = imgHeight;
      let position = 0;

      pdf.addImage(imgData, 'PNG', 0, position, imgWidth, imgHeight);
      heightLeft -= pageHeight;

      while (heightLeft >= 0) {
        position = heightLeft - imgHeight;
        pdf.addPage();
        pdf.addImage(imgData, 'PNG', 0, position, imgWidth, imgHeight);
        heightLeft -= pageHeight;
      }

      pdf.save(filename);
      showPopup("Invoice downloaded successfully!");
    } catch (err) {
      try {
        const jsPDF = (await import('jspdf')).default;
        const pdf = new jsPDF('p', 'mm', 'a4');

        const donation = invoiceData?.donation || {};
        const donor = invoiceData?.donorInfo || {};
        const payment = invoiceData?.paymentInfo || {};
        const invoiceNumber = invoiceData?.invoiceNumber || `INV-${(donation?._id || 'NA').toString().slice(-8).toUpperCase()}`;
        const invoiceDate = invoiceData?.invoiceDate || new Date().toLocaleDateString();
        const dueDate = invoiceData?.dueDate || new Date(Date.now() + (30 * 24 * 60 * 60 * 1000)).toLocaleDateString();
        const totalAmount = invoiceData?.totalAmount ?? donation?.paymentAmount ?? donation?.quantity ?? 0;

        let y = 15;
        const lineGap = 7;

        pdf.setFontSize(18);
        pdf.text('INVOICE', 14, y);
        y += 10;

        pdf.setFontSize(11);
        pdf.text(`Invoice No: ${invoiceNumber}`, 14, y); y += lineGap;
        pdf.text(`Invoice Date: ${invoiceDate}`, 14, y); y += lineGap;
        pdf.text(`Due Date: ${dueDate}`, 14, y); y += 10;

        pdf.setFontSize(12);
        pdf.text('Bill To', 14, y); y += lineGap;
        pdf.setFontSize(11);
        pdf.text(`Name: ${donor?.name || 'Donor'}`, 14, y); y += lineGap;
        pdf.text(`Email: ${donor?.email || 'N/A'}`, 14, y); y += lineGap;
        pdf.text(`Phone: ${donor?.phone || 'N/A'}`, 14, y); y += 10;

        pdf.setFontSize(12);
        pdf.text('Donation Details', 14, y); y += lineGap;
        pdf.setFontSize(11);
        pdf.text(`Type: ${donation?.type || 'N/A'}`, 14, y); y += lineGap;
        pdf.text(`Quantity: ${donation?.quantity ?? 'N/A'}`, 14, y); y += lineGap;
        pdf.text(`Amount: INR ${totalAmount}`, 14, y); y += 10;

        pdf.setFontSize(12);
        pdf.text('Payment Details', 14, y); y += lineGap;
        pdf.setFontSize(11);
        pdf.text(`Status: ${(payment?.status || donation?.paymentStatus || 'pending').toString()}`, 14, y); y += lineGap;
        pdf.text(`Method: ${(payment?.method || donation?.paymentMethod || 'N/A').toString()}`, 14, y); y += lineGap;
        pdf.text(`Transaction ID: ${(payment?.transactionId || donation?.paymentId || 'N/A').toString()}`, 14, y);

        pdf.save(filename);
        showPopup('Invoice downloaded successfully!');
      } catch (fallbackError) {
        console.error('Invoice download error:', err);
        console.error('Invoice fallback download error:', fallbackError);
        showPopup('Failed to download invoice');
      }
    }
  };

  const getStatusBadge = (status) => {
    const baseClasses = "px-3 py-1.5 rounded-full flex items-center gap-2 text-sm font-medium";

    switch (status) {
      case "assigned":
        return (
          <span className={`${baseClasses} bg-orange-50 text-orange-700 border border-orange-200`}>
            <AiOutlineClockCircle className="text-orange-600" /> Assigned
          </span>
        );
      case "completed":
        return (
          <span className={`${baseClasses} bg-emerald-50 text-emerald-700 border border-emerald-200`}>
            <AiOutlineCheckCircle className="text-emerald-600" /> Completed
          </span>
        );
      case "pending":
        return (
          <span className={`${baseClasses} bg-amber-50 text-amber-700 border border-amber-200`}>
            <AiOutlineGift className="text-amber-600" /> Pending
          </span>
        );
      default:
        return <span className={`${baseClasses} bg-gray-50 text-gray-700`}>{status}</span>;
    }
  };

  const getStatusColor = (status) => {
    switch (status) {
      case "assigned": return "from-orange-500 to-orange-600";
      case "completed": return "from-emerald-500 to-emerald-600";
      case "pending": return "from-amber-500 to-amber-600";
      default: return "from-gray-500 to-gray-600";
    }
  };

  const canShowPayButton = (donation) => {
    const donationType = (donation?.type || '').toLowerCase();
    const paymentStatus = (donation?.paymentStatus || '').toLowerCase();
    const canShow = donationType === 'money' && paymentStatus !== 'completed' && paymentStatus !== 'refunded';

    console.log('Payment button check for donation:', {
      donationId: donation._id,
      type: donationType,
      paymentStatus: paymentStatus,
      canShow: canShow
    });

    return canShow;
  };

  const filteredDonations = donations.filter(donation => {
    if (activeFilter === "all") return true;
    if (activeFilter === "certificates") return false; // Don't show donations when certificates tab is selected
    return donation.status === activeFilter;
  });

  const stats = {
    total: donations.length,
    pending: donations.filter(d => d.status === "pending").length,
    assigned: donations.filter(d => d.status === "assigned").length,
    completed: donations.filter(d => d.status === "completed").length,
  };

  const [showAllFeedback, setShowAllFeedback] = useState(false);

  const getStoredUser = () => {
    try {
      return JSON.parse(localStorage.getItem('user') || 'null');
    } catch {
      return null;
    }
  };

  // when toggling showAllFeedback, open/close feedback forms for eligible donations
  useEffect(() => {
    if (!donations || donations.length === 0) return;
    if (showAllFeedback) {
      const newMap = {};
      donations.forEach(d => {
        if (d.assignedTo && (d.status === 'completed' || d.status === 'approvedByAdmin')) newMap[d._id] = true;
      });
      setFeedbackOpen(prev => ({ ...prev, ...newMap }));
    } else {
      // close all
      setFeedbackOpen({});
    }
  }, [showAllFeedback, donations]);

  // Keep donor dashboard fresh when admin/volunteer updates happen elsewhere.
  useEffect(() => {
    if (!token) return;

    const refreshDonorData = () => {
      fetchDonations({ silent: true });
      fetchCertificates({ silent: true });
    };

    const intervalId = window.setInterval(refreshDonorData, 15000);
    const onFocus = () => refreshDonorData();
    const onVisibilityChange = () => {
      if (document.visibilityState === 'visible') refreshDonorData();
    };

    window.addEventListener('focus', onFocus);
    document.addEventListener('visibilitychange', onVisibilityChange);

    return () => {
      window.clearInterval(intervalId);
      window.removeEventListener('focus', onFocus);
      document.removeEventListener('visibilitychange', onVisibilityChange);
    };
  }, [token]);

  return (
    <div className="min-h-screen bg-gradient-to-br from-emerald-50 via-white to-orange-50/30 text-gray-900 py-8 w-full relative overflow-hidden">
      {/* Background decorative elements */}
      <div className="absolute top-0 left-0 w-full h-full overflow-hidden pointer-events-none">
        <div className="absolute top-10 left-10 w-72 h-72 bg-emerald-200/20 rounded-full blur-3xl"></div>
        <div className="absolute bottom-10 right-10 w-96 h-96 bg-orange-200/20 rounded-full blur-3xl"></div>
        <div className="absolute top-1/2 left-1/3 w-64 h-64 bg-amber-100/30 rounded-full blur-3xl"></div>
      </div>

      {/* Enhanced Popup Notification */}
      <AnimatePresence>
        {popupMessage && (
          <motion.div
            initial={{ opacity: 0, y: -20, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -20, scale: 0.95 }}
            className="fixed top-6 right-6 bg-white text-gray-800 px-6 py-4 rounded-2xl shadow-xl border-l-4 border-emerald-500 z-50 max-w-sm backdrop-blur-sm"
          >
            <div className="flex items-center gap-3">
              <div className={`w-8 h-8 rounded-full flex items-center justify-center ${popupMessage.includes("successfully")
                ? "bg-emerald-100 text-emerald-600"
                : "bg-red-100 text-red-600"
                }`}>
                {popupMessage.includes("successfully") ? "✓" : "!"}
              </div>
              <span className="text-sm font-medium">
                {popupMessage}
              </span>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      <div className="w-full px-4 sm:px-6 lg:px-8 relative z-10">
        {/* Enhanced Header Section */}
        <motion.div
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          className="text-center mb-12"
        >
          <div className="relative w-full">
            {/* Main heading with enhanced gradient */}
            <motion.h1
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ delay: 0.1 }}
              className="text-4xl md:text-5xl lg:text-6xl font-bold text-slate-900 mb-6"
            >
              Your
              <span className="relative inline-block mx-3">
                <span className="relative z-10 bg-gradient-to-r from-emerald-600 to-orange-500 bg-clip-text text-transparent">
                  Contributions
                </span>
                <div className="absolute bottom-2 left-0 w-full h-3 bg-emerald-100/80 -z-0 rounded-lg blur-sm"></div>
              </span>
            </motion.h1>

            {/* Enhanced subtitle */}
            <motion.p
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ delay: 0.3 }}
              className="text-lg md:text-xl text-slate-600 w-full mx-auto leading-relaxed mb-8"
            >
              Track and manage your generous contributions that make a real difference
            </motion.p>

            {/* Enhanced separator */}
            <motion.div
              initial={{ width: 0 }}
              animate={{ width: "120px" }}
              transition={{ delay: 0.5 }}
              className="w-32 h-1 bg-gradient-to-r from-emerald-400 to-orange-400 mx-auto rounded-full mb-8 shadow-sm"
            ></motion.div>

            {/* Backend Status Indicator */}
            {isBackendDown && (
              <motion.div
                initial={{ opacity: 0, scale: 0.95 }}
                animate={{ opacity: 1, scale: 1 }}
                className="mb-6 p-4 bg-red-50 border border-red-200 rounded-xl max-w-md mx-auto"
              >
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <div className="w-3 h-3 bg-red-500 rounded-full animate-pulse"></div>
                    <div>
                      <p className="text-red-800 font-medium">Backend Server Offline</p>
                      <p className="text-red-600 text-sm">Unable to connect to the server</p>
                    </div>
                  </div>
                  <div className="flex gap-2">
                    <button
                      onClick={handleRetry}
                      className="px-3 py-1 bg-red-600 text-white rounded-lg text-sm hover:bg-red-700 transition-colors"
                    >
                      Retry
                    </button>
                    <button
                      onClick={handleRefresh}
                      className="px-3 py-1 bg-gray-600 text-white rounded-lg text-sm hover:bg-gray-700 transition-colors"
                    >
                      Refresh
                    </button>
                  </div>
                </div>
              </motion.div>
            )}

            {/* Enhanced stats cards */}
            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.7 }}
              className="grid grid-cols-2 md:grid-cols-4 gap-6 w-full max-w-4xl mx-auto"
            >
              {[
                { label: "Total", value: stats.total, color: "from-emerald-600 to-emerald-700", bg: "bg-emerald-50/80" },
                { label: "Pending", value: stats.pending, color: "from-amber-500 to-amber-600", bg: "bg-amber-50/80" },
                { label: "Assigned", value: stats.assigned, color: "from-orange-500 to-orange-600", bg: "bg-orange-50/80" },
                { label: "Completed", value: stats.completed, color: "from-emerald-500 to-emerald-600", bg: "bg-emerald-50/80" },
              ].map((stat, index) => (
                <motion.div
                  key={stat.label}
                  whileHover={{ y: -5, scale: 1.02 }}
                  className={`${stat.bg} backdrop-blur-sm rounded-2xl p-6 shadow-lg border border-white/50`}
                >
                  <div className={`text-3xl font-bold bg-gradient-to-r ${stat.color} bg-clip-text text-transparent`}>
                    {stat.value}
                  </div>
                  <div className="text-sm text-slate-600 font-medium mt-2">{stat.label}</div>
                </motion.div>
              ))}
            </motion.div>
          </div>
        </motion.div>

        {/* Enhanced Action Section */}
        <div className="text-center mb-12">
          {showForm ? (
            <motion.div
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: "auto" }}
              exit={{ opacity: 0, height: 0 }}
              className="w-full max-w-4xl mx-auto"
            >
              <DonationForm onDonationSubmit={handleDonationSubmit} />
            </motion.div>
          ) : (
            <motion.button
              onClick={() => setShowForm(true)}
              whileHover={{ scale: 1.02, y: -2 }}
              whileTap={{ scale: 0.98 }}
              className="bg-gradient-to-r from-emerald-500 to-orange-500 text-white px-10 py-5 rounded-2xl shadow-xl hover:shadow-2xl transition-all duration-300 font-semibold text-lg flex items-center gap-3 mx-auto group relative overflow-hidden"
            >
              <div className="absolute inset-0 bg-gradient-to-r from-emerald-600 to-orange-600 opacity-0 group-hover:opacity-100 transition-opacity duration-300"></div>
              <AiOutlinePlus size={20} className="relative z-10 group-hover:rotate-90 transition-transform duration-300" />
              <span className="relative z-10">Create New Donation</span>
            </motion.button>
          )}
        </div>

        {/* Enhanced Filter Section */}
        {donations.length > 0 && (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="flex flex-wrap gap-4 justify-center mb-12"
          >
            {[
              { key: "all", label: "All Donations", count: stats.total },
              { key: "pending", label: "Pending", count: stats.pending },
              { key: "assigned", label: "Assigned", count: stats.assigned },
              { key: "completed", label: "Completed", count: stats.completed },
              { key: "certificates", label: "Certificates", count: certificates.length },
            ].map((filter) => (
              <motion.button
                key={filter.key}
                whileHover={{ y: -2 }}
                onClick={() => setActiveFilter(filter.key)}
                className={`px-7 py-3.5 rounded-xl font-medium transition-all duration-300 flex items-center gap-3 ${activeFilter === filter.key
                  ? "bg-gradient-to-r from-emerald-500 to-orange-500 text-white shadow-lg"
                  : "bg-white text-slate-700 hover:bg-white hover:shadow-lg border-2 border-emerald-100"
                  }`}
              >
                <span>{filter.label}</span>
                <span className={`px-3 py-1 rounded-full text-xs ${activeFilter === filter.key
                  ? "bg-white/30 text-white"
                  : "bg-emerald-50 text-emerald-700"
                  }`}>
                  {filter.count}
                </span>
              </motion.button>
            ))}
          </motion.div>
        )}

        {/* Enhanced Donation List */}
        <div className="mb-8">
          <div className="flex items-center justify-between mb-8">
            <motion.h2
              initial={{ opacity: 0, x: -20 }}
              animate={{ opacity: 1, x: 0 }}
              className="text-2xl font-bold text-slate-900 flex items-center gap-3"
            >
              <div className="p-3 bg-gradient-to-r from-emerald-500 to-orange-500 rounded-2xl shadow-lg">
                <AiOutlineGift className="text-white" size={24} />
              </div>
              Donation History
              {filteredDonations.length > 0 && (
                <span className="bg-emerald-50 text-emerald-700 px-3 py-1 rounded-full text-sm font-medium">
                  {filteredDonations.length} items
                </span>
              )}
              <button
                onClick={() => setShowAllFeedback(prev => !prev)}
                className={`ml-4 px-4 py-2.5 rounded-xl font-medium ${showAllFeedback
                  ? 'bg-gradient-to-r from-emerald-500 to-orange-500 text-white shadow-lg'
                  : 'bg-white text-slate-700 border-2 border-emerald-100 hover:shadow-lg'}`}
              >
                {showAllFeedback ? 'Hide Feedback' : 'Show Feedback'}
              </button>
            </motion.h2>
          </div>

          {isLoading ? (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
              {[...Array(6)].map((_, idx) => (
                <div key={idx} className="bg-white rounded-2xl p-6 shadow-lg border border-emerald-100 animate-pulse">
                  <div className="h-4 bg-emerald-100 rounded w-3/4 mb-4"></div>
                  <div className="h-24 bg-emerald-100 rounded-3xl mb-6"></div>
                  <div className="h-6 bg-emerald-100 rounded w-1/2 mb-3"></div>
                  <div className="h-4 bg-emerald-100 rounded w-full mb-2"></div>
                  <div className="h-4 bg-emerald-100 rounded w-3/4"></div>
                </div>
              ))}
            </div>
          ) : activeFilter === "certificates" ? (
            <div className="space-y-6">
              {certificates.length === 0 ? (
                <motion.div
                  initial={{ opacity: 0, scale: 0.95 }}
                  animate={{ opacity: 1, scale: 1 }}
                  className="text-center py-24 bg-gradient-to-br from-white to-purple-50/50 backdrop-blur-sm rounded-3xl shadow-lg border-2 border-purple-100"
                >
                  <div className="w-24 h-24 bg-gradient-to-r from-purple-100 to-indigo-100 rounded-3xl flex items-center justify-center mx-auto mb-6 shadow-lg">
                    <AiOutlineGift size={48} className="text-purple-600" />
                  </div>
                  <h3 className="text-2xl font-semibold text-slate-900 mb-3">No certificates yet</h3>
                  <p className="text-slate-600 mb-10 max-w-md mx-auto">
                    Certificates will appear here when they are generated for your completed donations.
                  </p>
                  <button
                    onClick={fetchCertificates}
                    className="bg-gradient-to-r from-purple-600 to-indigo-600 text-white px-8 py-3 rounded-xl font-semibold hover:shadow-xl transition-all duration-300 shadow-lg"
                  >
                    Refresh Certificates
                  </button>
                </motion.div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
                  {certificates.map((certificate, idx) => (
                    <motion.div
                      key={certificate._id}
                      initial={{ opacity: 0, y: 20 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ delay: idx * 0.1 }}
                      whileHover={{ y: -8, scale: 1.02 }}
                      className="group bg-gradient-to-br from-white to-purple-50/50 backdrop-blur-sm rounded-2xl shadow-lg hover:shadow-2xl transition-all duration-300 border-2 border-purple-100 overflow-hidden"
                    >
                      {/* Certificate Header */}
                      <div className="h-2 bg-gradient-to-r from-purple-500 to-indigo-500"></div>

                      <div className="p-7">
                        <div className="flex justify-between items-start mb-6">
                          <div className="flex-1">
                            <h3 className="font-bold text-slate-900 text-xl mb-3">
                              {certificate.role || 'Donation'} Certificate
                            </h3>
                            <div className="flex items-center gap-2 text-slate-600 text-sm">
                              <AiOutlineCalendar className="text-purple-500" />
                              <span>Issued {new Date(certificate.createdAt).toLocaleDateString()}</span>
                            </div>
                          </div>
                          <div className={`px-3 py-1 rounded-full text-xs font-medium ${certificate.status === 'issued'
                            ? 'bg-emerald-100 text-emerald-700'
                            : 'bg-amber-100 text-amber-700'
                            }`}>
                            {certificate.status || 'Pending'}
                          </div>
                        </div>

                        <div className="space-y-5 mb-7">
                          <div className="flex items-center gap-3 p-4 bg-purple-50 rounded-xl">
                            <div className="w-10 h-10 bg-gradient-to-br from-purple-100 to-indigo-100 rounded-xl flex items-center justify-center">
                              <AiOutlineGift className="w-5 h-5 text-purple-600" />
                            </div>
                            <div>
                              <p className="font-semibold text-slate-900">Certificate</p>
                              <p className="text-sm text-slate-600">
                                {certificate.role || 'Donation'} Recognition
                              </p>
                            </div>
                          </div>

                          {certificate.recipientName && (
                            <div className="flex items-center gap-3 p-4 bg-gray-50 rounded-xl">
                              <div className="w-10 h-10 bg-gradient-to-br from-gray-100 to-gray-200 rounded-xl flex items-center justify-center">
                                <AiOutlineEye className="w-5 h-5 text-gray-600" />
                              </div>
                              <div>
                                <p className="font-semibold text-slate-900">Recipient</p>
                                <p className="text-sm text-slate-600">{certificate.recipientName}</p>
                              </div>
                            </div>
                          )}
                        </div>

                        {/* Download Certificate Button */}
                        {certificate.filePath && (
                          <a
                            href={`${API_BASE_URL}${certificate.filePath}`}
                            target="_blank"
                            rel="noreferrer"
                            className="w-full py-3 bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-700 hover:to-indigo-700 text-white rounded-xl font-medium flex items-center justify-center gap-2 transition-all duration-300 shadow-md hover:shadow-lg"
                          >
                            <AiOutlineEye className="w-5 h-5" />
                            Download Certificate
                          </a>
                        )}
                      </div>
                    </motion.div>
                  ))}
                </div>
              )}
            </div>
          ) : filteredDonations.length === 0 ? (
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              className="text-center py-20 bg-white/80 backdrop-blur-sm rounded-3xl shadow-xl border-2 border-emerald-100"
            >
              <div className="w-24 h-24 bg-gradient-to-r from-emerald-100 to-orange-100 rounded-3xl flex items-center justify-center mx-auto mb-6 shadow-lg">
                <AiOutlineGift size={48} className="text-emerald-600" />
              </div>
              <h3 className="text-2xl font-semibold text-slate-900 mb-3">
                {activeFilter === "all" ? "No donations yet" : `No ${activeFilter} donations`}
              </h3>
              <p className="text-slate-600 mb-10 max-w-md mx-auto">
                {activeFilter === "all"
                  ? "Start making a difference by creating your first donation."
                  : `You don't have any ${activeFilter} donations at the moment.`
                }
              </p>
              {activeFilter === "all" && (
                <button
                  onClick={() => setShowForm(true)}
                  className="bg-gradient-to-r from-emerald-500 to-orange-500 text-white px-10 py-4 rounded-2xl hover:shadow-2xl transition-all duration-300 font-semibold shadow-lg"
                >
                  Create First Donation
                </button>
              )}
            </motion.div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
              {filteredDonations.map((donation, idx) => (
                <motion.div
                  key={donation._id}
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: idx * 0.1 }}
                  whileHover={{ y: -8, scale: 1.02 }}
                  className="group bg-gradient-to-br from-white to-emerald-50/50 backdrop-blur-sm rounded-2xl shadow-lg hover:shadow-2xl transition-all duration-300 border-2 border-emerald-100 overflow-hidden"
                >
                  {/* Status Header */}
                  <div className={`h-2 bg-gradient-to-r ${getStatusColor(donation.status)}`}></div>

                  <div className="p-7">
                    <div className="flex justify-between items-start mb-6">
                      <div className="flex-1">
                        <h3 className="font-bold text-slate-900 text-xl capitalize mb-3">
                          {donation.type === 'others' ? (donation.customType || 'Other') : donation.type}
                        </h3>
                        <div className="flex items-center gap-2 text-slate-600 text-sm">
                          <AiOutlineCalendar className="text-emerald-500" />
                          <span>Created {new Date(donation.createdAt).toLocaleDateString()}</span>
                        </div>
                      </div>
                      {getStatusBadge(donation.status)}
                    </div>

                    <div className="space-y-5 mb-7">
                      <div className="flex justify-between items-center py-4 px-5 bg-gradient-to-r from-emerald-50/80 to-orange-50/80 rounded-xl border border-emerald-100">
                        <span className="text-slate-700 font-medium">Quantity</span>
                        <span className="text-slate-900 font-bold text-xl">{donation.quantity}</span>
                      </div>
                      {donation.completionProof && (
                        <div className="py-4 px-5 bg-gradient-to-r from-emerald-50/80 to-orange-50/80 rounded-xl border border-emerald-100">
                          <span className="text-slate-700 font-medium block mb-3">Proof Photo</span>
                          <img
                            src={donation.completionProof}
                            alt="proof"
                            className="w-full h-48 object-contain rounded-xl border-2 border-emerald-200"
                          />
                        </div>
                      )}
                      {donation.description && (
                        <div className="py-4 px-5 bg-gradient-to-r from-emerald-50/80 to-orange-50/80 rounded-xl border border-emerald-100">
                          <span className="text-slate-700 font-medium block mb-3">Description</span>
                          <p className="text-slate-900 text-sm leading-relaxed">{donation.description}</p>
                        </div>
                      )}

                      {/* Payment Status Component */}
                      {(donation.type === 'money' || donation.paymentStatus) && (
                        <div className="mt-6">
                          <PaymentStatus
                            donationId={donation._id}
                            amount={donation.quantity}
                            onPayNow={() => handlePayNow(donation)}
                          />
                        </div>
                      )}

                      {/* Feedback UI */}
                      {donation.assignedTo && (donation.status === 'completed' || donation.status === 'approvedByAdmin') && (
                        <div className="py-4 px-5 bg-gradient-to-r from-emerald-50/80 to-orange-50/80 rounded-xl border border-emerald-100">
                          {!feedbackOpen[donation._id] ? (
                            <div className="flex items-center justify-between">
                              <div className="text-sm text-slate-700">Rate the volunteer who handled this donation</div>
                              <button
                                onClick={() => setFeedbackOpen(prev => ({ ...prev, [donation._id]: true }))}
                                className="inline-flex items-center gap-2 bg-gradient-to-r from-emerald-500 to-orange-500 text-white px-4 py-2.5 rounded-2xl text-sm font-medium shadow-lg hover:shadow-xl"
                              >
                                <AiOutlineComment />
                                Leave Feedback
                              </button>
                            </div>
                          ) : (
                            <div className="bg-white p-5 rounded-2xl shadow-lg border-2 border-emerald-100">
                              <div className="flex items-center gap-3 mb-4">
                                <label className="text-sm font-medium text-slate-700">Rating:</label>
                                <select
                                  value={feedbackRating[donation._id] || 5}
                                  onChange={(e) => setFeedbackRating(prev => ({ ...prev, [donation._id]: Number(e.target.value) }))}
                                  className="p-2.5 border-2 border-emerald-200 rounded-xl bg-white focus:outline-none focus:border-emerald-500"
                                >
                                  {[5, 4, 3, 2, 1].map(r => <option key={r} value={r}>{r} ⭐</option>)}
                                </select>
                                <div className="ml-auto text-sm text-emerald-600">{feedbackMsg[donation._id]}</div>
                              </div>
                              <div className="mb-4">
                                <textarea
                                  placeholder="Comment (optional)"
                                  value={feedbackComment[donation._id] || ""}
                                  onChange={(e) => setFeedbackComment(prev => ({ ...prev, [donation._id]: e.target.value }))}
                                  className="w-full p-3 border-2 border-emerald-200 rounded-xl h-24 focus:outline-none focus:border-emerald-500 bg-white"
                                />
                              </div>
                              <div className="flex items-center gap-3">
                                <button onClick={async () => {
                                  const storedUserRaw = localStorage.getItem('user');
                                  if (!storedUserRaw) { setFeedbackMsg(prev => ({ ...prev, [donation._id]: 'Login required' })); return; }
                                  const { token } = JSON.parse(storedUserRaw);
                                  const volId = donation.assignedTo && (donation.assignedTo._id || donation.assignedTo);
                                  if (!volId) { setFeedbackMsg(prev => ({ ...prev, [donation._id]: 'Volunteer ID missing' })); return; }
                                  setFeedbackSubmitting(prev => ({ ...prev, [donation._id]: true }));
                                  try {
                                    await axios.post(`${API_BASE_URL}/api/volunteers/${volId}/feedback`, { rating: feedbackRating[donation._id] || 5, comment: feedbackComment[donation._id] || '', donationId: donation._id }, { headers: { Authorization: `Bearer ${token}` } });
                                    setFeedbackMsg(prev => ({ ...prev, [donation._id]: 'Thanks for your feedback!' }));
                                    setFeedbackOpen(prev => ({ ...prev, [donation._id]: false }));
                                  } catch (err) {
                                    setFeedbackMsg(prev => ({ ...prev, [donation._id]: err?.response?.data?.message || 'Failed to submit feedback' }));
                                  } finally { setFeedbackSubmitting(prev => ({ ...prev, [donation._id]: false })); }
                                }}
                                  disabled={feedbackSubmitting[donation._id]}
                                  className="bg-gradient-to-r from-emerald-500 to-orange-500 text-white px-5 py-2.5 rounded-2xl text-sm font-medium shadow-lg hover:shadow-xl disabled:opacity-50"
                                >
                                  {feedbackSubmitting[donation._id] ? 'Submitting...' : 'Submit Feedback'}
                                </button>
                                <button onClick={() => setFeedbackOpen(prev => ({ ...prev, [donation._id]: false }))} className="text-sm text-slate-600 px-4 py-2.5 rounded-2xl border-2 border-emerald-200 hover:bg-emerald-50">Cancel</button>
                              </div>
                            </div>
                          )}
                        </div>
                      )}
                    </div>

                    <div className="flex gap-4">
                      {/* Invoice Button - Show for completed donations */}
                      {(donation.status === "completed" || donation.status === "approvedByAdmin") && (
                        <motion.button
                          whileHover={{ scale: 1.05 }}
                          whileTap={{ scale: 0.95 }}
                          onClick={() => handleGenerateInvoice(donation)}
                          className="px-4 py-3.5 bg-gradient-to-r from-purple-600 to-purple-700 text-white rounded-xl hover:shadow-xl transition-all duration-300 font-medium text-sm flex items-center gap-2 shadow-lg hover:from-purple-700 hover:to-purple-800"
                          title="Generate Invoice"
                        >
                          <AiOutlineFileText size={16} />
                          Invoice
                        </motion.button>
                      )}

                      {/* Payment Button - Show for money donations or when payment is needed */}
                      {canShowPayButton(donation) && (
                        <motion.button
                          whileHover={{ scale: 1.05 }}
                          whileTap={{ scale: 0.95 }}
                          onClick={() => handlePayNow(donation)}
                          className="px-4 py-3.5 bg-gradient-to-r from-blue-600 to-blue-700 text-white rounded-xl hover:shadow-xl transition-all duration-300 font-medium text-sm flex items-center gap-2 shadow-lg hover:from-blue-700 hover:to-blue-800"
                          title="Make Payment"
                        >
                          <AiOutlineGift size={16} />
                          Pay Now
                        </motion.button>
                      )}

                      {donation.status === "pending" && (
                        <motion.button
                          whileHover={{ scale: 1.05 }}
                          whileTap={{ scale: 0.95 }}
                          onClick={() => deleteDonation(donation._id)}
                          className="p-3.5 text-slate-400 hover:text-red-600 hover:bg-red-50 rounded-xl transition-all duration-200 border-2 border-transparent hover:border-red-200"
                          title="Delete Donation"
                        >
                          <AiOutlineDelete size={20} />
                        </motion.button>
                      )}
                    </div>
                  </div>
                </motion.div>
              ))}
            </div>
          )}
        </div>

        {/* Simple Footer */}
        <div className="mt-12 pt-8 border-t border-gray-200">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
            <div className="text-center">
              <div className="flex items-center justify-center space-x-2 mb-2">
                <AiFillHeart className="w-5 h-5 text-emerald-500" />
                <p className="text-gray-600 font-medium">
                  Thank you for making a difference!
                </p>
              </div>
              <p className="text-sm text-gray-500">
                Your dedication helps transform lives in our community.
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Payment Modal */}
      <PaymentModal
        isOpen={showPaymentModal}
        onClose={() => setShowPaymentModal(false)}
        donationId={selectedDonation?._id}
        amount={paymentAmount}
        donationType={selectedDonation?.type}
        onPaymentSuccess={handlePaymentSuccess}
        onPaymentFailed={handlePaymentFailed}
      />

      {/* Invoice Modal */}
      {showInvoice && selectedDonationForInvoice && (
        <Invoice
          isOpen={showInvoice}
          onClose={() => {
            setShowInvoice(false);
            setSelectedDonationForInvoice(null);
          }}
          donation={selectedDonationForInvoice}
          donorInfo={{
            name: getStoredUser()?.name || 'Donor',
            email: getStoredUser()?.email || 'donor@example.com',
            phone: getStoredUser()?.phone || 'N/A',
            address: getStoredUser()?.address || 'N/A'
          }}
          paymentInfo={
            selectedDonationForInvoice?.paymentStatus ? {
              amount: selectedDonationForInvoice.paymentAmount || selectedDonationForInvoice.quantity,
              method: selectedDonationForInvoice.paymentMethod,
              status: selectedDonationForInvoice.paymentStatus,
              transactionId: selectedDonationForInvoice.paymentId,
              date: selectedDonationForInvoice.paymentDate
            } : null
          }
          onSendEmail={handleSendInvoiceEmail}
          onDownload={handleDownloadInvoice}
        />
      )}
    </div>
  );
}

export default DonorPage;