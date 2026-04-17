import { useState, useEffect } from "react";
import axios from "axios";
import { API_BASE_URL } from '../../utils/apiBase';
/* eslint-disable no-unused-vars */
import { useNavigate, useLocation } from "react-router-dom";
import {
  AiOutlineMail,
  AiOutlineLock,
  AiOutlineEye,
  AiOutlineEyeInvisible,
  AiOutlineUser,
  AiOutlineSafetyCertificate,
  AiOutlineCheckCircle,
  AiOutlineInfoCircle,
  AiOutlineClose
} from "react-icons/ai";
import { motion, AnimatePresence } from "framer-motion";
import { BsShieldCheck, BsPeople, BsGlobe2 } from "react-icons/bs";
import { FaLeaf, FaRocket } from "react-icons/fa";
import { TbHeartHandshake } from "react-icons/tb";
import GoogleSignInButton from "../components/GoogleSignInButton";
// Removed react-hot-toast imports; using local Toast component

// Toast Component (Same as in Register)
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

export default function Login() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [otpRequested, setOtpRequested] = useState(false);
  const [otpCode, setOtpCode] = useState("");
  const [toast, setToast] = useState(null);
  const navigate = useNavigate();
  const location = useLocation();

  const showToast = (message, type = "info") => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 5000);
  };

  const handleLogin = async (e) => {
    e.preventDefault();
    setIsLoading(true);

    try {
      const res = await axios.post(`${API_BASE_URL}/api/auth/login`, {
        email,
        password,
      });

      console.log('Login response:', res.data);
      const { token, role, name, id, message } = res.data;
      console.log('Extracted data:', { token, role, name, id, message });

      // Check if OTP is required instead of direct login
      if (message && message.includes('OTP sent')) {
        setOtpRequested(true);
        showToast(message, 'info');
        return;
      }

      if (token && role) {
        localStorage.setItem(
          "user",
          JSON.stringify({ token, role, name, id })
        );
        console.log('Stored in localStorage:', { token, role, name, id });

        // Role-specific message
        let welcomeMessage = "";
        switch (role.toLowerCase()) {
          case "donor":
            welcomeMessage = `🎉 Welcome back, ${name || "Donor"}! Ready to make an impact?`;
            break;
          case "volunteer":
            welcomeMessage = `🤝 Welcome back, ${name || "Volunteer"}! Let's continue helping communities!`;
            break;
          case "admin":
            welcomeMessage = `⚡ Welcome back, ${name || "Admin"}! Manage platform activities.`;
            break;
          default:
            welcomeMessage = `👋 Welcome back, ${name || "User"}!`;
        }

        showToast(welcomeMessage, "success");
        setTimeout(() => {
          console.log('Navigating to:', role.toLowerCase());
          switch (role.toLowerCase()) {
            case "donor":
              navigate("/donor");
              break;
            case "volunteer":
              navigate("/volunteer");
              break;
            case "admin":
              navigate("/admin");
              break;
            default:
              navigate("/");
          }
        }, 2000);

        // Notify app that user info changed so layout updates immediately
        try {
          window.dispatchEvent(new Event('userChanged'));
        } catch (E) {
          // noop
        }

      } else {
        showToast("Invalid login response. Missing token/role.", "error");
        console.error("Invalid response:", res.data);
      }
    } catch (err) {
      console.error("Login error:", err.response?.data || err.message);
      showToast(err.response?.data?.message || "Login failed. Please check your credentials.", "error");
    } finally {
      setIsLoading(false);
    }
  };

  const handleGoogleSignIn = async () => {
    try {
      const response = await fetch(`${API_BASE_URL}/api/auth/google`);
      const { authUrl } = await response.json();
      window.location.href = authUrl;
    } catch (error) {
      console.error('Google sign-in error:', error);
      showToast('Failed to connect to Google. Please try again.', 'error');
    }
  };

  // Show success banner when returning from email verification
  useEffect(() => {
    try {
      const params = new URLSearchParams(location.search);
      if (params.get("verified") === "1") {
        showToast("Email verified successfully. Please sign in.", "success");
      }
    } catch (E) {
      // ignore
    }
  }, [location.search]);

  return (
    <div className="flex justify-center items-center min-h-screen w-full bg-gradient-to-br from-emerald-50 via-white to-amber-50/30 text-gray-900 p-4 relative overflow-hidden">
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

        {/* Floating Particles */}
        {[...Array(15)].map((_, i) => (
          <motion.div
            key={i}
            className="absolute w-1 h-1 bg-emerald-400/30 rounded-full"
            style={{
              left: `${Math.random() * 100}%`,
              top: `${Math.random() * 100}%`,
            }}
            animate={{
              y: [0, -100, 0],
              opacity: [0, 1, 0]
            }}
            transition={{
              duration: 3 + Math.random() * 2,
              repeat: Infinity,
              delay: Math.random() * 2
            }}
          />
        ))}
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
        <div className="grid lg:grid-cols-2 gap-8">
          {/* Left Panel - Branding & Info */}
          <motion.div
            initial={{ opacity: 0, x: -50 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ delay: 0.2 }}
            className="hidden lg:block"
          >
            <div className="bg-white/95 backdrop-blur-xl rounded-3xl shadow-2xl p-10 h-full border border-emerald-100/50 relative overflow-hidden group">
              {/* Decorative Corner */}
              <div className="absolute top-0 right-0 w-32 h-32 bg-gradient-to-br from-emerald-500/5 to-transparent rounded-tr-3xl" />
              <div className="absolute bottom-0 left-0 w-32 h-32 bg-gradient-to-tr from-amber-500/5 to-transparent rounded-bl-3xl" />

              {/* Logo/Brand */}
              <div className="flex items-center gap-4 mb-8 relative">
                <motion.div
                  className="p-4 rounded-2xl bg-gradient-to-r from-emerald-500 to-green-600 shadow-lg group-hover:shadow-xl transition-all duration-300"
                  whileHover={{ rotate: 15 }}
                >
                  <FaLeaf className="text-3xl text-white" />
                </motion.div>
                <div>
                  <h1 className="text-3xl font-bold bg-gradient-to-r from-emerald-700 to-green-800 bg-clip-text text-transparent">
                    ImpactConnect
                  </h1>
                  <p className="text-sm text-emerald-600/80 font-medium">Global NGO Network</p>
                </div>
              </div>

              {/* Welcome Message */}
              <div className="mb-12">
                <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-gradient-to-r from-emerald-100 to-amber-100 border border-emerald-200 mb-6">
                  <FaRocket className="text-emerald-600 text-sm" />
                  <span className="text-sm font-medium text-emerald-700">Welcome Back!</span>
                </div>
                <h2 className="text-4xl font-bold text-emerald-900 mb-4 leading-tight">
                  Continue Your <span className="text-amber-600">Impact Journey</span>
                </h2>
                <p className="text-emerald-700/80 mb-8 leading-relaxed text-lg">
                  Sign in to access your dashboard, track your contributions, and connect with our global community of changemakers.
                </p>
              </div>

              {/* Stats */}
              <div className="grid grid-cols-2 gap-6 p-6 bg-gradient-to-br from-white to-emerald-50/50 rounded-2xl border border-emerald-100 shadow-sm mb-8">
                <div className="text-center">
                  <div className="text-3xl font-bold bg-gradient-to-r from-emerald-600 to-green-700 bg-clip-text text-transparent">850+</div>
                  <div className="text-sm text-emerald-600 font-medium">Active NGOs</div>
                </div>
                <div className="text-center">
                  <div className="text-3xl font-bold bg-gradient-to-r from-amber-600 to-orange-600 bg-clip-text text-transparent">25K+</div>
                  <div className="text-sm text-amber-600 font-medium">Volunteers</div>
                </div>
              </div>

              {/* Features List */}
              <div className="space-y-4">
                <div className="flex items-center gap-3 p-3 bg-gradient-to-r from-white to-emerald-50/30 rounded-xl border border-emerald-100">
                  <BsShieldCheck className="text-xl text-emerald-500" />
                  <div>
                    <p className="text-sm font-medium text-emerald-900">Secure Login</p>
                    <p className="text-xs text-emerald-600">End-to-end encrypted</p>
                  </div>
                </div>
                <div className="flex items-center gap-3 p-3 bg-gradient-to-r from-white to-amber-50/30 rounded-xl border border-amber-100">
                  <BsGlobe2 className="text-xl text-amber-500" />
                  <div>
                    <p className="text-sm font-medium text-amber-900">Global Community</p>
                    <p className="text-xs text-amber-600">Connect worldwide</p>
                  </div>
                </div>
                <div className="flex items-center gap-3 p-3 bg-gradient-to-r from-white to-green-50/30 rounded-xl border border-green-100">
                  <BsPeople className="text-xl text-green-500" />
                  <div>
                    <p className="text-sm font-medium text-green-900">24/7 Support</p>
                    <p className="text-xs text-green-600">Always here to help</p>
                  </div>
                </div>
              </div>

              {/* Bottom Decorative Element */}
              <div className="absolute bottom-6 right-6 p-3 rounded-full bg-gradient-to-r from-emerald-100 to-amber-100">
                <TbHeartHandshake className="text-xl text-emerald-600" />
              </div>
            </div>
          </motion.div>

          {/* Right Panel - Login Form */}
          <motion.div
            initial={{ opacity: 0, x: 50 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ delay: 0.3 }}
            className="lg:col-span-1"
          >
            <motion.form
              onSubmit={handleLogin}
              className="bg-white/95 backdrop-blur-xl rounded-3xl shadow-2xl p-10 h-full border border-emerald-100/50 relative overflow-hidden"
            >
              {/* Decorative Elements */}
              <div className="absolute top-0 left-0 w-full h-2 bg-gradient-to-r from-emerald-500 via-green-500 to-amber-500" />
              <div className="absolute top-6 right-6 p-2 rounded-full bg-gradient-to-r from-emerald-100 to-amber-100">
                <AiOutlineUser className="text-lg text-emerald-600" />
              </div>

              {/* Mobile Logo */}
              <div className="lg:hidden flex items-center gap-3 mb-8">
                <div className="p-3 rounded-2xl bg-gradient-to-r from-emerald-500 to-green-600 shadow-lg">
                  <FaLeaf className="text-2xl text-white" />
                </div>
                <div>
                  <h1 className="text-2xl font-bold bg-gradient-to-r from-emerald-700 to-green-800 bg-clip-text text-transparent">
                    ImpactConnect
                  </h1>
                  <p className="text-sm text-emerald-600/80 font-medium">Global NGO Network</p>
                </div>
              </div>

              {/* Form Header */}
              <div className="mb-10">
                <h2 className="text-3xl font-bold bg-gradient-to-r from-emerald-800 to-green-900 bg-clip-text text-transparent">
                  Welcome Back
                </h2>
                <p className="text-emerald-600/80 mt-2">Sign in to continue your impact journey</p>
              </div>

              {/* Email Field */}
              <div className="mb-8 group">
                <label className="block text-sm font-semibold text-emerald-900 mb-3 flex items-center gap-2">
                  <AiOutlineMail className="text-emerald-600" />
                  Email Address
                </label>
                <div className="relative">
                  <input
                    type="email"
                    placeholder="Enter your email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="w-full px-5 py-4 pl-14 bg-white border border-emerald-100 rounded-xl text-emerald-900 placeholder-emerald-400 focus:outline-none focus:ring-2 focus:ring-emerald-500/30 focus:border-emerald-300 transition-all duration-300 group-hover:border-emerald-300 text-lg"
                    required
                    disabled={isLoading}
                  />
                  <AiOutlineMail className="absolute left-5 top-1/2 transform -translate-y-1/2 text-emerald-400 text-xl" />
                </div>
              </div>

              {/* Password Field */}
              <div className="mb-8 group">
                <label className="block text-sm font-semibold text-emerald-900 mb-3 flex items-center gap-2">
                  <AiOutlineLock className="text-emerald-600" />
                  Password
                </label>
                <div className="relative">
                  <input
                    type={showPassword ? "text" : "password"}
                    placeholder="Enter your password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="w-full px-5 py-4 pl-14 bg-white border border-emerald-100 rounded-xl text-emerald-900 placeholder-emerald-400 focus:outline-none focus:ring-2 focus:ring-emerald-500/30 focus:border-emerald-300 transition-all duration-300 group-hover:border-emerald-300 text-lg"
                    required
                    disabled={isLoading}
                  />
                  <AiOutlineLock className="absolute left-5 top-1/2 transform -translate-y-1/2 text-emerald-400 text-xl" />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-4 top-1/2 transform -translate-y-1/2 text-emerald-400 hover:text-emerald-600 transition-colors p-1"
                    disabled={isLoading}
                  >
                    {showPassword ? (
                      <AiOutlineEyeInvisible className="text-xl" />
                    ) : (
                      <AiOutlineEye className="text-xl" />
                    )}
                  </button>
                </div>
                <div className="mt-3 flex items-center gap-2 text-xs text-emerald-600">
                  <AiOutlineSafetyCertificate className="text-emerald-500 flex-shrink-0" />
                  <span>Secure login with encrypted credentials</span>
                </div>
              </div>

              {/* Forgot Password */}
              <div className="text-right mb-8">
                <a
                  href="/forgot-password"
                  className="text-emerald-600 hover:text-emerald-800 font-medium text-sm transition-colors duration-300"
                >
                  Forgot your password?
                </a>
              </div>

              {/* OTP Login (email) - moved up for visibility */}
              <div className="mb-8 p-4 rounded-xl border border-emerald-100 bg-emerald-50/40">
                <p className="text-sm font-semibold text-emerald-900 mb-1">Login with OTP (email)</p>
                <p className="text-xs text-emerald-600 mb-3">We’ll email a 6-digit code to {email || 'your address'}. Check your inbox and spam folder.</p>
                {!otpRequested ? (
                  <button
                    type="button"
                    onClick={async () => {
                      try {
                        await axios.post(`${API_BASE_URL}/api/auth/request-otp`, { email });
                        setOtpRequested(true);
                        showToast('OTP sent to your email', 'success');
                      } catch (E) {
                        showToast(E.response?.data?.message || 'Failed to send OTP', 'error');
                      }
                    }}
                    className="px-4 py-2 bg-emerald-600 text-white rounded-lg hover:bg-emerald-700"
                    disabled={!email || isLoading}
                  >
                    Send OTP
                  </button>
                ) : (
                  <div className="flex items-center gap-3">
                    <input
                      type="text"
                      inputMode="numeric"
                      pattern="[0-9]*"
                      placeholder="Enter 6-digit OTP"
                      value={otpCode}
                      onChange={(e) => setOtpCode(e.target.value)}
                      className="flex-1 px-3 py-2 border border-emerald-200 rounded-lg"
                    />
                    <button
                      type="button"
                      onClick={async () => {
                        try {
                          const res = await axios.post(`${API_BASE_URL}/api/auth/login-otp`, { email, otp: otpCode });
                          const { token, role, name, id } = res.data;
                          if (token && role) {
                            localStorage.setItem('user', JSON.stringify({ token, role, name, id }));
                            showToast('Signed in via OTP', 'success');
                            setTimeout(() => {
                              switch (role.toLowerCase()) {
                                case 'donor':
                                  navigate('/donor');
                                  break;
                                case 'volunteer':
                                  navigate('/volunteer');
                                  break;
                                case 'admin':
                                  navigate('/admin');
                                  break;
                                default:
                                  navigate('/');
                              }
                            }, 1200);
                            try { window.dispatchEvent(new Event('userChanged')); } catch (E) { /* noop */ }
                          } else {
                            showToast('Invalid OTP login response', 'error');
                          }
                        } catch (E) {
                          showToast(E.response?.data?.message || 'Invalid or expired OTP', 'error');
                        }
                      }}
                      className="px-4 py-2 bg-emerald-600 text-white rounded-lg hover:bg-emerald-700"
                      disabled={!otpCode || isLoading}
                    >
                      Login with OTP
                    </button>
                    <button
                      type="button"
                      onClick={async () => {
                        try {
                          await axios.post(`${API_BASE_URL}/api/auth/request-otp`, { email });
                          showToast('OTP resent to your email', 'success');
                        } catch (E) {
                          showToast(E.response?.data?.message || 'Failed to resend OTP', 'error');
                        }
                      }}
                      className="px-4 py-2 bg-white border border-emerald-200 text-emerald-700 rounded-lg hover:bg-emerald-50"
                      disabled={!email || isLoading}
                    >
                      Resend OTP
                    </button>
                  </div>
                )}
              </div>

              {/* Login Button */}
              <motion.button
                type="submit"
                disabled={isLoading}
                className="w-full bg-gradient-to-r from-emerald-600 via-green-500 to-emerald-600 hover:from-emerald-700 hover:via-green-600 hover:to-emerald-700 text-white font-semibold py-5 rounded-xl shadow-lg hover:shadow-xl transition-all duration-300 disabled:opacity-50 disabled:cursor-not-allowed relative overflow-hidden group"
                whileHover={{ scale: isLoading ? 1 : 1.02 }}
                whileTap={{ scale: isLoading ? 1 : 0.98 }}
              >
                {/* Shine effect */}
                <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/30 to-transparent translate-x-[-100%] group-hover:translate-x-[100%] transition-transform duration-1000" />

                {/* Button content */}
                <span className="relative flex items-center justify-center gap-3">
                  {isLoading ? (
                    <>
                      <div className="w-6 h-6 border-2 border-white border-t-transparent rounded-full animate-spin" />
                      <span className="font-medium">Signing In...</span>
                    </>
                  ) : (
                    <>
                      <AiOutlineUser className="text-lg" />
                      <span className="font-medium">Sign In</span>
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


              {/* Divider */}
              <div className="flex items-center my-10">
                <div className="flex-1 border-t border-emerald-100"></div>
                <span className="px-6 text-emerald-400 text-sm">or continue with</span>
                <div className="flex-1 border-t border-emerald-100"></div>
              </div>

              {/* Google Sign-In */}
              <div className="mb-6">
                <GoogleSignInButton
                  onGoogleSignIn={handleGoogleSignIn}
                  loading={isLoading}
                  text="Sign in with Google"
                />
              </div>

              {/* Register Link */}
              <div className="text-center">
                <p className="text-emerald-600 text-base">
                  New to ImpactConnect?{" "}
                  <a
                    href="/signup"
                    className="text-emerald-600 hover:text-emerald-800 font-semibold underline decoration-emerald-300 decoration-2 underline-offset-2 transition-colors"
                  >
                    Create an account
                  </a>
                </p>
              </div>

              {/* Demo Credentials Hint */}
              <div className="mt-10 p-6 bg-gradient-to-br from-emerald-50/50 to-amber-50/50 rounded-2xl border border-emerald-100">
                <p className="text-emerald-800 text-sm font-medium">
                  <AiOutlineInfoCircle className="inline mr-2 text-emerald-600" />
                  Demo Accounts
                </p>
                <p className="text-emerald-600/80 text-sm mt-2">
                  Use your registered email and password to login. Demo accounts are available for Donor, Volunteer, and Admin roles.
                </p>
              </div>

              {/* Progress Indicator */}
              <div className="mt-8 flex items-center justify-center gap-2">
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
          className="text-center mt-10"
        >
          <p className="text-emerald-700/60 text-sm flex flex-wrap items-center justify-center gap-4">
            <span className="flex items-center gap-2">
              <BsShieldCheck className="text-emerald-500" />
              <span>Enterprise Security</span>
            </span>
            <span className="hidden md:inline text-emerald-300">•</span>
            <span className="flex items-center gap-2">
              <AiOutlineSafetyCertificate className="text-emerald-500" />
              <span>Encrypted Login</span>
            </span>
            <span className="hidden md:inline text-emerald-300">•</span>
            <span className="flex items-center gap-2">
              <BsPeople className="text-amber-500" />
              <span>24/7 Support</span>
            </span>
          </p>
          <p className="text-emerald-600/50 text-xs mt-3">
            © {new Date().getFullYear()} ImpactConnect. All rights reserved.
          </p>
        </motion.div>
      </motion.div>
    </div>
  );
}