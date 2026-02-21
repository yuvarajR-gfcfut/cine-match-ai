import React, { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { getInsights } from '../api';
import {
    BarChart2, AlertCircle, Users, MessageSquare,
    TrendingUp, Sparkles, Eye, Tag
} from 'lucide-react';

// ------- Helpers -------
const sentimentColors = {
    positive: { bg: 'bg-green-500', text: 'text-green-400', glow: 'shadow-green-500/20' },
    negative: { bg: 'bg-red-500', text: 'text-red-400', glow: 'shadow-red-500/20' },
    neutral: { bg: 'bg-gray-500', text: 'text-gray-400', glow: 'shadow-gray-500/20' },
};

function StatCard({ icon: Icon, label, value, sub, color }) {
    return (
        <motion.div
            initial={{ opacity: 0, y: 15 }}
            animate={{ opacity: 1, y: 0 }}
            className={`bg-white/5 border border-white/10 rounded-2xl p-5 flex items-center gap-4 hover:bg-white/8 transition`}
        >
            <div className={`w-12 h-12 rounded-xl flex items-center justify-center ${color}`}>
                <Icon size={22} className="text-white" />
            </div>
            <div>
                <p className="text-2xl font-extrabold">{value}</p>
                <p className="text-sm font-medium text-gray-300">{label}</p>
                {sub && <p className="text-xs text-gray-500 mt-0.5">{sub}</p>}
            </div>
        </motion.div>
    );
}

function AspectBar({ aspect, positive_pct, total, index }) {
    const color = positive_pct >= 60 ? 'bg-green-500' : positive_pct <= 40 ? 'bg-red-500' : 'bg-yellow-500';
    const textColor = positive_pct >= 60 ? 'text-green-400' : positive_pct <= 40 ? 'text-red-400' : 'text-yellow-400';
    return (
        <motion.div
            initial={{ opacity: 0, x: -20 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ delay: index * 0.1 }}
            className="mb-4"
        >
            <div className="flex justify-between items-center mb-1.5">
                <span className="capitalize font-semibold text-gray-200">{aspect}</span>
                <div className="flex items-center gap-3 text-xs">
                    <span className="text-gray-500">{total} mentions</span>
                    <span className={`font-bold ${textColor}`}>{positive_pct}% positive</span>
                </div>
            </div>
            <div className="h-3 bg-gray-800 rounded-full overflow-hidden">
                <motion.div
                    initial={{ width: 0 }}
                    animate={{ width: `${positive_pct}%` }}
                    transition={{ duration: 0.9, ease: 'easeOut', delay: index * 0.1 }}
                    className={`h-full rounded-full ${color}`}
                />
            </div>
        </motion.div>
    );
}

function SentimentDonut({ counts }) {
    const total = (counts.positive || 0) + (counts.negative || 0) + (counts.neutral || 0);
    if (total === 0) return <p className="text-gray-500 text-center py-4">No data yet</p>;

    const segments = [
        { label: 'Positive', count: counts.positive || 0, color: '#22c55e' },
        { label: 'Negative', count: counts.negative || 0, color: '#ef4444' },
        { label: 'Neutral', count: counts.neutral || 0, color: '#6b7280' },
    ];

    // Simple visual bar chart since SVG donut is complex
    return (
        <div className="space-y-3 mt-2">
            {segments.map(seg => (
                <div key={seg.label}>
                    <div className="flex justify-between text-sm mb-1">
                        <span className="font-medium" style={{ color: seg.color }}>{seg.label}</span>
                        <span className="text-gray-400">{seg.count} ({Math.round(seg.count / total * 100)}%)</span>
                    </div>
                    <div className="h-2.5 bg-gray-800 rounded-full overflow-hidden">
                        <motion.div
                            initial={{ width: 0 }}
                            animate={{ width: `${Math.round(seg.count / total * 100)}%` }}
                            transition={{ duration: 0.8, ease: 'easeOut' }}
                            className="h-full rounded-full"
                            style={{ backgroundColor: seg.color }}
                        />
                    </div>
                </div>
            ))}
        </div>
    );
}

function EntityCard({ title, data, icon: Icon }) {
    const entries = Object.entries(data || {});
    if (entries.length === 0) return (
        <div className="text-center text-gray-500 py-6 text-sm italic">No mentions yet</div>
    );
    const max = Math.max(...entries.map(e => e[1]));
    return (
        <div className="space-y-2">
            {entries.slice(0, 8).map(([name, count], i) => (
                <div key={name} className="flex items-center gap-3">
                    <div className="w-5 h-5 rounded-full bg-purple-600/30 flex items-center justify-center flex-shrink-0">
                        <Icon size={10} className="text-purple-400" />
                    </div>
                    <span className="text-sm text-gray-300 flex-1">{name}</span>
                    <div className="flex items-center gap-2">
                        <div className="w-24 h-1.5 bg-gray-700 rounded-full overflow-hidden">
                            <motion.div
                                initial={{ width: 0 }}
                                animate={{ width: `${(count / max) * 100}%` }}
                                transition={{ duration: 0.6, delay: i * 0.05 }}
                                className="h-full bg-purple-500 rounded-full"
                            />
                        </div>
                        <span className="text-xs text-gray-500 w-4 text-right">{count}</span>
                    </div>
                </div>
            ))}
        </div>
    );
}

function TimelineChart({ data }) {
    if (!data || data.length === 0) return (
        <div className="text-center text-gray-500 py-6 text-sm italic">No timeline data yet</div>
    );
    const maxVal = Math.max(...data.flatMap(d => [d.positive, d.negative, d.neutral])) || 1;
    const last7 = data.slice(-7);
    return (
        <div className="flex items-end gap-2 h-28 mt-2">
            {last7.map((day, i) => (
                <div key={day.date} className="flex-1 flex flex-col items-center gap-1">
                    <div className="flex gap-0.5 items-end h-20 w-full justify-center">
                        <div className="w-2 rounded-t bg-green-500 transition-all" style={{ height: `${(day.positive / maxVal) * 80}px` }} title={`${day.positive} positive`} />
                        <div className="w-2 rounded-t bg-red-500 transition-all" style={{ height: `${(day.negative / maxVal) * 80}px` }} title={`${day.negative} negative`} />
                        <div className="w-2 rounded-t bg-gray-500 transition-all" style={{ height: `${(day.neutral / maxVal) * 80}px` }} title={`${day.neutral} neutral`} />
                    </div>
                    <span className="text-[10px] text-gray-500 rotate-45 origin-left">{day.date.slice(5)}</span>
                </div>
            ))}
            <div className="text-[10px] text-gray-600 flex flex-col gap-1 ml-2 pb-4">
                <span className="flex items-center gap-1"><span className="w-2 h-2 bg-green-500 rounded-sm inline-block"></span>+</span>
                <span className="flex items-center gap-1"><span className="w-2 h-2 bg-red-500 rounded-sm inline-block"></span>-</span>
                <span className="flex items-center gap-1"><span className="w-2 h-2 bg-gray-500 rounded-sm inline-block"></span>~</span>
            </div>
        </div>
    );
}

// ------- Main Dashboard -------
export default function Insights() {
    const [data, setData] = useState(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);

    useEffect(() => {
        getInsights()
            .then(res => setData(res.data))
            .catch(() => setError('Could not load insights. Make sure the backend is running.'))
            .finally(() => setLoading(false));
    }, []);

    if (loading) return (
        <div className="h-screen flex flex-col items-center justify-center gap-4">
            <div className="w-12 h-12 border-4 border-purple-600 border-t-transparent rounded-full animate-spin" />
            <p className="text-gray-400 text-sm animate-pulse">Analysing platform sentiment...</p>
        </div>
    );

    if (error) return (
        <div className="pt-24 container text-center py-20">
            <AlertCircle size={48} className="mx-auto text-red-500 mb-4" />
            <p className="text-red-400 font-medium">{error}</p>
        </div>
    );

    const { total_reviews, sentiment_counts, sarcasm_count, top_aspects, ner_mentions, sentiment_by_day } = data;
    const sarcasmPct = total_reviews > 0 ? Math.round((sarcasm_count / total_reviews) * 100) : 0;

    return (
        <div className="pt-24 pb-20 min-h-screen">
            {/* Header */}
            <div className="relative overflow-hidden py-10 mb-8">
                <div className="absolute inset-0 -z-10">
                    <div className="absolute top-0 left-1/3 w-72 h-72 bg-purple-600/10 rounded-full blur-3xl animate-pulse" />
                    <div className="absolute top-5 right-1/3 w-56 h-56 bg-blue-600/10 rounded-full blur-3xl animate-pulse delay-700" />
                </div>
                <div className="container px-4 text-center">
                    <div className="inline-flex items-center gap-2 bg-purple-600/20 border border-purple-500/30 text-purple-400 text-xs font-bold px-4 py-1.5 rounded-full mb-4">
                        <BarChart2 size={12} /> NLP Insights Dashboard
                    </div>
                    <h1 className="text-4xl md:text-5xl font-extrabold bg-gradient-to-r from-purple-400 via-blue-400 to-cyan-400 bg-clip-text text-transparent mb-2">
                        Sentiment Intelligence
                    </h1>
                    <p className="text-gray-400 max-w-lg mx-auto text-sm">
                        Platform-wide NLP analytics — aspect trends, sarcasm detection, named entities, and sentiment over time.
                    </p>
                </div>
            </div>

            <div className="container px-4">
                {/* Stat Cards */}
                <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-8">
                    <StatCard icon={MessageSquare} label="Total Reviews" value={total_reviews} color="bg-blue-600" />
                    <StatCard icon={TrendingUp} label="Positive Reviews" value={sentiment_counts?.positive || 0}
                        sub={`${total_reviews > 0 ? Math.round((sentiment_counts?.positive || 0) / total_reviews * 100) : 0}% of all`}
                        color="bg-green-600" />
                    <StatCard icon={AlertCircle} label="Sarcastic Reviews" value={sarcasm_count}
                        sub={`${sarcasmPct}% sarcasm rate`} color="bg-orange-500" />
                    <StatCard icon={Sparkles} label="Aspects Detected" value={top_aspects?.length || 0} color="bg-purple-600" />
                </div>

                <div className="grid md:grid-cols-2 gap-6 mb-6">
                    {/* Sentiment Distribution */}
                    <div className="bg-white/5 border border-white/10 rounded-2xl p-6">
                        <h2 className="text-base font-bold mb-1 flex items-center gap-2">
                            <TrendingUp size={16} className="text-green-400" /> Overall Sentiment Split
                        </h2>
                        <p className="text-xs text-gray-500 mb-4">Breakdown of all review sentiments on the platform</p>
                        <SentimentDonut counts={sentiment_counts || {}} />
                    </div>

                    {/* Timeline */}
                    <div className="bg-white/5 border border-white/10 rounded-2xl p-6">
                        <h2 className="text-base font-bold mb-1 flex items-center gap-2">
                            <BarChart2 size={16} className="text-blue-400" /> Sentiment Trend (Last 7 Days)
                        </h2>
                        <p className="text-xs text-gray-500 mb-4">Daily review sentiment distribution</p>
                        <TimelineChart data={sentiment_by_day || []} />
                    </div>
                </div>

                {/* Aspect Breakdown */}
                {top_aspects && top_aspects.length > 0 && (
                    <div className="bg-white/5 border border-white/10 rounded-2xl p-6 mb-6">
                        <h2 className="text-base font-bold mb-1 flex items-center gap-2">
                            <Eye size={16} className="text-yellow-400" /> Aspect Sentiment Breakdown
                        </h2>
                        <p className="text-xs text-gray-500 mb-5">
                            Which aspects users praise or criticise most — powering ABSA recommendations
                        </p>
                        <div className="grid md:grid-cols-2 gap-x-8">
                            {top_aspects.map((a, i) => (
                                <AspectBar key={a.aspect} {...a} index={i} />
                            ))}
                        </div>
                    </div>
                )}

                {/* NER — Named Entity Mentions */}
                <div className="grid md:grid-cols-2 gap-6 mb-6">
                    <div className="bg-white/5 border border-white/10 rounded-2xl p-6">
                        <h2 className="text-base font-bold mb-1 flex items-center gap-2">
                            <Users size={16} className="text-pink-400" /> Most Mentioned Actors
                        </h2>
                        <p className="text-xs text-gray-500 mb-4">Named Entity Recognition (NER)</p>
                        <EntityCard data={ner_mentions?.actors || {}} icon={Users} />
                    </div>
                    <div className="bg-white/5 border border-white/10 rounded-2xl p-6">
                        <h2 className="text-base font-bold mb-1 flex items-center gap-2">
                            <Tag size={16} className="text-cyan-400" /> Most Mentioned Shows / Films
                        </h2>
                        <p className="text-xs text-gray-500 mb-4">Named Entity Recognition (NER)</p>
                        <EntityCard data={ner_mentions?.shows || {}} icon={Tag} />
                    </div>
                </div>

                {/* Explainability note */}
                <div className="bg-gradient-to-r from-purple-900/30 to-blue-900/30 border border-purple-500/20 rounded-2xl p-6">
                    <h2 className="font-bold text-base mb-2 flex items-center gap-2">
                        <Sparkles size={16} className="text-yellow-400" /> SHAP-Style Keyword Explainability
                    </h2>
                    <p className="text-sm text-gray-400 mb-3">
                        Every review is analyzed word-by-word. Positive words get <span className="text-green-400 font-semibold">+1.0</span> influence,
                        negative words get <span className="text-red-400 font-semibold">-1.0</span>,
                        negation words get <span className="text-orange-400 font-semibold">-0.5</span>, and
                        aspect keywords are highlighted separately.
                    </p>
                    <div className="flex flex-wrap gap-2 text-xs font-mono">
                        {[
                            { word: 'brilliant', color: 'bg-green-500/20 text-green-400 border-green-500/30', label: '+1.0 positive' },
                            { word: 'acting', color: 'bg-blue-500/20  text-blue-400  border-blue-500/30', label: 'aspect' },
                            { word: 'not', color: 'bg-orange-500/20 text-orange-400 border-orange-500/30', label: '-0.5 negation' },
                            { word: 'boring', color: 'bg-red-500/20   text-red-400   border-red-500/30', label: '-1.0 negative' },
                            { word: 'story', color: 'bg-blue-500/20  text-blue-400  border-blue-500/30', label: 'aspect' },
                        ].map(({ word, color, label }) => (
                            <span key={word} className={`px-3 py-1 rounded-full border ${color}`}>
                                {word} <span className="opacity-60">({label})</span>
                            </span>
                        ))}
                    </div>
                </div>
            </div>
        </div>
    );
}
