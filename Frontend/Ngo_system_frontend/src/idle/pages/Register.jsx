/* eslint-disable no-unused-vars */
import { useState } from "react";
import axios from "axios";
import { API_BASE_URL } from '../../utils/apiBase';
import {
  AiOutlineUser,
  AiOutlineUsergroupAdd,
  AiOutlineSafetyCertificate,
  AiOutlineMail,
  AiOutlineLock,
  AiOutlineEye,
  AiOutlineEyeInvisible,
  AiOutlinePhone,
  AiOutlineEnvironment,
  AiOutlineGlobal,
  AiOutlineIdcard,
  AiOutlineCheckCircle,
  AiOutlineInfoCircle,
  AiOutlineClose
} from "react-icons/ai";
import { motion, AnimatePresence } from "framer-motion";
import { MdBusiness, MdOutlineWorkspacePremium } from "react-icons/md";
import { BsPeople, BsBuilding, BsShieldCheck, BsGlobe2 } from "react-icons/bs";
import { FaLeaf, FaHandsHelping, FaDonate, FaRocket } from "react-icons/fa";
import { TbHeartHandshake } from "react-icons/tb";

// Toast Component
const Toast = ({ message, type, onClose }) => {
  const icons = {
    success: <AiOutlineCheckCircle className="text-2xl text-green-500" />,
    error: <AiOutlineInfoCircle className="text-2xl text-red-500" />,
    info: <AiOutlineInfoCircle className="text-2xl text-blue-500" />
  };

  const bgColors = {
    success: "bg-gradient-to-r from-green-50 to-emerald-50 border-l-4 border-green-500",
    error: "bg-gradient-to-r from-red-50 to-pink-50 border-l-4 border-red-500",
    info: "bg-gradient-to-r from-blue-50 to-cyan-50 border-l-4 border-blue-500"
  };

  return (
    <motion.div
      initial={{ opacity: 0, x: 100 }}
      animate={{ opacity: 1, x: 0 }}
      exit={{ opacity: 0, x: 100 }}
      className={`fixed top-6 right-6 ${bgColors[type]} rounded-xl shadow-2xl p-4 min-w-[320px] max-w-md z-50 backdrop-blur-sm`}
    >
      <div className="flex items-start gap-3">
        {icons[type]}
        <div className="flex-1">
          <p className="text-gray-900 font-medium">{type === "success" ? "Success!" : "Notice"}</p>
          <p className="text-gray-700 text-sm mt-1">{message}</p>
        </div>
        <button
          onClick={onClose}
          className="text-gray-400 hover:text-gray-700 transition-colors"
        >
          <AiOutlineClose />
        </button>
      </div>
      {/* Progress bar */}
      <motion.div
        initial={{ scaleX: 1 }}
        animate={{ scaleX: 0 }}
        transition={{ duration: 5, ease: "linear" }}
        className="h-1 bg-gradient-to-r from-green-400 to-emerald-400 rounded-full mt-2 origin-left"
      />
    </motion.div>
  );
};

