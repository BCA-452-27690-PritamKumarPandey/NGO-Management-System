import React from 'react';
import { FcGoogle } from 'react-icons/fc';

const GoogleSignInButton = ({ onGoogleSignIn, loading, text = 'Sign in with Google' }) => {
    return (
        <button
            onClick={onGoogleSignIn}
            disabled={loading}
            className="w-full flex items-center justify-center gap-3 px-4 py-3 border border-gray-300 rounded-lg bg-white hover:bg-gray-50 transition-all disabled:opacity-50 disabled:cursor-not-allowed"
        >
            {loading ? (
                <div className="w-5 h-5 border-2 border-gray-300 border-t-blue-600 rounded-full animate-spin"></div>
            ) : (
                <FcGoogle size={20} />
            )}
            <span className="text-gray-700 font-medium">{text}</span>
        </button>
    );
};

export default GoogleSignInButton;
