import React from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Play, Plus } from 'lucide-react';

export default function MovieCard({ movie }) {
    const imageUrl = `https://tse2.mm.bing.net/th?q=${encodeURIComponent(movie.title + " movie poster vertical high quality")}&w=300&h=450&c=7&rs=1&p=0`;

    return (
        <Link to={`/movie/${movie.id}`} className="block w-full h-full">
            <motion.div
                className="relative rounded-md overflow-hidden bg-[#1e1e1e] cursor-pointer group w-full aspect-[2/3]"
                whileHover={{ scale: 1.05, y: -5, zIndex: 20 }}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.3 }}
            >
                <img
                    src={imageUrl}
                    alt={movie.title}
                    className="w-full h-full object-cover transition-transform duration-500 group-hover:brightness-75"
                    loading="lazy"
                />

                {/* Minimalist Overlay */}
                <div className="absolute inset-0 flex flex-col justify-end p-3 bg-gradient-to-t from-black/90 via-black/40 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300">
                    <div className="flex items-center gap-3 mb-2">
                        <div className="w-8 h-8 rounded-full bg-white flex items-center justify-center hover:bg-gray-200 text-black">
                            <Play size={16} fill="currentColor" />
                        </div>
                        <div className="w-8 h-8 rounded-full border-2 border-gray-400 flex items-center justify-center hover:border-white text-white">
                            <Plus size={16} />
                        </div>
                    </div>

                    <h4 className="text-white font-bold text-sm leading-tight drop-shadow-md mb-1">{movie.title}</h4>

                    <div className="flex items-center gap-2 text-[10px] font-semibold text-gray-300">
                        <span className="text-green-500">95% Match</span>
                        <span className="border border-gray-600 px-1 rounded text-gray-400">HD</span>
                    </div>
                </div>
            </motion.div>
        </Link>
    );
}
