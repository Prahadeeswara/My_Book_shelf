import { motion } from 'motion/react';
import { X } from 'lucide-react';
import { cn } from '../lib/utils';
import type { TextInputState, TextAlign } from '../types';

interface Props {
  textInput: TextInputState;
  activeColor: string;
  activeFontSize: number;
  activeTextAlign: TextAlign;
  onFontSizeChange: (size: number) => void;
  onTextAlignChange: (align: TextAlign) => void;
  onClose: () => void;
  onSave: (text: string) => void;
}

export function TextInputPopup({
  textInput, activeColor, activeFontSize, activeTextAlign,
  onFontSizeChange, onTextAlignChange, onClose, onSave
}: Props) {
  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.9, y: 10 }}
      animate={{ opacity: 1, scale: 1, y: 0 }}
      exit={{ opacity: 0, scale: 0.9 }}
      style={{ left: textInput.x, top: textInput.y, position: 'fixed' }}
      className="z-[110] -translate-x-1/2 -translate-y-full mb-4 w-64 bg-white dark:bg-gray-900 rounded-2xl shadow-2xl overflow-hidden border border-gray-200 dark:border-white/10"
    >
      <div className="h-1.5 w-full" style={{ backgroundColor: activeColor }} />
      <div className="p-4 flex flex-col gap-3">
        <div className="flex items-center justify-between">
          <span className="text-[10px] font-bold uppercase tracking-widest text-text-dim">Add Text Annotation</span>
          <div className="flex gap-1">
            {(['left', 'center', 'right'] as TextAlign[]).map(align => (
              <button
                key={align}
                onClick={() => onTextAlignChange(align)}
                className={cn(
                  "px-1.5 py-0.5 rounded text-[10px] transition-colors capitalize",
                  activeTextAlign === align ? "bg-accent text-bg-main" : "hover:bg-gray-100 dark:hover:bg-white/10"
                )}
              >
                {align}
              </button>
            ))}
          </div>
          <div className="flex gap-1">
            {[18, 24, 32, 48].map(size => (
              <button
                key={size}
                onClick={() => onFontSizeChange(size)}
                className={cn(
                  "px-1.5 py-0.5 rounded text-[10px] transition-colors",
                  activeFontSize === size ? "bg-accent text-bg-main" : "hover:bg-gray-100 dark:hover:bg-white/10"
                )}
              >
                {size}px
              </button>
            ))}
          </div>
          <button onClick={onClose} className="p-1 hover:bg-gray-100 dark:hover:bg-white/10 rounded-full transition-colors">
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
        <input
          autoFocus
          type="text"
          placeholder="Type heading or note..."
          className="w-full bg-bg-main border border-border-dim rounded-lg p-3 text-sm font-serif italic focus:ring-1 focus:ring-accent outline-none transition-all"
          onKeyDown={(e) => {
            if (e.key === 'Enter') {
              onSave(e.currentTarget.value);
            }
          }}
          onBlur={(e) => {
            if (e.target.value) onSave(e.target.value);
            else onClose();
          }}
        />
      </div>
    </motion.div>
  );
}
