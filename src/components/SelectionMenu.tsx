import { motion } from 'motion/react';
import { Copy, MessageSquare } from 'lucide-react';
import type { TextSelection } from '../types';

interface Props {
  selection: TextSelection;
  activeColor: string;
  onCopy: () => void;
  onHighlight: () => void;
  onAddNote: () => void;
}

export function SelectionMenu({ selection, activeColor, onCopy, onHighlight, onAddNote }: Props) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 10, scale: 0.95 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      exit={{ opacity: 0, scale: 0.95 }}
      style={{ left: selection.x, top: selection.y, position: 'fixed' }}
      className="z-[100] -translate-x-1/2 -translate-y-full mb-3 bg-white dark:bg-gray-900 text-gray-900 dark:text-white rounded-full shadow-[0_8px_30px_rgb(0,0,0,0.12)] flex items-center overflow-hidden border border-gray-200 dark:border-white/10"
    >
      <button
        onClick={onCopy}
        className="pl-5 pr-4 py-2.5 hover:bg-gray-100 dark:hover:bg-white/10 text-[10px] font-bold tracking-widest flex items-center gap-2 border-r border-gray-200 dark:border-white/10 transition-colors"
        title="Copy text"
      >
        <Copy className="w-3.5 h-3.5 opacity-60" />
        COPY
      </button>
      <button
        onClick={onHighlight}
        className="px-4 py-2.5 hover:bg-gray-100 dark:hover:bg-white/10 text-[10px] font-bold tracking-widest flex items-center gap-2 border-r border-gray-200 dark:border-white/10 transition-colors group"
        title="Highlight text"
      >
        <div
          className="w-3.5 h-3.5 rounded-full transition-transform group-hover:scale-110"
          style={{ backgroundColor: activeColor }}
        />
        HIGHLIGHT
      </button>
      <button
        onClick={onAddNote}
        className="pl-4 pr-5 py-2.5 hover:bg-gray-100 dark:hover:bg-white/10 text-[10px] font-bold tracking-widest flex items-center gap-2 transition-colors"
        title="Add note"
      >
        <MessageSquare className="w-3.5 h-3.5 opacity-60" />
        NOTE
      </button>
    </motion.div>
  );
}
