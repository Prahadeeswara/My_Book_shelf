import Dexie, { type Table } from 'dexie';

export interface Book {
  id?: number;
  title: string;
  author?: string;
  fileBlob: Blob;
  thumbnail: string; // Base64 thumbnail
  dateAdded: number;
  lastOpened: number;
  currentPage: number;
  totalPages: number;
  isFavorite: boolean;
}

export interface Annotation {
  id?: number;
  bookId: number;
  pageNumber: number;
  type: 'pen' | 'highlighter' | 'eraser' | 'text' | 'highlight' | 'note';
  data: any; // SVG path data or text content
  color: string;
  createdAt: number;
}

export interface ReadingSession {
  id?: number;
  bookId: number;
  startTime: number;
  endTime?: number;
  date: string; // YYYY-MM-DD
}

export class MyBookDatabase extends Dexie {
  books!: Table<Book>;
  annotations!: Table<Annotation>;
  readingSessions!: Table<ReadingSession>;

  constructor() {
    super('MyBookDB');
    this.version(2).stores({
      books: '++id, title, dateAdded, lastOpened, isFavorite',
      annotations: '++id, bookId, pageNumber',
      readingSessions: '++id, bookId, date'
    });
  }
}

export const db = new MyBookDatabase();
