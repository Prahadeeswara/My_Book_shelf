import { useState, useEffect } from 'react';
import type { TextSelection } from '../types';

export function useTextSelection(currentPage: number) {
  const [selection, setSelection] = useState<TextSelection | null>(null);

  useEffect(() => {
    const handleSelectionChange = () => {
      const sel = window.getSelection();
      if (sel && sel.toString().trim().length > 0 && sel.rangeCount > 0) {
        const range = sel.getRangeAt(0);
        const rect = range.getBoundingClientRect();

        let pageNum = currentPage + 1;
        let node = range.startContainer.parentElement;
        while (node) {
          if (node.getAttribute('data-page')) {
            pageNum = parseInt(node.getAttribute('data-page') || '0');
            break;
          }
          node = node.parentElement;
        }

        setSelection({
          text: sel.toString(),
          x: rect.left + rect.width / 2,
          y: rect.top,
          pageNum
        });
      } else {
        setSelection(null);
      }
    };
    document.addEventListener('selectionchange', handleSelectionChange);
    return () => document.removeEventListener('selectionchange', handleSelectionChange);
  }, [currentPage]);

  return { selection, setSelection };
}
