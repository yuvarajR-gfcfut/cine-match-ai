import React, { useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { useNavigate, Link } from 'react-router-dom';
import { login as apiLogin } from '../api';
import { User, Lock, ArrowRight } from 'lucide-react';
import { motion } from 'framer-motion';

export default function Login() {
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [error, setError] = useState('');
    const [loading, setLoading] = useState(false);
    const { login } = useAuth();
    const navigate = useNavigate();

    const handleSubmit = async (e) => {
        e.preventDefault();
        setLoading(true);
        setError('');
        try {
            const response = await apiLogin(email, password);
            login(response.data.user, response.data.token);
            navigate('/');
        } catch (err) {
            console.error('Login error detail:', err);
            if (err.code === 'ERR_NETWORK') {
                setError('Network error: Cannot reach backend server at localhost:5000. Please ensure the backend is running.');
            } else {
                setError(err.response?.data?.error || err.response?.data?.detail || 'Login failed');
            }
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="relative flex min-h-screen items-center justify-center overflow-hidden">
            {/* Background Image */}
            <div className="absolute inset-0 z-0">
                <img
                    src="https://images.unsplash.com/photo-1536440136628-849c177e76a1?q=80&w=1920&auto=format&fit=crop"
                    alt="Background"
                    className="h-full w-full object-cover opacity-50"
                />
                <div className="absolute inset-0 bg-black/60 bg-gradient-to-t from-black via-black/40 to-black/80"></div>
            </div>

            <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.5 }}
                className="relative z-10 w-full max-w-md p-8 md:p-12 bg-black/70 backdrop-blur-md rounded-xl border border-white/10 shadow-2xl"
            >
                <h2 className="text-3xl font-bold mb-8 text-white">Sign In</h2>

                {error && (
                    <motion.div
                        initial={{ opacity: 0, height: 0 }}
                        animate={{ opacity: 1, height: 'auto' }}
                        className="bg-[#e50914]/20 border border-[#e50914]/50 text-white p-3 rounded mb-6 text-sm"
                    >
                        {error}
                    </motion.div>
                )}

                <form onSubmit={handleSubmit} className="space-y-6">
                    <div className="relative group">
                        <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                            <User className="h-5 w-5 text-gray-400 group-focus-within:text-white transition-colors" />
                        </div>
                        <input
                            type="email"
                            placeholder="Email or mobile number"
                            className="w-full bg-[#333] text-white rounded p-3 pl-10 outline-none focus:bg-[#454545] transition-colors border border-transparent focus:border-gray-500"
                            value={email}
                            onChange={(e) => setEmail(e.target.value)}
                            required
                        />
                    </div>

                    <div className="relative group">
                        <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                            <Lock className="h-5 w-5 text-gray-400 group-focus-within:text-white transition-colors" />
                        </div>
                        <input
                            type="password"
                            placeholder="Password"
                            className="w-full bg-[#333] text-white rounded p-3 pl-10 outline-none focus:bg-[#454545] transition-colors border border-transparent focus:border-gray-500"
                            value={password}
                            onChange={(e) => setPassword(e.target.value)}
                            required
                        />
                    </div>

                    <button
                        type="submit"
                        disabled={loading}
                        className="w-full bg-[#e50914] hover:bg-[#f40612] text-white font-bold py-3 rounded transition-all duration-300 flex items-center justify-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed group"
                    >
                        {loading ? 'Signing In...' : 'Sign In'}
                        {!loading && <ArrowRight size={18} className="group-hover:translate-x-1 transition-transform" />}
                    </button>

                    <div className="flex justify-between items-center text-sm text-gray-400">
                        <label className="flex items-center gap-2 cursor-pointer">
                            <input type="checkbox" className="rounded bg-[#333] border-none focus:ring-0" />
                            <span>Remember me</span>
                        </label>
                        <a href="#" className="hover:text-white hover:underline">Need help?</a>
                    </div>
                </form>

                <div className="mt-10 text-gray-400 text-sm">
                    New to CineMatch? <Link to="/register" className="text-white hover:underline font-medium ml-1">Sign up now</Link>.
                </div>
            </motion.div>
        </div>
    );
}
