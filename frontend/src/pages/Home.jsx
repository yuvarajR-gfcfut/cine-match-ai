import React, { useEffect, useState } from 'react';
import { getMovies } from '../api';
import Hero from '../components/Hero';
import MovieCard from '../components/MovieCard';

export default function Home() {
    const [movies, setMovies] = useState([]);
    const [loading, setLoading] = useState(true);
    const [featuredMovie, setFeaturedMovie] = useState(null);

    useEffect(() => {
        const fetchMovies = async () => {
            try {
                const response = await getMovies();
                const allMovies = response.data;
                setMovies(allMovies);

                // Pick a random movie for the Hero section
                if (allMovies.length > 0) {
                    const random = Math.floor(Math.random() * allMovies.length);
                    setFeaturedMovie(allMovies[random]);
                }
            } catch (error) {
                console.error('Error fetching movies:', error);
            } finally {
                setLoading(false);
            }
        };

        fetchMovies();
    }, []);

    // Helper to get movies by genre
    const getMoviesByGenre = (genre) => {
        return movies.filter(m => m.genres.includes(genre));
    };

    const genres = ['Action', 'Sci-Fi', 'Drama', 'Comedy', 'CRIME', 'Adventure'];

    if (loading) return <div className="spinner"></div>;

    return (
        <div className="pb-20">
            <Hero movie={featuredMovie} />

            <div className="container relative z-30 -mt-20">
                <h2 className="text-2xl font-bold mb-4 px-4 md:px-0">Trending Now</h2>
                <div className="flex overflow-x-auto gap-4 pb-8 px-4 md:px-0 scrollbar-hide snap-x">
                    {movies.slice(0, 10).map((movie) => (
                        <div key={movie.id} className="snap-start shrink-0 w-[160px] md:w-[200px]">
                            <MovieCard movie={movie} />
                        </div>
                    ))}
                </div>

                {genres.map(genre => {
                    const genreMovies = getMoviesByGenre(genre);
                    if (genreMovies.length === 0) return null;

                    return (
                        <div key={genre} className="mt-8">
                            <h2 className="text-2xl font-bold mb-4 px-4 md:px-0">{genre}</h2>
                            <div className="flex overflow-x-auto gap-4 pb-8 px-4 md:px-0 scrollbar-hide snap-x">
                                {genreMovies.map((movie) => (
                                    <div key={movie.id} className="snap-start shrink-0 w-[160px] md:w-[200px]">
                                        <MovieCard movie={movie} />
                                    </div>
                                ))}
                            </div>
                        </div>
                    );
                })}
            </div>
        </div>
    );
}
