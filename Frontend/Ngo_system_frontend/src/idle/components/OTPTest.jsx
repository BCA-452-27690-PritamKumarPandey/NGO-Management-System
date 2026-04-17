import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  Mail, 
  CheckCircle, 
  AlertCircle, 
  RefreshCw, 
  Copy, 
  Eye,
  EyeOff
} from 'lucide-react';
import { API_BASE_URL } from '../../utils/apiBase';

const OTPTest = ({ isOpen, onClose }) => {
  const [email, setEmail] = useState('');
  const [otpCode, setOtpCode] = useState('');
  const [showOtp, setShowOtp] = useState(false);
  const [isSending, setIsSending] = useState(false);
  const [result, setResult] = useState(null);
  const [showPassword, setShowPassword] = useState(false);

  const generateTestOtp = () => {
    return Math.floor(100000 + Math.random() * 900000).toString();
  };

  const handleSendTestEmail = async () => {
    if (!email) {
      setResult({ type: 'error', message: 'Please enter an email address' });
      return;
    }

    setIsSending(true);
    setResult(null);

    try {
      const testOtp = generateTestOtp();
      setOtpCode(testOtp);
      
      const response = await fetch(`${API_BASE_URL}/api/test/otp`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          email,
          otp: testOtp
        })
      });

      const data = await response.json();
      
      if (response.ok) {
        setResult({ 
          type: 'success', 
          message: data.message,
          otp: testOtp,
          email: email
        });
        setShowOtp(true);
      } else {
        setResult({ type: 'error', message: data.message });
      }
    } catch (error) {
      setResult({ 
        type: 'error', 
        message: 'Failed to send test email. Please check your email configuration.' 
      });
    } finally {
      setIsSending(false);
    }
  };

  const handleCopyOtp = () => {
    navigator.clipboard.writeText(otpCode);
    setResult({ type: 'info', message: 'OTP copied to clipboard!' });
  };

  const handleTestRegistration = async () => {
    if (!email) {
      setResult({ type: 'error', message: 'Please enter an email address' });
      return;
    }

    setIsSending(true);
    setResult(null);

    try {
      const response = await fetch(`${API_BASE_URL}/api/auth/register`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          name: 'Test User',
          email: email,
          password: '123456',
          role: 'Donor',
          phone: '1234567890',
          location: 'Test City'
        })
      });

      const data = await response.json();
      
      if (response.ok) {
        setResult({ 
          type: 'success', 
          message: 'Registration OTP sent successfully! Check your email including spam folder.',
          email: email
        });
      } else {
        setResult({ type: 'error', message: data.message });
      }
    } catch (error) {
      setResult({ 
        type: 'error', 
        message: 'Failed to send registration OTP. Please check your email configuration.' 
      });
    } finally {
      setIsSending(false);
    }
  };

  const handleTestLogin = async () => {
    if (!email) {
      setResult({ type: 'error', message: 'Please enter an email address' });
      return;
    }

    setIsSending(true);
    setResult(null);

    try {
      const response = await fetch(`${API_BASE_URL}/api/auth/login`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          email: email,
          password: '123456'
        })
      });

      const data = await response.json();
      
      if (response.ok && data.message && data.message.includes('OTP sent')) {
        setResult({ 
          type: 'success', 
          message: 'Login OTP sent successfully! Check your email including spam folder.',
          email: email
        });
      } else {
        setResult({ 
          type: 'error', 
          message: data.message || 'Login failed. You may need to register first.' 
        });
      }
    } catch (error) {
      setResult({ 
        type: 'error', 
        message: 'Failed to send login OTP. Please check your email configuration.' 
      });
    } finally {
      setIsSending(false);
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
          className="relative bg-white rounded-2xl shadow-2xl max-w-2xl w-full max-h-[90vh] overflow-hidden"
        >
          {/* Header */}
          <div className="flex items-center justify-between p-6 border-b border-gray-100">
            <div className="flex items-center gap-3">
              <div className="bg-gradient-to-r from-blue-600 to-indigo-600 p-2 rounded-xl">
                <Mail className="w-5 h-5 text-white" />
              </div>
              <div>
                <h2 className="text-2xl font-bold text-gray-900">OTP Testing Tool</h2>
                <p className="text-gray-600 text-sm">Test email OTP functionality</p>
              </div>
            </div>
            <button
              onClick={onClose}
              className="p-2 hover:bg-gray-100 rounded-xl transition-colors"
            >
              <Eye className="text-gray-500 w-5 h-5" />
            </button>
          </div>

          {/* Content */}
          <div className="p-6 overflow-y-auto max-h-[calc(90vh-200px)]">
            {/* Email Input */}
            <div className="mb-6">
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Email Address
              </label>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="Enter your email address"
                className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              />
            </div>

            {/* Test Buttons */}
            <div className="space-y-4">
              <button
                onClick={handleSendTestEmail}
                disabled={isSending || !email}
                className="w-full bg-gradient-to-r from-blue-600 to-indigo-600 text-white py-3 px-4 rounded-lg font-medium hover:from-blue-700 hover:to-indigo-700 disabled:opacity-50 disabled:cursor-not-allowed transition-all duration-200 flex items-center justify-center gap-2"
              >
                {isSending ? (
                  <>
                    <RefreshCw className="w-4 h-4 animate-spin" />
                    Sending Test OTP...
                  </>
                ) : (
                  <>
                    <Mail className="w-4 h-4" />
                    Send Test OTP Email
                  </>
                )}
              </button>

              <button
                onClick={handleTestRegistration}
                disabled={isSending || !email}
                className="w-full bg-gradient-to-r from-emerald-600 to-green-600 text-white py-3 px-4 rounded-lg font-medium hover:from-emerald-700 hover:to-green-700 disabled:opacity-50 disabled:cursor-not-allowed transition-all duration-200 flex items-center justify-center gap-2"
              >
                {isSending ? (
                  <>
                    <RefreshCw className="w-4 h-4 animate-spin" />
                    Testing Registration...
                  </>
                ) : (
                  <>
                    <CheckCircle className="w-4 h-4" />
                  Test Registration OTP
                  </>
                )}
              </button>

              <button
                onClick={handleTestLogin}
                disabled={isSending || !email}
                className="w-full bg-gradient-to-r from-purple-600 to-pink-600 text-white py-3 px-4 rounded-lg font-medium hover:from-purple-700 hover:to-pink-700 disabled:opacity-50 disabled:cursor-not-allowed transition-all duration-200 flex items-center justify-center gap-2"
              >
                {isSending ? (
                  <>
                    <RefreshCw className="w-4 h-4 animate-spin" />
                    Testing Login...
                  </>
                ) : (
                  <>
                    <AlertCircle className="w-4 h-4" />
                  Test Login OTP
                  </>
                )}
              </button>
            </div>

            {/* OTP Display */}
            {showOtp && otpCode && (
              <motion.div
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                className="mt-6 p-4 bg-blue-50 border border-blue-200 rounded-lg"
              >
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm font-medium text-blue-900">Test OTP Code:</p>
                    <p className="text-2xl font-bold text-blue-600 tracking-widest">
                      {showPassword ? otpCode : '••••••••'}
                    </p>
                  </div>
                  <div className="flex gap-2">
                    <button
                      onClick={() => setShowPassword(!showPassword)}
                      className="p-2 text-blue-600 hover:bg-blue-100 rounded-lg transition-colors"
                    >
                      {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                    <button
                      onClick={handleCopyOtp}
                      className="p-2 text-blue-600 hover:bg-blue-100 rounded-lg transition-colors"
                    >
                      <Copy className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              </motion.div>
            )}

            {/* Result */}
            {result && (
              <motion.div
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                className={`mt-6 p-4 rounded-lg border ${
                  result.type === 'success' 
                    ? 'bg-green-50 border-green-200' 
                    : result.type === 'error'
                    ? 'bg-red-50 border-red-200'
                    : 'bg-blue-50 border-blue-200'
                }`}
              >
                <div className="flex items-center gap-3">
                  {result.type === 'success' && <CheckCircle className="w-5 h-5 text-green-600" />}
                  {result.type === 'error' && <AlertCircle className="w-5 h-5 text-red-600" />}
                  {result.type === 'info' && <AlertCircle className="w-5 h-5 text-blue-600" />}
                  <div>
                    <p className={`font-medium ${
                      result.type === 'success' ? 'text-green-900' : 
                      result.type === 'error' ? 'text-red-900' : 
                      'text-blue-900'
                    }`}>
                      {result.message}
                    </p>
                    {result.email && (
                      <p className="text-sm text-gray-600 mt-1">
                        Email: {result.email}
                      </p>
                    )}
                  </div>
                </div>
              </motion.div>
            )}

            {/* Instructions */}
            <div className="mt-6 p-4 bg-gray-50 rounded-lg">
              <h3 className="text-sm font-semibold text-gray-900 mb-2">Instructions:</h3>
              <ul className="text-sm text-gray-600 space-y-1">
                <li>• Enter your email address and click any test button</li>
                <li>• Check your inbox and spam folder for the OTP email</li>
                <li>• The test OTP will be displayed here for verification</li>
                <li>• Use this tool to troubleshoot OTP email issues</li>
              </ul>
            </div>
          </div>
        </motion.div>
      </motion.div>
    </AnimatePresence>
  );
};

export default OTPTest;
