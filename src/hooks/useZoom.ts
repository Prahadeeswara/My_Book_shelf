import { useState, useCallback } from 'react';
import type React from 'react';

interface ZoomResult {
  scale: number;
  setScale: React.Dispatch<React.SetStateAction<number>>;
  handleWheel: (e: React.WheelEvent) => void;
  fitToWidth: () => void;
  fitToPage: () => void;
}

export function useZoom(
  containerRef: React.RefObject<HTMLDivElement | null>,
  originalPageHeight: number,
  pageAspectRatio: number,
  isFullscreen: boolean
): ZoomResult {
  const [scale, setScale] = useState(1.0);

  const handleWheel = useCallback((e: React.WheelEvent) => {
    if (e.ctrlKey || e.metaKey) {
      e.preventDefault();
      const delta = -e.deltaY;
      const zoomFactor = delta > 0 ? 1.05 : 0.95;
      const newScale = Math.min(Math.max(scale * zoomFactor, 0.25), 4);

      if (newScale !== scale && containerRef.current) {
        const rect = containerRef.current.getBoundingClientRect();
        const mouseX = e.clientX - rect.left;
        const mouseY = e.clientY - rect.top;

        const scrollX = containerRef.current.scrollLeft;
        const scrollY = containerRef.current.scrollTop;
        const contentX = (scrollX + mouseX) / scale;
        const contentY = (scrollY + mouseY) / scale;

        setScale(newScale);

        requestAnimationFrame(() => {
          if (containerRef.current) {
            containerRef.current.scrollLeft = contentX * newScale - mouseX;
            containerRef.current.scrollTop = contentY * newScale - mouseY;
          }
        });
      }
    }
  }, [scale, containerRef]);

  const fitToWidth = useCallback(() => {
    if (containerRef.current) {
      const padding = 64;
      const availableWidth = containerRef.current.clientWidth - padding;
      const spreadWidthPerScale = originalPageHeight * pageAspectRatio * 2;
      const newScale = availableWidth / spreadWidthPerScale;
      setScale(Math.min(Math.max(newScale, 0.25), 4));
    }
  }, [pageAspectRatio, originalPageHeight, containerRef]);

  const fitToPage = useCallback(() => {
    if (containerRef.current) {
      const padding = 64;
      const availableHeight = containerRef.current.clientHeight - padding - (isFullscreen ? 0 : 64);
      const newScale = availableHeight / originalPageHeight;
      setScale(Math.min(Math.max(newScale, 0.25), 4));
    }
  }, [isFullscreen, originalPageHeight, containerRef]);

  return { scale, setScale, handleWheel, fitToWidth, fitToPage };
}
