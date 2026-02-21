import React, { useState, useEffect, useRef } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { Film, LogOut, Search, X, Bell } from 'lucide-react';
import classNames from 'classnames';
import { motion, AnimatePresence } from 'framer-motion';

export default function Navbar() {
    const { user, logout } = useAuth();
    const navigate = useNavigate();
    const location = useLocation();
    const [scrolled, setScrolled] = useState(false);
    const [searchOpen, setSearchOpen] = useState(false);
    const [searchQuery, setSearchQuery] = useState('');
    const searchInputRef = useRef(null);

    useEffect(() => {
        const handleScroll = () => setScrolled(window.scrollY > 50);
        window.addEventListener('scroll', handleScroll);
        return () => window.removeEventListener('scroll', handleScroll);
    }, []);

    // Auto-focus input when search opens
    useEffect(() => {
        if (searchOpen) {
            setTimeout(() => searchInputRef.current?.focus(), 150);
        }
    }, [searchOpen]);

    // Close search on route change
    useEffect(() => {
        setSearchOpen(false);
        setSearchQuery('');
    }, [location.pathname]);

    const handleLogout = () => {
        logout();
        navigate('/login');
    };

    const handleSearchSubmit = (e) => {
        e.preventDefault();
        if (searchQuery.trim()) {
            navigate(`/search?q=${encodeURIComponent(searchQuery.trim())}`);
            setSearchOpen(false);
            setSearchQuery('');
        }
    };

    const handleSearchKeyDown = (e) => {
        if (e.key === 'Escape') {
            setSearchOpen(false);
            setSearchQuery('');
        }
    };

    const navClass = classNames(
        'fixed top-0 w-full z-50 transition-all duration-300 px-4 md:px-0',
        {
            'bg-[#0f1014] shadow-lg py-3': scrolled,
            'bg-gradient-to-b from-black/80 to-transparent py-5': !scrolled,
        }
    );

    return (
        <nav className={navClass}>
            <div className="container flex items-center justify-between">
                {/* Left: Logo + Nav links */}
                <div className="flex items-center gap-8">
                    <Link to="/" className="text-2xl md:text-3xl font-extrabold tracking-tighter text-red-600 uppercase flex items-center gap-1">
                        OTT<span className="text-white font-light"> Recommendations</span>
                    </Link>

                    {user && !searchOpen && (
                        <div className="hidden md:flex gap-6 text-sm font-medium text-gray-300">
                            <Link to="/" className={`hover:text-white transition ${location.pathname === '/' ? 'text-white font-bold' : ''}`}>Home</Link>
                            <Link to="/recommendations" className={`hover:text-white transition ${location.pathname === '/recommendations' ? 'text-white font-bold' : ''}`}>For You</Link>
                            <Link to="/insights" className={`hover:text-white transition ${location.pathname === '/insights' ? 'text-white font-bold' : ''}`}>Insights</Link>
                        </div>
                    )}
                </div>

                {/* Right: Search + Bells + User */}
                <div className="flex items-center gap-4 text-white">

                    {/* Expanding Search Bar */}
                    <div className="flex items-center">
                        <AnimatePresence>
                            {searchOpen && (
                                <motion.form
                                    initial={{ width: 0, opacity: 0 }}
                                    animate={{ width: 260, opacity: 1 }}
                                    exit={{ width: 0, opacity: 0 }}
                                    transition={{ duration: 0.25, ease: 'easeInOut' }}
                                    onSubmit={handleSearchSubmit}
                                    className="flex items-center bg-white/10 backdrop-blur border border-white/20 rounded-lg overflow-hidden mr-2"
                                >
                                    <input
                                        ref={searchInputRef}
                                        type="text"
                                        value={searchQuery}
                                        onChange={e => setSearchQuery(e.target.value)}
                                        onKeyDown={handleSearchKeyDown}
                                        placeholder="Search movies..."
                                        className="bg-transparent text-white text-sm px-3 py-2 w-full placeholder-gray-400 focus:outline-none"
                                    />
                                    <button
                                        type="button"
                                        onClick={() => { setSearchOpen(false); setSearchQuery(''); }}
                                        className="px-2 text-gray-400 hover:text-white transition"
                                    >
                                        <X size={16} />
                                    </button>
                                </motion.form>
                            )}
                        </AnimatePresence>

                        <button
                            onClick={() => {
                                if (searchOpen && searchQuery.trim()) {
                                    navigate(`/search?q=${encodeURIComponent(searchQuery.trim())}`);
                                    setSearchOpen(false);
                                    setSearchQuery('');
                                } else {
                                    setSearchOpen(prev => !prev);
                                }
                            }}
                            className="cursor-pointer hover:text-gray-300 transition"
                            title="Search"
                        >
                            <Search className="w-5 h-5" />
                        </button>
                    </div>

                    <Bell className="w-5 h-5 cursor-pointer hover:text-gray-300" />

                    {user ? (
                        <div className="flex items-center gap-3">
                            <div className="group relative">
                                <div className="w-8 h-8 rounded bg-blue-600 flex items-center justify-center font-bold cursor-pointer">
                                    {user.name[0].toUpperCase()}
                                </div>
                                {/* Dropdown */}
                                <div className="absolute right-0 top-full pt-2 w-48 hidden group-hover:block">
                                    <div className="bg-black/90 border border-gray-700 rounded shadow-xl p-2">
                                        <div className="px-4 py-2 text-sm text-gray-300 border-b border-gray-700 mb-2">
                                            Signed in as <br /><span className="text-white font-bold">{user.name}</span>
                                        </div>
                                        <button onClick={handleLogout} className="w-full text-left px-4 py-2 text-sm hover:underline hover:text-white flex items-center gap-2 cursor-pointer">
                                            <LogOut size={14} /> Sign out
                                        </button>
                                    </div>
                                </div>
                            </div>
                        </div>
                    ) : (
                        <div className="flex gap-4">
                            <Link to="/login" className="font-bold hover:text-gray-300">Login</Link>
                            <Link to="/register" className="bg-red-600 px-4 py-1 rounded font-bold hover:bg-red-700 transition">Sign Up</Link>
                        </div>
                    )}
                </div>
            </div>
        </nav>
    );
}
