import { useState } from "react";
import axios from "axios";
import { motion, AnimatePresence } from "framer-motion";
import { AiOutlinePlusCircle } from "react-icons/ai";
import { API_BASE_URL } from '../../utils/apiBase';
import { useEffect } from "react";
import {
  Package,
  ShoppingBag,
  BookOpen,
  Utensils,
  IndianRupee,
  Box,
  Target,
  ChevronRight,
  Calendar,
  Hash,
  Gift,
  AlertCircle,
  CheckCircle,
  Shield,
  Users,
  Heart
} from "lucide-react";

export default function DonationForm({ onDonationSubmit }) {
  const [type, setType] = useState("clothes");
  const [quantity, setQuantity] = useState("");
  const [campaigns, setCampaigns] = useState([]);
  const [campaignId, setCampaignId] = useState("");
  const [loading, setLoading] = useState(false);
  const [otherType, setOtherType] = useState("");
  const [step, setStep] = useState(1);
  const [errors, setErrors] = useState({});
  const otherTypePattern = /^(?=.*[A-Za-z])[A-Za-z\s]+$/;

  useEffect(() => {
    const fetchCampaigns = async () => {
      try {
        const res = await axios.get(`${API_BASE_URL}/api/campaigns?active=true`);
        setCampaigns(Array.isArray(res.data) ? res.data : []);
      } catch (err) {
        // silent
      }
    };
    fetchCampaigns();
  }, []);

  // Validation functions
  const validateForm = () => {
    const newErrors = {};

    // Validate quantity - must be positive number
    if (!quantity || quantity.trim() === '') {
      newErrors.quantity = 'Quantity is required';
    } else {
      const qty = parseFloat(quantity);
      if (isNaN(qty) || qty <= 0) {
        newErrors.quantity = 'Quantity must be a positive number';
      }
    }

    // Validate other type if selected
    if (type === 'others' && (!otherType || otherType.trim() === '')) {
      newErrors.otherType = 'Please specify what you are donating';
    } else if (type === 'others' && !otherTypePattern.test(otherType.trim())) {
      newErrors.otherType = 'Only alphabets are allowed (no numbers or special characters)';
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleQuantityChange = (e) => {
    const value = e.target.value;
    // Only allow positive numbers and decimal point
    if (value === '' || (/^\d*\.?\d*$/.test(value) && parseFloat(value) >= 0)) {
      setQuantity(value);
      // Clear quantity error if valid
      if (errors.quantity) {
        setErrors(prev => ({ ...prev, quantity: '' }));
      }
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    // Validate form before submission
    if (!validateForm()) {
      return;
    }

    try {
      const storedUser = localStorage.getItem("user");
      if (!storedUser) return alert("You must be logged in to donate.");

      const { token } = JSON.parse(storedUser);
      if (!token) return alert("Invalid session. Please log in again.");

      setLoading(true);

      // Prepare request body
      const body = {
        type,
        ...(type === "others" && otherType ? { customType: otherType.trim() } : {}),
        quantity: parseFloat(quantity)
      };

      if (campaignId) body.campaignId = campaignId;

      const res = await axios.post(
        `${API_BASE_URL}/api/donations`,
        body,
        { headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" } }
      );

      // Notify parent (DonorPage)
      if (onDonationSubmit) {
        const created = res.data.donation || res.data;
        onDonationSubmit(created);
        try {
          localStorage.setItem('donationCreated', JSON.stringify({ id: created._id || null, time: Date.now() }));
        } catch (e) {
          // ignore localStorage errors
        }
      }

      // Reset form fields
      setQuantity("");
      setOtherType("");
      setType("clothes");
      setCampaignId("");
      setStep(1);
      setErrors({});
    } catch (err) {
      const errorMessage = err.response?.data?.message || err.message;
      alert(errorMessage);
    } finally {
      setLoading(false);
    }
  };

  const donationTypes = [
    {
      value: "clothes",
      label: "Clothing",
      icon: <ShoppingBag className="w-6 h-6" />,
      color: "from-blue-50 to-blue-100 border-blue-200",
      bgColor: "bg-gradient-to-br from-blue-500 to-blue-600",
      iconColor: "text-blue-600"
    },
    {
      value: "books",
      label: "Books",
      icon: <BookOpen className="w-6 h-6" />,
      color: "from-emerald-50 to-emerald-100 border-emerald-200",
      bgColor: "bg-gradient-to-br from-emerald-500 to-emerald-600",
      iconColor: "text-emerald-600"
    },
    {
      value: "food",
      label: "Food",
      icon: <Utensils className="w-6 h-6" />,
      color: "from-amber-50 to-amber-100 border-amber-200",
      bgColor: "bg-gradient-to-br from-amber-500 to-amber-600",
      iconColor: "text-amber-600"
    },
    {
      value: "money",
      label: "Money",
      icon: <IndianRupee className="w-6 h-6" />,
      color: "from-green-50 to-green-100 border-green-200",
      bgColor: "bg-gradient-to-br from-green-500 to-green-600",
      iconColor: "text-green-600"
    },
    {
      value: "others",
      label: "Other",
      icon: <Box className="w-6 h-6" />,
      color: "from-purple-50 to-purple-100 border-purple-200",
      bgColor: "bg-gradient-to-br from-purple-500 to-purple-600",
      iconColor: "text-purple-600"
    },
  ];

  const getCurrentTypeColor = () => {
    const currentType = donationTypes.find(item => item.value === type);
    return currentType ? currentType.color : "from-purple-50 to-purple-100 border-purple-200";
  };

  const handleTypeChange = (selectedType) => {
    setType(selectedType);
    if (selectedType !== "others") {
      setOtherType("");
    }
    setStep(2);
  };

  const nextStep = () => {
    if (step === 2) {
      // Validate before moving to final step
      const newErrors = {};

      if (!quantity || quantity.trim() === '') {
        newErrors.quantity = 'Quantity is required';
      } else {
        const qty = parseFloat(quantity);
        if (isNaN(qty) || qty <= 0) {
          newErrors.quantity = 'Quantity must be a positive number';
        }
      }

      if (type === 'others' && (!otherType || otherType.trim() === '')) {
        newErrors.otherType = 'Please specify what you are donating';
      } else if (type === 'others' && !otherTypePattern.test(otherType.trim())) {
        newErrors.otherType = 'Only alphabets are allowed (no numbers or special characters)';
      }

      setErrors(newErrors);

      if (Object.keys(newErrors).length > 0) {
        return; // Don't proceed if there are errors
      }
    }

    if (step < 3) setStep(step + 1);
  };

  const prevStep = () => {
    if (step > 1) setStep(step - 1);
  };

  return (
    <div className="w-full">
      <div className="bg-gradient-to-br from-gray-50 to-white rounded-2xl shadow-xl border border-gray-200 overflow-hidden w-full">
        {/* Header - Progress Steps */}
        <div className="px-8 pt-6 pb-4 border-b border-gray-200">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
            <div className="flex items-center gap-4">
              <div className="p-3 bg-gradient-to-br from-purple-500 to-purple-600 rounded-xl shadow-lg">
                <Gift className="w-7 h-7 text-white" />
              </div>
              <div>
                <h2 className="text-2xl font-bold text-gray-900">Make a Donation</h2>
                <p className="text-gray-600">Complete all steps to submit your donation</p>
              </div>
            </div>

            {/* Progress Steps */}
            <div className="flex items-center gap-2">
              {[1, 2, 3].map((s) => (
                <div key={s} className="flex items-center">
                  <div className={`w-10 h-10 rounded-full flex items-center justify-center text-base font-medium shadow-sm
                    ${step >= s ? 'bg-gradient-to-br from-purple-600 to-purple-700 text-white' : 'bg-gray-100 text-gray-500'}`}>
                    {s}
                  </div>
                  {s < 3 && (
                    <div className={`w-8 h-1 mx-2 ${step > s ? 'bg-gradient-to-r from-purple-600 to-purple-700' : 'bg-gray-200'}`} />
                  )}
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Main Content - Horizontal Layout */}
        <div className="p-0">
          <form onSubmit={handleSubmit}>
            {/* Step 1: Type Selection */}
            <AnimatePresence mode="wait">
              {step === 1 && (
                <motion.div
                  key="step1"
                  initial={{ opacity: 0, x: -20 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: 20 }}
                  className="p-8"
                >
                  <div className="mb-8">
                    <div className="flex items-center justify-between mb-6">
                      <h3 className="text-xl font-semibold text-gray-900 flex items-center gap-3">
                        <Package className="w-6 h-6 text-purple-600" />
                        What are you donating?
                      </h3>
                      <span className="text-sm text-purple-600 bg-purple-50 px-3 py-1 rounded-full font-medium">
                        Step 1: Select Type
                      </span>
                    </div>

                    <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
                      {donationTypes.map((item) => (
                        <motion.button
                          key={item.value}
                          type="button"
                          onClick={() => handleTypeChange(item.value)}
                          whileHover={{ scale: 1.05, y: -2 }}
                          whileTap={{ scale: 0.98 }}
                          className={`p-5 rounded-xl border-2 transition-all duration-300 flex flex-col items-center gap-4
                            ${type === item.value
                              ? 'bg-white border-purple-400 shadow-lg shadow-purple-100'
                              : 'bg-white border-gray-200 hover:border-gray-300 hover:shadow-md'
                            }`}
                        >
                          <div className={`p-4 rounded-lg ${type === item.value ? item.bgColor : 'bg-gray-100'} transition-all duration-300`}>
                            <div className={type === item.value ? 'text-white' : item.iconColor}>
                              {item.icon}
                            </div>
                          </div>
                          <span className="text-sm font-semibold text-gray-900">{item.label}</span>
                        </motion.button>
                      ))}
                    </div>
                  </div>

                  <div className="flex justify-end">
                    <button
                      type="button"
                      onClick={nextStep}
                      disabled={!type}
                      className="px-8 py-3 bg-gradient-to-r from-purple-600 to-purple-700 text-white rounded-xl font-semibold 
                        disabled:opacity-50 disabled:cursor-not-allowed hover:from-purple-700 hover:to-purple-800 transition-all shadow-md"
                    >
                      Continue to Details
                      <ChevronRight className="w-5 h-5 inline ml-2" />
                    </button>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>

            {/* Step 2: Quantity & Other Type */}
            <AnimatePresence mode="wait">
              {step === 2 && (
                <motion.div
                  key="step2"
                  initial={{ opacity: 0, x: -20 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: 20 }}
                  className="p-8"
                >
                  <div className="mb-8">
                    <div className="flex items-center justify-between mb-6">
                      <div className="flex items-center gap-4">
                        <button
                          type="button"
                          onClick={prevStep}
                          className="p-2 text-gray-600 hover:text-gray-900 hover:bg-gray-100 rounded-lg transition-colors"
                        >
                          ←
                        </button>
                        <h3 className="text-xl font-semibold text-gray-900 flex items-center gap-3">
                          <Hash className="w-6 h-6 text-purple-600" />
                          Donation Details
                        </h3>
                      </div>
                      <span className="text-sm text-purple-600 bg-purple-50 px-3 py-1 rounded-full font-medium">
                        Step 2: Enter Details
                      </span>
                    </div>

                    <div className="grid lg:grid-cols-2 gap-8">
                      {/* Left Column - Other Type & Quantity */}
                      <div className="space-y-6">
                        {/* Other Type Input */}
                        <AnimatePresence>
                          {type === "others" && (
                            <motion.div
                              initial={{ opacity: 0, height: 0 }}
                              animate={{ opacity: 1, height: "auto" }}
                              exit={{ opacity: 0, height: 0 }}
                              className="mb-4"
                            >
                              <label className="block text-base font-medium text-gray-900 mb-3">
                                Specify Donation Type
                              </label>
                              <input
                                type="text"
                                value={otherType}
                                onChange={(e) => {
                                  const value = e.target.value;
                                  if (/^[A-Za-z\s]*$/.test(value)) {
                                    setOtherType(value);
                                    // Clear error if valid while typing
                                    if (errors.otherType) {
                                      setErrors(prev => ({ ...prev, otherType: '' }));
                                    }
                                  }
                                }}
                                placeholder="e.g., Electronics, Furniture, Medical Supplies..."
                                className={`w-full p-4 rounded-xl border-2 bg-white focus:ring-4 outline-none transition-all
                                  ${errors.otherType
                                    ? 'border-red-500 focus:border-red-500 focus:ring-red-100'
                                    : 'border-gray-300 focus:border-purple-500 focus:ring-purple-100'
                                  }`}
                                required={type === "others"}
                              />
                              {errors.otherType && (
                                <div className="mt-2 text-sm text-red-600 bg-red-50 px-3 py-2 rounded-lg">
                                  <AlertCircle className="w-4 h-4 inline mr-1" />
                                  {errors.otherType}
                                </div>
                              )}
                              <p className="text-sm text-gray-500 mt-2">
                                Please specify what you're donating
                              </p>
                            </motion.div>
                          )}
                        </AnimatePresence>

                        {/* Quantity Input */}
                        <div>
                          <label className="block text-base font-medium text-gray-900 mb-3">
                            Quantity
                          </label>
                          <div className="relative">
                            <input
                              type="number"
                              value={quantity}
                              onChange={handleQuantityChange}
                              required
                              min="0.01"
                              step="0.01"
                              placeholder="Enter quantity"
                              className={`w-full p-4 pl-14 rounded-xl border-2 bg-white focus:ring-4 outline-none transition-all text-lg
                                ${errors.quantity
                                  ? 'border-red-500 focus:border-red-500 focus:ring-red-100'
                                  : 'border-gray-300 focus:border-purple-500 focus:ring-purple-100'
                                }`}
                            />
                            <div className="absolute left-4 top-1/2 transform -translate-y-1/2 text-gray-400">
                              <Target className="w-6 h-6" />
                            </div>
                            <div className="absolute right-4 top-1/2 transform -translate-y-1/2">
                              <span className="text-base font-medium text-gray-500">
                                {type === "money" ? "INR" : "units"}
                              </span>
                            </div>
                          </div>
                          {errors.quantity && (
                            <div className="mt-2 text-sm text-red-600 bg-red-50 px-3 py-2 rounded-lg">
                              <AlertCircle className="w-4 h-4 inline mr-1" />
                              {errors.quantity}
                            </div>
                          )}
                          {quantity && !errors.quantity && (
                            <div className="mt-4 text-base text-purple-700 font-semibold bg-purple-50 px-4 py-3 rounded-lg">
                              Selected: {quantity} {type === "money" ? "rupees" : "items"}
                            </div>
                          )}
                        </div>
                      </div>

                      {/* Right Column - Preview */}
                      <div className="bg-gradient-to-br from-gray-50 to-white border border-gray-200 rounded-xl p-6">
                        <h4 className="text-lg font-semibold text-gray-900 mb-4">Current Selection</h4>
                        <div className="space-y-4">
                          <div className="flex items-center gap-4 p-4 bg-white rounded-lg border border-gray-100">
                            <div className="p-3 bg-purple-100 rounded-lg">
                              <ShoppingBag className="w-6 h-6 text-purple-600" />
                            </div>
                            <div>
                              <div className="text-sm text-gray-500">Donation Type</div>
                              <div className="font-semibold text-gray-900">
                                {type === "others" && otherType ? otherType : type}
                              </div>
                            </div>
                          </div>
                          <div className="flex items-center gap-4 p-4 bg-white rounded-lg border border-gray-100">
                            <div className="p-3 bg-blue-100 rounded-lg">
                              <Hash className="w-6 h-6 text-blue-600" />
                            </div>
                            <div>
                              <div className="text-sm text-gray-500">Quantity</div>
                              <div className="font-semibold text-gray-900">
                                {quantity ? `${quantity} ${type === "money" ? "INR" : "units"}` : "Not specified"}
                              </div>
                            </div>
                          </div>
                          <div className="p-4 bg-gradient-to-r from-purple-50 to-purple-100 border border-purple-200 rounded-lg">
                            <h5 className="font-medium text-purple-900 mb-2">Next Step</h5>
                            <p className="text-sm text-purple-800">
                              Continue to select a campaign and submit your donation
                            </p>
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>

                  <div className="flex justify-between items-center pt-6 border-t border-gray-200">
                    <button
                      type="button"
                      onClick={prevStep}
                      className="px-6 py-3 border-2 border-gray-300 text-gray-700 rounded-xl font-semibold hover:bg-gray-50 transition-colors"
                    >
                      ← Back to Type
                    </button>
                    <button
                      type="button"
                      onClick={nextStep}
                      disabled={!quantity || (type === "others" && !otherType)}
                      className="px-8 py-3 bg-gradient-to-r from-purple-600 to-purple-700 text-white rounded-xl font-semibold 
                        disabled:opacity-50 disabled:cursor-not-allowed hover:from-purple-700 hover:to-purple-800 transition-all shadow-md"
                    >
                      Continue to Final Step
                      <ChevronRight className="w-5 h-5 inline ml-2" />
                    </button>
                    {errors.quantity && (
                      <div className="mt-2 text-sm text-red-600">
                        {errors.quantity}
                      </div>
                    )}
                    {errors.otherType && (
                      <div className="mt-2 text-sm text-red-600">
                        {errors.otherType}
                      </div>
                    )}
                  </div>
                </motion.div>
              )}
            </AnimatePresence>

            {/* Step 3: Campaign & Submit */}
            <AnimatePresence mode="wait">
              {step === 3 && (
                <motion.div
                  key="step3"
                  initial={{ opacity: 0, x: -20 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: 20 }}
                  className="p-8"
                >
                  <div className="mb-8">
                    <div className="flex items-center justify-between mb-6">
                      <div className="flex items-center gap-4">
                        <button
                          type="button"
                          onClick={prevStep}
                          className="p-2 text-gray-600 hover:text-gray-900 hover:bg-gray-100 rounded-lg transition-colors"
                        >
                          ←
                        </button>
                        <h3 className="text-xl font-semibold text-gray-900 flex items-center gap-3">
                          <Calendar className="w-6 h-6 text-purple-600" />
                          Finalize Your Donation
                        </h3>
                      </div>
                      <span className="text-sm text-purple-600 bg-purple-50 px-3 py-1 rounded-full font-medium">
                        Step 3: Review & Submit
                      </span>
                    </div>

                    <div className="grid lg:grid-cols-2 gap-8">
                      {/* Left Column - Campaign & Summary */}
                      <div className="space-y-6">
                        {/* Campaign Selection */}
                        <div>
                          <label className="block text-base font-medium text-gray-900 mb-3">
                            Select Campaign (Optional)
                          </label>
                          <select
                            value={campaignId}
                            onChange={(e) => setCampaignId(e.target.value)}
                            className="w-full p-4 rounded-xl border-2 border-gray-300 bg-white focus:border-purple-500 focus:ring-4 focus:ring-purple-100 outline-none transition-all appearance-none text-lg"
                          >
                            <option value="">-- No specific campaign --</option>
                            {campaigns.map(c => (
                              <option key={c._id} value={c._id}>
                                {c.title}
                                {c.isEmergency ? ' 🚨 (Urgent)' : ''}
                              </option>
                            ))}
                          </select>
                          {campaigns.filter(c => c.isEmergency).length > 0 && (
                            <div className="flex items-center gap-3 mt-3 text-base text-amber-700 bg-amber-50 px-4 py-3 rounded-lg">
                              <AlertCircle className="w-5 h-5" />
                              {campaigns.filter(c => c.isEmergency).length} urgent campaigns need your help
                            </div>
                          )}
                        </div>

                        {/* Summary Card */}
                        <div className="bg-gradient-to-br from-gray-50 to-white border-2 border-gray-200 rounded-xl p-6 shadow-sm">
                          <h4 className="text-lg font-semibold text-gray-900 mb-4">Donation Summary</h4>
                          <div className="space-y-4">
                            <div className="flex justify-between items-center py-3 border-b border-gray-100">
                              <div className="text-gray-600">Type</div>
                              <div className="font-semibold text-gray-900">
                                {type === "others" && otherType ? otherType : type}
                              </div>
                            </div>
                            <div className="flex justify-between items-center py-3 border-b border-gray-100">
                              <div className="text-gray-600">Quantity</div>
                              <div className="font-semibold text-gray-900">
                                {quantity} {type === "money" ? "INR" : "units"}
                              </div>
                            </div>
                            {campaignId && (
                              <div className="flex justify-between items-center py-3">
                                <div className="text-gray-600">Campaign</div>
                                <div className="font-semibold text-gray-900 truncate max-w-xs">
                                  {campaigns.find(c => c._id === campaignId)?.title}
                                </div>
                              </div>
                            )}
                          </div>
                        </div>
                      </div>

                      {/* Right Column - Benefits & Submit */}
                      <div className="space-y-6">
                        <div className="bg-gradient-to-br from-purple-50 to-purple-100 border border-purple-200 rounded-xl p-6">
                          <h4 className="text-lg font-semibold text-purple-900 mb-4">Your Impact</h4>
                          <div className="space-y-4">
                            <div className="flex items-center gap-4">
                              <div className="p-3 bg-white rounded-lg">
                                <Heart className="w-6 h-6 text-purple-600" />
                              </div>
                              <div>
                                <div className="font-medium text-gray-900">Help Those in Need</div>
                                <div className="text-sm text-gray-600">Your donation directly supports communities</div>
                              </div>
                            </div>
                            <div className="flex items-center gap-4">
                              <div className="p-3 bg-white rounded-lg">
                                <Shield className="w-6 h-6 text-purple-600" />
                              </div>
                              <div>
                                <div className="font-medium text-gray-900">100% Secure</div>
                                <div className="text-sm text-gray-600">Encrypted and protected submission</div>
                              </div>
                            </div>
                            <div className="flex items-center gap-4">
                              <div className="p-3 bg-white rounded-lg">
                                <Users className="w-6 h-6 text-purple-600" />
                              </div>
                              <div>
                                <div className="font-medium text-gray-900">Community Verified</div>
                                <div className="text-sm text-gray-600">Volunteers ensure proper distribution</div>
                              </div>
                            </div>
                          </div>
                        </div>

                        {/* Submit Section */}
                        <div className="bg-gradient-to-br from-green-50 to-emerald-50 border border-green-200 rounded-xl p-6">
                          <h4 className="text-lg font-semibold text-gray-900 mb-3">Ready to Submit?</h4>
                          <p className="text-gray-600 mb-4">
                            Click below to complete your donation and make a difference
                          </p>
                          <button
                            type="submit"
                            disabled={loading || (type === "others" && !otherType) || !quantity}
                            className="w-full py-4 bg-gradient-to-r from-green-600 to-emerald-600 hover:from-green-700 hover:to-emerald-700 
                              text-white rounded-xl font-semibold flex items-center justify-center gap-3 disabled:opacity-50 disabled:cursor-not-allowed transition-all shadow-lg text-lg"
                          >
                            {loading ? (
                              <>
                                <div className="w-6 h-6 border-3 border-white border-t-transparent rounded-full animate-spin" />
                                Processing...
                              </>
                            ) : (
                              <>
                                <CheckCircle className="w-6 h-6" />
                                Submit Donation
                              </>
                            )}
                          </button>
                          {(type === "others" && !otherType) && (
                            <div className="mt-4 text-center">
                              <p className="text-sm text-amber-600 bg-amber-50 px-3 py-2 rounded-lg">
                                ⚠️ Please specify what you're donating
                              </p>
                            </div>
                          )}
                          {!quantity && (
                            <div className="mt-4 text-center">
                              <p className="text-sm text-amber-600 bg-amber-50 px-3 py-2 rounded-lg">
                                ⚠️ Please enter a valid quantity
                              </p>
                            </div>
                          )}
                          {(errors.quantity || errors.otherType) && (
                            <div className="mt-4 text-center">
                              <p className="text-sm text-red-600 bg-red-50 px-3 py-2 rounded-lg">
                                ⚠️ Please fix the errors above before submitting
                              </p>
                            </div>
                          )}
                        </div>
                      </div>
                    </div>
                  </div>

                  <div className="flex justify-between items-center pt-6 border-t border-gray-200">
                    <button
                      type="button"
                      onClick={prevStep}
                      className="px-6 py-3 border-2 border-gray-300 text-gray-700 rounded-xl font-semibold hover:bg-gray-50 transition-colors"
                    >
                      ← Back to Details
                    </button>
                    <div className="flex items-center gap-3 text-sm text-gray-600">
                      <div className="w-2 h-2 bg-green-500 rounded-full animate-pulse"></div>
                      Secure and encrypted submission
                    </div>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </form>
        </div>
      </div>
    </div>
  );
} 0.
