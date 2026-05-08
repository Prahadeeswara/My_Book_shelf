import { motion } from 'motion/react';
import { type Book } from '../db';
import { BookOpen, Heart, Trash2 } from 'lucide-react';
import { cn } from '../lib/utils';

interface Props {
  book: Book;
  onClick: () => void;
  onDelete?: () => void;
  onToggleFavorite?: () => void;
}

export function BookCard({ book, onClick, onDelete, onToggleFavorite }: Props) {
  const progress = Math.round(((book.currentPage || 0) / (book.totalPages || 1)) * 100);

  return (
    <div className="flex flex-col items-center group perspective-1000">
      {/* 3D Book Container */}
      <motion.div 
        onClick={onClick}
        whileHover={{ rotateY: -20, x: 8, scale: 1.02 }}
        className="relative w-full aspect-[3/4] cursor-pointer transition-all duration-500 preserve-3d"
      >
        {/* Book Spine Shadow/Border */}
        <div className="absolute left-0 top-0 bottom-0 w-1.5 bg-accent/40 rounded-l-sm z-10" />

        {/* Front Cover */}
        <div className="absolute inset-0 bg-bg-card rounded-r-md shadow-[10px_10px_20px_-5px_rgba(0,0,0,0.6)] overflow-hidden border border-white/5">
          <img 
            src={book.thumbnail} 
            alt={book.title} 
            className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-700"
          />
          <div className="absolute inset-0 bg-gradient-to-tr from-black/60 via-transparent to-white/5 pointer-events-none" />
          
          {/* Progress Bar at Bottom of Cover */}
          <div className="absolute bottom-0 left-0 right-0 h-1 bg-white/10">
            <div 
              className="h-full bg-accent transition-all duration-1000" 
              style={{ width: `${progress}%` }} 
            />
          </div>
        </div>

        {/* Interior Page Stack Effect */}
        <div className="absolute right-[-2px] top-1 bottom-1 w-2 bg-[#f5f2ed]/80 rounded-sm transform translate-z-[-1px]" />
      </motion.div>

      {/* Title & Info */}
      <div className="mt-5 w-full">
        <div className="flex items-start justify-between gap-2">
          <h3 className="text-text-main font-mono font-normal text-sm line-clamp-1 italic group-hover:text-accent transition-colors flex-1">
            {book.title}
          </h3>
          <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
            <button 
              onClick={(e) => { e.stopPropagation(); onToggleFavorite?.(); }}
              className={cn("p-1.5 rounded-full transition-colors", book.isFavorite ? "text-red-500 bg-red-500/10" : "text-text-dim hover:bg-gray-100 dark:hover:bg-white/10")}
            >
              <Heart className={cn("w-3.5 h-3.5", book.isFavorite && "fill-current")} />
            </button>
            <button 
              onClick={(e) => { e.stopPropagation(); onDelete?.(); }}
              className="p-1.5 rounded-full text-text-dim hover:bg-red-500/10 hover:text-red-500 transition-colors"
            >
              <Trash2 className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
        <div className="flex items-center justify-between mt-1">
          <p className="text-text-dim text-[10px] uppercase tracking-widest font-bold">
            {progress}% Read
          </p>
          <p className="text-text-dim text-[10px] font-medium opacity-60">
            {book.totalPages}p
          </p>
        </div>
      </div>

      <style>{`
        .perspective-1000 { perspective: 1000px; }
        .preserve-3d { transform-style: preserve-3d; }
      `}</style>
    </div>
  );
}
