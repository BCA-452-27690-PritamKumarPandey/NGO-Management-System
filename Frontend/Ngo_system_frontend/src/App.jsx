/**
 * App.jsx
 * -------
 * Main application shell: defines layout, navigation and route mappings.
 * - Uses React Router for routes and role-based dashboards
 * - Designed with clarity for learners: layout and helpers are grouped
 *   so students can understand role-based navigation and UI state.
 *
 * NOTE: No business logic changes were made; comments added to improve readability.
 */

import React, { useState, useEffect } from "react";
import { BrowserRouter as Router, Routes, Route, Navigate, useNavigate, useLocation } from "react-router-dom";
import {
  FiMenu,
  FiHome,
  FiBell,
  FiUser,
  FiDroplet,
  FiUsers,
  FiSettings,
  FiLogOut,
  FiCalendar,
  FiBarChart2,
  FiHeart,
  FiMapPin,
  FiMessageSquare,
  FiChevronDown,
  FiCheck,
  FiStar,
  FiTarget,
  FiInfo,
  FiAward,
  FiHelpCircle,
  FiUsers as FiTeam,
  FiGlobe,
  FiActivity,
  FiTrendingUp,
  FiX,
  FiEdit3
} from "react-icons/fi";
import {
  BookOpen,
  Briefcase,
  Newspaper,
  HandCoins,
  Home as HomeIcon,
  Target as TargetIcon,
  HandHeart,
  Phone,
  ExternalLink,
  ChevronRight
} from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import { Toaster } from 'react-hot-toast';
import { API_BASE_URL } from './utils/apiBase';

import Login from "./idle/pages/Login";
import Register from "./idle/pages/Register";
import DonorPage from "./donor/pages/DonorPage";
import VolunteerPage from "./volunteer/pages/VolunteerPage";
import AdminPage from "./admin/pages/AdminPage";
import AdminPayments from "./admin/pages/AdminPayments";
import CertificateVerify from "./volunteer/pages/CertificateVerify";
import MyCertificates from "./volunteer/pages/MyCertificates";
import Messages from "./idle/pages/Messages";
import LandingPage from "./idle/pages/LandingPage";
import LandingPageManagement from "./admin/pages/LandingPageManagement";
import AnalyticsDashboard from "./admin/components/AnalyticsDashboard";
import SocialShare from "./idle/components/SocialShare";
import Verified from "./idle/pages/Verified";
import ForgotPassword from "./idle/pages/ForgotPassword";
import ResetPassword from "./idle/pages/ResetPassword";
import AuthCallback from "./idle/pages/AuthCallback";
import ProtectedRoute from "./idle/components/ProtectedRoute";
import UserProfile from "./idle/pages/UserProfile";
import { logout } from "./idle/components/logout";
import ErrorBoundary from "./idle/components/ErrorBoundary";

