import { Search, Loader2, Library as LibraryIcon } from 'lucide-react';
import { motion } from 'motion/react';

interface Props {
  onUpload: () => void;
  isUploading: boolean;
  searchQuery: string;
  onSearchChange: (val: string) => void;
}

export function LibraryHeader({ onUpload, isUploading, searchQuery, onSearchChange }: Props) {
  return (
    <header className="flex flex-col md:flex-row md:items-center justify-between gap-6 mb-12">
      <div className="flex items-center gap-3">
        <div className="w-10 h-10 bg-accent rounded-sm flex items-center justify-center text-bg-main font-bold text-xl shadow-lg">
          B
        </div>
        <div>
          <h1 className="text-3xl font-normal font-mono italic text-text-main tracking-tight">My_Book</h1>
          <p className="text-text-dim text-[10px] uppercase tracking-[0.2em] font-medium">Personal Collection</p>
        </div>
      </div>

      <div className="flex items-center gap-6">
        <div className="relative group">
          <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-text-dim group-focus-within:text-accent transition-colors" />
          <input 
            type="text" 
            placeholder="Search your collection..."
            value={searchQuery}
            onChange={(e) => onSearchChange(e.target.value)}
            className="bg-bg-card border border-border-dim rounded-full py-2.5 px-10 text-sm text-text-main focus:outline-none focus:border-accent transition-all placeholder:text-text-dim/50 w-64 md:w-80"
          />
        </div>

        <button 
          onClick={onUpload}
          disabled={isUploading}
          className="bg-accent text-bg-main px-8 py-2.5 rounded-full font-semibold flex items-center gap-2 hover:brightness-110 shadow-[0_4px_20px_rgba(197,160,89,0.2)] transition-all active:scale-95 disabled:opacity-50"
        >
          {isUploading ? (
             <Loader2 className="w-5 h-5 animate-spin" />
          ) : (
            <>
              <span className="text-xl leading-none">+</span>
              <span className="text-sm">Upload Book</span>
            </>
          )}
        </button>
      </div>
    </header>
  );
}
