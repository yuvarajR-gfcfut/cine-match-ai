import React, { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import { getMovie, getReviews, postReview, getRelatedMovies } from '../api';
import MovieCard from '../components/MovieCard';
import { Star, MessageSquare, Send, Play, Plus, Sparkles } from 'lucide-react';
import { motion } from 'framer-motion';

// ------------------------------------------------------------------
// Main MovieDetail Page
// ------------------------------------------------------------------
export default function MovieDetail() {
    const { id } = useParams();
    const [movie, setMovie] = useState(null);
    const [reviews, setReviews] = useState([]);
    const [loading, setLoading] = useState(true);
    const [newReview, setNewReview] = useState({ rating: 5, text: '' });
    const [submitting, setSubmitting] = useState(false);
    const [successMsg, setSuccessMsg] = useState('');
    const [relatedMovies, setRelatedMovies] = useState([]);

    useEffect(() => {
        const fetchData = async () => {
            try {
                const [movieRes, reviewsRes, relatedRes] = await Promise.all([
                    getMovie(id),
                    getReviews(id),
                    getRelatedMovies(id)
                ]);
                setMovie(movieRes.data);
                setReviews(reviewsRes.data);
                setRelatedMovies(relatedRes.data);
            } catch (error) {
                console.error('Error fetching data:', error);
            } finally {
                setLoading(false);
            }
        };
        fetchData();
    }, [id]);

    const handleSubmitReview = async (e) => {
        e.preventDefault();
        setSubmitting(true);
        setSuccessMsg('');
        try {
            const response = await postReview(id, parseFloat(newReview.rating), newReview.text);
            const review = response.data.review;
            setReviews([review, ...reviews]);
            setNewReview({ rating: 5, text: '' });
            setSuccessMsg(review.summary || 'Review posted! 🌟');
            setTimeout(() => setSuccessMsg(''), 5000);
        } catch (error) {
            console.error('Error posting review:', error);
            alert('Failed to post review');
        } finally {
            setSubmitting(false);
        }
    };

    if (loading) return (
        <div className="h-screen flex items-center justify-center">
            <div className="w-12 h-12 border-4 border-red-600 border-t-transparent rounded-full animate-spin"></div>
        </div>
    );
    if (!movie) return <div className="text-center py-20">Movie not found</div>;

    const backdropUrl = `https://tse2.mm.bing.net/th?q=${encodeURIComponent(movie.title + " movie wallpaper 4k")}&w=1920&h=1080&c=7&rs=1&p=0`;
    const avgRating = reviews.length > 0 ? (reviews.reduce((s, r) => s + r.rating, 0) / reviews.length).toFixed(1) : null;

    return (
        <div>
            {/* Hero / Backdrop */}
            <div className="relative h-[60vh] w-full mb-8">
                <div className="absolute inset-0">
                    <div className="absolute inset-0 bg-gradient-to-t from-[#0f172a] via-[#0f172a]/50 to-transparent z-10"></div>
                    <img src={backdropUrl} alt={movie.title} className="w-full h-full object-cover" />
                </div>

                <div className="absolute bottom-0 left-0 right-0 z-20 container p-4 md:p-8 flex flex-col md:flex-row gap-8 items-end">
                    <div className="w-full md:w-2/3">
                        <h1 className="text-4xl md:text-6xl font-bold mb-4 text-white drop-shadow-lg">{movie.title}</h1>
                        <div className="flex flex-wrap gap-3 text-sm font-semibold mb-6 text-gray-300">
                            {avgRating && (
                                <span className="flex items-center gap-1 text-yellow-400 font-bold">
                                    <Star size={14} fill="currentColor" /> {avgRating}/5 ({reviews.length} reviews)
                                </span>
                            )}
                            {movie.genres.map(g => (
                                <span key={g} className="bg-white/10 px-2 py-0.5 rounded-full">{g}</span>
                            ))}
                        </div>
                        <div className="flex gap-4 mb-6">
                            <button className="flex items-center gap-2 bg-white text-black px-6 py-2 rounded font-bold hover:bg-gray-200 transition">
                                <Play fill="currentColor" size={20} /> Play
                            </button>
                            <button className="flex items-center gap-2 bg-gray-600/70 text-white px-6 py-2 rounded font-bold hover:bg-gray-600/90 transition backdrop-blur-sm">
                                <Plus size={20} /> My List
                            </button>
                        </div>
                        <p className="text-lg text-gray-300 max-w-3xl leading-relaxed">{movie.description}</p>
                    </div>
                </div>
            </div>

            <div className="container px-4 pb-20">
                <div className="max-w-4xl mx-auto">
                    {/* Submit Review */}
                    <div className="bg-[#1e293b] p-6 md:p-8 rounded-xl border border-white/5">
                        <h3 className="text-2xl font-bold mb-6 flex items-center gap-2">
                            <MessageSquare className="text-red-500" /> Rate this Title
                        </h3>

                        {successMsg && (
                            <motion.div
                                initial={{ opacity: 0, y: -10 }}
                                animate={{ opacity: 1, y: 0 }}
                                className="bg-green-500/15 border border-green-500/30 text-green-400 p-4 rounded-lg mb-6 text-sm flex items-center gap-2"
                            >
                                <Sparkles size={14} /> <span>{successMsg}</span>
                            </motion.div>
                        )}

                        <form onSubmit={handleSubmitReview}>
                            <div className="grid md:grid-cols-2 gap-8 mb-6">
                                <div>
                                    <label className="block text-sm text-gray-400 mb-3">Your Rating</label>
                                    <div className="flex gap-3">
                                        {[1, 2, 3, 4, 5].map(num => (
                                            <button
                                                key={num}
                                                type="button"
                                                onClick={() => setNewReview({ ...newReview, rating: num })}
                                                className={`w-12 h-12 rounded-full flex items-center justify-center transition-all font-bold text-lg ${newReview.rating >= num
                                                    ? 'bg-yellow-400 text-black scale-110 shadow-lg shadow-yellow-400/20'
                                                    : 'bg-gray-700 text-gray-400 hover:bg-gray-600'}`}
                                            >
                                                {num}
                                            </button>
                                        ))}
                                    </div>
                                    <p className="text-xs text-gray-500 mt-6 italic">
                                        💡 Mention aspects like "acting", "story", or "music" in your review for AI analysis!
                                    </p>
                                </div>
                                <div>
                                    <label className="block text-sm text-gray-400 mb-3">Review</label>
                                    <textarea
                                        className="w-full bg-gray-900 border border-gray-700 rounded-lg p-4 text-white focus:outline-none focus:border-red-500 min-h-[150px] transition-colors resize-none"
                                        placeholder={`Share your thoughts on ${movie.title}...`}
                                        value={newReview.text}
                                        onChange={e => setNewReview({ ...newReview, text: e.target.value })}
                                        required
                                    />
                                </div>
                            </div>
                            <div className="flex justify-end">
                                <button
                                    type="submit"
                                    className="bg-red-600 text-white font-bold py-3 px-10 rounded-lg hover:bg-red-700 transition flex items-center justify-center gap-2 disabled:opacity-50"
                                    disabled={submitting}
                                >
                                    {submitting ? (
                                        <span className="flex items-center gap-2"><div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" /> Analyzing...</span>
                                    ) : (
                                        <><Send size={16} /> Post Review</>
                                    )}
                                </button>
                            </div>
                        </form>
                    </div>
                </div>

                {/* Related Movies Section */}
                {relatedMovies.length > 0 && (
                    <div className="mt-12">
                        <h3 className="text-2xl font-bold mb-6 flex items-center gap-2">
                            Related Movies
                        </h3>
                        <div className="flex overflow-x-auto gap-4 pb-8 scrollbar-hide snap-x">
                            {relatedMovies.map((m) => (
                                <div key={m.id} className="snap-start shrink-0 w-[160px] md:w-[200px]">
                                    <MovieCard movie={m} />
                                </div>
                            ))}
                        </div>
                    </div>
                )}
            </div>
        </div>
    );
}
