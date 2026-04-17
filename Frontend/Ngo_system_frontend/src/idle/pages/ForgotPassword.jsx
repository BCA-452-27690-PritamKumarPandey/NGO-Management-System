import { useState } from 'react';
import axios from 'axios';
import { API_BASE_URL } from '../../utils/apiBase';
import { useNavigate } from 'react-router-dom';
import toast, { Toaster } from 'react-hot-toast';
import { Mail, ArrowLeft, CheckCircle } from 'lucide-react';

export default function ForgotPassword() {
    const [email, setEmail] = useState('');
    const [loading, setLoading] = useState(false);
    const [emailSent, setEmailSent] = useState(false);
    const [devResetUrl, setDevResetUrl] = useState('');
    const [errors, setErrors] = useState({});
    const navigate = useNavigate();

    const validateEmail = (email) => {
        const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
        if (!email) return 'Email is required';
        if (!emailRegex.test(email)) return 'Please enter a valid email address';
        return '';
    };

    const handleSubmit = async (e) => {
        e.preventDefault();

        // Clear previous errors
        setErrors({});

        // Validate email
        const emailError = validateEmail(email);
        if (emailError) {
            setErrors({ email: emailError });
            return;
        }

        setLoading(true);
        try {
            const res = await axios.post(`${API_BASE_URL}/api/auth/forgot-password`, { email });

            if (res.data.message) {
                setDevResetUrl(res.data.devResetUrl || '');
                setEmailSent(true);
                toast.success(res.data.message);
            }
        } catch (err) {
            const errorMessage = err.response?.data?.message || 'Error sending reset email';
            toast.error(errorMessage);
            setErrors({ server: errorMessage });
        } finally {
            setLoading(false);
        }
    };

    const handleBackToLogin = () => {
        navigate('/login');
    };

    return (
        <div className="min-h-screen flex items-center justify-center p-6 bg-gradient-to-br from-slate-50 via-blue-50 to-cyan-50/30">
            <Toaster />

            {!emailSent ? (
                <div className="w-full max-w-md">
                    <div className="bg-white p-6 rounded-2xl shadow-lg">
                        {/* Header */}
                        <div className="text-center mb-6">
                            <div className="inline-flex items-center justify-center w-12 h-12 bg-gradient-to-r from-blue-600 to-cyan-600 rounded-full mb-4">
                                <Mail className="w-6 h-6 text-white" />
                            </div>
                            <h2 className="text-2xl font-bold text-gray-900">Forgot Password</h2>
                            <p className="text-gray-600 mt-2">Enter your registered email to receive reset instructions</p>
                        </div>

                        <form onSubmit={handleSubmit} className="space-y-4">
                            {/* Email Input */}
                            <div>
                                <label htmlFor="email" className="block text-sm font-medium text-gray-700 mb-2">
                                    Email Address
                                </label>
                                <div className="relative">
                                    <input
                                        id="email"
                                        type="email"
                                        value={email}
                                        onChange={(e) => {
                                            setEmail(e.target.value);
                                            setErrors(prev => ({ ...prev, email: '' }));
                                        }}
                                        className={`w-full px-4 py-3 border rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 ${errors.email ? 'border-red-500' : 'border-gray-300'
                                            }`}
                                        placeholder="Enter your email address"
                                        required
                                    />
                                    <Mail className="absolute right-3 top-3.5 h-5 w-5 text-gray-400" />
                                </div>
                                {errors.email && (
                                    <p className="mt-1 text-sm text-red-600">{errors.email}</p>
                                )}
                            </div>

                            {/* Server Error */}
                            {errors.server && (
                                <div className="bg-red-50 border border-red-200 rounded-lg p-3">
                                    <p className="text-red-600 text-sm">{errors.server}</p>
                                </div>
                            )}

                            {/* Action Buttons */}
                            <div className="flex gap-3">
                                <button
                                    type="button"
                                    onClick={handleBackToLogin}
                                    className="flex-1 px-4 py-2 border border-gray-300 rounded-lg text-gray-700 hover:bg-gray-50 transition-colors flex items-center justify-center gap-2"
                                >
                                    <ArrowLeft size={16} />
                                    Back to Login
                                </button>
                                <button
                                    type="submit"
                                    disabled={loading}
                                    className="flex-1 px-4 py-2 bg-gradient-to-r from-blue-600 to-cyan-600 text-white rounded-lg hover:from-blue-700 hover:to-cyan-700 disabled:opacity-50 disabled:cursor-not-allowed transition-all flex items-center justify-center gap-2"
                                >
                                    {loading ? (
                                        <>
                                            <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin"></div>
                                            Sending...
                                        </>
                                    ) : (
                                        <>
                                            <Mail size={16} />
                                            Send Reset Email
                                        </>
                                    )}
                                </button>
                            </div>
                        </form>

                        {/* Footer Links */}
                        <div className="mt-6 text-center">
                            <p className="text-sm text-gray-600">
                                Remember your password?{' '}
                                <button
                                    onClick={handleBackToLogin}
                                    className="text-blue-600 hover:text-blue-500 font-medium"
                                >
                                    Sign in
                                </button>
                            </p>
                        </div>
                    </div>
                </div>
            ) : (
                /* Success State */
                <div className="w-full max-w-md">
                    <div className="bg-white p-6 rounded-2xl shadow-lg text-center">
                        <div className="inline-flex items-center justify-center w-16 h-16 bg-gradient-to-r from-green-500 to-emerald-600 rounded-full mb-6">
                            <CheckCircle className="w-8 h-8 text-white" />
                        </div>

                        <h2 className="text-2xl font-bold text-gray-900 mb-2">Reset Email Sent!</h2>
                        <p className="text-gray-600 mb-6">
                            We've sent password reset instructions to:<br />
                            <span className="font-medium text-gray-900">{email}</span>
                        </p>

                        <div className="bg-blue-50 border border-blue-200 rounded-lg p-4 mb-6">
                            <h3 className="text-sm font-medium text-blue-900 mb-2">What happens next?</h3>
                            <ol className="text-sm text-blue-800 space-y-2 text-left">
                                <li>1. Check your email inbox</li>
                                <li>2. Look for an email from "NGO System"</li>
                                <li>3. Click the reset link in the email</li>
                                <li>4. Create your new password</li>
                            </ol>
                        </div>

                        <div className="space-y-3">
                            <button
                                onClick={handleBackToLogin}
                                className="w-full px-4 py-2 bg-gradient-to-r from-blue-600 to-cyan-600 text-white rounded-lg hover:from-blue-700 hover:to-cyan-700 transition-all flex items-center justify-center gap-2"
                            >
                                <ArrowLeft size={16} />
                                Back to Login
                            </button>

                            <button
                                onClick={() => setEmailSent(false)}
                                className="w-full px-4 py-2 border border-gray-300 rounded-lg text-gray-700 hover:bg-gray-50 transition-colors"
                            >
                                Try Different Email
                            </button>

                            {devResetUrl && (
                                <a
                                    href={devResetUrl}
                                    className="block w-full px-4 py-2 border border-blue-300 rounded-lg text-blue-700 hover:bg-blue-50 transition-colors text-center"
                                >
                                    Open Reset Link (Development)
                                </a>
                            )}
                        </div>

                        <p className="text-xs text-gray-500 mt-4">
                            Didn't receive the email? Check your spam folder or try again.
                        </p>
                    </div>
                </div>
            )}
        </div>
    );
}
