import { useEffect } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import toast, { Toaster } from 'react-hot-toast';

export default function AuthCallback() {
    const navigate = useNavigate();
    const [searchParams] = useSearchParams();

    useEffect(() => {
        const handleAuthCallback = async () => {
            try {
                const token = searchParams.get('token');
                const userStr = searchParams.get('user');
                const error = searchParams.get('error');

                if (error) {
                    toast.error('Authentication failed. Please try again.');
                    navigate('/login');
                    return;
                }

                if (token && userStr) {
                    const user = JSON.parse(decodeURIComponent(userStr));
                    
                    // Store authentication data
                    localStorage.setItem('token', token);
                    localStorage.setItem('user', JSON.stringify(user));
                    
                    // Trigger storage event for other tabs
                    window.dispatchEvent(new Event('userChanged'));
                    
                    toast.success(`Welcome back, ${user.name}!`);
                    
                    // Redirect to appropriate dashboard
                    const getDashboardPath = (role) => {
                        const r = (role || '').toString().toLowerCase();
                        switch (r) {
                            case 'donor': return '/donor';
                            case 'volunteer': return '/volunteer';
                            case 'admin': return '/admin';
                            default: return '/';
                        }
                    };
                    
                    const dashboardPath = getDashboardPath(user.role);
                    navigate(dashboardPath);
                } else {
                    toast.error('Invalid authentication callback');
                    navigate('/login');
                }
            } catch (error) {
                console.error('Auth callback error:', error);
                toast.error('Authentication failed. Please try again.');
                navigate('/login');
            }
        };

        handleAuthCallback();
    }, [navigate, searchParams]);

    return (
        <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-slate-50 via-blue-50 to-cyan-50/30">
            <Toaster />
            <div className="text-center">
                <div className="w-16 h-16 border-4 border-blue-500 border-t-transparent rounded-full animate-spin mb-4"></div>
                <h2 className="text-xl font-semibold text-gray-700 mb-2">Completing Authentication...</h2>
                <p className="text-gray-600">Please wait while we sign you in.</p>
            </div>
        </div>
    );
}
