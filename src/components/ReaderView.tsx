import React, { useState, useEffect, useRef, useCallback, useMemo } from 'react';
import * as pdfjsLib from 'pdfjs-dist';
import type { PDFDocumentProxy } from 'pdfjs-dist';
import HTMLFlipBook from 'react-pageflip';
import { db, type Book } from '../db';
import { ReaderToolbar } from './ReaderToolbar';
import { renderPageLayers, clearCanvas } from '../lib/pdf';
import { AnnotationLayer } from './AnnotationLayer';
import { SelectionMenu } from './SelectionMenu';
import { NoteInputPopup } from './NoteInputPopup';
import { TextInputPopup } from './TextInputPopup';
import { motion, AnimatePresence } from 'motion/react';
import { Loader2 } from 'lucide-react';
import { cn } from '../lib/utils';
import { usePdfLoader } from '../hooks/usePdfLoader';
import { useReadingSession } from '../hooks/useReadingSession';
import { useZoom } from '../hooks/useZoom';
import { useFullscreen } from '../hooks/useFullscreen';
import { useTextSelection } from '../hooks/useTextSelection';
import { useKeyboardShortcuts } from '../hooks/useKeyboardShortcuts';
import type { AnnotationTool, TextAlign, NoteInputState, TextInputState, SearchMatch, Rect } from '../types';

interface Props {
  book: Book;
  onBack: () => void;
}

/**
 * Number of pages to render on each side of the current spread.
 * Only these pages will have actual canvas/text layer content.
 * All other pages are lightweight placeholders.
 */
const RENDER_BUFFER = 3;

const Page = React.forwardRef<HTMLDivElement, { pageNumber: number, children: React.ReactNode }>((props, ref) => {
  const isLeft = props.pageNumber % 2 !== 0;
  return (
    <div className={`bg-white shadow-2xl overflow-hidden page-container ${isLeft ? 'page-left' : 'page-right'}`} ref={ref}>
      <div className="relative h-full w-full">
        {/* Realistic Spine Gutter Shadow */}
        <div className={`absolute inset-y-0 w-16 pointer-events-none z-10 ${
          isLeft
            ? 'right-0 bg-gradient-to-l from-black/20 via-black/5 to-transparent'
            : 'left-0 bg-gradient-to-r from-black/20 via-black/5 to-transparent'
        }`} />

        {/* Subtle Page Paper Curve */}
        <div className={`absolute inset-0 pointer-events-none z-10 ${
          isLeft
            ? 'bg-gradient-to-r from-white/10 via-transparent to-black/5'
            : 'bg-gradient-to-l from-white/10 via-transparent to-black/5'
        }`} />

        {/* Incoming Page Lighter Gradient */}
        <div className="absolute inset-0 pointer-events-none z-10 bg-gradient-to-b from-black/5 via-transparent to-black/5 opacity-30" />

        {props.children}

        <div className="absolute bottom-4 left-0 right-0 text-center text-[10px] text-gray-400 font-mono pointer-events-none z-20">
           - {props.pageNumber} -
        </div>
      </div>
    </div>
  );
});
Page.displayName = 'Page';

/** Hook to debounce a value */
function useDebouncedValue<T>(value: T, delay: number): T {
  const [debounced, setDebounced] = useState(value);
  useEffect(() => {
    const timer = setTimeout(() => setDebounced(value), delay);
    return () => clearTimeout(timer);
  }, [value, delay]);
  return debounced;
}

