import { useEffect } from 'react';

export function useKeyboardShortcuts(
  onNext: () => void,
  onPrev: () => void,
  onToggleFullscreen: () => void,
  onToggleToolbar: () => void,
  onZoomIn: () => void,
  onZoomOut: () => void
): void {
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      // Ignore shortcuts if user is typing
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) {
        return;
      }

      if (e.key === 'ArrowRight') onNext();
      if (e.key === 'ArrowLeft') onPrev();
      if (e.key.toLowerCase() === 'f') onToggleFullscreen();
      if (e.key.toLowerCase() === 't') onToggleToolbar();
      if ((e.key === '=' || e.key === '+') && (e.ctrlKey || e.metaKey)) {
        e.preventDefault();
        onZoomIn();
      }
      if ((e.key === '-' || e.key === '_') && (e.ctrlKey || e.metaKey)) {
        e.preventDefault();
        onZoomOut();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [onNext, onPrev, onToggleFullscreen, onToggleToolbar, onZoomIn, onZoomOut]);
}
