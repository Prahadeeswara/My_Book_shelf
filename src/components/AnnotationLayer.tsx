import React, { useState, useRef, useEffect } from 'react';
import { db } from '../db';
import { cn } from '../lib/utils';
import type { AnnotationTool, Point, Rect, SearchMatch, MappedAnnotation, TextAnnotationData } from '../types';

interface Props {
  bookId: number;
  pageNumber: number;
  width: number;
  height: number;
  tool: AnnotationTool;
  color: string;
  searchMatches?: SearchMatch[];
  onTextClick?: (x: number, y: number, canvasX: number, canvasY: number) => void;
}

export function AnnotationLayer({ bookId, pageNumber, width, height, tool, color, searchMatches, onTextClick }: Props) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [isDrawing, setIsDrawing] = useState(false);
  const [paths, setPaths] = useState<MappedAnnotation[]>([]);

  // Redraw function
  const redraw = (ctx: CanvasRenderingContext2D, currentPaths: MappedAnnotation[]) => {
    ctx.clearRect(0, 0, width, height);
    
    // Draw search matches first (bottom layer)
    if (searchMatches && searchMatches.length > 0) {
      ctx.fillStyle = '#ffeb3b';
      ctx.globalAlpha = 0.4;
      searchMatches.forEach(match => {
        if (match.rects) {
          match.rects.forEach((r: Rect) => {
            ctx.fillRect(r.left * width, r.top * height, r.width * width, r.height * height);
          });
        }
      });
      ctx.globalAlpha = 1.0;
    }

    currentPaths.forEach(ann => {
      if (ann.type === 'highlight' || ann.type === 'note') {
        drawHighlight(ctx, ann.rects, ann.color);
      } else if (ann.type === 'text') {
        const textData = ann.data as TextAnnotationData;
        drawText(ctx, textData.x * width, textData.y * height, textData.text, ann.color, textData.fontSize, textData.textAlign);
      } else if (ann.points && ann.points.length > 0) {
        drawPath(ctx, ann.points, ann.color, ann.type === 'highlighter', ann.type === 'eraser');
      }
    });
  };

  // Load existing annotations
  useEffect(() => {
    if (!bookId || pageNumber === undefined) return;
    const loadAnnotations = async () => {
      const saved = await db.annotations
        .where({ bookId, pageNumber })
        .toArray();
      
      const canvas = canvasRef.current;
      if (!canvas) return;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      const mapped: MappedAnnotation[] = saved.map(ann => ({
        ...ann,
        points: (ann.type === 'pen' || ann.type === 'highlighter' || ann.type === 'eraser') ? (ann.data || []) : [],
        rects: (ann.type === 'highlight' || ann.type === 'note') ? (ann.data?.rects || []) : [],
        text: ann.type === 'text' ? ann.data?.text : ''
      }));

      redraw(ctx, mapped);
      setPaths(mapped);
    };
    loadAnnotations();
  }, [bookId, pageNumber, width, height, searchMatches]);

  const drawText = (ctx: CanvasRenderingContext2D, x: number, y: number, text: string, color: string, fontSize: number = 24, align: string = 'left') => {
    ctx.fillStyle = color;
    ctx.textAlign = (align as CanvasTextAlign) || 'left';
    // Premium serif font stack
    ctx.font = `600 ${fontSize}px "Playfair Display", Georgia, serif`;
    ctx.fillText(text, x, y);
    ctx.textAlign = 'left';
  };

  const drawHighlight = (ctx: CanvasRenderingContext2D, rects: Rect[], color: string) => {
    ctx.fillStyle = color;
    ctx.globalAlpha = 0.3;
    rects.forEach(r => {
      ctx.fillRect(r.left * width, r.top * height, r.width * width, r.height * height);
    });
    ctx.globalAlpha = 1.0;
  };

  const drawPath = (ctx: CanvasRenderingContext2D, path: Point[], color: string, isHighlight: boolean, isEraser: boolean) => {
    if (!path || path.length < 2) return;
    ctx.beginPath();
    if (isEraser) {
      ctx.globalCompositeOperation = 'destination-out';
      ctx.lineWidth = 20;
    } else {
      ctx.globalCompositeOperation = 'source-over';
      ctx.strokeStyle = color;
      ctx.lineWidth = isHighlight ? 15 : 2;
    }
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.globalAlpha = isHighlight ? 0.3 : 1.0;
    ctx.moveTo(path[0].x, path[0].y);
    for (let i = 1; i < path.length; i++) {
       ctx.lineTo(path[i].x, path[i].y);
    }
    ctx.stroke();
    ctx.globalAlpha = 1.0;
    ctx.globalCompositeOperation = 'source-over';
  };

  const getPosition = (e: React.MouseEvent | React.TouchEvent): { clientX: number; clientY: number } | null => {
    if ('touches' in e) {
      const touch = e.touches[0];
      if (!touch) return null;
      return { clientX: touch.clientX, clientY: touch.clientY };
    }
    return { clientX: (e as React.MouseEvent).clientX, clientY: (e as React.MouseEvent).clientY };
  };

  const startDrawing = (e: React.MouseEvent | React.TouchEvent) => {
    if (!tool) return;
    e.stopPropagation();
    
    const pos = getPosition(e);
    if (!pos) return;
    const rect = canvasRef.current?.getBoundingClientRect();
    if (!rect) return;
    const x = pos.clientX - rect.left;
    const y = pos.clientY - rect.top;

    if (tool === 'text') {
      onTextClick?.(pos.clientX, pos.clientY, x / width, y / height);
      return;
    }

    setIsDrawing(true);
    setPaths(prev => [...prev, { type: tool, color, points: [{ x, y }], rects: [], text: '' }]);
  };

  const draw = (e: React.MouseEvent | React.TouchEvent) => {
    if (!isDrawing) return;
    e.stopPropagation();
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    const rect = canvas.getBoundingClientRect();
    if (!ctx || !rect) return;

    const pos = getPosition(e);
    if (!pos) return;
    const x = pos.clientX - rect.left;
    const y = pos.clientY - rect.top;

    setPaths(prev => {
      if (prev.length === 0) return prev;
      const newPaths = [...prev];
      const lastPath = { ...newPaths[newPaths.length - 1] };
      lastPath.points = [...(lastPath.points || []), { x, y }];
      newPaths[newPaths.length - 1] = lastPath;
      
      // Redraw
      const drawCanvas = canvasRef.current;
      const drawCtx = drawCanvas?.getContext('2d');
      if (drawCtx) {
        redraw(drawCtx, newPaths);
      }
      return newPaths;
    });
  };

  const endDrawing = async () => {
    if (!isDrawing) return;
    setIsDrawing(false);
    const lastPath = paths[paths.length - 1];
    if (lastPath) {
      await db.annotations.add({
        bookId,
        pageNumber,
        type: lastPath.type as 'pen' | 'highlighter' | 'eraser' | 'text' | 'highlight' | 'note',
        color: lastPath.color,
        data: lastPath.points,
        createdAt: Date.now()
      });
    }
  };

  return (
    <canvas
      ref={canvasRef}
      width={width}
      height={height}
      onMouseDown={startDrawing}
      onMouseMove={draw}
      onMouseUp={endDrawing}
      onMouseLeave={endDrawing}
      onTouchStart={startDrawing}
      onTouchMove={draw}
      onTouchEnd={endDrawing}
      className={cn(
        "absolute inset-0",
        tool ? "cursor-crosshair touch-none z-[60]" : "pointer-events-none z-20"
      )}
    />
  );
}