export function ReaderView({ book, onBack }: Props) {
  const mainRef = useRef<HTMLDivElement>(null);
  const screenRef = useRef<HTMLDivElement>(null);
  const bookRef = useRef<ReturnType<typeof HTMLFlipBook> | null>(null);

  // Custom hooks
  const { pdf, isLoading, pageAspectRatio, originalPageHeight } = usePdfLoader(book.fileBlob);
  useReadingSession(book.id!);
  const { isFullscreen, showToolbar, setShowToolbar, toggleFullscreen } = useFullscreen(screenRef);
  const { scale, setScale, handleWheel, fitToWidth, fitToPage } = useZoom(mainRef, originalPageHeight, pageAspectRatio, isFullscreen);

  // Local state
  const [currentPage, setCurrentPage] = useState(book.currentPage || 0);
  const [isDarkMode, setIsDarkMode] = useState(false);
  const [activeTool, setActiveTool] = useState<AnnotationTool>(null);
  const [activeColor, setActiveColor] = useState('#8b5a2b');
  const [activeFontSize, setActiveFontSize] = useState(24);
  const [activeTextAlign, setActiveTextAlign] = useState<TextAlign>('left');
  const [searchTerm, setSearchTerm] = useState('');
  const [noteInput, setNoteInput] = useState<NoteInputState | null>(null);
  const [textInput, setTextInput] = useState<TextInputState | null>(null);

  // Debounce search to avoid flooding all pages with text extraction on each keystroke
  const debouncedSearchTerm = useDebouncedValue(searchTerm, 400);

  const { selection, setSelection } = useTextSelection(currentPage);

  // Page flip handlers
  const handlePrev = useCallback(() => {
    const pageFlip = (bookRef.current as any)?.pageFlip?.();
    if (pageFlip) pageFlip.flipPrev();
  }, []);

  const handleNext = useCallback(() => {
    const pageFlip = (bookRef.current as any)?.pageFlip?.();
    if (pageFlip) pageFlip.flipNext();
  }, []);

  const onPage = useCallback((e: { data: number }) => {
    const newPage = e.data;
    setCurrentPage(newPage);
    db.books.update(book.id!, { currentPage: newPage });
  }, [book.id]);

  // Keyboard shortcuts
  useKeyboardShortcuts(
    handleNext,
    handlePrev,
    toggleFullscreen,
    useCallback(() => setShowToolbar(prev => !prev), [setShowToolbar]),
    useCallback(() => setScale(s => Math.min(s + 0.1, 4)), [setScale]),
    useCallback(() => setScale(s => Math.max(s - 0.1, 0.1)), [setScale])
  );

  // Sync pageFlip on scale change
  useEffect(() => {
    const pageFlip = (bookRef.current as any)?.pageFlip?.();
    if (pageFlip) pageFlip.update();
  }, [scale]);

  // Selection action handlers
  const getSelectionRects = (): { rects: Rect[], container: HTMLElement } | null => {
    const sel = window.getSelection();
    if (!sel || sel.rangeCount === 0) return null;

    const range = sel.getRangeAt(0);
    let node = range.startContainer.parentElement;
    let container: HTMLElement | null = null;
    while (node) {
      if (node.classList.contains('page-container')) {
        container = node;
        break;
      }
      node = node.parentElement;
    }

    if (!container) return null;

    const containerRect = container.getBoundingClientRect();
    const rects = Array.from(range.getClientRects()).map(r => ({
      left: (r.left - containerRect.left) / containerRect.width,
      top: (r.top - containerRect.top) / containerRect.height,
      width: r.width / containerRect.width,
      height: r.height / containerRect.height
    }));

    return { rects, container };
  };

  const handleCopy = useCallback(() => {
    if (selection) {
      navigator.clipboard.writeText(selection.text);
      setSelection(null);
    }
  }, [selection, setSelection]);

  const handleHighlightSelection = useCallback(async () => {
    if (!selection || !book.id) return;
    const result = getSelectionRects();
    if (!result) return;

    await db.annotations.add({
      bookId: book.id,
      pageNumber: selection.pageNum,
      type: 'highlight',
      data: { text: selection.text, rects: result.rects },
      color: activeColor,
      createdAt: Date.now()
    });

    window.getSelection()?.removeAllRanges();
    setSelection(null);
  }, [selection, book.id, activeColor, setSelection]);

  const handleAddNote = useCallback(() => {
    if (!selection || !book.id) return;
    const result = getSelectionRects();
    if (!result) return;

    setNoteInput({
      text: '',
      x: selection.x,
      y: selection.y,
      pageNum: selection.pageNum,
      rects: result.rects,
      originalText: selection.text
    });

    window.getSelection()?.removeAllRanges();
    setSelection(null);
  }, [selection, book.id, setSelection]);

  const saveNote = useCallback(async () => {
    if (!noteInput || !book.id) return;
    await db.annotations.add({
      bookId: book.id,
      pageNumber: noteInput.pageNum,
      type: 'note',
      data: {
        text: noteInput.originalText,
        rects: noteInput.rects,
        note: noteInput.text
      },
      color: activeColor,
      createdAt: Date.now()
    });
    setNoteInput(null);
  }, [noteInput, book.id, activeColor]);

  const saveText = useCallback(async (text: string) => {
    if (!textInput || !book.id || !text.trim()) return;
    await db.annotations.add({
      bookId: book.id,
      pageNumber: textInput.pageNum,
      type: 'text',
      data: {
        text,
        x: textInput.canvasX,
        y: textInput.canvasY,
        fontSize: activeFontSize,
        textAlign: activeTextAlign
      },
      color: activeColor,
      createdAt: Date.now()
    });
    setTextInput(null);
  }, [textInput, book.id, activeColor, activeFontSize, activeTextAlign]);

  if (isLoading || !pdf) {
    return (
      <div className="h-full w-full bg-[#1a1614] flex items-center justify-center">
        <Loader2 className="w-12 h-12 text-[#8b5a2b] animate-spin" />
      </div>
    );
  }

  return (
    <div
      ref={screenRef}
      className={isDarkMode ? 'dark bg-black h-screen flex flex-col relative overflow-hidden' : 'bg-[#e5e7eb] h-screen flex flex-col relative overflow-hidden'}
    >
      {/* Spacer for toolbar in non-fullscreen */}
      {!isFullscreen && <div className="h-16 shrink-0" />}

      <motion.div
        initial={false}
        animate={{
          y: showToolbar ? 0 : -70,
          opacity: showToolbar ? 1 : 0
        }}
        transition={{ type: 'spring', stiffness: 260, damping: 26 }}
        className={cn(
          "absolute top-0 left-0 right-0 z-50 pointer-events-auto",
          isFullscreen && "shadow-2xl"
        )}
      >
        <ReaderToolbar
          book={book}
          onBack={onBack}
          currentPage={currentPage + 1}
          totalPages={pdf.numPages}
          onPrev={handlePrev}
          onNext={handleNext}
          onZoomIn={() => setScale(s => Math.min(s + 0.1, 4))}
          onZoomOut={() => setScale(s => Math.max(s - 0.1, 0.1))}
          onFitWidth={fitToWidth}
          onFitPage={fitToPage}
          isDarkMode={isDarkMode}
          toggleDarkMode={() => setIsDarkMode(!isDarkMode)}
          activeTool={activeTool}
          setActiveTool={setActiveTool}
          activeColor={activeColor}
          setActiveColor={setActiveColor}
          searchTerm={searchTerm}
          setSearchTerm={setSearchTerm}
          onToggleFullscreen={toggleFullscreen}
          isFullscreen={isFullscreen}
          scale={scale}
        />
      </motion.div>

      <main ref={mainRef} className="flex-1 w-full overflow-auto relative" onWheel={handleWheel} style={{ WebkitOverflowScrolling: 'touch' }}>
        <div style={{
          minWidth: '100%',
          minHeight: '100%',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          padding: '2rem',
          boxSizing: 'border-box',
          width: 'fit-content',
        }}>
        <div
          className="relative group/book transition-all duration-300 ease-in-out"
          style={{
            width: Math.floor(originalPageHeight * pageAspectRatio * scale * 2),
            height: Math.floor(originalPageHeight * scale),
            flexShrink: 0
          }}
        >
           {/* Realistic Book Spine & Gutter Shadow */}
           <div className="absolute left-1/2 -translate-x-1/2 top-2 bottom-2 w-16 bg-gradient-to-r from-transparent via-black/20 to-transparent blur-xl pointer-events-none z-10" />
           <div className="absolute left-1/2 -translate-x-1/2 top-0 bottom-0 w-8 bg-gradient-to-r from-black/20 via-black/40 to-black/20 pointer-events-none z-20 border-x border-white/5" />

           <HTMLFlipBook
              key={scale}
              width={Math.floor(originalPageHeight * pageAspectRatio * scale)}
              height={Math.floor(originalPageHeight * scale)}
              size="fixed"
              minWidth={200}
              maxWidth={4000}
              minHeight={300}
              maxHeight={5000}
              maxShadowOpacity={0.6}
              showCover={false}
              usePortrait={false}
              startPage={currentPage}
              flippingTime={800}
              drawShadow={true}
              useMouseEvents={false}
              clickEventForward={false}
              swipeDistance={15}
              showPageCorners={false}
              mobileScrollSupport={true}
              onFlip={onPage}
              style={{}}
              startZIndex={0}
              autoSize={false}
              disableFlipByClick={false}
              className="shadow-[0_60px_120px_-30px_rgba(0,0,0,0.8)] mx-auto"
              ref={bookRef as React.Ref<any>}
           >
              {Array.from({ length: pdf.numPages || book.totalPages || 0 }).map((_, i) => (
                 <PDFPage
                    key={i}
                    bookId={book.id!}
                    pdf={pdf}
                    pageNumber={i + 1}
                    currentPage={currentPage}
                    scale={scale}
                    tool={activeTool}
                    color={activeColor}
                    searchTerm={debouncedSearchTerm}
                    onTextClick={(x, y, cx, cy, pNum) => setTextInput({ x, y, canvasX: cx, canvasY: cy, pageNum: pNum })}
                 />
              ))}
           </HTMLFlipBook>

           {/* Edge Highlighting for Paper Stack */}
           <div className="absolute -right-4 top-4 bottom-4 w-4 bg-white/5 rounded-r-md blur-sm pointer-events-none" />
           <div className="absolute -left-4 top-4 bottom-4 w-4 bg-white/5 rounded-l-md blur-sm pointer-events-none" />
        </div>
        </div>

        {/* Floating Selection Menu */}
        <AnimatePresence>
          {selection && (
            <SelectionMenu
              selection={selection}
              activeColor={activeColor}
              onCopy={handleCopy}
              onHighlight={handleHighlightSelection}
              onAddNote={handleAddNote}
            />
          )}
        </AnimatePresence>

        {/* Note Input */}
        <AnimatePresence>
          {noteInput && (
            <NoteInputPopup
              noteInput={noteInput}
              activeColor={activeColor}
              onClose={() => setNoteInput(null)}
              onChange={(text) => setNoteInput({ ...noteInput, text })}
              onSave={saveNote}
            />
          )}
        </AnimatePresence>

        {/* Text Annotation Input */}
        <AnimatePresence>
          {textInput && (
            <TextInputPopup
              textInput={textInput}
              activeColor={activeColor}
              activeFontSize={activeFontSize}
              activeTextAlign={activeTextAlign}
              onFontSizeChange={setActiveFontSize}
              onTextAlignChange={setActiveTextAlign}
              onClose={() => setTextInput(null)}
              onSave={saveText}
            />
          )}
        </AnimatePresence>
      </main>

      <style>{`
        .page-container { background-color: #ffffff; }
        .page-left { border-right: 1px solid rgba(0,0,0,0.1); }
        .page-right { border-left: 1px solid rgba(0,0,0,0.1); }
        .stf__parent { background-color: transparent !important; }
        .stf__block { background-color: transparent !important; }
        .textLayer {
          position: absolute; text-align: initial; inset: 0;
          overflow: hidden; opacity: 0 !important; line-height: 1;
          pointer-events: none;
        }
        .textLayer span {
          color: transparent; position: absolute; white-space: pre;
          cursor: text; transform-origin: 0% 0%; pointer-events: auto;
        }
        .textLayer ::selection { background: rgba(0, 0, 255, 0.2); color: transparent; }
        .textLayer span::selection { background: rgba(0, 0, 255, 0.2); }
        .page-container ::selection { background: rgba(139, 90, 43, 0.2); }
      `}</style>
    </div>
  );
}

