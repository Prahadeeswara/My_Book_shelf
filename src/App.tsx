import { useState, useEffect } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { db, type Book } from './db';
import { LibraryView } from './components/LibraryView';
import { ReaderView } from './components/ReaderView';
import { motion, AnimatePresence } from 'motion/react';
import { Loader2 } from 'lucide-react';

export default function App() {
  const [activeBookId, setActiveBookId] = useState<number | null>(null);
  const books = useLiveQuery(() => db.books.toArray());
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    // Simulate initial loading for a smooth entrance
    const timer = setTimeout(() => setIsLoading(false), 800);
    return () => clearTimeout(timer);
  }, []);

  const handleOpenBook = async (id: number) => {
    await db.books.update(id, { lastOpened: Date.now() });
    setActiveBookId(id);
  };

  if (isLoading) {
    return (
      <div className="h-screen w-screen bg-bg-main flex items-center justify-center">
        <motion.div
          initial={{ opacity: 0, scale: 0.9 }}
          animate={{ opacity: 1, scale: 1 }}
          className="flex flex-col items-center gap-4"
        >
          <div className="w-16 h-16 border-4 border-accent/20 border-t-accent rounded-full animate-spin" />
          <h1 className="text-text-main font-serif text-3xl tracking-tighter italic">My_Book</h1>
        </motion.div>
      </div>
    );
  }

  const activeBook = books?.find(b => b.id === activeBookId);

  return (
    <div className="min-h-screen bg-bg-main text-text-main selection:bg-accent selection:text-bg-main">
      <AnimatePresence mode="wait">
        {activeBookId && activeBook ? (
          <motion.div
            key="reader"
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -20 }}
            className="h-screen overflow-hidden"
          >
            <ReaderView 
              book={activeBook} 
              onBack={() => setActiveBookId(null)} 
            />
          </motion.div>
        ) : (
          <motion.div
            key="library"
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 10 }}
          >
            <LibraryView 
              books={books || []} 
              onOpenBook={handleOpenBook} 
            />
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
