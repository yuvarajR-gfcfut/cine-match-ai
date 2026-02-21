import React, { useEffect, useState, useRef } from 'react';
import { useSearchParams, Link } from 'react-router-dom';
import { getMovies } from '../api';
import { Search as SearchIcon, X, Film } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import MovieCard from '../components/MovieCard';

export default function SearchPage() {
    const [searchParams, setSearchParams] = useSearchParams();
    const query = searchParams.get('q') || '';

    const [allMovies, setAllMovies] = useState([]);
    const [loading, setLoading] = useState(true);
    const [inputValue, setInputValue] = useState(query);
    const inputRef = useRef(null);

    // Fetch all movies once
    useEffect(() => {
        getMovies()
            .then(res => setAllMovies(res.data))
            .catch(err => console.error(err))
            .finally(() => setLoading(false));
    }, []);

    // Keep URL in sync with input
    useEffect(() => {
        setInputValue(query);
    }, [query]);

    const handleSearch = (e) => {
        const val = e.target.value;
        setInputValue(val);
        setSearchParams(val ? { q: val } : {});
    };

    const clearSearch = () => {
        setInputValue('');
        setSearchParams({});
        inputRef.current?.focus();
    };

    // Filter logic: title, genre, description
    const results = query.trim()
        ? allMovies.filter(m => {
            const q = query.toLowerCase();
            return (
                m.title.toLowerCase().includes(q) ||
                (m.genres || []).some(g => g.toLowerCase().includes(q)) ||
                (m.description || '').toLowerCase().includes(q)
            );
        })
        : [];

    // Group results by best-match category
    const titleMatches = results.filter(m => m.title.toLowerCase().includes(query.toLowerCase()));
    const genreMatches = results.filter(
        m => !(m.title.toLowerCase().includes(query.toLowerCase())) &&
            (m.genres || []).some(g => g.toLowerCase().includes(query.toLowerCase()))
    );

    return (
        <div className="min-h-screen pt-24 pb-20">
            <div className="container px-4">
                {/* Search Input */}
                <div className="relative max-w-2xl mx-auto mb-10">
                    <SearchIcon className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400 w-5 h-5" />
                    <input
                        ref={inputRef}
                        autoFocus
                        type="text"
                        value={inputValue}
                        onChange={handleSearch}
                        placeholder="Search movies, genres, actors..."
                        className="w-full bg-white/5 backdrop-blur border border-white/10 rounded-xl pl-12 pr-12 py-4
                                   text-white text-lg placeholder-gray-500 focus:outline-none focus:border-red-500 transition-colors"
                    />
                    {inputValue && (
                        <button
                            onClick={clearSearch}
                            className="absolute right-4 top-1/2 -translate-y-1/2 text-gray-400 hover:text-white transition"
                        >
                            <X size={20} />
                        </button>
                    )}
                </div>

                {/* Empty state */}
                {!query && (
                    <div className="text-center py-20 text-gray-500">
                        <SearchIcon size={56} className="mx-auto mb-4 opacity-20" />
                        <p className="text-xl">Start typing to search movies</p>
                        <p className="text-sm mt-2">Try "Action", "Drama", or a movie title</p>
                    </div>
                )}

                {/* Loading */}
                {loading && (
                    <div className="flex justify-center py-20">
                        <div className="w-10 h-10 border-4 border-red-600 border-t-transparent rounded-full animate-spin" />
                    </div>
                )}

                {/* No results */}
                {!loading && query && results.length === 0 && (
                    <div className="text-center py-20 text-gray-500">
                        <Film size={56} className="mx-auto mb-4 opacity-20" />
                        <p className="text-xl">No results for <span className="text-white font-bold">"{query}"</span></p>
                        <p className="text-sm mt-2">Try a different search term</p>
                    </div>
                )}

                {/* Results */}
                <AnimatePresence>
                    {!loading && query && results.length > 0 && (
                        <motion.div
                            initial={{ opacity: 0, y: 10 }}
                            animate={{ opacity: 1, y: 0 }}
                            exit={{ opacity: 0 }}
                        >
                            <p className="text-gray-400 text-sm mb-6">
                                Found <span className="text-white font-bold">{results.length}</span> result{results.length !== 1 ? 's' : ''} for{' '}
                                <span className="text-red-400 font-bold">"{query}"</span>
                            </p>

                            {/* Title matches */}
                            {titleMatches.length > 0 && (
                                <section className="mb-10">
                                    <h2 className="text-lg font-bold mb-4 text-gray-300">🎬 Movies</h2>
                                    <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-4">
                                        {titleMatches.map(movie => (
                                            <motion.div
                                                key={movie.id}
                                                initial={{ opacity: 0, scale: 0.95 }}
                                                animate={{ opacity: 1, scale: 1 }}
                                                transition={{ duration: 0.2 }}
                                            >
                                                <MovieCard movie={movie} />
                                            </motion.div>
                                        ))}
                                    </div>
                                </section>
                            )}

                            {/* Genre matches */}
                            {genreMatches.length > 0 && (
                                <section>
                                    <h2 className="text-lg font-bold mb-4 text-gray-300">🎭 More in this genre</h2>
                                    <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-4">
                                        {genreMatches.map(movie => (
                                            <motion.div
                                                key={movie.id}
                                                initial={{ opacity: 0, scale: 0.95 }}
                                                animate={{ opacity: 1, scale: 1 }}
                                                transition={{ duration: 0.2 }}
                                            >
                                                <MovieCard movie={movie} />
                                            </motion.div>
                                        ))}
                                    </div>
                                </section>
                            )}
                        </motion.div>
                    )}
                </AnimatePresence>
            </div>
        </div>
    );
}
