import React from 'react';
import { ChevronLeft, ChevronRight, ArrowLeft, ZoomIn, ZoomOut, Moon, Sun, Maximize, Minimize, Search, Edit3, Type, Highlighter, Eraser, Plus } from 'lucide-react';
import { type Book } from '../db';
import { cn } from '../lib/utils';
import { useRef } from 'react';
import type { AnnotationTool } from '../types';

interface Props {
  book: Book;
  onBack: () => void;
  currentPage: number;
  totalPages: number;
  onPrev: () => void;
  onNext: () => void;
  onZoomIn: () => void;
  onZoomOut: () => void;
  onFitWidth?: () => void;
  onFitPage?: () => void;
  isDarkMode: boolean;
  toggleDarkMode: () => void;
  activeTool: AnnotationTool;
  setActiveTool: (tool: AnnotationTool) => void;
  activeColor: string;
  setActiveColor: (color: string) => void;
  searchTerm: string;
  setSearchTerm: (term: string) => void;
  onToggleFullscreen: () => void;
  isFullscreen: boolean;
  scale: number;
}

const COLORS = ['#8b5a2b', '#ef4444', '#10b981', '#3b82f6', '#f59e0b', '#ffff00', '#00ffff', '#ff00ff'];

export function ReaderToolbar({ 
  book, onBack, currentPage, totalPages, 
  onPrev, onNext, onZoomIn, onZoomOut,
  onFitWidth, onFitPage,
  isDarkMode, toggleDarkMode,
  activeTool, setActiveTool, activeColor, setActiveColor,
  searchTerm, setSearchTerm,
  onToggleFullscreen, isFullscreen,
  scale
}: Props) {
  const colorInputRef = useRef<HTMLInputElement>(null);

  return (
    <div className="h-16 bg-bg-card border-b border-border-dim shadow-lg flex items-center justify-between px-6 z-50">
      <div className="flex items-center gap-6">
        <button 
          onClick={onBack}
          className="p-2 hover:bg-border-dim rounded-full transition-colors group"
        >
          <ArrowLeft className="w-5 h-5 text-accent group-hover:text-text-main" />
        </button>
        
        <div className="h-8 w-px bg-border-dim" />
        
        <div className="flex flex-col">
          <h2 className="text-text-main font-serif text-sm truncate max-w-[200px] italic">{book.title}</h2>
          <span className="text-text-dim text-[10px] uppercase tracking-[0.2em] font-bold">Reading Room</span>
        </div>
      </div>

      <div className="flex items-center gap-4">
        <div className="relative group/search">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-text-dim group-focus-within/search:text-accent transition-colors" />
          <input 
            type="text"
            placeholder="Search matching phrases..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="pl-10 pr-4 py-2 bg-bg-main border border-border-dim rounded-full text-xs w-48 focus:w-64 focus:border-accent outline-none transition-all"
          />
        </div>

        <div className="flex items-center bg-bg-main rounded-full px-5 py-1.5 shadow-inner border border-border-dim">
           <button onClick={onPrev} className="p-1 hover:text-accent transition-colors"><ChevronLeft className="w-5 h-5" /></button>
           <div className="mx-4 flex items-center gap-2">
              <span className="text-text-main text-sm font-serif italic">{currentPage}</span>
              <span className="text-text-dim text-xs opacity-50">/ {totalPages}</span>
           </div>
           <button onClick={onNext} className="p-1 hover:text-accent transition-colors"><ChevronRight className="w-5 h-5" /></button>
        </div>
      </div>

      <div className="flex items-center gap-4">
        {/* Color Palette */}
        <div className="flex items-center gap-1.5 bg-bg-main rounded-full px-3 py-1.5 border border-border-dim">
          {COLORS.map(color => (
            <button
              key={color}
              onClick={() => setActiveColor(color)}
              className={cn(
                "w-4 h-4 rounded-full transition-transform hover:scale-125 hover:shadow-sm",
                activeColor === color && "ring-2 ring-accent ring-offset-2 ring-offset-bg-main"
              )}
              style={{ backgroundColor: color }}
            />
          ))}
          <div className="w-px h-3 bg-border-dim mx-0.5" />
          <button
             onClick={() => colorInputRef.current?.click()}
             className={cn(
               "w-5 h-5 rounded-full flex items-center justify-center transition-all hover:bg-border-dim relative overflow-hidden",
               !COLORS.includes(activeColor) && "ring-2 ring-accent ring-offset-2 ring-offset-bg-main"
             )}
             style={{ backgroundColor: !COLORS.includes(activeColor) ? activeColor : 'transparent' }}
          >
            {!COLORS.includes(activeColor) ? null : <Plus className="w-3 h-3 text-text-dim" />}
            <input 
              ref={colorInputRef}
              type="color" 
              value={activeColor}
              onChange={(e) => setActiveColor(e.target.value)}
              className="absolute inset-0 opacity-0 cursor-pointer"
            />
          </button>
        </div>

        <div className="h-8 w-px bg-border-dim" />

        {/* Annotation Tools */}
        <div className="flex items-center gap-1 bg-bg-main rounded-full p-1 border border-border-dim">
           <ToolBtn 
              icon={<Edit3 size={16} />} 
              active={activeTool === 'pen'} 
              onClick={() => setActiveTool(activeTool === 'pen' ? null : 'pen')} 
              title="Pen Tool"
           />
           <ToolBtn 
              icon={<Highlighter size={16} />} 
              active={activeTool === 'highlighter'} 
              onClick={() => setActiveTool(activeTool === 'highlighter' ? null : 'highlighter')} 
              title="Highlighter Tool"
           />
           <ToolBtn 
              icon={<Type size={16} />} 
              active={activeTool === 'text'} 
              onClick={() => setActiveTool(activeTool === 'text' ? null : 'text')} 
              title="Text Tool"
           />
           <ToolBtn 
              icon={<Eraser size={16} />} 
              active={activeTool === 'eraser'} 
              onClick={() => setActiveTool(activeTool === 'eraser' ? null : 'eraser')} 
              title="Eraser Tool"
           />
        </div>

        <div className="h-8 w-px bg-border-dim" />

        <div className="flex items-center gap-1 bg-bg-main rounded-full p-1 border border-border-dim">
          <button onClick={onZoomOut} className="p-1.5 hover:text-accent transition-colors" title="Zoom Out"><ZoomOut className="w-4 h-4" /></button>
          <span className="text-[10px] font-bold text-text-dim w-10 text-center uppercase tracking-tighter">
            {Math.round((scale / 1.5) * 100)}%
          </span>
          <button onClick={onZoomIn} className="p-1.5 hover:text-accent transition-colors" title="Zoom In"><ZoomIn className="w-4 h-4" /></button>
          <div className="w-px h-3 bg-border-dim mx-1" />
          <button onClick={onFitWidth} className="p-1.5 hover:text-accent transition-colors" title="Fit to Width"><Maximize className="w-4 h-4 rotate-90 scale-x-75" /></button>
          <button onClick={onFitPage} className="p-1.5 hover:text-accent transition-colors" title="Fit to Page"><Minimize className="w-4 h-4 rotate-90 scale-y-75" /></button>
        </div>

        <button 
          onClick={toggleDarkMode}
          className="p-2 bg-bg-main rounded-full border border-border-dim hover:border-accent transition-all text-text-dim hover:text-accent"
        >
          {isDarkMode ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
        </button>

        <button 
          onClick={onToggleFullscreen}
          className="p-2 bg-accent text-bg-main rounded-full shadow-lg hover:brightness-110 transition-all active:scale-95"
          title={isFullscreen ? "Exit Fullscreen (F)" : "Go Fullscreen (F)"}
        >
          {isFullscreen ? <Minimize className="w-4 h-4" /> : <Maximize className="w-4 h-4" />}
        </button>
      </div>
    </div>
  );
}

function ToolBtn({ icon, active, onClick, title }: { icon: React.ReactNode, active: boolean, onClick: () => void, title?: string }) {
  return (
    <button 
      onClick={onClick}
      title={title}
      className={cn(
        "p-2 rounded-full transition-all",
        active ? "bg-accent text-bg-main scale-105 shadow-md" : "text-text-dim hover:text-text-main hover:bg-border-dim"
      )}
    >
      {icon}
    </button>
  );
}
