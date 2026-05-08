import { motion } from 'motion/react';
import { X, Send } from 'lucide-react';
import type { NoteInputState } from '../types';

interface Props {
  noteInput: NoteInputState;
  activeColor: string;
  onClose: () => void;
  onChange: (text: string) => void;
  onSave: () => void;
}

export function NoteInputPopup({ noteInput, activeColor, onClose, onChange, onSave }: Props) {
  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.9, y: 10 }}
      animate={{ opacity: 1, scale: 1, y: 0 }}
      exit={{ opacity: 0, scale: 0.9 }}
      style={{ left: noteInput.x, top: noteInput.y, position: 'fixed' }}
      className="z-[110] -translate-x-1/2 -translate-y-full mb-4 w-72 bg-white dark:bg-gray-900 rounded-2xl shadow-2xl overflow-hidden border border-gray-200 dark:border-white/10"
    >
      <div className="h-1.5 w-full" style={{ backgroundColor: activeColor }} />
      <div className="p-4 flex flex-col gap-3">
        <div className="flex items-center justify-between">
          <span className="text-[10px] font-bold uppercase tracking-widest text-text-dim">Add Quick Note</span>
          <button onClick={onClose} className="p-1 hover:bg-gray-100 dark:hover:bg-white/10 rounded-full transition-colors">
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
        <textarea
          autoFocus
          placeholder="Type your thoughts here..."
          value={noteInput.text}
          onChange={(e) => onChange(e.target.value)}
          className="w-full h-24 bg-bg-main border border-border-dim rounded-lg p-3 text-xs focus:ring-1 focus:ring-accent outline-none resize-none transition-all"
          onKeyDown={(e) => {
            if (e.key === 'Enter' && (e.metaKey || e.ctrlKey)) {
              onSave();
            }
          }}
        />
        <button
          onClick={onSave}
          className="w-full py-2 bg-accent text-white rounded-lg text-xs font-bold hover:opacity-90 transition-opacity flex items-center justify-center gap-2"
        >
          <Send className="w-3.5 h-3.5" />
          SAVE NOTE
        </button>
      </div>
    </motion.div>
  );
}