function Register() {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [phone, setPhone] = useState("");
  const [location, setLocation] = useState("");
  const [role, setRole] = useState("Donor");
  const [showPassword, setShowPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [toast, setToast] = useState(null);
  const [organizationName, setOrganizationName] = useState("");
  const [organizationType, setOrganizationType] = useState("");
  // OTP state for registration verification
  const [otpStage, setOtpStage] = useState(false);
  const [otpCode, setOtpCode] = useState("");
  const [isVerifyingOtp, setIsVerifyingOtp] = useState(false);

  const showToast = (message, type = "info") => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 5000);
  };

  const handleSignup = async (e) => {
    e.preventDefault();

    const trimmedName = name.trim();
    if (!/^(?=.*[A-Za-z])[A-Za-z\s]+$/.test(trimmedName)) {
      showToast("Name must contain only alphabets", "error");
      return;
    }

    if ((role === "Donor" || role === "Volunteer") && !/^\d{10}$/.test(phone.trim())) {
      showToast("Phone number must be exactly 10 digits", "error");
      return;
    }

    setIsLoading(true);
    try {
      // ✅ Send phone & location only if role is Donor or Volunteer
      const payload = role === "Admin"
        ? { name: trimmedName, email, password, role }
        : { name: trimmedName, email, password, role, phone, location };

      const res = await axios.post(`${API_BASE_URL}/api/auth/register`, payload);
      // If backend gating is enabled, it won't return a token.
      if (res?.data?.token) {
        localStorage.setItem(
          "user",
          JSON.stringify({
            token: res.data.token,
            role: res.data.role ?? role,
            name: res.data.name ?? trimmedName,
            id: res.data.id,
          })
        );
        showToast(`Account created successfully! Welcome as a ${role}`, "success");
        // Reset form
        setName("");
        setEmail("");
        setPassword("");
        setPhone("");
        setLocation("");
        setOrganizationName("");
        setOrganizationType("");
      } else {
        // Expect message: Registration OTP sent. Move to OTP stage.
        setOtpStage(true);
        showToast(res?.data?.message || "OTP sent to your email. Please verify.", "info");
      }

    } catch (error) {
      showToast(error.response?.data?.message || "Signup failed. Please try again.", "error");
    } finally {
      setIsLoading(false);
    }
  };

  const handleVerifyRegisterOtp = async () => {
    if (!email || !otpCode) {
      showToast("Please enter the OTP sent to your email.", "error");
      return;
    }
    setIsVerifyingOtp(true);
    try {
      const res = await axios.post(`${API_BASE_URL}/api/auth/verify-register-otp`, { email, otp: otpCode });
      if (res?.data?.token) {
        localStorage.setItem(
          "user",
          JSON.stringify({
            token: res.data.token,
            role: res.data.role ?? role,
            name: res.data.name ?? name,
            id: res.data.id,
          })
        );
        showToast("Account verified successfully! You're all set.", "success");
        // Clear OTP stage and form
        setOtpStage(false);
        setOtpCode("");
        setPassword("");
      } else {
        showToast("Verification failed. Please try again.", "error");
      }
    } catch (error) {
      showToast(error.response?.data?.message || "Invalid or expired OTP.", "error");
    } finally {
      setIsVerifyingOtp(false);
    }
  };

  const roles = [
    {
      value: "Donor",
      label: "Donor",
      icon: <FaDonate className="text-xl" />,
      color: "from-emerald-500 to-green-600",
      bgColor: "bg-gradient-to-r from-emerald-500/10 to-green-600/10",
      iconColor: "text-emerald-400",
      badge: "Supporter"
    },
    {
      value: "Volunteer",
      label: "Volunteer",
      icon: <FaHandsHelping className="text-xl" />,
      description: "Join volunteer programs and help communities",
      color: "from-orange-500 to-amber-500",
      bgColor: "bg-gradient-to-r from-orange-500/10 to-amber-500/10",
      iconColor: "text-orange-400",
      badge: "Helper"
    },
    {
      value: "Admin",
      label: "NGO Admin",
      icon: <BsBuilding className="text-xl" />,
      description: "Manage NGO operations and campaigns",
      color: "from-green-600 to-emerald-600",
      bgColor: "bg-gradient-to-r from-green-600/10 to-emerald-600/10",
      iconColor: "text-green-400",
      badge: "Leader"
    },
    {
      value: "Partner",
      label: "Partner",
      icon: <AiOutlineGlobal className="text-xl" />,
      description: "Corporate or institutional partners",
      color: "from-amber-500 to-yellow-500",
      bgColor: "bg-gradient-to-r from-amber-500/10 to-yellow-500/10",
      iconColor: "text-amber-400",
      badge: "Collaborator"
    }
  ];

  // Removed unused selectedRole

  return (
    <div className="flex justify-center items-center min-h-screen bg-gradient-to-br from-emerald-50 via-white to-amber-50/30 p-4 relative overflow-hidden">
      {/* Enhanced Background Animation */}
      <div className="absolute inset-0 overflow-hidden">
        {/* Floating Elements */}
        <div className="absolute top-1/4 left-1/4">
          <motion.div
            className="w-64 h-64 bg-gradient-to-br from-emerald-200/30 to-green-300/20 rounded-3xl blur-3xl"
            animate={{
              rotate: 360,
              borderRadius: ["30%", "50%", "30%"]
            }}
            transition={{
              duration: 20,
              repeat: Infinity,
              ease: "linear"
            }}
          />
        </div>

        <div className="absolute bottom-1/3 right-1/4">
          <motion.div
            className="w-96 h-96 bg-gradient-to-br from-amber-200/30 to-orange-300/20 rounded-3xl blur-3xl"
            animate={{
              rotate: -360,
              borderRadius: ["50%", "30%", "50%"]
            }}
            transition={{
              duration: 25,
              repeat: Infinity,
              ease: "linear"
            }}
          />
        </div>

        {/* Animated Dots Pattern */}
        <div className="absolute inset-0 opacity-30">
          {[...Array(30)].map((_, i) => (
            <motion.div
              key={i}
              className="absolute w-2 h-2 bg-emerald-400/20 rounded-full"
              style={{
                left: `${Math.random() * 100}%`,
                top: `${Math.random() * 100}%`,
              }}
              animate={{
                y: [0, -20, 0],
                opacity: [0.3, 0.8, 0.3],
                scale: [1, 1.2, 1]
              }}
              transition={{
                duration: 3 + Math.random() * 3,
                repeat: Infinity,
                delay: Math.random() * 2
              }}
            />
          ))}
        </div>

        {/* Geometric Pattern */}
        <div className="absolute inset-0 opacity-5">
          <div className="absolute top-0 left-0 w-full h-full"
            style={{
              backgroundImage: `radial-gradient(circle at 25% 25%, rgba(16, 185, 129, 0.1) 2px, transparent 2px),
                                radial-gradient(circle at 75% 75%, rgba(245, 158, 11, 0.1) 2px, transparent 2px)`,
              backgroundSize: '60px 60px',
            }}
          />
        </div>
      </div>

      {/* Toast Notifications */}
      <AnimatePresence>
        {toast && (
          <Toast
            message={toast.message}
            type={toast.type}
            onClose={() => setToast(null)}
          />
        )}
      </AnimatePresence>

      <motion.div
        initial={{ opacity: 0, scale: 0.95 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ duration: 0.5 }}
        className="w-full max-w-6xl z-10"
      >
        {/* Main Container with Glass Effect */}
        <div className="grid lg:grid-cols-3 gap-8">
          {/* Left Panel - Branding & Info */}
          <motion.div
            initial={{ opacity: 0, x: -50 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ delay: 0.2 }}
            className="lg:col-span-1"
          >
            <div className="bg-white/95 backdrop-blur-xl rounded-3xl shadow-2xl p-8 h-full border border-emerald-100/50 relative overflow-hidden group">
              {/* Decorative Corner */}
              <div className="absolute top-0 right-0 w-32 h-32 bg-gradient-to-br from-emerald-500/5 to-transparent rounded-tr-3xl" />
              <div className="absolute bottom-0 left-0 w-32 h-32 bg-gradient-to-tr from-amber-500/5 to-transparent rounded-bl-3xl" />

              {/* Logo/Brand */}
              <div className="flex items-center gap-4 mb-8 relative">
                <motion.div
                  className="p-3 rounded-2xl bg-gradient-to-r from-emerald-500 to-green-600 shadow-lg group-hover:shadow-xl transition-all duration-300"
                  whileHover={{ rotate: 15 }}
                >
                  <FaLeaf className="text-2xl text-white" />
                </motion.div>
                <div>
                  <h1 className="text-2xl font-bold bg-gradient-to-r from-emerald-700 to-green-800 bg-clip-text text-transparent">
                    ImpactConnect
                  </h1>
                  <p className="text-sm text-emerald-600/80 font-medium">Global NGO Network</p>
                </div>
              </div>

              {/* Welcome Message */}
              <div className="mb-8">
                <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-gradient-to-r from-emerald-100 to-amber-100 border border-emerald-200 mb-4">
                  <FaRocket className="text-emerald-600 text-sm" />
                  <span className="text-xs font-medium text-emerald-700">Join the Movement</span>
                </div>
                <h2 className="text-3xl font-bold text-emerald-900 mb-3 leading-tight">
                  Create Impact <span className="text-amber-600">Together</span>
                </h2>
                <p className="text-emerald-700/80 mb-6 leading-relaxed">
                  Connect with thousands of NGOs, passionate volunteers, and dedicated donors worldwide to drive meaningful social change.
                </p>
              </div>

              {/* Role Selection */}
              <div className="mb-8">
                <div className="flex items-center gap-2 mb-4">
                  <div className="p-2 rounded-lg bg-gradient-to-r from-emerald-100 to-green-100">
                    <AiOutlineIdcard className="text-lg text-emerald-600" />
                  </div>
                  <h3 className="text-lg font-semibold text-emerald-900">Choose Your Impact Role</h3>
                </div>

                <div className="space-y-3">
                  {roles.map((r) => (
                    <motion.button
                      key={r.value}
                      type="button"
                      onClick={() => setRole(r.value)}
                      className={`w-full p-4 rounded-xl transition-all duration-300 flex items-center gap-4 relative overflow-hidden group ${role === r.value
                        ? `shadow-lg ${r.bgColor} border border-white`
                        : "bg-white/80 border border-emerald-100 hover:bg-white hover:shadow-md"
                        }`}
                      whileHover={{ scale: 1.01 }}
                      whileTap={{ scale: 0.99 }}
                    >
                      {/* Background glow on selection */}
                      {role === r.value && (
                        <div className="absolute inset-0 bg-gradient-to-r from-white/30 to-transparent" />
                      )}

                      <div className={`p-3 rounded-xl shadow-sm ${role === r.value ? `bg-gradient-to-r ${r.color}` : "bg-gradient-to-br from-white to-emerald-50"}`}>
                        <div className={`text-lg ${role === r.value ? "text-white" : r.iconColor}`}>
                          {r.icon}
                        </div>
                      </div>

                      <div className="text-left flex-1">
                        <div className="flex items-center justify-between">
                          <span className={`font-semibold ${role === r.value ? "text-emerald-900" : "text-emerald-800"}`}>
                            {r.label}
                          </span>
                          <span className={`text-xs px-2 py-1 rounded-full ${role === r.value ? 'bg-white text-emerald-700' : 'bg-emerald-100 text-emerald-600'}`}>
                            {r.badge}
                          </span>
                        </div>
                        <p className="text-sm text-emerald-600/70 mt-1">
                          {r.description}
                        </p>
                      </div>

                      {role === r.value && (
                        <motion.div
                          initial={{ scale: 0 }}
                          animate={{ scale: 1 }}
                          className="text-emerald-500 ml-2"
                        >
                          <AiOutlineCheckCircle className="text-xl" />
                        </motion.div>
                      )}
                    </motion.button>
                  ))}
                </div>
              </div>

              {/* Stats */}
              <div className="grid grid-cols-2 gap-4 p-5 bg-gradient-to-br from-white to-emerald-50/50 rounded-2xl border border-emerald-100 shadow-sm mb-6">
                <div className="text-center">
                  <div className="text-2xl font-bold bg-gradient-to-r from-emerald-600 to-green-700 bg-clip-text text-transparent">850+</div>
                  <div className="text-xs text-emerald-600 font-medium">Active NGOs</div>
                </div>
                <div className="text-center">
                  <div className="text-2xl font-bold bg-gradient-to-r from-amber-600 to-orange-600 bg-clip-text text-transparent">25K+</div>
                  <div className="text-xs text-amber-600 font-medium">Volunteers</div>
                </div>
                <div className="text-center col-span-2 pt-3 border-t border-emerald-100">
                  <div className="text-lg font-bold bg-gradient-to-r from-emerald-700 to-amber-700 bg-clip-text text-transparent">$2.5M+</div>
                  <div className="text-xs text-emerald-600 font-medium">Funds Raised</div>
                </div>
              </div>

              {/* Trust Indicators */}
              <div className="space-y-3">
                <div className="flex items-center gap-3 p-3 bg-gradient-to-r from-white to-emerald-50/30 rounded-xl border border-emerald-100">
                  <BsShieldCheck className="text-xl text-emerald-500" />
                  <div>
                    <p className="text-sm font-medium text-emerald-900">Enterprise Security</p>
                    <p className="text-xs text-emerald-600">Bank-level encryption</p>
                  </div>
                </div>
                <div className="flex items-center gap-3 p-3 bg-gradient-to-r from-white to-amber-50/30 rounded-xl border border-amber-100">
                  <BsGlobe2 className="text-xl text-amber-500" />
                  <div>
                    <p className="text-sm font-medium text-amber-900">Global Reach</p>
                    <p className="text-xs text-amber-600">150+ countries covered</p>
                  </div>
                </div>
              </div>
            </div>
          </motion.div>

          {/* Right Panel - Registration Form */}
          <motion.div
            initial={{ opacity: 0, x: 50 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ delay: 0.3 }}
            className="lg:col-span-2"
          >
            <motion.form
              onSubmit={handleSignup}
              className="bg-white/95 backdrop-blur-xl rounded-3xl shadow-2xl p-8 h-full border border-emerald-100/50 relative overflow-hidden"
            >
              {/* Decorative Elements */}
              <div className="absolute top-0 left-0 w-full h-2 bg-gradient-to-r from-emerald-500 via-green-500 to-amber-500" />
              <div className="absolute top-4 right-4 p-2 rounded-full bg-gradient-to-r from-emerald-100 to-amber-100">
                <TbHeartHandshake className="text-lg text-emerald-600" />
              </div>

              {/* Form Header */}
              <div className="flex items-center justify-between mb-8">
                <div>
                  <h2 className="text-2xl font-bold bg-gradient-to-r from-emerald-800 to-green-900 bg-clip-text text-transparent">
                    Create Your Account
                  </h2>
                  <p className="text-emerald-600/80 mt-1">Join our community in just a few steps</p>
                </div>
                <div className="px-4 py-2 rounded-full bg-gradient-to-r from-emerald-500 to-green-600 shadow-lg">
                  <span className="text-sm font-semibold text-white flex items-center gap-2">
                    <MdOutlineWorkspacePremium className="text-white" />
                    {role}
                  </span>
                </div>
              </div>

              {/* Form Content */}
              <div className="grid md:grid-cols-2 gap-6">
                {/* Left Column */}
                <div className="space-y-5">
                  {/* Name */}
                  <div className="group">
                    <label className="block text-sm font-semibold text-emerald-900 mb-2 flex items-center gap-2">
                      <AiOutlineUser className="text-emerald-600" />
                      Full Name
                    </label>
                    <input
                      type="text"
                      placeholder="John Doe"
                      className="w-full px-4 py-3.5 bg-white border border-emerald-100 rounded-xl text-emerald-900 placeholder-emerald-400 focus:outline-none focus:ring-2 focus:ring-emerald-500/30 focus:border-emerald-300 transition-all duration-300 group-hover:border-emerald-300"
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      pattern="[A-Za-z ]+"
                      title="Only alphabets are allowed"
                      required
                    />
                  </div>

                  {/* Email */}
                  <div className="group">
                    <label className="block text-sm font-semibold text-emerald-900 mb-2 flex items-center gap-2">
                      <AiOutlineMail className="text-emerald-600" />
                      Email Address
                    </label>
                    <input
                      type="email"
                      placeholder="john@example.com"
                      className="w-full px-4 py-3.5 bg-white border border-emerald-100 rounded-xl text-emerald-900 placeholder-emerald-400 focus:outline-none focus:ring-2 focus:ring-emerald-500/30 focus:border-emerald-300 transition-all duration-300 group-hover:border-emerald-300"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      disabled={otpStage}
                      required
                    />
                    <p className="text-xs text-emerald-600 mt-2">After signup, we’ll email you a 6-digit OTP to verify your account.</p>
                  </div>

                  {/* Phone & Location for Donor/Volunteer */}
                  {(role === "Donor" || role === "Volunteer") && (
                    <>
                      <div className="group">
                        <label className="block text-sm font-semibold text-emerald-900 mb-2 flex items-center gap-2">
                          <AiOutlinePhone className="text-emerald-600" />
                          Phone Number
                        </label>
                        <input
                          type="tel"
                          placeholder="Enter 10-digit phone number"
                          className="w-full px-4 py-3.5 bg-white border border-emerald-100 rounded-xl text-emerald-900 placeholder-emerald-400 focus:outline-none focus:ring-2 focus:ring-emerald-500/30 focus:border-emerald-300 transition-all duration-300 group-hover:border-emerald-300"
                          value={phone}
                          onChange={(e) => setPhone(e.target.value.replace(/\D/g, "").slice(0, 10))}
                          inputMode="numeric"
                          pattern="[0-9]{10}"
                          maxLength={10}
                          title="Phone number must be exactly 10 digits"
                          required
                        />
                      </div>

                      <div className="group">
                        <label className="block text-sm font-semibold text-emerald-900 mb-2 flex items-center gap-2">
                          <AiOutlineEnvironment className="text-emerald-600" />
                          Location
                        </label>
                        <input
                          type="text"
                          placeholder="City, Country"
                          className="w-full px-4 py-3.5 bg-white border border-emerald-100 rounded-xl text-emerald-900 placeholder-emerald-400 focus:outline-none focus:ring-2 focus:ring-emerald-500/30 focus:border-emerald-300 transition-all duration-300 group-hover:border-emerald-300"
                          value={location}
                          onChange={(e) => setLocation(e.target.value)}
                          required
                        />
                      </div>
                    </>
                  )}
                </div>

                {/* Right Column */}
                <div className="space-y-5">
                  {/* NGO Details for Admin/Partner */}
                  {(role === "Admin" || role === "Partner") && (
                    <motion.div
                      initial={{ opacity: 0, y: 20 }}
                      animate={{ opacity: 1, y: 0 }}
                      className="p-5 rounded-xl bg-gradient-to-br from-emerald-50/50 to-amber-50/50 border border-emerald-100"
                    >
                      <div className="flex items-center gap-2 mb-4">
                        <div className="p-2 rounded-lg bg-gradient-to-r from-emerald-100 to-green-100">
                          <MdBusiness className="text-lg text-emerald-600" />
                        </div>
                        <div>
                          <p className="text-sm font-semibold text-emerald-900">Organization Details</p>
                          <p className="text-xs text-emerald-600">Optional for organization members</p>
                        </div>
                      </div>
                      <div className="space-y-4">
                        <input
                          type="text"
                          placeholder="Organization Name"
                          className="w-full px-4 py-3 bg-white border border-emerald-100 rounded-xl text-emerald-900 placeholder-emerald-400 focus:outline-none focus:ring-2 focus:ring-emerald-500/30 focus:border-emerald-300 transition-all duration-300"
                          value={organizationName}
                          onChange={(e) => setOrganizationName(e.target.value)}
                        />
                        <input
                          type="text"
                          placeholder="Type (e.g., Non-profit, Charity)"
                          className="w-full px-4 py-3 bg-white border border-emerald-100 rounded-xl text-emerald-900 placeholder-emerald-400 focus:outline-none focus:ring-2 focus:ring-emerald-500/30 focus:border-emerald-300 transition-all duration-300"
                          value={organizationType}
                          onChange={(e) => setOrganizationType(e.target.value)}
                        />
                      </div>
                    </motion.div>
                  )}

                  {/* Password */}
                  <div className="group">
                    <label className="block text-sm font-semibold text-emerald-900 mb-2 flex items-center gap-2">
                      <AiOutlineLock className="text-emerald-600" />
                      Password
                    </label>
                    <div className="relative">
                      <input
                        type={showPassword ? "text" : "password"}
                        placeholder="Create a secure password"
                        className="w-full px-4 py-3.5 pl-12 bg-white border border-emerald-100 rounded-xl text-emerald-900 placeholder-emerald-400 focus:outline-none focus:ring-2 focus:ring-emerald-500/30 focus:border-emerald-300 transition-all duration-300 group-hover:border-emerald-300"
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        disabled={otpStage}
                        required
                      />
                      <AiOutlineLock className="absolute left-4 top-1/2 transform -translate-y-1/2 text-emerald-400" />
                      <button
                        type="button"
                        onClick={() => setShowPassword(!showPassword)}
                        className="absolute right-4 top-1/2 transform -translate-y-1/2 text-emerald-400 hover:text-emerald-600 transition-colors p-1"
                      >
                        {showPassword ? (
                          <AiOutlineEyeInvisible className="text-lg" />
                        ) : (
                          <AiOutlineEye className="text-lg" />
                        )}
                      </button>
                    </div>
                    <div className="mt-3 flex items-center gap-2 text-xs text-emerald-600 bg-emerald-50/50 p-2 rounded-lg">
                      <AiOutlineSafetyCertificate className="text-emerald-500 flex-shrink-0" />
                      <span>Use at least 8 characters with uppercase, lowercase, and numbers</span>
                    </div>
                  </div>

                  {/* OTP Verification - always visible below password */}
                  <motion.div
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    className="mt-4 p-5 rounded-xl bg-gradient-to-br from-emerald-50/50 to-amber-50/50 border border-emerald-100"
                  >
                    <div className="flex items-center gap-2 mb-3">
                      <div className="p-2 rounded-lg bg-gradient-to-r from-emerald-100 to-green-100">
                        <AiOutlineSafetyCertificate className="text-lg text-emerald-600" />
                      </div>
                      <div>
                        <p className="text-sm font-semibold text-emerald-900">Verify Your Account</p>
                        <p className="text-xs text-emerald-600">Enter the 6-digit OTP sent to {email || 'your email'} after submitting signup.</p>
                      </div>
                    </div>
                    <div className="flex items-center gap-3">
                      <input
                        type="text"
                        inputMode="numeric"
                        pattern="[0-9]*"
                        maxLength={6}
                        placeholder="123456"
                        className="flex-1 px-4 py-3 bg-white border border-emerald-100 rounded-xl text-emerald-900 placeholder-emerald-400 focus:outline-none focus:ring-2 focus:ring-emerald-500/30 focus:border-emerald-300"
                        value={otpCode}
                        onChange={(e) => setOtpCode(e.target.value.replace(/\D/g, ''))}
                        disabled={!otpStage}
                      />
                      <button
                        type="button"
                        onClick={handleVerifyRegisterOtp}
                        disabled={isVerifyingOtp || !otpCode || !otpStage}
                        className="px-5 py-3 rounded-xl bg-gradient-to-r from-emerald-600 to-green-600 text-white font-semibold shadow hover:from-emerald-700 hover:to-green-700 disabled:opacity-50"
                      >
                        {isVerifyingOtp ? 'Verifying...' : 'Verify OTP'}
                      </button>
                      {otpStage && (
                        <button
                          type="button"
                          onClick={() => { setOtpStage(false); setOtpCode(''); }}
                          className="px-5 py-3 rounded-xl bg-white border border-emerald-200 text-emerald-700 font-semibold hover:bg-emerald-50"
                        >
                          Back
                        </button>
                      )}
                    </div>
                    <p className="text-xs text-emerald-600 mt-2">OTP is mandatory to activate your account. It expires in 10 minutes.</p>
                  </motion.div>

                  {/* Terms */}
                  <div className="flex items-start gap-3 p-4 bg-gradient-to-r from-amber-50/50 to-yellow-50/50 rounded-xl border border-amber-100">
                    <div className="mt-0.5">
                      <input
                        type="checkbox"
                        id="terms"
                        className="w-4 h-4 text-emerald-600 border-emerald-300 rounded focus:ring-emerald-500/30 focus:ring-2"
                        required
                      />
                    </div>
                    <label htmlFor="terms" className="text-sm text-emerald-900">
                      I agree to the{" "}
                      <a href="#" className="text-emerald-600 hover:text-emerald-800 font-medium underline decoration-emerald-300 decoration-2 underline-offset-2">
                        Terms of Service
                      </a>{" "}
                      and{" "}
                      <a href="#" className="text-emerald-600 hover:text-emerald-800 font-medium underline decoration-emerald-300 decoration-2 underline-offset-2">
                        Privacy Policy
                      </a>
                    </label>
                  </div>

                  {/* Submit Button */}
                  <motion.button
                    type="submit"
                    disabled={isLoading || otpStage}
                    className="w-full bg-gradient-to-r from-emerald-600 via-green-500 to-emerald-600 hover:from-emerald-700 hover:via-green-600 hover:to-emerald-700 text-white font-semibold py-4 rounded-xl shadow-lg hover:shadow-xl transition-all duration-300 disabled:opacity-50 disabled:cursor-not-allowed relative overflow-hidden group"
                    whileHover={{ scale: 1.02 }}
                    whileTap={{ scale: 0.98 }}
                  >
                    {/* Shine effect */}
                    <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/30 to-transparent translate-x-[-100%] group-hover:translate-x-[100%] transition-transform duration-1000" />

                    {/* Button content */}
                    <span className="relative flex items-center justify-center gap-3">
                      {isLoading ? (
                        <>
                          <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin" />
                          <span className="font-medium">Creating Your Account...</span>
                        </>
                      ) : (
                        <>
                          <AiOutlineUser className="text-lg" />
                          <span className="font-medium">Join as {role}</span>
                        </>
                      )}
                    </span>

                    {/* Loading bar */}
                    {isLoading && (
                      <motion.div
                        className="absolute bottom-0 left-0 right-0 h-1 bg-gradient-to-r from-white/50 to-transparent"
                        animate={{
                          x: ["0%", "100%"]
                        }}
                        transition={{
                          duration: 1,
                          repeat: Infinity,
                          ease: "linear"
                        }}
                      />
                    )}
                  </motion.button>

                  {/* Helper: already have an OTP */}
                  {!otpStage && (
                    <div className="mt-3 text-center">
                      <button
                        type="button"
                        className="text-emerald-700 hover:text-emerald-900 text-sm font-medium underline decoration-emerald-300 decoration-2 underline-offset-2"
                        onClick={() => setOtpStage(true)}
                      >
                        Already got an OTP? Verify now
                      </button>
                    </div>
                  )}

                  {/* Human verification removed */}

                  {/* OTP panel moved above submit and always visible */}
                </div>
              </div>

              {/* Additional Info */}
              <div className="mt-8 pt-6 border-t border-emerald-100/50">
                <p className="text-center text-sm text-emerald-600">
                  Already part of our community?{" "}
                  <a href="/login" className="text-emerald-600 hover:text-emerald-800 font-medium underline decoration-emerald-300 decoration-2 underline-offset-2">
                    Sign in to your account
                  </a>
                </p>
              </div>

              {/* Progress Indicator */}
              <div className="mt-6 flex items-center justify-center gap-2">
                {[1, 2, 3].map((step) => (
                  <motion.div
                    key={step}
                    className={`w-2 h-2 rounded-full ${step === 2 ? 'bg-emerald-500' : 'bg-emerald-200'}`}
                    animate={{
                      scale: step === 2 ? [1, 1.2, 1] : 1
                    }}
                    transition={{
                      duration: 2,
                      repeat: Infinity,
                      delay: step * 0.3
                    }}
                  />
                ))}
              </div>
            </motion.form>
          </motion.div>
        </div>

        {/* Footer */}
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.5 }}
          className="text-center mt-8"
        >
          <p className="text-emerald-700/60 text-sm flex flex-wrap items-center justify-center gap-4">
            <span className="flex items-center gap-2">
              <BsShieldCheck className="text-emerald-500" />
              <span>Enterprise Security</span>
            </span>
            <span className="hidden md:inline text-emerald-300">•</span>
            <span className="flex items-center gap-2">
              <AiOutlineGlobal className="text-emerald-500" />
              <span>Global Network</span>
            </span>
            <span className="hidden md:inline text-emerald-300">•</span>
            <span className="flex items-center gap-2">
              <BsPeople className="text-amber-500" />
              <span>24/7 Support</span>
            </span>
          </p>
          <p className="text-emerald-600/50 text-xs mt-2">
            © {new Date().getFullYear()} ImpactConnect. All rights reserved.
          </p>
        </motion.div>
      </motion.div>
    </div>
  );
}

export default Register;