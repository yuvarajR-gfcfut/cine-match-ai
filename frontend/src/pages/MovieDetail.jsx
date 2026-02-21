import React, { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import { getMovie, getReviews, postReview } from '../api';
import { Star, MessageSquare, Send, Play, Plus, Sparkles } from 'lucide-react';
import { motion } from 'framer-motion';

// ------------------------------------------------------------------
// Sentiment color helpers
// ------------------------------------------------------------------
const sentimentColor = (s) => ({
    positive: 'bg-green-500',
    negative: 'bg-red-500',
    neutral: 'bg-gray-500',
    mixed: 'bg-yellow-500',
})[s] || 'bg-gray-500';

const sentimentBadgeColor = (s) => ({
    positive: 'bg-green-500/20 text-green-400 border-green-500/30',
    negative: 'bg-red-500/20 text-red-400 border-red-500/30',
    neutral: 'bg-gray-500/20 text-gray-400 border-gray-500/30',
    mixed: 'bg-yellow-500/20 text-yellow-400 border-yellow-500/30',
})[s] || 'bg-gray-500/20 text-gray-400 border-gray-500/30';

const sentimentIcon = (s) => ({ positive: '✅', negative: '❌', neutral: '➖', mixed: '⚡' })[s] || '➖';

// ------------------------------------------------------------------
// AspectBars — visual aspect score breakdown
// ------------------------------------------------------------------
function AspectBars({ reviews }) {
    // Aggregate aspects from all reviews
    const aggregated = {};

    // Track overall sentiment for every review
    aggregated['overall experience'] = { positive: 0, negative: 0, total: 0 };

    reviews.forEach(r => {
        // Update overall experience
        const overall = r.overall_sentiment;
        if (overall === 'positive') aggregated['overall experience'].positive++;
        if (overall === 'negative') aggregated['overall experience'].negative++;
        aggregated['overall experience'].total++;

        Object.entries(r.aspects || {}).forEach(([aspect, sentiment]) => {
            if (!aggregated[aspect]) aggregated[aspect] = { positive: 0, negative: 0, total: 0 };
            if (sentiment === 'positive') aggregated[aspect].positive++;
            if (sentiment === 'negative') aggregated[aspect].negative++;
            aggregated[aspect].total++;
        });
    });

    // Sort to keep 'overall experience' at the top
    const aspects = Object.entries(aggregated).sort((a, b) => {
        if (a[0] === 'overall experience') return -1;
        if (b[0] === 'overall experience') return 1;
        return 0;
    });
    if (aspects.length === 0) return null;

    return (
        <div className="bg-[#1e293b] rounded-xl border border-white/5 p-6 mb-6">
            <h3 className="text-lg font-bold mb-4 flex items-center gap-2">
                <Sparkles size={18} className="text-yellow-400" /> Aspect Breakdown
            </h3>
            <div className="space-y-3">
                {aspects.map(([aspect, counts]) => {
                    const score = counts.total > 0 ? counts.positive / counts.total : 0.5;
                    const pct = Math.round(score * 100);
                    const sentiment = score >= 0.6 ? 'positive' : score <= 0.4 ? 'negative' : 'mixed';
                    return (
                        <div key={aspect}>
                            <div className="flex justify-between text-sm mb-1">
                                <span className="capitalize font-medium text-gray-300">{aspect}</span>
                                <span className={`text-xs font-bold ${score >= 0.6 ? 'text-green-400' : score <= 0.4 ? 'text-red-400' : 'text-yellow-400'}`}>
                                    {pct}% positive
                                </span>
                            </div>
                            <div className="h-2 bg-gray-700 rounded-full overflow-hidden">
                                <motion.div
                                    initial={{ width: 0 }}
                                    animate={{ width: `${pct}%` }}
                                    transition={{ duration: 0.8, ease: 'easeOut' }}
                                    className={`h-full rounded-full ${sentimentColor(sentiment)}`}
                                />
                            </div>
                        </div>
                    );
                })}
            </div>
        </div>
    );
}

// ------------------------------------------------------------------
// ReviewCard — single review with ABSA tags
// ------------------------------------------------------------------
function ReviewCard({ review }) {
    const aspects = review.aspects || {};
    const hasAspects = Object.keys(aspects).length > 0;

    return (
        <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            className="bg-[#1e293b] p-5 rounded-xl border border-white/5"
        >
            {/* Header */}
            <div className="flex justify-between items-start mb-3">
                <div className="flex items-center gap-3">
                    <div className="w-8 h-8 rounded-full bg-blue-600 flex items-center justify-center font-bold text-sm">
                        {(review.user_name || 'U')[0].toUpperCase()}
                    </div>
                    <div>
                        <span className="font-semibold text-sm">{review.user_name || 'Anonymous'}</span>
                        <div className="flex items-center gap-1 text-yellow-400">
                            {[...Array(5)].map((_, i) => (
                                <Star
                                    key={i}
                                    size={12}
                                    fill={i < review.rating ? 'currentColor' : 'none'}
                                    stroke="currentColor"
                                />
                            ))}
                        </div>
                    </div>
                </div>
                <span className="text-xs text-gray-500">
                    {new Date(review.created_at || review.timestamp).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })}
                </span>
            </div>

            {/* Review text */}
            <p className="text-gray-300 text-sm leading-relaxed mb-3">{review.text}</p>

            {/* AI Summary */}
            {review.summary && (
                <div className="bg-white/5 rounded-lg px-3 py-2 text-xs text-gray-400 italic mb-3 flex items-center gap-2">
                    <Sparkles size={12} className="text-yellow-400 shrink-0" />
                    <span>AI: {review.summary}</span>
                </div>
            )}

            {/* Aspect Tags */}
            {hasAspects && (
                <div className="flex flex-wrap gap-1.5">
                    {Object.entries(aspects).map(([aspect, sentiment]) => (
                        <span
                            key={aspect}
                            className={`text-xs px-2 py-0.5 rounded-full border capitalize ${sentimentBadgeColor(sentiment)}`}
                        >
                            {sentimentIcon(sentiment)} {aspect}
                        </span>
                    ))}
                </div>
            )}
        </motion.div>
    );
}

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

    useEffect(() => {
        const fetchData = async () => {
            try {
                const [movieRes, reviewsRes] = await Promise.all([
                    getMovie(id),
                    getReviews(id)
                ]);
                setMovie(movieRes.data);
                setReviews(reviewsRes.data);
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
                <div className="grid md:grid-cols-3 gap-8">
                    {/* Left: Reviews List */}
                    <div className="md:col-span-2">
                        <h2 className="text-2xl font-bold mb-4 flex items-center gap-2">
                            <MessageSquare className="text-red-500" /> Reviews ({reviews.length})
                        </h2>

                        {/* Aspect Bars */}
                        <AspectBars reviews={reviews} />

                        {/* Review Cards */}
                        <div className="space-y-4">
                            {reviews.length === 0 ? (
                                <p className="text-gray-400 italic py-8 text-center">No reviews yet. Be the first to review!</p>
                            ) : (
                                reviews.map(r => <ReviewCard key={r.id} review={r} />)
                            )}
                        </div>
                    </div>

                    {/* Right: Submit Review */}
                    <div>
                        <div className="bg-[#1e293b] p-6 rounded-xl border border-white/5 sticky top-24">
                            <h3 className="text-xl font-bold mb-4">Rate this Title</h3>

                            {successMsg && (
                                <motion.div
                                    initial={{ opacity: 0, y: -10 }}
                                    animate={{ opacity: 1, y: 0 }}
                                    className="bg-green-500/15 border border-green-500/30 text-green-400 p-3 rounded-lg mb-4 text-sm flex items-center gap-2"
                                >
                                    <Sparkles size={14} /> <span>{successMsg}</span>
                                </motion.div>
                            )}

                            <form onSubmit={handleSubmitReview}>
                                <div className="mb-4">
                                    <label className="block text-sm text-gray-400 mb-2">Your Rating</label>
                                    <div className="flex gap-2">
                                        {[1, 2, 3, 4, 5].map(num => (
                                            <button
                                                key={num}
                                                type="button"
                                                onClick={() => setNewReview({ ...newReview, rating: num })}
                                                className={`w-9 h-9 rounded-full flex items-center justify-center transition-all font-bold text-sm ${newReview.rating >= num
                                                    ? 'bg-yellow-400 text-black scale-110'
                                                    : 'bg-gray-700 text-gray-400 hover:bg-gray-600'}`}
                                            >
                                                {num}
                                            </button>
                                        ))}
                                    </div>
                                </div>
                                <div className="mb-4">
                                    <label className="block text-sm text-gray-400 mb-2">Review</label>
                                    <textarea
                                        className="w-full bg-gray-900 border border-gray-700 rounded-lg p-3 text-white focus:outline-none focus:border-red-500 min-h-[120px] transition-colors"
                                        placeholder={`Share your thoughts on ${movie.title}...`}
                                        value={newReview.text}
                                        onChange={e => setNewReview({ ...newReview, text: e.target.value })}
                                        required
                                    />
                                    <p className="text-xs text-gray-500 mt-1">💡 Mention aspects like "acting", "story", "music" for better analysis!</p>
                                </div>
                                <button
                                    type="submit"
                                    className="w-full bg-red-600 text-white font-bold py-3 rounded-lg hover:bg-red-700 transition flex items-center justify-center gap-2 disabled:opacity-50"
                                    disabled={submitting}
                                >
                                    {submitting ? (
                                        <span className="flex items-center gap-2"><div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" /> Analyzing...</span>
                                    ) : (
                                        <><Send size={16} /> Post Review</>
                                    )}
                                </button>
                            </form>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
}
