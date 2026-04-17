import { useEffect, useState } from "react";
import axios from "axios";
import { API_BASE_URL } from '../../utils/apiBase';
import { motion, AnimatePresence } from "framer-motion";
import {
  Award,
  Crown,
  Medal,
  Package,
  Trophy,
  Star,
  CheckCircle,
  UserPlus,
  Users,
  Target,
  Calendar,
  User,
  TrendingUp,
  Zap,
  MapPin,
  Phone,
  Mail,
  FileCheck,
  Clock,
  Heart,
  Sparkles,
  Badge,
  Gift,
  CheckSquare,
  RefreshCw,
  AlertCircle,
  Users as VolunteerBoard,
  Zap as QuickAccess
} from "lucide-react";
import VolunteerForm from "./VolunteerForm";

export default function VolunteerPage() {
  const [donations, setDonations] = useState([]);
  const [certificates, setCertificates] = useState([]);
  const [leaderboard, setLeaderboard] = useState([]);
  const [error, setError] = useState("");
  const [hasProfile, setHasProfile] = useState(true);
  const [loading, setLoading] = useState(true);
  const [volunteerProfile, setVolunteerProfile] = useState(null);
  const [activeTab, setActiveTab] = useState("volunteerBoard");
  const [availability, setAvailability] = useState([]);
  const [showAvailabilityForm, setShowAvailabilityForm] = useState(false);
  const [newAvailability, setNewAvailability] = useState({
    dayOfWeek: '',
    startTime: '',
    endTime: '',
    isAvailable: true
  });
  const [token, setToken] = useState(null);
  const [selectedDonation, setSelectedDonation] = useState(null);
  const [paymentAmount, setPaymentAmount] = useState(0);

  // Get token from localStorage and set it in state
  useEffect(() => {
    const user = JSON.parse(localStorage.getItem("user"));
    setToken(user?.token || null);
  }, []);

  const fetchData = async () => {
    if (!token) {
      setError("Not authenticated");
      setLoading(false);
      return;
    }

    try {
      // First try to get assigned donations
      let donationsData = [];
      try {
        const dRes = await axios.get(
          `${API_BASE_URL}/api/volunteers/assigned`,
          {
            headers: { Authorization: `Bearer ${token}` },
          }
        );
        donationsData = Array.isArray(dRes.data) ? dRes.data : [];
        console.log('Volunteer assigned donations:', donationsData);
      } catch (donationErr) {
        // If volunteer doesn't have a profile, this will fail
        console.log('Could not fetch assigned donations:', donationErr.response?.data?.message);
        donationsData = [];
      }

      // Always fetch leaderboard
      const lbRes = await axios.get(`${API_BASE_URL}/api/volunteers/leaderboard`, {
        headers: { Authorization: `Bearer ${token}` }
      });

      setDonations(donationsData);
      setLeaderboard(Array.isArray(lbRes.data) ? lbRes.data : []);
      setHasProfile(true);

      try {
        const vpRes = await axios.get(`${API_BASE_URL}/api/volunteers/me`, {
          headers: { Authorization: `Bearer ${token}` }
        });
        setVolunteerProfile(vpRes.data);
        console.log('Volunteer profile loaded:', vpRes.data);
      } catch (err) {
        // Failed to load volunteer profile - set hasProfile to false
        console.log('Volunteer profile error:', err.response?.data?.message);
        if (err.response?.status === 404) {
          setHasProfile(false);
        } else {
          console.error('Error fetching volunteer profile:', err);
        }
      }

      try {
        const certRes = await axios.get(`${API_BASE_URL}/api/certificates/mine`, {
          headers: { Authorization: `Bearer ${token}` }
        });
        setCertificates(Array.isArray(certRes.data) ? certRes.data : []);
      } catch (certErr) {
        setCertificates([]);
      }
    } catch (err) {
      if (err.response?.status === 404) setHasProfile(false);
      else setError(err?.response?.data?.message || "Error fetching data");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (token) {
      fetchData();
    }
  }, [token]);

  // Auto-refresh volunteer data so admin-side changes appear without page reload.
  useEffect(() => {
    if (!token) return;

    const refreshVolunteerData = () => {
      fetchData();
    };

    const intervalId = window.setInterval(refreshVolunteerData, 15000);
    const onFocus = () => refreshVolunteerData();
    const onVisibilityChange = () => {
      if (document.visibilityState === 'visible') refreshVolunteerData();
    };

    window.addEventListener('focus', onFocus);
    document.addEventListener('visibilitychange', onVisibilityChange);

    return () => {
      window.clearInterval(intervalId);
      window.removeEventListener('focus', onFocus);
      document.removeEventListener('visibilitychange', onVisibilityChange);
    };
  }, [token]);

  const handleProfileCreated = () => {
    setHasProfile(true);
    fetchData();
  };

  const markCompleted = async (id) => {
    if (!token) {
      alert("Not authenticated");
      return;
    }

    try {
      const input = document.createElement("input");
      input.type = "file";
      input.accept = "image/*";
      input.click();

      input.onchange = async () => {
        const file = input.files[0];
        if (!file) return;

        // Validate file size (max 5MB)
        if (file.size > 5 * 1024 * 1024) {
          alert("Image size should be less than 5MB");
          return;
        }

        // Validate file type
        if (!file.type.startsWith('image/')) {
          alert("Please select an image file");
          return;
        }

        const form = new FormData();
        form.append("photo", file);
        form.append("completionProof", "Uploaded by volunteer");

        // Show loading state
        const loadingMessage = "Uploading proof photo and marking donation as complete...";
        
        try {
          console.log('Starting completion upload for donation:', id);
          console.log('File details:', { name: file.name, size: file.size, type: file.type });
          
          const response = await axios.post(
            `${API_BASE_URL}/api/donations/${id}/complete`,
            form,
            {
              headers: {
                Authorization: `Bearer ${token}`,
                "Content-Type": "multipart/form-data",
              },
              timeout: 30000, // 30 second timeout
            }
          );
          
          console.log('Completion successful:', response.data);
          alert("Donation marked as complete successfully! Proof photo uploaded.");
          fetchData(); // Refresh the data
        } catch (err) {
          console.error('Error completing donation:', err);
          
          let errorMessage = "Error uploading proof: ";
          
          if (err.code === 'ECONNABORTED') {
            errorMessage += "Upload timed out. Please try again with a smaller image.";
          } else if (err.response) {
            // Server responded with error status
            errorMessage += err.response.data.message || `Server error (${err.response.status})`;
          } else if (err.request) {
            // Request was made but no response received
            errorMessage += "Network error. Please check your connection.";
          } else {
            // Something else happened
            errorMessage += err.message || "Unknown error occurred";
          }
          
          alert(errorMessage);
        }
      };
    } catch (err) {
      console.error('Error in markCompleted:', err);
      alert("Error marking completed: " + (err?.response?.data?.message || err.message));
    }
  };

  // Format donation type
  const formatDonationType = (donation) => {
    if (!donation.type) return "Donation";

    // If type is "others" and there's a custom type, use the custom type
    if (donation.type === 'others' && donation.customType) {
      return donation.customType.charAt(0).toUpperCase() + donation.customType.slice(1) + " Donation";
    }

    return donation.type.charAt(0).toUpperCase() + donation.type.slice(1) + " Donation";
  };

  // Format text
  const formatText = (text) => {
    if (!text) return '';
    return text.charAt(0).toUpperCase() + text.slice(1).toLowerCase();
  };

  if (loading)
    return (
      <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-emerald-50 via-teal-50 to-cyan-50 text-gray-900">
        <motion.div
          initial={{ opacity: 0, scale: 0.8 }}
          animate={{ opacity: 1, scale: 1 }}
          className="text-center"
        >
          <div className="relative mb-6">
            <div className="w-24 h-24 border-4 border-emerald-200 border-t-emerald-500 rounded-full animate-spin"></div>
            <Heart className="w-12 h-12 text-emerald-500 absolute inset-0 m-auto" />
          </div>
          <p className="text-emerald-700 font-medium text-lg">Loading your volunteer dashboard...</p>
        </motion.div>
      </div>
    );

  if (error)
    return (
      <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-emerald-50 via-teal-50 to-cyan-50 text-gray-900">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="bg-white rounded-2xl p-8 max-w-md text-center shadow-xl border border-emerald-100"
        >
          <div className="w-20 h-20 bg-red-50 rounded-full flex items-center justify-center mx-auto mb-4">
            <Users className="w-10 h-10 text-red-500" />
          </div>
          <h3 className="text-xl font-bold text-gray-800 mb-2">Authentication Required</h3>
          <p className="text-gray-600 mb-6">{error}</p>
          <button
            onClick={() => window.location.href = "/login"}
            className="bg-emerald-500 hover:bg-emerald-600 text-white px-6 py-3 rounded-lg font-semibold transition-colors duration-300"
          >
            Go to Login
          </button>
        </motion.div>
      </div>
    );

  const stats = {
    totalAssigned: donations.length,
    completed: donations.filter((d) => d.status === "completed").length,
    pending: donations.filter((d) => d.status === "assigned").length,
    completionRate: donations.length > 0 ? Math.round((donations.filter(d => d.status === "completed").length / donations.length) * 100) : 0
  };

  const moneyDonations = donations.filter((donation) => (donation.type || '').toLowerCase() === 'money');
  const paymentStats = {
    total: moneyDonations.length,
    completed: moneyDonations.filter((donation) => (donation.paymentStatus || '').toLowerCase() === 'completed').length,
    processing: moneyDonations.filter((donation) => (donation.paymentStatus || '').toLowerCase() === 'processing').length,
    pending: moneyDonations.filter((donation) => (donation.paymentStatus || '').toLowerCase() === 'pending').length,
    failed: moneyDonations.filter((donation) => (donation.paymentStatus || '').toLowerCase() === 'failed').length,
    refunded: moneyDonations.filter((donation) => (donation.paymentStatus || '').toLowerCase() === 'refunded').length,
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-emerald-50 via-teal-50 to-cyan-50 text-gray-900">
      {/* Main Content */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <AnimatePresence mode="wait">
          {/* Volunteer Registration Section */}
          {!hasProfile && (
            <motion.div
              key="registration"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
              className="space-y-8"
            >
              {/* Hero Banner */}
              <div className="text-center mb-8">
                <motion.div
                  initial={{ scale: 0 }}
                  animate={{ scale: 1 }}
                  transition={{ type: "spring" }}
                  className="w-24 h-24 bg-gradient-to-r from-emerald-500 to-teal-500 rounded-2xl flex items-center justify-center mx-auto mb-6 shadow-lg"
                >
                  <Heart className="w-12 h-12 text-white" />
                </motion.div>
                <h1 className="text-4xl font-bold text-gray-900 mb-3">
                  Join Our Volunteer Community
                </h1>
                <p className="text-gray-600 text-lg max-w-2xl mx-auto">
                  Become part of our team and make a real difference in people's lives
                </p>
              </div>

              <div className="bg-white rounded-2xl shadow-lg p-8 border border-emerald-100">
                <div className="text-center mb-8">
                  <div className="w-20 h-20 bg-gradient-to-br from-emerald-100 to-teal-100 rounded-full flex items-center justify-center mx-auto mb-6">
                    <UserPlus className="w-10 h-10 text-emerald-600" />
                  </div>
                  <h2 className="text-2xl font-bold text-gray-900 mb-3">Create Your Volunteer Profile</h2>
                  <p className="text-gray-600">
                    Fill out your details to start receiving donation assignments
                  </p>
                </div>
                <VolunteerForm onSuccess={handleProfileCreated} />
              </div>
            </motion.div>
          )}

          {/* Main Dashboard Section */}
          {hasProfile && (
            <motion.div
              key="dashboard"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="space-y-8"
            >
              {/* Header Section with Stats */}
              <div className="bg-white rounded-2xl shadow-lg p-6 border border-gray-100">
                <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6">
                  <div className="flex items-center space-x-4">
                    <div className="w-16 h-16 bg-gradient-to-r from-emerald-500 to-teal-500 rounded-xl flex items-center justify-center shadow-md">
                      <Users className="w-8 h-8 text-white" />
                    </div>
                    <div>
                      <h1 className="text-2xl font-bold text-gray-900">
                        Welcome, {volunteerProfile?.userId?.name || "Volunteer"}!
                      </h1>
                      <div className="flex items-center mt-2 space-x-3">
                        {volunteerProfile?.averageRating && (
                          <div className="flex items-center bg-amber-50 px-3 py-1 rounded-full">
                            <div className="flex mr-2">
                              {[...Array(5)].map((_, i) => (
                                <Star
                                  key={i}
                                  className={`w-3 h-3 ${i < Math.floor(volunteerProfile.averageRating)
                                    ? "text-amber-500 fill-amber-500"
                                    : "text-gray-300"
                                    }`}
                                />
                              ))}
                            </div>
                            <span className="text-sm font-medium text-gray-700">
                              {volunteerProfile.averageRating.toFixed(1)}
                            </span>
                            <span className="text-xs text-gray-500 ml-1">
                              ({volunteerProfile.ratingsCount || 0})
                            </span>
                          </div>
                        )}
                        <div className="flex items-center text-sm text-gray-600">
                          <Clock className="w-3 h-3 mr-1" />
                          <span>Volunteer since: {new Date().toLocaleDateString('en-US', { month: 'short', year: 'numeric' })}</span>
                        </div>
                      </div>
                    </div>
                  </div>

                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
                    {[
                      {
                        label: "Total",
                        value: stats.totalAssigned,
                        icon: Target,
                        color: "text-blue-600",
                        bg: "bg-blue-50"
                      },
                      {
                        label: "Completed",
                        value: stats.completed,
                        icon: CheckSquare,
                        color: "text-emerald-600",
                        bg: "bg-emerald-50"
                      },
                      {
                        label: "Pending",
                        value: stats.pending,
                        icon: Clock,
                        color: "text-amber-600",
                        bg: "bg-amber-50"
                      },
                      {
                        label: "Rate",
                        value: `${stats.completionRate}%`,
                        icon: TrendingUp,
                        color: "text-purple-600",
                        bg: "bg-purple-50"
                      },
                    ].map((stat, index) => {
                      const Icon = stat.icon;
                      return (
                        <div key={stat.label} className={`${stat.bg} rounded-lg p-3 text-center`}>
                          <div className="flex items-center justify-center space-x-2">
                            <Icon className={`w-4 h-4 ${stat.color}`} />
                            <span className="text-lg font-bold text-gray-900">{stat.value}</span>
                          </div>
                          <p className="text-xs text-gray-600 mt-1">{stat.label}</p>
                        </div>
                      );
                    })}
                  </div>
                </div>
              </div>
              {/* Tab Buttons */}
              <div className="flex space-x-4">
                <button
                  onClick={() => setActiveTab("volunteerBoard")}
                  className={`flex items-center space-x-2 px-6 py-3 rounded-lg font-semibold transition-all duration-300 ${activeTab === "volunteerBoard"
                    ? "bg-gradient-to-r from-emerald-500 to-teal-500 text-white shadow-lg"
                    : "bg-white text-gray-700 border border-gray-200 hover:border-emerald-300"
                    }`}
                >
                  <VolunteerBoard className="w-5 h-5" />
                  <span>Volunteer Board</span>
                </button>
                <button
                  onClick={() => setActiveTab("quickAccess")}
                  className={`flex items-center space-x-2 px-6 py-3 rounded-lg font-semibold transition-all duration-300 ${activeTab === "quickAccess"
                    ? "bg-gradient-to-r from-blue-500 to-cyan-500 text-white shadow-lg"
                    : "bg-white text-gray-700 border border-gray-200 hover:border-blue-300"
                    }`}
                >
                  <QuickAccess className="w-5 h-5" />
                  <span>Quick Access</span>
                </button>
              </div>

              {/* Volunteer Board Tab */}
              {activeTab === "volunteerBoard" && (
                <motion.div
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="space-y-6"
                >
                  {/* Two-column layout for Assigned Donations and Leaderboard */}
                  <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                    {/* Assigned Donations Card - Takes 2/3 width on large screens */}
                    <div className="lg:col-span-2">
                      <div className="bg-white rounded-2xl shadow-lg border border-gray-100 overflow-hidden h-[750px] flex flex-col">
                        {/* Donations Header */}
                        <div className="bg-gradient-to-r from-emerald-500 to-teal-500 p-6">
                          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                            <div className="flex items-center space-x-4">
                              <div className="w-12 h-12 bg-white/20 backdrop-blur-sm rounded-xl flex items-center justify-center">
                                <Package className="w-6 h-6 text-white" />
                              </div>
                              <div>
                                <h2 className="text-xl font-bold text-white">Assigned Donations</h2>
                                <p className="text-emerald-100 text-sm">Your current tasks to complete</p>
                              </div>
                            </div>
                            <div className="flex space-x-2">
                              <div className="bg-white/20 backdrop-blur-sm text-white px-4 py-2 rounded-lg font-medium text-sm">
                                {stats.completed} Completed
                              </div>
                              <div className="bg-white/20 backdrop-blur-sm text-white px-4 py-2 rounded-lg font-medium text-sm">
                                {stats.pending} Pending
                              </div>
                            </div>
                          </div>
                        </div>

                        {/* Donations Content with increased height */}
                        <div className="flex-1 p-6 overflow-hidden">
                          {donations.length === 0 ? (
                            <div className="h-full flex flex-col items-center justify-center py-12">
                              <div className="w-20 h-20 bg-emerald-50 rounded-full flex items-center justify-center mx-auto mb-4">
                                <Gift className="w-10 h-10 text-emerald-400" />
                              </div>
                              <h3 className="text-lg font-semibold text-gray-900 mb-2">
                                {volunteerProfile ? "No Assigned Tasks" : "No Tasks Available"}
                              </h3>
                              <p className="text-gray-600 max-w-sm mx-auto mb-6 text-center">
                                {volunteerProfile
                                  ? "Great job! You've completed all your assigned tasks. New assignments will appear here soon."
                                  : "Please complete your volunteer profile first. Admins will assign tasks to you once your profile is set up."
                                }
                              </p>
                              <button
                                onClick={fetchData}
                                className="bg-emerald-500 hover:bg-emerald-600 text-white px-5 py-2.5 rounded-lg font-medium inline-flex items-center space-x-2 transition-colors duration-300 shadow-sm"
                              >
                                <RefreshCw className="w-4 h-4" />
                                <span>{volunteerProfile ? "Check for New Tasks" : "Refresh Status"}</span>
                              </button>
                            </div>
                          ) : (
                            <div className="h-full overflow-y-auto pr-3 space-y-4">
                              {donations.map((donation, index) => {
                                const donationType = formatDonationType(donation);
                                const isCompleted = donation.status === "completed";

                                return (
                                  <motion.div
                                    key={donation._id}
                                    initial={{ opacity: 0, y: 10 }}
                                    animate={{ opacity: 1, y: 0 }}
                                    transition={{ delay: index * 0.05 }}
                                    className="bg-gray-50 rounded-xl p-5 border border-gray-100 hover:border-emerald-200 transition-all duration-300 hover:shadow-sm"
                                  >
                                    <div className="flex flex-col md:flex-row md:items-start justify-between gap-4">
                                      {/* Donation Info */}
                                      <div className="flex-1">
                                        <div className="flex items-start gap-4">
                                          {/* Type Icon */}
                                          <div className="relative">
                                            <div className="w-14 h-14 bg-gradient-to-br from-emerald-100 to-teal-100 rounded-xl flex items-center justify-center">
                                              <div className="text-center">
                                                <div className="text-xl font-bold text-emerald-600">
                                                  {(donation.type === 'others' && donation.customType)
                                                    ? donation.customType.charAt(0).toUpperCase()
                                                    : donation.type?.charAt(0).toUpperCase()}
                                                </div>
                                                <div className="text-xs text-emerald-500 mt-1">
                                                  {donation.type === 'others' && donation.customType
                                                    ? donation.customType
                                                    : donation.type}
                                                </div>
                                              </div>
                                            </div>
                                            {isCompleted && (
                                              <div className="absolute -top-2 -right-2 w-7 h-7 bg-emerald-500 rounded-full flex items-center justify-center border-2 border-white shadow-sm">
                                                <CheckCircle className="w-4 h-4 text-white" />
                                              </div>
                                            )}
                                          </div>

                                          {/* Details */}
                                          <div className="flex-1">
                                            <div className="flex flex-wrap items-center gap-2 mb-3">
                                              <h4 className="text-lg font-semibold text-gray-900">
                                                {donationType}
                                              </h4>
                                              <span className={`px-3 py-1 rounded-full text-xs font-medium ${donation.status === "assigned"
                                                ? "bg-blue-100 text-blue-700 border border-blue-200"
                                                : "bg-emerald-100 text-emerald-700 border border-emerald-200"
                                                }`}>
                                                {formatText(donation.status)}
                                              </span>
                                              {donation.campaignId?.isEmergency && (
                                                <span className="px-3 py-1 bg-red-100 text-red-700 rounded-full text-xs font-medium border border-red-200 flex items-center gap-1">
                                                  <AlertCircle className="w-3 h-3" />
                                                  Urgent
                                                </span>
                                              )}
                                            </div>

                                            {/* Stats Row */}
                                            <div className="flex flex-wrap gap-3 mb-4">
                                              <div className="flex items-center bg-white px-3 py-1.5 rounded-lg border border-gray-200">
                                                <Package className="w-4 h-4 text-gray-500 mr-2" />
                                                <span className="text-sm text-gray-700">
                                                  Quantity: <span className="font-semibold">{donation.quantity}</span>
                                                </span>
                                              </div>
                                              {donation.pickupDate && (
                                                <div className="flex items-center bg-white px-3 py-1.5 rounded-lg border border-gray-200">
                                                  <Calendar className="w-4 h-4 text-gray-500 mr-2" />
                                                  <span className="text-sm text-gray-700">
                                                    Pickup: <span className="font-semibold">{new Date(donation.pickupDate).toLocaleDateString()}</span>
                                                  </span>
                                                </div>
                                              )}
                                            </div>

                                            {/* Donor Info */}
                                            {donation.donorId && (
                                              <div className="bg-white rounded-lg border border-gray-200 p-4">
                                                <h5 className="text-sm font-medium text-gray-700 mb-3 flex items-center gap-2">
                                                  <User className="w-4 h-4 text-gray-500" />
                                                  Donor Information
                                                </h5>
                                                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-sm">
                                                  <div className="flex items-center">
                                                    <span className="text-gray-600 min-w-[50px]">Name:</span>
                                                    <span className="font-medium text-gray-900 ml-2 truncate">
                                                      {donation.donorId.name}
                                                    </span>
                                                  </div>
                                                  <div className="flex items-center">
                                                    <span className="text-gray-600 min-w-[50px]">Phone:</span>
                                                    <span className="font-medium text-gray-900 ml-2">
                                                      {donation.donorId.phone}
                                                    </span>
                                                  </div>
                                                  <div className="sm:col-span-2 flex items-center">
                                                    <span className="text-gray-600 min-w-[50px]">Email:</span>
                                                    <span className="font-medium text-gray-900 ml-2 truncate">
                                                      {donation.donorId.email}
                                                    </span>
                                                  </div>
                                                  <div className="sm:col-span-2 flex items-center">
                                                    <span className="text-gray-600 min-w-[50px]">Location:</span>
                                                    <span className="font-medium text-gray-900 ml-2 truncate">
                                                      {donation.donorId.location}
                                                    </span>
                                                  </div>
                                                </div>
                                              </div>
                                            )}
                                          </div>
                                        </div>
                                      </div>

                                      {/* Action Button */}
                                      <div className="md:w-48">
                                        {donation.status === "assigned" ? (
                                          <button
                                            onClick={() => markCompleted(donation._id)}
                                            className="w-full bg-emerald-500 hover:bg-emerald-600 text-white px-4 py-3 rounded-lg font-semibold flex items-center justify-center space-x-2 transition-colors duration-300 shadow-sm hover:shadow"
                                          >
                                            <FileCheck className="w-5 h-5" />
                                            <span>Mark Complete</span>
                                          </button>
                                        ) : (
                                          <div className="w-full bg-emerald-100 text-emerald-700 px-4 py-3 rounded-lg font-semibold flex items-center justify-center space-x-2 border border-emerald-200">
                                            <CheckCircle className="w-5 h-5" />
                                            <span>Completed</span>
                                          </div>
                                        )}
                                      </div>
                                    </div>

                                    {/* Progress Bar */}
                                    {donation.status === "completed" && (
                                      <div className="mt-4 pt-4 border-t border-gray-200">
                                        <div className="flex items-center justify-between text-sm text-gray-600 mb-2">
                                          <span className="font-medium">Task Progress</span>
                                          <span className="font-semibold text-emerald-600">100% Complete</span>
                                        </div>
                                        <div className="w-full bg-gray-200 rounded-full h-2">
                                          <div
                                            className="bg-emerald-500 h-2 rounded-full transition-all duration-500"
                                            style={{ width: '100%' }}
                                          />
                                        </div>
                                      </div>
                                    )}
                                  </motion.div>
                                );
                              })}
                            </div>
                          )}
                        </div>
                      </div>
                    </div>

                    {/* Leaderboard Card - Takes 1/3 width on large screens */}
                    <div className="lg:col-span-1">
                      <div className="bg-white rounded-2xl shadow-lg border border-gray-100 overflow-hidden h-[750px] flex flex-col">
                        {/* Leaderboard Header */}
                        <div className="bg-gradient-to-r from-amber-500 to-orange-500 p-6">
                          <div className="flex items-center justify-between">
                            <div className="flex items-center space-x-3">
                              <div className="w-12 h-12 bg-white/20 backdrop-blur-sm rounded-xl flex items-center justify-center">
                                <Trophy className="w-6 h-6 text-white" />
                              </div>
                              <div>
                                <h2 className="text-xl font-bold text-white">Top Volunteers</h2>
                                <p className="text-amber-100 text-sm">Monthly rankings</p>
                              </div>
                            </div>
                            <div className="bg-white/20 backdrop-blur-sm text-white px-3 py-1.5 rounded-lg text-sm font-medium">
                              {leaderboard.length} Volunteers
                            </div>
                          </div>
                        </div>

                        {/* Leaderboard Content */}
                        <div className="flex-1 p-6 overflow-hidden">
                          {leaderboard.length === 0 ? (
                            <div className="h-full flex flex-col items-center justify-center py-12">
                              <Trophy className="w-16 h-16 text-amber-300 mx-auto mb-4" />
                              <h3 className="text-lg font-semibold text-gray-900 mb-2">No Rankings Yet</h3>
                              <p className="text-gray-600 max-w-sm mx-auto mb-6 text-center">
                                Complete tasks to appear on the leaderboard!
                              </p>
                              <button
                                onClick={fetchData}
                                className="bg-amber-500 hover:bg-amber-600 text-white px-5 py-2.5 rounded-lg font-medium inline-flex items-center space-x-2 transition-colors duration-300 shadow-sm"
                              >
                                <RefreshCw className="w-4 h-4" />
                                <span>Check Progress</span>
                              </button>
                            </div>
                          ) : (
                            <div className="h-full flex flex-col">
                              {/* Top 3 Winners with Special Styling */}
                              <div className="space-y-3 mb-4">
                                {leaderboard.slice(0, 3).map((volunteer, index) => (
                                  <div
                                    key={volunteer._id}
                                    className={`p-4 rounded-xl border-2 ${index === 0
                                      ? "bg-gradient-to-r from-yellow-50 to-amber-50 border-yellow-200"
                                      : index === 1
                                        ? "bg-gradient-to-r from-gray-50 to-slate-50 border-gray-200"
                                        : "bg-gradient-to-r from-amber-50 to-orange-50 border-amber-200"
                                      }`}
                                  >
                                    <div className="flex items-center justify-between">
                                      <div className="flex items-center space-x-3">
                                        <div className={`w-12 h-12 rounded-xl flex items-center justify-center ${index === 0
                                          ? "bg-gradient-to-r from-yellow-500 to-amber-500"
                                          : index === 1
                                            ? "bg-gradient-to-r from-gray-400 to-gray-500"
                                            : "bg-gradient-to-r from-amber-700 to-orange-600"
                                          }`}>
                                          {index === 0 ? (
                                            <Crown className="w-6 h-6 text-white" />
                                          ) : (
                                            <Medal className="w-6 h-6 text-white" />
                                          )}
                                        </div>
                                        <div>
                                          <div className="flex items-center space-x-2">
                                            <span className="text-lg font-bold text-gray-900">
                                              #{index + 1}
                                            </span>
                                            {index === 0 && (
                                              <span className="bg-yellow-100 text-yellow-800 px-2 py-0.5 rounded text-xs font-bold">
                                                WINNER
                                              </span>
                                            )}
                                          </div>
                                          <h4 className="font-bold text-gray-900 text-sm mt-1">
                                            {volunteer.userId?.name}
                                          </h4>
                                          <div className="flex items-center space-x-1 mt-1">
                                            <Star className="w-4 h-4 text-amber-500 fill-amber-500" />
                                            <span className="text-xs font-semibold text-gray-700">{volunteer.points} points</span>
                                          </div>
                                        </div>
                                      </div>
                                    </div>
                                  </div>
                                ))}
                              </div>

                              {/* Rest of the Leaderboard */}
                              <div className="flex-1 overflow-y-auto">
                                <div className="space-y-2">
                                  {leaderboard.slice(3, 15).map((volunteer, index) => (
                                    <div
                                      key={volunteer._id}
                                      className="flex items-center justify-between p-3 rounded-lg hover:bg-gray-50 transition-colors duration-200 border border-gray-100"
                                    >
                                      <div className="flex items-center space-x-3">
                                        <div className="w-10 h-10 rounded-lg bg-gray-100 flex items-center justify-center font-bold text-gray-700 text-sm">
                                          {index + 4}
                                        </div>
                                        <div>
                                          <h4 className="font-medium text-gray-900 text-sm truncate max-w-[120px]">
                                            {volunteer.userId?.name}
                                          </h4>
                                          <p className="text-xs text-gray-500 truncate max-w-[120px]">
                                            {volunteer.userId?.email}
                                          </p>
                                        </div>
                                      </div>
                                      <div className="flex items-center space-x-2">
                                        <Star className="w-4 h-4 text-amber-500 fill-amber-500" />
                                        <span className="font-bold text-gray-900 text-sm">{volunteer.points}</span>
                                      </div>
                                    </div>
                                  ))}
                                </div>
                              </div>
                            </div>
                          )}

                          {/* Your Stats Section */}
                          <div className="mt-6 pt-6 border-t border-gray-100">
                            <h4 className="font-bold text-gray-900 mb-4 flex items-center">
                              <User className="w-5 h-5 mr-2 text-emerald-500" />
                              Your Stats
                            </h4>
                            <div className="grid grid-cols-2 gap-3">
                              <div className="bg-gradient-to-r from-emerald-500 to-teal-500 rounded-lg p-4 text-center text-white">
                                <div className="text-2xl font-bold">#{leaderboard.findIndex(v => v._id === volunteerProfile?._id) + 1 || "—"}</div>
                                <p className="text-emerald-100 text-xs mt-1">Your Rank</p>
                              </div>
                              <div className="bg-gradient-to-r from-amber-500 to-orange-500 rounded-lg p-4 text-center text-white">
                                <div className="text-2xl font-bold">{leaderboard.find(v => v._id === volunteerProfile?._id)?.points || 0}</div>
                                <p className="text-amber-100 text-xs mt-1">Your Points</p>
                              </div>
                            </div>
                            <div className="mt-4 bg-gradient-to-r from-blue-500 to-cyan-500 rounded-lg p-4">
                              <div className="text-center text-white">
                                <div className="text-2xl font-bold">{stats.completionRate}%</div>
                                <p className="text-blue-100 text-xs mt-1">Completion Rate</p>
                              </div>
                            </div>
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>
                </motion.div>
              )}

              {/* Quick Access Tab */}
              {activeTab === "quickAccess" && (
                <motion.div
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="space-y-6"
                >
                  {/* Quick Actions Grid */}
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
                    <div className="bg-gradient-to-br from-emerald-500 to-teal-500 rounded-2xl shadow-lg p-6 text-white">
                      <div className="flex flex-col items-center text-center">
                        <div className="w-16 h-16 bg-white/20 backdrop-blur-sm rounded-full flex items-center justify-center mb-4">
                          <RefreshCw className="w-8 h-8" />
                        </div>
                        <h3 className="text-lg font-bold mb-2">Refresh Tasks</h3>
                        <p className="text-emerald-100 text-sm mb-4">Check for new assignments</p>
                        <button
                          onClick={fetchData}
                          className="w-full bg-white/20 hover:bg-white/30 backdrop-blur-sm rounded-lg px-4 py-3 font-medium transition-colors duration-300"
                        >
                          Refresh Now
                        </button>
                      </div>
                    </div>

                    <div className="bg-gradient-to-br from-blue-500 to-cyan-500 rounded-2xl shadow-lg p-6 text-white">
                      <div className="flex flex-col items-center text-center">
                        <div className="w-16 h-16 bg-white/20 backdrop-blur-sm rounded-full flex items-center justify-center mb-4">
                          <Badge className="w-8 h-8" />
                        </div>
                        <h3 className="text-lg font-bold mb-2">Your Badges</h3>
                        <p className="text-blue-100 text-sm mb-4">View achievements & rewards</p>
                        <button className="w-full bg-white/20 hover:bg-white/30 backdrop-blur-sm rounded-lg px-4 py-3 font-medium transition-colors duration-300">
                          View Badges
                        </button>
                      </div>
                    </div>

                    <div className="bg-gradient-to-br from-purple-500 to-pink-500 rounded-2xl shadow-lg p-6 text-white">
                      <div className="flex flex-col items-center text-center">
                        <div className="w-16 h-16 bg-white/20 backdrop-blur-sm rounded-full flex items-center justify-center mb-4">
                          <Heart className="w-8 h-8" />
                        </div>
                        <h3 className="text-lg font-bold mb-2">Help Center</h3>
                        <p className="text-purple-100 text-sm mb-4">Get support & guidance</p>
                        <button className="w-full bg-white/20 hover:bg-white/30 backdrop-blur-sm rounded-lg px-4 py-3 font-medium transition-colors duration-300">
                          Get Help
                        </button>
                      </div>
                    </div>

                    <div className="bg-gradient-to-br from-amber-500 to-orange-500 rounded-2xl shadow-lg p-6 text-white">
                      <div className="flex flex-col items-center text-center">
                        <div className="w-16 h-16 bg-white/20 backdrop-blur-sm rounded-full flex items-center justify-center mb-4">
                          <Zap className="w-8 h-8" />
                        </div>
                        <h3 className="text-lg font-bold mb-2">Urgent Tasks</h3>
                        <p className="text-amber-100 text-sm mb-4">High priority assignments</p>
                        <button className="w-full bg-white/20 hover:bg-white/30 backdrop-blur-sm rounded-lg px-4 py-3 font-medium transition-colors duration-300">
                          View Urgent
                        </button>
                      </div>
                    </div>
                  </div>

                  {/* Profile Summary */}
                  <div className="bg-white rounded-2xl shadow-lg p-6 border border-gray-100">
                    <h3 className="text-xl font-bold text-gray-900 mb-6">Payment Management Overview</h3>

                    {paymentStats.total === 0 ? (
                      <div className="bg-gray-50 border border-gray-200 rounded-xl p-5 text-sm text-gray-600">
                        No money donations are currently assigned with payment data.
                      </div>
                    ) : (
                      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4">
                        <div className="bg-gray-50 rounded-lg p-4 text-center border border-gray-100">
                          <p className="text-xs text-gray-500">Total</p>
                          <p className="text-xl font-bold text-gray-900">{paymentStats.total}</p>
                        </div>
                        <div className="bg-emerald-50 rounded-lg p-4 text-center border border-emerald-100">
                          <p className="text-xs text-emerald-700">Completed</p>
                          <p className="text-xl font-bold text-emerald-700">{paymentStats.completed}</p>
                        </div>
                        <div className="bg-blue-50 rounded-lg p-4 text-center border border-blue-100">
                          <p className="text-xs text-blue-700">Processing</p>
                          <p className="text-xl font-bold text-blue-700">{paymentStats.processing}</p>
                        </div>
                        <div className="bg-amber-50 rounded-lg p-4 text-center border border-amber-100">
                          <p className="text-xs text-amber-700">Pending</p>
                          <p className="text-xl font-bold text-amber-700">{paymentStats.pending}</p>
                        </div>
                        <div className="bg-red-50 rounded-lg p-4 text-center border border-red-100">
                          <p className="text-xs text-red-700">Failed</p>
                          <p className="text-xl font-bold text-red-700">{paymentStats.failed}</p>
                        </div>
                        <div className="bg-purple-50 rounded-lg p-4 text-center border border-purple-100">
                          <p className="text-xs text-purple-700">Refunded</p>
                          <p className="text-xl font-bold text-purple-700">{paymentStats.refunded}</p>
                        </div>
                      </div>
                    )}
                  </div>

                  {/* Certificates Section */}
                  <div className="bg-white rounded-2xl shadow-lg p-6 border border-gray-100">
                    <div className="flex items-center justify-between mb-6">
                      <h3 className="text-xl font-bold text-gray-900">Your Certificates</h3>
                      <button
                        onClick={fetchData}
                        className="px-4 py-2 text-sm bg-emerald-50 text-emerald-700 rounded-lg hover:bg-emerald-100 transition-colors"
                      >
                        Refresh
                      </button>
                    </div>

                    {certificates.length === 0 ? (
                      <div className="bg-gray-50 border border-gray-200 rounded-xl p-5 text-sm text-gray-600">
                        No certificates available yet. Certificates generated by admin will appear here.
                      </div>
                    ) : (
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        {certificates.map((certificate) => (
                          <div key={certificate._id} className="p-4 rounded-xl border border-gray-200 bg-gray-50">
                            <div className="flex items-center justify-between gap-3">
                              <div>
                                <p className="font-semibold text-gray-900">{certificate.role || 'Volunteer'} Certificate</p>
                                <p className="text-xs text-gray-500 mt-1">Issued: {certificate.issuedAt ? new Date(certificate.issuedAt).toLocaleDateString() : 'Pending'}</p>
                              </div>
                              <span className={`text-xs px-2 py-1 rounded-full ${certificate.status === 'issued' ? 'bg-emerald-100 text-emerald-700' : 'bg-amber-100 text-amber-700'}`}>
                                {certificate.status || 'pending'}
                              </span>
                            </div>
                            {certificate.filePath && (
                              <a
                                href={`${API_BASE_URL}${certificate.filePath}`}
                                target="_blank"
                                rel="noreferrer"
                                className="mt-3 inline-flex items-center gap-2 text-sm font-medium text-blue-700 hover:text-blue-800"
                              >
                                <Award className="w-4 h-4" />
                                Download Certificate
                              </a>
                            )}
                          </div>
                        ))}
                      </div>
                    )}
                  </div>

                  {/* Profile Summary */}
                  <div className="bg-white rounded-2xl shadow-lg p-6 border border-gray-100">
                    <h3 className="text-xl font-bold text-gray-900 mb-6">Your Profile Summary</h3>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                      <div className="space-y-4">
                        <div className="flex justify-between items-center pb-3 border-b border-gray-100">
                          <span className="text-gray-600">Volunteer Name</span>
                          <span className="font-semibold text-gray-900">{volunteerProfile?.userId?.name || "N/A"}</span>
                        </div>
                        <div className="flex justify-between items-center pb-3 border-b border-gray-100">
                          <span className="text-gray-600">Email</span>
                          <span className="font-semibold text-gray-900 truncate max-w-[200px]">{volunteerProfile?.userId?.email || "N/A"}</span>
                        </div>
                        <div className="flex justify-between items-center pb-3 border-b border-gray-100">
                          <span className="text-gray-600">Phone</span>
                          <span className="font-semibold text-gray-900">{volunteerProfile?.userId?.phone || "N/A"}</span>
                        </div>
                      </div>
                      <div className="space-y-4">
                        <div className="flex justify-between items-center pb-3 border-b border-gray-100">
                          <span className="text-gray-600">Rating</span>
                          <div className="flex items-center space-x-2">
                            <div className="flex">
                              {[...Array(5)].map((_, i) => (
                                <Star
                                  key={i}
                                  className={`w-4 h-4 ${i < Math.floor(volunteerProfile?.averageRating || 0)
                                    ? "text-amber-500 fill-amber-500"
                                    : "text-gray-300"
                                    }`}
                                />
                              ))}
                            </div>
                            <span className="font-semibold text-gray-900">
                              {volunteerProfile?.averageRating?.toFixed(1) || "0.0"}
                            </span>
                          </div>
                        </div>
                        <div className="flex justify-between items-center pb-3 border-b border-gray-100">
                          <span className="text-gray-600">Location</span>
                          <span className="font-semibold text-gray-900">{volunteerProfile?.userId?.location || "N/A"}</span>
                        </div>
                        <div className="flex justify-between items-center pb-3 border-b border-gray-100">
                          <span className="text-gray-600">Volunteer ID</span>
                          <span className="font-semibold text-gray-900 text-sm">{volunteerProfile?._id?.slice(-8) || "N/A"}</span>
                        </div>
                      </div>
                    </div>
                  </div>
                </motion.div>
              )}
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* Simple Footer */}
      <div className="mt-12 pt-8 border-t border-gray-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
          <div className="text-center">
            <div className="flex items-center justify-center space-x-2 mb-2">
              <Heart className="w-5 h-5 text-emerald-500" />
              <p className="text-gray-600 font-medium">Thank you for making a difference!</p>
            </div>
            <p className="text-sm text-gray-500">Your dedication helps transform lives in our community.</p>
          </div>
        </div>
      </div>

    </div>
  );
}