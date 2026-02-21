import React, { useEffect, useState, useMemo } from 'react';
import { getRecommendations } from '../api';
import { useAuth } from '../context/AuthContext';
import { Link } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { Sparkles, Play, ThumbsUp, Star, ChevronRight, Flame, Clock, Trophy } from 'lucide-react';

// ---------- Genre pill filter ----------
const ALL_GENRES = ['All', 'Action', 'Drama', 'Sci-Fi', 'Comedy', 'Crime', 'Adventure', 'Animation'];

// ---------- Big Feature Card (rank 1-3) ----------
function FeaturedCard({ movie, rank }) {
    const imgUrl = `https://tse2.mm.bing.net/th?q=${encodeURIComponent(movie.title + " movie wallpaper cinematic 4k wide")}&w=800&h=450&c=7&rs=1&p=0`;
    const rankColors = ['from-yellow-500', 'from-gray-300', 'from-amber-600'];
    const rankLabels = ['#1 Pick', '#2 Pick', '#3 Pick'];

    return (
        <Link to={`/movie/${movie.id}`}>
            <motion.div
                className="relative rounded-2xl overflow-hidden cursor-pointer group h-[260px] md:h-[320px]"
                whileHover={{ scale: 1.02 }}
                transition={{ duration: 0.25 }}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
            >
                <img src={imgUrl} alt={movie.title} className="w-full h-full object-cover brightness-75 group-hover:brightness-90 transition-all duration-500" />

                {/* Gradient overlay */}
                <div className="absolute inset-0 bg-gradient-to-t from-black via-black/40 to-transparent" />

                {/* Rank badge */}
                <div className={`absolute top-4 left-4 bg-gradient-to-r ${rankColors[rank]} to-transparent text-black font-extrabold text-xs px-3 py-1 rounded-full shadow-lg`}>
                    {rankLabels[rank]}
                </div>

                {/* Content */}
                <div className="absolute bottom-0 left-0 right-0 p-5">
                    <div className="flex flex-wrap gap-1 mb-2">
                        {(movie.genres || []).slice(0, 3).map(g => (
                            <span key={g} className="text-[10px] bg-white/15 text-white px-2 py-0.5 rounded-full font-medium">{g}</span>
                        ))}
                    </div>
                    <h3 className="text-xl md:text-2xl font-extrabold text-white mb-2 drop-shadow">{movie.title}</h3>
                    {movie.recommendation_reason && (
                        <div className="flex items-start gap-2 mb-3 bg-red-600/20 border border-red-500/30 p-2 rounded-lg">
                            <Sparkles size={14} className="text-red-400 mt-1 shrink-0" />
                            <p className="text-red-100 text-[11px] leading-tight italic font-medium">
                                "{movie.recommendation_reason}"
                            </p>
                        </div>
                    )}
                    <p className="text-gray-300 text-xs line-clamp-2 max-w-md mb-3">{movie.description}</p>
                    <div className="flex items-center gap-3">
                        <button className="flex items-center gap-2 bg-white text-black px-5 py-2 rounded-lg font-bold text-sm hover:bg-gray-200 transition">
                            <Play size={14} fill="currentColor" /> Play Now
                        </button>
                        <span className="text-green-400 text-xs font-bold">✓ Top Match</span>
                    </div>
                </div>
            </motion.div>
        </Link>
    );
}

