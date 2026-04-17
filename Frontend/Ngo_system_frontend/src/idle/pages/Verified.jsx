import { useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { motion } from "framer-motion";
import { AiOutlineCheckCircle } from "react-icons/ai";

export default function Verified() {
    const navigate = useNavigate();

    useEffect(() => {
        const t = setTimeout(() => navigate('/login'), 5000);
        return () => clearTimeout(t);
    }, [navigate]);

    return (
        <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-emerald-50 via-white to-amber-50/30 p-6">
            <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                className="w-full max-w-2xl bg-white/95 backdrop-blur-xl rounded-3xl shadow-2xl border border-emerald-100 p-10 text-center"
            >
                <div className="flex justify-center mb-6">
                    <div className="w-16 h-16 rounded-full bg-gradient-to-br from-emerald-500 to-green-600 flex items-center justify-center shadow-lg">
                        <AiOutlineCheckCircle className="text-white text-3xl" />
                    </div>
                </div>
                <h1 className="text-3xl font-bold text-emerald-900 mb-2">Email Verified</h1>
                <p className="text-emerald-700/80 mb-6">Your email has been successfully verified. Welcome to our community!</p>

                <div className="mt-4">
                    <button
                        onClick={() => navigate('/login')}
                        className="px-6 py-3 rounded-xl bg-gradient-to-r from-emerald-600 via-green-500 to-emerald-600 text-white font-semibold shadow-lg hover:shadow-xl transition-all"
                    >
                        Continue to Sign In
                    </button>
                    <p className="text-sm text-emerald-600/70 mt-3">You will be redirected to the login page automatically.</p>
                </div>
            </motion.div>
        </div>
    );
}