// --- Virtualized PDFPage sub-component ---

interface PDFPageProps {
  pdf: PDFDocumentProxy;
  pageNumber: number;
  currentPage: number;
  scale: number;
  tool: AnnotationTool;
  color: string;
  bookId: number;
  searchTerm: string;
  onTextClick?: (x: number, y: number, canvasX: number, canvasY: number, pageNum: number) => void;
}

const PDFPage = React.memo(React.forwardRef<HTMLDivElement, PDFPageProps>(({ pdf, pageNumber, currentPage, scale, tool, color, bookId, searchTerm, onTextClick }, ref) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const textLayerRef = useRef<HTMLDivElement>(null);
  const [dims, setDims] = useState({ width: 0, height: 0 });
  const [matches, setMatches] = useState<SearchMatch[]>([]);
  const activeRenderRef = useRef<Promise<pdfjsLib.PageViewport> | null>(null);
  const isRenderedRef = useRef(false);

  // Determine if this page is close enough to the current spread to render
  const isNearby = Math.abs(pageNumber - 1 - currentPage) <= RENDER_BUFFER;

  useEffect(() => {
    // If the page is far from the current view, release its canvas memory
    if (!isNearby && isRenderedRef.current) {
      if (canvasRef.current) {
        clearCanvas(canvasRef.current);
      }
      if (textLayerRef.current) {
        textLayerRef.current.innerHTML = '';
      }
      isRenderedRef.current = false;
      setMatches([]);
      return;
    }

    // If not nearby, don't render
    if (!isNearby) return;

    let isCurrent = true;
    let cancelFn: (() => void) | null = null;

    const render = async () => {
      if (activeRenderRef.current) {
        try { await activeRenderRef.current; } catch {}
      }

      if (!isCurrent || !canvasRef.current || !textLayerRef.current) return;

      const { promise, cancel } = renderPageLayers(pdf, pageNumber, canvasRef.current, textLayerRef.current, scale);
      cancelFn = cancel;
      activeRenderRef.current = promise;

      try {
        const viewport = await promise;
        if (isCurrent) {
          setDims({ width: viewport.width, height: viewport.height });
          isRenderedRef.current = true;

          // Search logic — only run for nearby pages
          if (searchTerm.trim() && searchTerm.length > 2) {
             const page = await pdf.getPage(pageNumber);
             const textContent = await page.getTextContent();
             const searchViewport = page.getViewport({ scale: 1 });
             const newMatches: SearchMatch[] = [];
             if (textContent?.items) {
               textContent.items.forEach((item: Record<string, unknown>) => {
                  if (item && 'str' in item && typeof item.str === 'string' && item.str.toLowerCase().includes(searchTerm.toLowerCase())) {
                     const transform = item.transform as number[];
                     const [, , , sy, tx, ty] = transform;
                     const viewBox = searchViewport.viewBox as [number, number, number, number];
                     newMatches.push({
                       str: item.str,
                       rects: [{
                         left: tx / viewBox[2],
                         top: (viewBox[3] - ty - Math.abs(sy)) / viewBox[3],
                         width: (item.width as number) / viewBox[2],
                         height: Math.abs(sy) / viewBox[3]
                       }]
                     });
                  }
               });
             }
             page.cleanup();
             setMatches(newMatches);
          } else {
             setMatches([]);
          }
        }
      } catch (err: unknown) {
        if (err && typeof err === 'object' && 'name' in err && (err as { name: string }).name === 'RenderingCancelledException') return;
        if (isCurrent) console.error("Render error", err);
      } finally {
        if (activeRenderRef.current === promise) {
          activeRenderRef.current = null;
        }
      }
    };

    render();

    return () => {
      isCurrent = false;
      cancelFn?.();
    };
  }, [pdf, pageNumber, scale, searchTerm, isNearby]);

  return (
    <Page pageNumber={pageNumber} ref={ref}>
      <div className="absolute inset-0 flex items-center justify-center">
        <div
          style={{
            width: dims.width || '100%',
            height: dims.height || '100%',
            maxWidth: '100%',
            maxHeight: '100%'
          }}
          className="relative bg-white shadow-sm pointer-events-auto"
        >
          <canvas
            ref={canvasRef}
            className="absolute inset-0 w-full h-full pointer-events-none z-0"
          />
          {dims.width > 0 && isNearby && (
            <AnnotationLayer
              bookId={bookId}
              pageNumber={pageNumber}
              width={dims.width}
              height={dims.height}
              tool={tool}
              color={color}
              searchMatches={matches}
              onTextClick={(x, y, cx, cy) => onTextClick?.(x, y, cx, cy, pageNumber)}
            />
          )}
          <div
            ref={textLayerRef}
            data-page={pageNumber}
            className="textLayer absolute inset-0 z-30 pointer-events-auto opacity-0"
          />
          {matches.length > 0 && (
            <div className="absolute top-4 right-4 z-40 bg-accent text-white px-3 py-1 rounded-full text-[10px] font-bold shadow-xl animate-pulse">
              {matches.length} MATCHES
            </div>
          )}
        </div>
      </div>
    </Page>
  );
}));
PDFPage.displayName = 'PDFPage';