// ---------- Standard Movie Card for the grid ----------
function RecMovieCard({ movie, index }) {
    const imgUrl = `https://tse2.mm.bing.net/th?q=${encodeURIComponent(movie.title + " movie poster")}&w=300&h=450&c=7&rs=1&p=0`;

    return (
        <Link to={`/movie/${movie.id}`}>
            <motion.div
                className="relative rounded-xl overflow-hidden bg-[#1e293b] cursor-pointer group aspect-[2/3]"
                initial={{ opacity: 0, y: 15 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: index * 0.04, duration: 0.3 }}
                whileHover={{ y: -6, scale: 1.03 }}
            >
                <img src={imgUrl} alt={movie.title} className="w-full h-full object-cover group-hover:brightness-50 transition-all duration-300" loading="lazy" />

                {/* Ranking number watermark */}
                <div className="absolute top-2 left-2 text-5xl font-black text-white/10 leading-none select-none">{index + 1}</div>

                {/* Hover overlay */}
                <div className="absolute inset-0 flex flex-col justify-end p-3 opacity-0 group-hover:opacity-100 transition-opacity duration-300 bg-gradient-to-t from-black/95 via-black/60 to-transparent">
                    <div className="flex gap-2 mb-2">
                        <div className="w-8 h-8 rounded-full bg-white flex items-center justify-center text-black hover:scale-110 transition">
                            <Play size={14} fill="currentColor" />
                        </div>
                    </div>
                    <h4 className="text-white font-bold text-sm leading-tight mb-1">{movie.title}</h4>
                    <div className="flex items-center gap-2 text-[10px] mb-2">
                        <span className="text-green-400 font-bold">✓ Recommended</span>
                    </div>
                    {movie.recommendation_reason && (
                        <p className="text-red-300 text-[9px] leading-tight italic mb-2 line-clamp-2">
                            "{movie.recommendation_reason}"
                        </p>
                    )}
                    {(movie.genres || []).length > 0 && (
                        <div className="flex flex-wrap gap-1 mt-1">
                            {(movie.genres || []).slice(0, 2).map(g => (
                                <span key={g} className="text-[9px] bg-white/15 text-white px-1.5 py-0.5 rounded-full">{g}</span>
                            ))}
                        </div>
                    )}
                </div>
            </motion.div>
        </Link>
    );
}

// ---------- Stat Card ----------
function StatCard({ icon: Icon, label, value, color }) {
    return (
        <div className={`bg-white/5 border border-white/10 rounded-xl p-4 flex items-center gap-4`}>
            <div className={`w-10 h-10 rounded-full flex items-center justify-center ${color}`}>
                <Icon size={18} className="text-white" />
            </div>
            <div>
                <p className="text-2xl font-extrabold text-white">{value}</p>
                <p className="text-xs text-gray-400">{label}</p>
            </div>
        </div>
    );
}

