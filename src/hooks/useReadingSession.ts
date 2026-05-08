import { useEffect, useRef } from 'react';
import { db } from '../db';

export function useReadingSession(bookId: number): void {
  const sessionRef = useRef<number | null>(null);

  useEffect(() => {
    let sessionId: number;
    const startSession = async () => {
      const now = new Date();
      const dateStr = now.toISOString().split('T')[0];
      sessionId = await db.readingSessions.add({
        bookId,
        startTime: Date.now(),
        date: dateStr
      }) as number;
      sessionRef.current = sessionId;
    };

    startSession();

    const endSession = async () => {
      if (sessionRef.current) {
        await db.readingSessions.update(sessionRef.current, {
          endTime: Date.now()
        });
      }
    };

    window.addEventListener('beforeunload', endSession);
    return () => {
      endSession();
      window.removeEventListener('beforeunload', endSession);
    };
  }, [bookId]);
}
