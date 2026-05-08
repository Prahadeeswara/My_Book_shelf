import React, { useState, useEffect, useRef, useCallback } from 'react';

interface FullscreenResult {
  isFullscreen: boolean;
  showToolbar: boolean;
  setShowToolbar: React.Dispatch<React.SetStateAction<boolean>>;
  toggleFullscreen: () => void;
}

export function useFullscreen(
  containerRef: React.RefObject<HTMLDivElement | null>
): FullscreenResult {
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [showToolbar, setShowToolbar] = useState(true);
  const toolbarTimeoutRef = useRef<NodeJS.Timeout | null>(null);

  useEffect(() => {
    const handleFullscreenChange = () => {
      const isFull = !!document.fullscreenElement;
      setIsFullscreen(isFull);
      if (isFull) {
        setShowToolbar(false);
      } else {
        setShowToolbar(true);
      }
    };
    document.addEventListener('fullscreenchange', handleFullscreenChange);
    return () => document.removeEventListener('fullscreenchange', handleFullscreenChange);
  }, []);

  const toggleFullscreen = useCallback(() => {
    if (!document.fullscreenElement) {
      containerRef.current?.requestFullscreen();
    } else {
      document.exitFullscreen();
    }
  }, [containerRef]);

  useEffect(() => {
    if (!isFullscreen) {
      setShowToolbar(true);
      return;
    }

    const resetHideTimer = () => {
      if (toolbarTimeoutRef.current) {
        clearTimeout(toolbarTimeoutRef.current);
        toolbarTimeoutRef.current = null;
      }
    };

    const startHideTimer = (delay = 2500) => {
      resetHideTimer();
      toolbarTimeoutRef.current = setTimeout(() => {
        setShowToolbar(false);
        toolbarTimeoutRef.current = null;
      }, delay);
    };

    const handleMouseMove = (e: MouseEvent) => {
      if (e.clientY < 60) {
        setShowToolbar(true);
        resetHideTimer();
      } else {
        startHideTimer();
      }
    };

    if (showToolbar && isFullscreen) {
      startHideTimer(4000);
    }

    window.addEventListener('mousemove', handleMouseMove);
    return () => {
      window.removeEventListener('mousemove', handleMouseMove);
      resetHideTimer();
    };
  }, [isFullscreen, showToolbar]);

  return { isFullscreen, showToolbar, setShowToolbar, toggleFullscreen };
}