// ---------- Main Page ----------
export default function Recommendations() {
    const [movies, setMovies] = useState([]);
    const [loading, setLoading] = useState(true);
    const [activeGenre, setActiveGenre] = useState('All');
    const { user } = useAuth();

    useEffect(() => {
        const fetchRecs = async () => {
            try {
                if (user) {
                    const response = await getRecommendations(user.id);
                    setMovies(response.data);
                }
            } catch (error) {
                console.error('Error fetching recommendations:', error);
            } finally {
                setLoading(false);
            }
        };
        fetchRecs();
    }, [user]);

    const filteredMovies = useMemo(() => {
        if (activeGenre === 'All') return movies;
        return movies.filter(m => (m.genres || []).some(g => g.toLowerCase() === activeGenre.toLowerCase()));
    }, [movies, activeGenre]);

    const featuredMovies = movies.slice(0, 3);
    const gridMovies = filteredMovies.slice(activeGenre === 'All' ? 3 : 0);

    if (loading) return (
        <div className="h-screen flex flex-col items-center justify-center gap-4">
            <div className="w-14 h-14 border-4 border-red-600 border-t-transparent rounded-full animate-spin" />
            <p className="text-gray-400 text-sm animate-pulse">Curating your picks...</p>
        </div>
    );

    return (
        <div className="min-h-screen pb-20">
            {/* ── Hero Header ── */}
            <div className="relative pt-28 pb-12 px-4 md:px-0 text-center overflow-hidden">
                {/* Animated background blobs */}
                <div className="absolute inset-0 -z-10 overflow-hidden">
                    <div className="absolute top-0 left-1/4 w-96 h-96 bg-red-600/10 rounded-full blur-3xl animate-pulse" />
                    <div className="absolute top-10 right-1/4 w-80 h-80 bg-purple-600/10 rounded-full blur-3xl animate-pulse delay-1000" />
                </div>

                <motion.div initial={{ opacity: 0, y: -20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.6 }}>
                    <div className="inline-flex items-center gap-2 bg-red-600/20 border border-red-500/30 text-red-400 text-xs font-bold px-4 py-1.5 rounded-full mb-4">
                        <Sparkles size={12} /> AI-Powered Picks
                    </div>
                    <h1 className="text-4xl md:text-6xl font-extrabold mb-4 bg-gradient-to-r from-white via-gray-200 to-gray-400 bg-clip-text text-transparent">
                        Top Picks For You
                    </h1>
                    <p className="text-gray-400 text-lg max-w-lg mx-auto">
                        Personalized using your reviews, ratings & viewing patterns.
                    </p>
                </motion.div>

                {/* Stats row */}
                {movies.length > 0 && (
                    <motion.div
                        initial={{ opacity: 0, y: 20 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ delay: 0.3 }}
                        className="container mt-8 grid grid-cols-3 gap-3 max-w-lg mx-auto"
                    >
                        <StatCard icon={Trophy} label="Curated Picks" value={movies.length} color="bg-yellow-500" />
                        <StatCard icon={Flame} label="Top Genres" value={(([...new Set(movies.flatMap(m => m.genres || []))]).length)} color="bg-red-500" />
                        <StatCard icon={Star} label="Avg Match" value="95%" color="bg-purple-500" />
                    </motion.div>
                )}
            </div>

            <div className="container px-4">
                {movies.length === 0 ? (
                    <div className="text-center py-24 bg-white/5 rounded-2xl border border-white/10">
                        <ThumbsUp size={56} className="mx-auto text-gray-600 mb-4" />
                        <h2 className="text-2xl font-bold mb-2">No Recommendations Yet</h2>
                        <p className="text-gray-400 mb-6 max-w-sm mx-auto">Rate some movies or explore more content to help us understand your taste.</p>
                        <Link to="/" className="inline-flex items-center gap-2 bg-red-600 text-white px-8 py-3 rounded-full font-bold hover:bg-red-700 transition">
                            Explore Movies <ChevronRight size={16} />
                        </Link>
                    </div>
                ) : (
                    <>
                        {/* ── Featured Top 3 ── */}
                        <section className="mb-12">
                            <div className="flex items-center gap-2 mb-4">
                                <Trophy size={18} className="text-yellow-400" />
                                <h2 className="text-lg font-bold text-gray-200">Editor's Top 3</h2>
                            </div>
                            <div className="grid md:grid-cols-3 gap-4">
                                {featuredMovies.map((m, i) => <FeaturedCard key={m.id} movie={m} rank={i} />)}
                            </div>
                        </section>

                        {/* ── Genre Filter ── */}
                        <section className="mb-8">
                            <div className="flex items-center gap-2 mb-4">
                                <Flame size={18} className="text-red-500" />
                                <h2 className="text-lg font-bold text-gray-200">More For You</h2>
                            </div>
                            <div className="flex gap-2 flex-wrap mb-6">
                                {ALL_GENRES.map(genre => (
                                    <button
                                        key={genre}
                                        onClick={() => setActiveGenre(genre)}
                                        className={`px-4 py-1.5 rounded-full text-sm font-semibold transition-all ${activeGenre === genre
                                            ? 'bg-red-600 text-white shadow-lg shadow-red-600/30'
                                            : 'bg-white/5 text-gray-400 hover:bg-white/10 hover:text-white border border-white/10'
                                            }`}
                                    >
                                        {genre}
                                    </button>
                                ))}
                            </div>

                            {/* Movie Grid */}
                            <AnimatePresence mode="wait">
                                {gridMovies.length === 0 ? (
                                    <motion.div
                                        key="empty"
                                        initial={{ opacity: 0 }}
                                        animate={{ opacity: 1 }}
                                        exit={{ opacity: 0 }}
                                        className="text-center py-12 text-gray-500"
                                    >
                                        <p>No picks in <span className="text-white font-semibold">{activeGenre}</span> yet.</p>
                                        <button onClick={() => setActiveGenre('All')} className="mt-2 text-red-400 underline text-sm">Show all</button>
                                    </motion.div>
                                ) : (
                                    <motion.div
                                        key={activeGenre}
                                        initial={{ opacity: 0, y: 10 }}
                                        animate={{ opacity: 1, y: 0 }}
                                        exit={{ opacity: 0 }}
                                        className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-4"
                                    >
                                        {gridMovies.map((movie, i) => (
                                            <RecMovieCard key={movie.id} movie={movie} index={i} />
                                        ))}
                                    </motion.div>
                                )}
                            </AnimatePresence>
                        </section>
                    </>
                )}
            </div>
        </div>
    );
}
