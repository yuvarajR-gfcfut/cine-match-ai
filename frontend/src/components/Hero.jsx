import React from 'react';
import { Link } from 'react-router-dom';
import { Play, Info } from 'lucide-react';

export default function Hero({ movie }) {
    if (!movie) return (
        <div className="relative h-[80vh] w-full animate-pulse">
            <div className="absolute inset-0 bg-gradient-to-r from-gray-900 via-gray-800 to-gray-900" />
            <div className="absolute z-20 top-[30%] left-4 md:left-12 max-w-xl p-4 space-y-4">
                <div className="h-6 w-24 bg-gray-700 rounded" />
                <div className="h-16 w-80 bg-gray-700 rounded" />
                <div className="h-4 w-96 bg-gray-700 rounded" />
                <div className="h-4 w-72 bg-gray-700 rounded" />
                <div className="flex gap-4 mt-4">
                    <div className="h-11 w-28 bg-gray-700 rounded" />
                    <div className="h-11 w-32 bg-gray-700 rounded" />
                </div>
            </div>
        </div>
    );

    // Horizontal/Wide image query for Hero background
    const backdropUrl = `https://tse2.mm.bing.net/th?q=${encodeURIComponent(movie.title + " movie wallpaper 4k")}&w=1920&h=1080&c=7&rs=1&p=0`;

    return (
        <div className="relative h-[80vh] w-full text-white mb-8">
            {/* Background Image */}
            <div className="absolute inset-0">
                <div className="absolute inset-0 bg-gradient-to-r from-black via-transparent to-transparent z-10"></div>
                <div className="absolute inset-0 bg-gradient-to-t from-[#0f172a] via-transparent to-transparent z-10"></div>
                <img
                    src={backdropUrl}
                    alt={movie.title}
                    className="w-full h-full object-cover opacity-80"
                />
            </div>

            {/* Content */}
            <div className="absolute z-20 top-[30%] left-4 md:left-12 max-w-xl p-4">
                <div className="mb-4 flex items-center gap-2">
                    <span className="bg-red-600 text-white text-xs font-bold px-2 py-1 rounded">N SERIES</span>
                    <span className="text-gray-300 text-sm font-semibold tracking-widest uppercase">Film</span>
                </div>
                <h1 className="text-5xl md:text-7xl font-bold mb-4 drop-shadow-lg leading-tight">
                    {movie.title}
                </h1>
                <p className="text-lg md:text-xl text-gray-200 mb-8 line-clamp-3 drop-shadow-md">
                    {movie.description}
                </p>

                <div className="flex gap-4">
                    <Link
                        to={`/movie/${movie.id}`}
                        className="flex items-center gap-2 bg-white text-black px-6 py-3 rounded font-bold hover:bg-gray-200 transition"
                    >
                        <Play fill="currentColor" size={24} />
                        Play
                    </Link>
                    <Link
                        to={`/movie/${movie.id}`}
                        className="flex items-center gap-2 bg-gray-600/70 text-white px-6 py-3 rounded font-bold hover:bg-gray-600/90 transition backdrop-blur-sm"
                    >
                        <Info size={24} />
                        More Info
                    </Link>
                </div>
            </div>
        </div>
    );
}
