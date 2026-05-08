import React, { useState, useRef, useMemo } from 'react';
import { db, type Book } from '../db';
import { getPdfMetadata } from '../lib/pdf';
import { BookCard } from './BookCard';
import { LibraryHeader } from './LibraryHeader';
import { motion, AnimatePresence } from 'motion/react';
import { BarChart2, Heart, Book as BookIcon } from 'lucide-react';
import { cn } from '../lib/utils';
import { useLiveQuery } from 'dexie-react-hooks';
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, Cell } from 'recharts';

interface Props {
  books: Book[];
  onOpenBook: (id: number) => void;
}

type Section = 'all' | 'favorites' | 'analysis';

export function LibraryView({ books, onOpenBook }: Props) {
  const [activeSection, setActiveSection] = useState<Section>('all');
  const [isUploading, setIsUploading] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const fileInputRef = useRef<HTMLInputElement>(null);

  const today = new Date().toISOString().split('T')[0];
  
  const dailySessions = useLiveQuery(
    () => db.readingSessions.where('date').equals(today).toArray(),
    [today]
  );

  const weeklySessions = useLiveQuery(
    async () => {
      const sevenDaysAgo = new Date();
      sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 6);
      const sessions = await db.readingSessions
        .where('date')
        .aboveOrEqual(sevenDaysAgo.toISOString().split('T')[0])
        .toArray();
      return sessions;
    },
    []
  );

  const dailyReadingMinutes = useMemo(() => {
    if (!dailySessions) return 0;
    const totalMs = dailySessions.reduce((acc, session) => {
      const end = session.endTime || Date.now();
      return acc + (end - session.startTime);
    }, 0);
    return Math.floor(totalMs / 60000);
  }, [dailySessions]);

  const weeklyData = useMemo(() => {
    if (!weeklySessions) return [];
    
    const data: Record<string, number> = {};
    const last7Days = Array.from({ length: 7 }).map((_, i) => {
      const d = new Date();
      d.setDate(d.getDate() - i);
      return d.toISOString().split('T')[0];
    }).reverse();

    last7Days.forEach(date => { data[date] = 0; });

    weeklySessions.forEach(session => {
      if (data[session.date] !== undefined) {
        const end = session.endTime || Date.now();
        data[session.date] += (end - session.startTime);
      }
    });

    return last7Days.map(date => ({
      date: new Date(date).toLocaleDateString('en-US', { weekday: 'short' }),
      minutes: Math.floor(data[date] / 60000),
      rawDate: date
    }));
  }, [weeklySessions]);

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setIsUploading(true);
    try {
      const metadata = await getPdfMetadata(file);
      await db.books.add({
        ...metadata,
        fileBlob: file,
        dateAdded: Date.now(),
        lastOpened: Date.now(),
        currentPage: 0,
        totalPages: metadata.totalPages || 0,
        isFavorite: false
      });
    } catch (err) {
      console.error("Upload failed", err);
    } finally {
      setIsUploading(false);
    }
  };

  const filteredBooks = books.filter(b => {
    const matchesSearch = b.title.toLowerCase().includes(searchQuery.toLowerCase());
    if (activeSection === 'favorites') {
      return matchesSearch && b.isFavorite;
    }
    return matchesSearch;
  });

  const handleToggleFavorite = async (id: number, current: boolean) => {
    await db.books.update(id, { isFavorite: !current });
  };

  const handleDeleteBook = async (id: number) => {
    if (confirm('Are you sure you want to delete this book?')) {
      await db.books.delete(id);
    }
  };

  return (
    <div className="flex h-screen overflow-hidden">
      {/* Sidebar */}
      <aside className="w-64 bg-bg-card border-r border-border-dim p-8 flex flex-col justify-between hidden lg:flex shrink-0">
        <div>
          <h1 className="text-2xl font-serif italic mb-10 tracking-tight flex items-center gap-2">
            <span className="w-8 h-8 bg-accent rounded-sm flex items-center justify-center text-bg-main not-italic font-bold text-sm">B</span>
            My_Book
          </h1>
          
          <nav className="space-y-8">
            <div className="space-y-3">
              <p className="text-[10px] uppercase tracking-[0.2em] text-text-dim font-bold">Library</p>
              <ul className="space-y-1">
                <li 
                  onClick={() => setActiveSection('all')}
                  className={cn(
                    "flex items-center gap-3 py-2 px-3 rounded-md transition-colors cursor-pointer text-sm font-medium",
                    activeSection === 'all' ? "bg-border-dim text-accent" : "text-text-dim hover:text-text-main"
                  )}
                >
                  <BookIcon className="w-4 h-4" /> All Books
                </li>
                <li 
                  onClick={() => setActiveSection('favorites')}
                  className={cn(
                    "flex items-center gap-3 py-2 px-3 rounded-md transition-colors cursor-pointer text-sm font-medium",
                    activeSection === 'favorites' ? "bg-border-dim text-accent" : "text-text-dim hover:text-text-main"
                  )}
                >
                  <Heart className="w-4 h-4" /> Favorites
                </li>
              </ul>
            </div>

            <div className="space-y-3 pt-4">
              <p className="text-[10px] uppercase tracking-[0.2em] text-text-dim font-bold">Insights</p>
              <ul className="space-y-1">
                <li 
                  onClick={() => setActiveSection('analysis')}
                  className={cn(
                    "flex items-center gap-3 py-2 px-3 rounded-md transition-colors cursor-pointer text-sm font-medium",
                    activeSection === 'analysis' ? "bg-border-dim text-accent" : "text-text-dim hover:text-text-main"
                  )}
                >
                  <BarChart2 className="w-4 h-4" /> Weekly Analysis
                </li>
              </ul>
            </div>
          </nav>
        </div>

        <div className="p-5 bg-border-dim/20 rounded-2xl border border-border-dim mt-auto">
          <p className="text-[11px] text-text-dim mb-1 font-bold uppercase tracking-wider">Daily Progress</p>
          <p className="text-sm font-serif italic mb-3 opacity-90">{dailyReadingMinutes}m read today</p>
          <div className="w-full h-1 bg-bg-main rounded-full overflow-hidden">
            <div 
              className="h-full bg-accent transition-all duration-500" 
              style={{ width: `${Math.min((dailyReadingMinutes / 30) * 100, 100)}%` }} // 30min goal
            ></div>
          </div>
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 overflow-y-auto p-10 bg-bg-main">
        <LibraryHeader 
          onUpload={() => fileInputRef.current?.click()} 
          isUploading={isUploading}
          searchQuery={searchQuery}
          onSearchChange={setSearchQuery}
        />

        <input 
          type="file" 
          accept=".pdf" 
          className="hidden" 
          ref={fileInputRef} 
          onChange={handleFileUpload} 
        />

        <AnimatePresence mode="wait">
          {activeSection !== 'analysis' ? (
            <motion.section 
              key="library"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              className="mt-4"
            >
              {/* Statistics Grid */}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-12">
                <StatBox label="Total Collection" value={books.length} unit="Books" valueClassName="font-bold font-sans italic" />
                <StatBox label="Daily Reading" value={dailyReadingMinutes} unit="min" valueClassName="font-mono font-bold italic text-accent" />
                <StatBox label="Pages Read" value={books.reduce((acc, b) => acc + (b.currentPage || 0), 0)} unit="pages" valueClassName="text-left font-mono font-bold italic no-underline" />
              </div>

              <div className="mb-6 border-b border-border-dim pb-3 flex items-center justify-between">
                <h2 className="text-xl font-bold font-mono">
                  {activeSection === 'all' ? 'Recent Arrivals' : 'Favorite Books'}
                </h2>
                <div className="text-[10px] text-text-dim uppercase tracking-widest font-bold">
                  Sorted by: <span className="text-accent underline underline-offset-4 cursor-pointer">Date Added</span>
                </div>
              </div>

              {/* Book Grid */}
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-12 pb-32">
                <AnimatePresence>
                  {filteredBooks.map((book, index) => (
                    <motion.div
                      key={book.id}
                      initial={{ opacity: 0, scale: 0.9, y: 10 }}
                      animate={{ opacity: 1, scale: 1, y: 0 }}
                      transition={{ delay: index * 0.05 }}
                    >
                      <BookCard 
                        book={book} 
                        onClick={() => onOpenBook(book.id!)} 
                        onDelete={() => handleDeleteBook(book.id!)}
                        onToggleFavorite={() => handleToggleFavorite(book.id!, book.isFavorite || false)}
                      />
                    </motion.div>
                  ))}
                  
                  {filteredBooks.length === 0 && (
                    <div className="col-span-full h-[300px] flex flex-col items-center justify-center gap-4 text-center">
                      <p className="font-serif italic text-text-main text-lg">
                        {searchQuery ? "No matches found" : activeSection === 'favorites' ? "No favorites yet" : "Shelf is empty"}
                      </p>
                      {!searchQuery && activeSection === 'all' && (
                        <button 
                          onClick={() => fileInputRef.current?.click()}
                          className="text-accent text-[10px] uppercase font-bold tracking-widest hover:underline"
                        >
                          Upload a book to start mapping
                        </button>
                      )}
                    </div>
                  )}
                </AnimatePresence>
              </div>
            </motion.section>
          ) : (
            <motion.section 
              key="analysis"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              className="mt-4"
            >
              <div className="mb-8 border-b border-border-dim pb-3">
                <h2 className="text-xl font-bold font-mono">Weekly Insights</h2>
                <p className="text-text-dim text-xs mt-1 italic font-serif">Mapping your intellectual growth over the last seven days.</p>
              </div>

              <div className="grid grid-cols-1 gap-8">
                {/* Main Weekly Chart */}
                <div className="bg-bg-card p-8 rounded-2xl border border-border-dim">
                  <div className="flex items-center justify-between mb-8">
                    <div>
                      <p className="text-[10px] text-text-dim uppercase tracking-widest font-bold">Reading Activity (Minutes)</p>
                      <h3 className="text-2xl font-serif italic text-text-main mt-1">Weekly Report</h3>
                    </div>
                    <div className="text-right">
                      <p className="text-[10px] text-text-dim uppercase tracking-widest font-bold">Weekly Total</p>
                      <p className="text-2xl font-mono font-bold text-accent">
                        {weeklyData.reduce((acc, d) => acc + d.minutes, 0)} min
                      </p>
                    </div>
                  </div>

                  <div className="h-[300px] w-full">
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={weeklyData} margin={{ top: 0, right: 0, left: -20, bottom: 0 }}>
                        <XAxis 
                          dataKey="date" 
                          axisLine={false} 
                          tickLine={false} 
                          tick={{ fontSize: 10, fill: '#888', fontWeight: 'bold' }} 
                        />
                        <YAxis 
                          axisLine={false} 
                          tickLine={false} 
                          tick={{ fontSize: 10, fill: '#888', fontWeight: 'bold' }}
                        />
                        <Tooltip 
                          cursor={{ fill: 'rgba(0,0,0,0.05)' }}
                          contentStyle={{ 
                            backgroundColor: '#1a1614', 
                            border: 'none', 
                            borderRadius: '8px',
                            color: '#fff',
                            fontSize: '12px',
                            fontFamily: 'monospace'
                          }}
                        />
                        <Bar dataKey="minutes" radius={[4, 4, 0, 0]}>
                          {weeklyData.map((entry, index) => (
                            <Cell 
                              key={`cell-${index}`} 
                              fill={entry.rawDate === today ? '#8b5a2b' : 'rgba(139, 90, 43, 0.3)'} 
                            />
                          ))}
                        </Bar>
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-8 mb-32">
                   <div className="bg-bg-card p-6 rounded-2xl border border-border-dim">
                      <p className="text-[10px] text-text-dim uppercase tracking-widest font-bold mb-4">Focus Analysis</p>
                      <ul className="space-y-4">
                        {[
                          { label: 'Avg. Session Length', value: `${Math.round(weeklyData.reduce((acc, d) => acc + d.minutes, 0) / (weeklySessions?.length || 1))}m` },
                          { label: 'Most Active Day', value: weeklyData.reduce((prev, current) => (prev.minutes > current.minutes) ? prev : current).date },
                          { label: 'Completion Rate', value: `${books.length > 0 ? Math.round(books.reduce((acc, b) => acc + ((b.currentPage || 0) / (b.totalPages || 1)), 0) / books.length * 100) : 0}%` },
                        ].map((stat, i) => (
                          <li key={i} className="flex items-center justify-between border-b border-border-dim/30 pb-2">
                            <span className="text-xs italic font-serif text-text-dim">{stat.label}</span>
                            <span className="text-sm font-mono font-bold text-text-main">{stat.value}</span>
                          </li>
                        ))}
                      </ul>
                   </div>
                   <div className="bg-bg-card p-6 rounded-2xl border border-border-dim flex flex-col justify-center text-center">
                      <p className="text-[10px] text-text-dim uppercase tracking-widest font-bold mb-2">Reflections</p>
                      <p className="text-sm font-serif italic text-text-main p-4">
                        {(() => {
                          const weeklyTotal = weeklyData.reduce((acc, d) => acc + d.minutes, 0);
                          const peakDay = weeklyData.reduce((prev, current) => (prev.minutes > current.minutes) ? prev : current);
                          if (weeklyTotal === 0) return '"Begin your reading journey — even a few minutes a day builds wisdom over time."';
                          if (weeklyTotal < 30) return `"You\'ve started reading this week. Try to build consistency — ${peakDay.date} was your most active day."`;
                          if (weeklyTotal < 120) return `"Steady progress! You\'ve read ${weeklyTotal} minutes this week. ${peakDay.date} was your peak intellectual intensity."`;
                          return `"Impressive dedication — ${weeklyTotal} minutes of reading this week. ${peakDay.date} was your strongest day. Keep this momentum going."`;
                        })()}
                      </p>
                   </div>
                </div>
              </div>
            </motion.section>
          )}
        </AnimatePresence>
      </main>
    </div>
  );
}

function StatBox({ label, value, unit, valueClassName }: { label: string, value: any, unit: string, valueClassName?: string }) {
  return (
    <div className="bg-bg-card p-6 rounded-2xl border border-border-dim hover:border-accent/30 transition-colors group">
      <p className="text-[10px] text-text-dim uppercase tracking-[0.15em] mb-2 font-bold opacity-80 group-hover:opacity-100">{label}</p>
      <p className={cn("text-3xl text-text-main", valueClassName || "font-serif italic")}>
        {value} <span className="text-xs italic opacity-40 not-italic font-sans font-medium uppercase tracking-widest ml-1">{unit}</span>
      </p>
    </div>
  );
}