function Layout() {
  const [user, setUser] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [profileDropdownOpen, setProfileDropdownOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);

  const navigate = useNavigate();
  const location = useLocation();

  const normalizeProfilePhotoUrl = (photo) => {
    if (!photo || typeof photo !== 'string') return null;
    if (photo.startsWith('http://') || photo.startsWith('https://') || photo.startsWith('data:')) {
      return photo;
    }
    const normalizedPath = photo.startsWith('/') ? photo : `/${photo}`;
    return `${API_BASE_URL}${normalizedPath}`;
  };

  // LandingPage navigation items (used when on landing page)
  const landingNavItems = [
    { label: "Home", icon: <HomeIcon className="w-4 h-4" />, path: "/" },
    { label: "About Us", icon: <BookOpen className="w-4 h-4" />, path: "/#about" },
    { label: "Our Work", icon: <Briefcase className="w-4 h-4" />, path: "/#work" },
    { label: "Programs", icon: <TargetIcon className="w-4 h-4" />, path: "/#programs" },
    { label: "Get Involved", icon: <HandHeart className="w-4 h-4" />, path: "/#get-involved" },
    { label: "Donate", icon: <HandCoins className="w-4 h-4" />, path: "/#donate" },
    { label: "Media", icon: <Newspaper className="w-4 h-4" />, path: "/#media" },
    { label: "Contact", icon: <Phone className="w-4 h-4" />, path: "/#contact" },
  ];

  // Main navigation items for all users (used on other pages)
  const mainNavItems = [
    { path: '/', label: 'Home', icon: <FiHome /> },
    { path: '/#features', label: 'Features', icon: <FiStar /> },
    { path: '/#campaigns', label: 'Campaigns', icon: <FiTarget /> },
    { path: '/#impact', label: 'Impact', icon: <FiTrendingUp /> },
    { path: '/#about', label: 'About', icon: <FiInfo /> },
    { path: '/#contact', label: 'Contact', icon: <FiHelpCircle /> },
  ];

  // Get user's role-specific dashboard path
  const getUserDashboardPath = () => {
    if (!user) return '/login';
    const role = (user.role || '').toString().toLowerCase();
    switch (role) {
      case 'donor': return '/donor';
      case 'volunteer': return '/volunteer';
      case 'admin': return '/admin';
      default: return '/';
    }
  };

  // Get dashboard label based on user role
  const getDashboardLabel = () => {
    if (!user) return 'Dashboard';
    const role = (user.role || '').toString().toLowerCase();
    switch (role) {
      case 'donor': return 'Donor Dashboard';
      case 'volunteer': return 'Volunteer Dashboard';
      case 'admin': return 'Admin Dashboard';
      default: return 'Dashboard';
    }
  };

  const getRoleColor = (role) => {
    const r = (role || '').toString().toLowerCase();
    switch (r) {
      case 'admin': return 'from-amber-500 to-amber-600';
      case 'volunteer': return 'from-emerald-500 to-emerald-600';
      case 'donor': return 'from-rose-500 to-rose-600';
      default: return 'from-blue-500 to-cyan-500';
    }
  };

  // Get dashboard icon based on user role
  const getDashboardIcon = () => {
    if (!user) return <FiActivity />;
    const role = (user.role || '').toString().toLowerCase();
    switch (role) {
      case 'donor': return <FiDroplet />;
      case 'volunteer': return <FiUsers />;
      case 'admin': return <FiBarChart2 />;
      default: return <FiActivity />;
    }
  };

  useEffect(() => {
    let isMounted = true;

    const loadUser = () => {
      try {
        const storedUser = localStorage.getItem("user");
        if (storedUser) {
          const parsedUser = JSON.parse(storedUser);
          const normalizedStoredUser = {
            ...parsedUser,
            profilePhoto: normalizeProfilePhotoUrl(parsedUser.profilePhoto || parsedUser.photo),
          };
          if (isMounted) {
            setUser(normalizedStoredUser);
          }

          // Sync latest profile (including profilePhoto) for navbar display.
          if (parsedUser?.token) {
            fetch(`${API_BASE_URL}/api/auth/me`, {
              headers: { Authorization: `Bearer ${parsedUser.token}` },
            })
              .then(async (res) => {
                if (!res.ok) return null;
                return res.json();
              })
              .then((profile) => {
                if (!profile || !isMounted) return;
                const mergedUser = {
                  ...parsedUser,
                  ...profile,
                  profilePhoto: normalizeProfilePhotoUrl(profile.profilePhoto || profile.photo || parsedUser.profilePhoto),
                };
                setUser(mergedUser);
                localStorage.setItem('user', JSON.stringify(mergedUser));
                window.dispatchEvent(new Event('userChanged'));
              })
              .catch(() => {
                // Keep stored user when profile sync fails.
              });
          }
        } else {
          if (isMounted) {
            setUser(null);
          }
        }
      } catch (error) {
        // Error parsing user from localStorage
        if (isMounted) {
          setUser(null);
        }
      } finally {
        if (isMounted) {
          setIsLoading(false);
        }
      }
    };

    loadUser();

    const handleStorageChange = (e) => {
      if (e.key === 'user') {
        loadUser();
      }
    };

    window.addEventListener('storage', handleStorageChange);
    window.addEventListener('userChanged', handleStorageChange);

    // Handle scroll effect
    const handleScroll = () => {
      setScrolled(window.scrollY > 10);
    };
    window.addEventListener('scroll', handleScroll);

    return () => {
      isMounted = false;
      window.removeEventListener('storage', handleStorageChange);
      window.removeEventListener('userChanged', handleStorageChange);
      window.removeEventListener('scroll', handleScroll);
    };
  }, []);

  const profilePhotoUrl = normalizeProfilePhotoUrl(user?.profilePhoto || user?.photo);

  const handleLogout = () => {
    logout(navigate);
    setUser(null);
    setProfileDropdownOpen(false);
    setMobileMenuOpen(false);
  };

  const handleNavClick = (path) => {
    if (path.startsWith('/#')) {
      if (location.pathname === '/') {
        const element = document.getElementById(path.substring(2));
        if (element) {
          element.scrollIntoView({ behavior: 'smooth' });
        }
      } else {
        navigate('/');
        setTimeout(() => {
          const element = document.getElementById(path.substring(2));
          if (element) {
            element.scrollIntoView({ behavior: 'smooth' });
          }
        }, 100);
      }
    } else {
      // If clicking home and user is logged in, redirect to their role dashboard
      if (path === '/' && user) {
        navigate(getUserDashboardPath());
      } else {
        navigate(path);
      }
    }
    setMobileMenuOpen(false);
  };

  // Navigate to user's dashboard
  const goToDashboard = () => {
    const dashboardPath = getUserDashboardPath();
    navigate(dashboardPath);
    setProfileDropdownOpen(false);
  };

  // Hide navbar on login and register pages
  const hideNavbar = location.pathname === '/login' || location.pathname === '/signup';

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-gray-50 via-white to-blue-50/30">
        <div className="w-16 h-16 border-4 border-blue-500 border-t-transparent rounded-full animate-spin"></div>
      </div>
    );
  }

  // Check if we're on the landing page
  const isLandingPage = location.pathname === '/';

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-50 via-white to-blue-50/30">
      <Toaster position="top-right" />
      {/* Main Navigation */}
      {!hideNavbar && (
        <nav className={`fixed top-0 left-0 right-0 z-50 transition-all duration-300 ${isLandingPage
          ? scrolled
            ? 'bg-emerald-900/90 backdrop-blur-md shadow-lg'
            : 'bg-emerald-900/90 backdrop-blur-md shadow-lg'
          : scrolled
            ? 'bg-transparent backdrop-blur-sm shadow-sm'
            : 'bg-transparent'
          }`}>
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="flex items-center justify-between h-16">
              {/* Logo */}
              <div
                onClick={() => navigate(user ? getUserDashboardPath() : '/')}
                className="flex items-center gap-3 cursor-pointer group"
              >
                <div className={`w-9 h-9 rounded-xl flex items-center justify-center shadow-lg ${isLandingPage ? 'bg-gradient-to-br from-emerald-600 to-emerald-500 shadow-emerald-500/20' : 'bg-gradient-to-br from-red-600 to-rose-500 shadow-red-500/20'} group-hover:scale-105 transition-transform`}>
                  <FiHeart className={`text-white text-base ${isLandingPage ? '' : ''}`} />
                </div>
                <span className={`font-bold text-lg ${isLandingPage
                  ? 'text-white'
                  : 'text-gray-900'
                  }`}>
                  {isLandingPage ? 'HopeForAll' : 'LifeStream'}
                </span>
              </div>

              {/* Desktop Navigation Links */}
              <div className="hidden lg:flex items-center space-x-8">
                {(isLandingPage ? landingNavItems : mainNavItems).map((item) => (
                  <div key={item.path || item.label} className="relative">
                    <button
                      onClick={() => handleNavClick(item.path)}
                      className={`flex items-center gap-2 text-sm font-medium transition-colors relative ${isLandingPage
                        ? 'text-gray-200 hover:text-emerald-400'
                        : 'text-gray-700 hover:text-gray-900'
                        }`}
                    >
                      {item.icon && item.icon}
                      {item.label}
                      {/* Animated underline */}
                      <motion.div
                        className={`absolute -bottom-1 left-0 right-0 h-0.5 rounded-full ${isLandingPage
                          ? 'bg-gradient-to-r from-emerald-400 to-emerald-300'
                          : 'bg-gradient-to-r from-blue-500 to-cyan-400'
                          }`}
                        initial={{ width: 0, opacity: 0 }}
                        whileHover={{ width: "100%", opacity: 1 }}
                        transition={{ duration: 0.2 }}
                      />
                      {/* Active underline */}
                      {location.pathname === (item.path || '').split('#')[0] && (
                        <motion.div
                          className={`absolute -bottom-1 left-0 right-0 h-0.5 rounded-full ${isLandingPage
                            ? 'bg-gradient-to-r from-emerald-400 to-emerald-300'
                            : 'bg-gradient-to-r from-blue-500 to-cyan-400'
                            }`}
                          initial={{ width: 0 }}
                          animate={{ width: "100%" }}
                          transition={{ duration: 0.3 }}
                        />
                      )}
                    </button>
                  </div>
                ))}
              </div>

              {/* Right Side Actions */}
              <div className="flex items-center gap-4">
                {/* Mobile Menu Button */}
                <button
                  onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
                  className={`lg:hidden p-2 ${isLandingPage
                    ? 'text-gray-200 hover:text-emerald-400'
                    : 'text-gray-600 hover:text-gray-900'
                    }`}
                >
                  {mobileMenuOpen ? <FiX size={20} /> : <FiMenu size={20} />}
                </button>

                {/* Desktop Actions */}
                <div className="hidden lg:flex items-center gap-4">
                  {/* Notifications for logged in users */}
                  {user && (
                    <button className={`relative p-2 transition-colors ${isLandingPage
                      ? 'text-gray-200 hover:text-emerald-400'
                      : 'text-gray-600 hover:text-gray-900'
                      }`}>
                      <FiBell size={18} />
                      <div className="absolute top-1 right-1 w-2 h-2 bg-red-500 rounded-full"></div>
                    </button>
                  )}

                  {/* Donate Button (only on landing page when not logged in) */}
                  {isLandingPage && !user && (
                    <motion.button
                      whileHover={{ scale: 1.05 }}
                      whileTap={{ scale: 0.95 }}
                      onClick={() => navigate("/signup")}
                      className="px-6 py-2 rounded-full bg-gradient-to-r from-emerald-500 to-green-600 text-white font-semibold shadow-lg hover:shadow-emerald-500/30"
                    >
                      Donate Now
                    </motion.button>
                  )}

                  {/* Auth or Profile */}
                  {user ? (
                    <div className="relative">
                      <button
                        onClick={(e) => {
                          e.preventDefault();
                          e.stopPropagation();
                          setProfileDropdownOpen(!profileDropdownOpen);
                        }}
                        className={`flex items-center gap-3 p-1.5 rounded-lg transition-colors group ${isLandingPage
                          ? 'hover:bg-white/10'
                          : 'hover:bg-gray-100'
                          }`}
                      >
                        <div className={`w-9 h-9 rounded-lg overflow-hidden flex items-center justify-center shadow-md group-hover:shadow-lg transition-shadow`}>
                          {profilePhotoUrl ? (
                            <img
                              src={profilePhotoUrl}
                              alt={user.name}
                              className="w-full h-full object-cover"
                              onError={(e) => {
                                // Fallback to initial if image fails to load
                                e.target.style.display = 'none';
                                if (e.target.nextElementSibling) {
                                  e.target.nextElementSibling.style.display = 'flex';
                                }
                              }}
                            />
                          ) : null}
                          <div className={`w-full h-full rounded-lg bg-gradient-to-r ${getRoleColor(user.role)} flex items-center justify-center text-white font-bold ${profilePhotoUrl ? 'hidden' : ''}`}>
                            {user?.name?.charAt(0).toUpperCase()}
                          </div>
                        </div>
                        <div className="text-left">
                          <p className={`text-sm font-medium ${isLandingPage
                            ? 'text-white'
                            : 'text-gray-900'
                            }`}>{user.name}</p>
                          <p className={`text-xs ${isLandingPage
                            ? 'text-gray-300'
                            : 'text-gray-500'
                            } capitalize`}>{user.role}</p>
                        </div>
                        <FiChevronDown className={`transition-transform duration-200 ${profileDropdownOpen ? 'rotate-180' : ''} ${isLandingPage
                          ? 'text-gray-300'
                          : 'text-gray-500'
                          }`} />
                      </button>

                      {/* Profile Dropdown Menu (same as before) */}
                      <AnimatePresence>
                        {profileDropdownOpen && (
                          <motion.div
                            initial={{ opacity: 0, y: 10, scale: 0.95 }}
                            animate={{ opacity: 1, y: 0, scale: 1 }}
                            exit={{ opacity: 0, y: 10, scale: 0.95 }}
                            className="absolute right-0 mt-2 w-64 bg-white rounded-xl shadow-xl border border-gray-200 py-2 z-50"
                          >
                            {/* User Info */}
                            <div className="px-4 py-3 border-b border-gray-100">
                              <div className="flex items-center gap-3">
                                <div className={`w-10 h-10 rounded-lg overflow-hidden bg-gradient-to-r ${getRoleColor(user.role)} flex items-center justify-center text-white font-bold`}>
                                  {profilePhotoUrl ? (
                                    <img
                                      src={profilePhotoUrl}
                                      alt={user.name}
                                      className="w-full h-full object-cover"
                                    />
                                  ) : (
                                    user?.name?.charAt(0).toUpperCase()
                                  )}
                                </div>
                                <div>
                                  <p className="font-medium text-gray-900">{user.name}</p>
                                  <p className="text-xs text-gray-500 capitalize">{user.role}</p>
                                </div>
                              </div>
                            </div>

                            {/* Dashboard Button */}
                            <button
                              onClick={goToDashboard}
                              className={`w-full flex items-center gap-3 px-4 py-3 text-sm font-medium transition-all hover:bg-gray-50 ${location.pathname === getUserDashboardPath()
                                ? 'text-blue-600 bg-blue-50'
                                : 'text-gray-900'
                                }`}
                            >
                              <div className={`w-8 h-8 rounded-lg bg-gradient-to-r ${getRoleColor(user.role)} bg-opacity-10 flex items-center justify-center`}>
                                {getDashboardIcon()}
                              </div>
                              <div className="text-left flex-1">
                                <p>{getDashboardLabel()}</p>
                                <p className="text-xs text-gray-500 mt-0.5">Go to your workspace</p>
                              </div>
                              {location.pathname === getUserDashboardPath() && (
                                <FiCheck className="text-blue-500 ml-2" />
                              )}
                            </button>

                            {/* Other Options */}
                            <button
                              onClick={() => {
                                navigate('/profile');
                                setProfileDropdownOpen(false);
                              }}
                              className="w-full flex items-center gap-3 px-4 py-3 text-sm text-gray-700 hover:bg-gray-50 transition-all"
                            >
                              <FiUser className="text-gray-500" />
                              My Profile
                            </button>

                            {/* Certificates (donor only) */}
                            {user?.role && user.role.toString().toLowerCase() === 'donor' && (
                              <button
                                onClick={() => {
                                  navigate('/certificates/mine');
                                  setProfileDropdownOpen(false);
                                }}
                                className="w-full flex items-center gap-3 px-4 py-3 text-sm text-gray-700 hover:bg-gray-50 transition-all"
                              >
                                <FiAward className="text-gray-500" />
                                My Certificates
                              </button>
                            )}

                            {/* Messages (for logged-in users) */}
                            <button
                              onClick={() => {
                                navigate('/messages');
                                setProfileDropdownOpen(false);
                              }}
                              className="w-full flex items-center gap-3 px-4 py-3 text-sm text-gray-700 hover:bg-gray-50 transition-all"
                            >
                              <FiMessageSquare className="text-gray-500" />
                              Messages
                            </button>

                            {/* Admin Options */}
                            {user?.role && user.role.toString().toLowerCase() === 'admin' && (
                              <>
                                <button
                                  onClick={(e) => {
                                    e.preventDefault();
                                    e.stopPropagation();
                                    navigate('/admin/payments');
                                    setProfileDropdownOpen(false);
                                  }}
                                  className="w-full flex items-center gap-3 px-4 py-3 text-sm text-gray-700 hover:bg-gray-50 transition-all"
                                >
                                  <FiBarChart2 className="text-gray-500" />
                                  Manage Payments
                                </button>
                                <button
                                  onClick={(e) => {
                                    e.preventDefault();
                                    e.stopPropagation();
                                    try {
                                      console.log("🔍 App: Attempting to open Landing Page Management");
                                      window.open('/admin/landing-page', '_blank');
                                      setProfileDropdownOpen(false);
                                    } catch (error) {
                                      console.error("❌ App: Error opening Landing Page:", error);
                                      // Fallback: try navigate instead
                                      window.location.href = '/admin/landing-page';
                                    }
                                    window.open('/admin/landing-page', '_blank');
                                  }}
                                  className="w-full flex items-center gap-3 px-4 py-3 text-sm text-gray-700 hover:bg-gray-50 transition-all"
                                >
                                  <FiEdit3 className="text-gray-500" />
                                  Manage Landing Page
                                </button>
                              </>
                            )}

                            {/* Logout Button */}
                            <div className="border-t border-gray-100 mt-2 pt-2">
                              <button
                                onClick={handleLogout}
                                className="w-full flex items-center gap-3 px-4 py-3 text-sm text-red-600 hover:bg-red-50 transition-all rounded-lg mx-2"
                              >
                                <FiLogOut className="text-red-500" />
                                Sign Out
                              </button>
                            </div>
                          </motion.div>
                        )}
                      </AnimatePresence>
                    </div>
                  ) : (
                    // Simple auth buttons for non-logged in users
                    <div className="flex items-center gap-3">
                      {!isLandingPage && (
                        <>
                          <button
                            onClick={() => navigate('/login')}
                            className={`text-sm font-medium transition-colors ${isLandingPage ? 'text-gray-200 hover:text-emerald-400' : 'text-gray-700 hover:text-gray-900'}`}
                          >
                            Sign In
                          </button>
                          <button
                            onClick={() => navigate('/signup')}
                            className="px-4 py-2 bg-gradient-to-r from-blue-600 to-cyan-500 text-white text-sm font-medium rounded-lg hover:shadow-md transition-all"
                          >
                            Get Started
                          </button>
                        </>
                      )}
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>

          {/* Mobile Menu */}
          <AnimatePresence>
            {mobileMenuOpen && (
              <motion.div
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: 'auto' }}
                exit={{ opacity: 0, height: 0 }}
                className={`lg:hidden ${isLandingPage
                  ? 'bg-emerald-900/95 backdrop-blur-md'
                  : 'bg-white'
                  } border-t ${isLandingPage
                    ? 'border-emerald-800'
                    : 'border-gray-200'
                  }`}
              >

                <div className="px-4 py-3 space-y-1">
                  {(isLandingPage ? landingNavItems : mainNavItems).map((item) => (
                    <button
                      key={item.path || item.label}
                      onClick={() => handleNavClick(item.path)}
                      className={`w-full flex items-center gap-3 px-3 py-3 text-left rounded-lg transition-all ${location.pathname === (item.path || '').split('#')[0]
                        ? isLandingPage
                          ? 'bg-emerald-800/50 text-emerald-400'
                          : 'bg-blue-50 text-blue-600'
                        : isLandingPage
                          ? 'text-gray-200 hover:bg-white/10'
                          : 'text-gray-700 hover:bg-gray-50'
                        }`}
                    >
                      {item.icon}
                      {item.label}
                    </button>
                  ))}

                  {/* Dashboard access for logged in users */}
                  {user && (
                    <>
                      <div className={`pt-3 mt-3 border-t ${isLandingPage
                        ? 'border-emerald-800'
                        : 'border-gray-200'
                        }`}>
                        <p className={`px-3 text-xs font-semibold uppercase tracking-wider mb-2 ${isLandingPage
                          ? 'text-emerald-300'
                          : 'text-gray-500'
                          }`}>My Account</p>

                        {/* Dashboard Button in Mobile */}
                        <button
                          onClick={() => {
                            goToDashboard();
                            setMobileMenuOpen(false);
                          }}
                          className={`w-full flex items-center gap-3 px-3 py-3 text-left rounded-lg transition-all ${location.pathname === getUserDashboardPath()
                            ? isLandingPage
                              ? 'bg-emerald-800/50 text-emerald-400'
                              : 'bg-blue-50 text-blue-600'
                            : isLandingPage
                              ? 'text-gray-200 hover:bg-white/10'
                              : 'text-gray-700 hover:bg-gray-50'
                            }`}
                        >
                          <div className={`w-9 h-9 rounded-lg bg-gradient-to-r ${getRoleColor(user.role)} flex items-center justify-center`}>
                            {getDashboardIcon()}
                          </div>
                          <div className="flex-1">
                            <p className="font-medium">{getDashboardLabel()}</p>
                            <p className={`text-xs ${isLandingPage
                              ? 'text-emerald-300/80'
                              : 'text-gray-500'
                              }`}>Access your workspace</p>
                          </div>
                        </button>
                      </div>

                      {/* Other mobile menu options */}
                      <button
                        onClick={() => {
                          navigate('/profile');
                          setMobileMenuOpen(false);
                        }}
                        className={`w-full flex items-center gap-3 px-3 py-3 rounded-lg ${isLandingPage
                          ? 'text-gray-200 hover:bg-white/10'
                          : 'text-gray-700 hover:bg-gray-50'
                          }`}
                      >
                        <FiUser />
                        My Profile
                      </button>

                      <button
                        onClick={() => {
                          navigate('/messages');
                          setMobileMenuOpen(false);
                        }}
                        className={`w-full flex items-center gap-3 px-3 py-3 rounded-lg ${isLandingPage
                          ? 'text-gray-200 hover:bg-white/10'
                          : 'text-gray-700 hover:bg-gray-50'
                          }`}
                      >
                        <FiMessageSquare />
                        Messages
                      </button>

                      <button
                        onClick={handleLogout}
                        className="w-full flex items-center gap-3 px-3 py-3 rounded-lg font-medium text-red-600 hover:bg-red-50"
                      >
                        <FiLogOut />
                        Sign Out
                      </button>
                    </>
                  )}

                  {/* Mobile Auth for non-logged in users */}
                  {!user && (
                    <div className="pt-4 space-y-2">
                      {!isLandingPage && (
                        <>
                          <button
                            onClick={() => {
                              navigate('/login');
                              setMobileMenuOpen(false);
                            }}
                            className="w-full py-3 text-center text-gray-700 hover:bg-gray-100 rounded-lg font-medium"
                          >
                            Sign In
                          </button>
                          <button
                            onClick={() => {
                              navigate('/signup');
                              setMobileMenuOpen(false);
                            }}
                            className="w-full py-3 bg-gradient-to-r from-blue-600 to-cyan-500 text-white rounded-lg font-medium"
                          >
                            Get Started
                          </button>
                        </>
                      )}
                      {isLandingPage && (
                        <button
                          onClick={() => {
                            navigate('/signup');
                            setMobileMenuOpen(false);
                          }}
                          className="w-full py-3 bg-gradient-to-r from-emerald-500 to-green-600 text-white rounded-lg font-medium"
                        >
                          Donate Now
                        </button>
                      )}
                    </div>
                  )}
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </nav>
      )}

      {/* Main Content with padding for fixed navbar */}
      <main className={`pt-16 min-h-screen ${hideNavbar ? 'pt-0' : ''}`}>
        <Routes>
          <Route path="/certificates/verify" element={<CertificateVerify />} />
          <Route path="/certificates/mine" element={<ProtectedRoute allowedRoles={["donor", "volunteer", "admin"]}><MyCertificates /></ProtectedRoute>} />
          <Route path="/forgot-password" element={<ForgotPassword />} />
          <Route path="/reset-password" element={<ResetPassword />} />
          <Route path="/auth/callback" element={<AuthCallback />} />
          <Route path="/" element={<LandingPage />} />
          <Route path="/login" element={<Login />} />
          <Route path="/verified" element={<Verified />} />
          <Route path="/signup" element={<Register />} />

          {/* Dashboard pages */}
          <Route path="/donor" element={<ProtectedRoute allowedRoles={["donor"]}><DonorPage /></ProtectedRoute>} />
          <Route path="/volunteer" element={<ProtectedRoute allowedRoles={["volunteer"]}><VolunteerPage /></ProtectedRoute>} />
          <Route path="/admin" element={<ProtectedRoute allowedRoles={["admin"]}><AdminPage /></ProtectedRoute>} />
          <Route path="/admin/payments" element={<ProtectedRoute allowedRoles={["admin"]}><AdminPayments /></ProtectedRoute>} />

          {/* User Profile page */}
          <Route path="/profile" element={<ProtectedRoute allowedRoles={["donor", "volunteer", "admin"]}><UserProfile /></ProtectedRoute>} />

          {/* Admin Landing Page Management */}
          <Route path="/admin/landing-page" element={<ProtectedRoute allowedRoles={["admin"]}><LandingPageManagement /></ProtectedRoute>} />

          {/* Admin Analytics Dashboard */}
          <Route path="/admin/analytics" element={<ProtectedRoute allowedRoles={["admin"]}><AnalyticsDashboard /></ProtectedRoute>} />

          {/* Other pages */}
          <Route path="/events" element={<ProtectedRoute allowedRoles={["donor", "volunteer", "admin"]}><div className="py-12 max-w-7xl mx-auto px-4">Events Page</div></ProtectedRoute>} />
          <Route path="/locations" element={<ProtectedRoute allowedRoles={["donor", "volunteer", "admin"]}><div className="py-12 max-w-7xl mx-auto px-4">Locations Page</div></ProtectedRoute>} />
          <Route path="/messages" element={<ProtectedRoute allowedRoles={["donor", "volunteer", "admin"]}><Messages /></ProtectedRoute>} />

          {/* Redirect all other routes */}
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </main>
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <Router>
        <Layout />
      </Router>
    </ErrorBoundary>
  );
}