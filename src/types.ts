import type { PDFDocumentProxy } from 'pdfjs-dist';

// Geometry
export interface Point {
  x: number;
  y: number;
}

export interface Rect {
  left: number;
  top: number;
  width: number;
  height: number;
}

// Annotation tool types
export type AnnotationTool = 'pen' | 'highlighter' | 'eraser' | 'text' | null;
export type TextAlign = 'left' | 'center' | 'right';

// Annotation data shapes (stored in DB `data` field)
export type DrawingData = Point[];

export interface HighlightData {
  text: string;
  rects: Rect[];
}

export interface NoteData {
  text: string;
  rects: Rect[];
  note: string;
}

export interface TextAnnotationData {
  text: string;
  x: number;
  y: number;
  fontSize: number;
  textAlign: string;
}

// UI state types
export interface TextSelection {
  text: string;
  x: number;
  y: number;
  pageNum: number;
}

export interface NoteInputState {
  text: string;
  x: number;
  y: number;
  pageNum: number;
  rects: Rect[];
  originalText: string;
}

export interface TextInputState {
  x: number;
  y: number;
  pageNum: number;
  canvasX: number;
  canvasY: number;
}

export interface SearchMatch {
  str: string;
  rects: Rect[];
}

// Mapped annotation for rendering
export interface MappedAnnotation {
  id?: number;
  type: string;
  color: string;
  points: Point[];
  rects: Rect[];
  text: string;
  data?: TextAnnotationData | DrawingData | HighlightData | NoteData;
}
