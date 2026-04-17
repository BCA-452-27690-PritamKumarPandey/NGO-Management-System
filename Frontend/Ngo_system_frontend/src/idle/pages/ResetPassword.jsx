import { useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import axios from 'axios';
import { API_BASE_URL } from '../../utils/apiBase';
import toast, { Toaster } from 'react-hot-toast';

export default function ResetPassword() {
    const [searchParams] = useSearchParams();
    const navigate = useNavigate();

    const [token, setToken] = useState(searchParams.get('token') || '');
    const [userId, setUserId] = useState(searchParams.get('id') || '');
    const [newPassword, setNewPassword] = useState('');
    const [confirmPassword, setConfirmPassword] = useState('');
    const [loading, setLoading] = useState(false);
    const [errors, setErrors] = useState({});

    // Validate token on component mount
    useState(() => {
        if (!token || !userId) {
            toast.error('Invalid reset link. Please request a new password reset.');
            setTimeout(() => navigate('/forgot-password'), 2000);
        }
    });

    const validatePassword = (password) => {
        const errors = {};

        // Password strength requirements
        if (password.length < 8) {
            errors.length = 'Password must be at least 8 characters long';
        }
        if (!/(?=.*[A-Z])/.test(password)) {
            errors.uppercase = 'Password must contain at least one uppercase letter';
        }
        if (!/(?=.*[a-z])/.test(password)) {
            errors.lowercase = 'Password must contain at least one lowercase letter';
        }
        if (!/(?=.*\d)/.test(password)) {
            errors.number = 'Password must contain at least one number';
        }
        if (!/(?=.*[@$!%*?&])/.test(password)) {
            errors.special = 'Password must contain at least one special character';
        }

        return errors;
    };

    const handleSubmit = async (e) => {
        e.preventDefault();

        // Clear previous errors
        setErrors({});

        // Validate passwords
        const passwordErrors = validatePassword(newPassword);
        if (Object.keys(passwordErrors).length > 0) {
            setErrors(passwordErrors);
            return;
        }

        if (newPassword !== confirmPassword) {
            setErrors({ match: 'Passwords do not match' });
            return;
        }

        setLoading(true);
        try {
            const res = await axios.post(`${API_BASE_URL}/api/auth/reset-password`, {
                token,
                id: userId,
                newPassword
            });

            toast.success(res.data.message || 'Password reset successfully');
            setTimeout(() => {
                navigate('/login');
                toast.success('Please login with your new password');
            }, 1500);

        } catch (err) {
            const errorMessage = err.response?.data?.message || 'Error resetting password';
            toast.error(errorMessage);

            if (err.response?.status === 400) {
                // Handle specific validation errors
                if (errorMessage.includes('invalid') || errorMessage.includes('expired')) {
                    setErrors({ token: 'Reset link is invalid or has expired' });
                }
            }
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="min-h-screen flex items-center justify-center p-6 bg-gradient-to-br from-slate-50 via-blue-50 to-cyan-50/30">
            <Toaster />
            <div className="w-full max-w-md">
                <div className="bg-white border border-gray-200 p-6 rounded-2xl shadow">
                    <h2 className="text-2xl font-bold text-center mb-6">Reset Password</h2>

                    {/* Token validation error */}
                    {(!token || !userId) && (
                        <div className="mb-4 p-4 bg-red-50 border border-red-200 rounded-lg">
                            <p className="text-red-600 text-sm">
                                ⚠️ Invalid reset link. Please request a new password reset.
                            </p>
                            <button
                                onClick={() => navigate('/forgot-password')}
                                className="mt-2 w-full bg-red-600 text-white py-2 px-4 rounded-lg hover:bg-red-700 transition-colors"
                            >
                                Request New Reset
                            </button>
                        </div>
                    )}

                    {/* Reset form */}
                    {token && userId && (
                        <form onSubmit={handleSubmit} className="space-y-4">
                            {/* Hidden fields for token and user ID */}
                            <input type="hidden" value={token} readOnly />
                            <input type="hidden" value={userId} readOnly />

                            {/* New Password */}
                            <div>
                                <label htmlFor="newPassword" className="block text-sm font-medium text-gray-700 mb-2">
                                    New Password
                                </label>
                                <input
                                    id="newPassword"
                                    type="password"
                                    value={newPassword}
                                    onChange={(e) => {
                                        setNewPassword(e.target.value);
                                        setErrors(prev => ({ ...prev, ...validatePassword(e.target.value) }));
                                    }}
                                    className={`w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 ${errors.newPassword ? 'border-red-500' : 'border-gray-300'
                                        } bg-white text-gray-900`}
                                    placeholder="Enter new password"
                                    required
                                />
                                {errors.newPassword && (
                                    <p className="mt-1 text-sm text-red-600">{errors.newPassword}</p>
                                )}
                            </div>

                            {/* Confirm Password */}
                            <div>
                                <label htmlFor="confirmPassword" className="block text-sm font-medium text-gray-700 mb-2">
                                    Confirm New Password
                                </label>
                                <input
                                    id="confirmPassword"
                                    type="password"
                                    value={confirmPassword}
                                    onChange={(e) => {
                                        setConfirmPassword(e.target.value);
                                        setErrors(prev => ({ ...prev, match: undefined }));
                                    }}
                                    className={`w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 ${errors.match ? 'border-red-500' : 'border-gray-300'
                                        } bg-white text-gray-900`}
                                    placeholder="Confirm new password"
                                    required
                                />
                                {errors.match && (
                                    <p className="mt-1 text-sm text-red-600">{errors.match}</p>
                                )}
                            </div>

                            {/* Password Requirements */}
                            <div className="bg-gray-50 p-4 rounded-lg">
                                <h3 className="text-sm font-medium text-gray-700 mb-2">Password Requirements:</h3>
                                <ul className="text-xs text-gray-600 space-y-1">
                                    <li className={newPassword.length >= 8 ? 'text-green-600' : 'text-red-600'}>
                                        ✓ At least 8 characters
                                    </li>
                                    <li className={/(?=.*[A-Z])/.test(newPassword) ? 'text-green-600' : 'text-red-600'}>
                                        ✓ One uppercase letter
                                    </li>
                                    <li className={/(?=.*[a-z])/.test(newPassword) ? 'text-green-600' : 'text-red-600'}>
                                        ✓ One lowercase letter
                                    </li>
                                    <li className={/(?=.*\d)/.test(newPassword) ? 'text-green-600' : 'text-red-600'}>
                                        ✓ One number
                                    </li>
                                    <li className={/(?=.*[@$!%*?&])/.test(newPassword) ? 'text-green-600' : 'text-red-600'}>
                                        ✓ One special character (@$!%*?&)
                                    </li>
                                </ul>
                            </div>

                            {/* Other errors */}
                            {errors.token && (
                                <div className="bg-red-50 border border-red-200 rounded-lg p-3">
                                    <p className="text-red-600 text-sm">{errors.token}</p>
                                </div>
                            )}

                            {/* Action Buttons */}
                            <div className="flex gap-3">
                                <button
                                    type="button"
                                    onClick={() => navigate('/login')}
                                    className="flex-1 px-4 py-2 border border-gray-300 rounded-lg text-gray-700 hover:bg-gray-50 transition-colors"
                                >
                                    Back to Login
                                </button>
                                <button
                                    type="submit"
                                    disabled={loading || Object.keys(errors).length > 0}
                                    className="flex-1 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                                >
                                    {loading ? 'Resetting...' : 'Reset Password'}
                                </button>
                            </div>
                        </form>
                    )}
                </div>
            </div>
        </div>
    );
}
