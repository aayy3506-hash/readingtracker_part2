import { useState, useEffect } from 'react';
import { nanoid } from 'nanoid';

export interface Book {
  id: string;
  title: string;
  author: string;
  coverUrl?: string; // Data URL or http URL
  totalTime: number; // milliseconds
  lastRead?: string; // ISO date
  status: 'reading' | 'finished' | 'wishlist';
  color?: string; // Fallback color
  review?: string;
  rating?: number; // 1-5
  series?: string;
}

export interface Session {
  id: string;
  bookId: string;
  startTime: string;
  endTime: string;
  duration: number;
}

const STORAGE_KEYS = {
  BOOKS: 'booktime-books',
  SESSIONS: 'booktime-sessions',
};

// Mock initial data if empty
const INITIAL_BOOKS: Book[] = [
  {
    id: '1',
    title: 'The Great Gatsby',
    author: 'F. Scott Fitzgerald',
    totalTime: 1000 * 60 * 125, // 2 hours 5 mins
    status: 'reading',
    lastRead: new Date().toISOString(),
    color: 'bg-amber-100',
  },
  {
    id: '2',
    title: 'Dune',
    author: 'Frank Herbert',
    totalTime: 1000 * 60 * 60 * 5, // 5 hours
    status: 'reading',
    color: 'bg-orange-100',
  },
  {
    id: '3',
    title: '1984',
    author: 'George Orwell',
    totalTime: 0,
    status: 'wishlist',
    color: 'bg-stone-100',
  }
];

export function useBooks() {
  const [books, setBooks] = useState<Book[]>(() => {
    const saved = localStorage.getItem(STORAGE_KEYS.BOOKS);
    return saved ? JSON.parse(saved) : INITIAL_BOOKS;
  });

  const [sessions, setSessions] = useState<Session[]>(() => {
    const saved = localStorage.getItem(STORAGE_KEYS.SESSIONS);
    return saved ? JSON.parse(saved) : [];
  });

  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.BOOKS, JSON.stringify(books));
  }, [books]);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.SESSIONS, JSON.stringify(sessions));
  }, [sessions]);

  const addBook = (title: string, author: string, coverUrl?: string, series?: string) => {
    const colors = ['bg-amber-100', 'bg-orange-100', 'bg-stone-100', 'bg-blue-100', 'bg-rose-100'];
    const randomColor = colors[Math.floor(Math.random() * colors.length)];
    
    const newBook: Book = {
      id: nanoid(),
      title,
      author,
      coverUrl,
      series,
      totalTime: 0,
      status: 'reading',
      color: randomColor,
    };
    setBooks(prev => [newBook, ...prev]);
  };

  const updateBook = (id: string, updates: Partial<Book>) => {
    setBooks(prev => prev.map(book => 
      book.id === id ? { ...book, ...updates } : book
    ));
  };

  const deleteBook = (id: string) => {
    setBooks(prev => prev.filter(b => b.id !== id));
  };

  const saveSession = (bookId: string, duration: number) => {
    const session: Session = {
      id: nanoid(),
      bookId,
      startTime: new Date(Date.now() - duration).toISOString(),
      endTime: new Date().toISOString(),
      duration,
    };

    setSessions(prev => [session, ...prev]);

    setBooks(prev => prev.map(book => {
      if (book.id === bookId) {
        return {
          ...book,
          totalTime: book.totalTime + duration,
          lastRead: new Date().toISOString(),
        };
      }
      return book;
    }));
  };

  return {
    books,
    sessions,
    addBook,
    updateBook,
    deleteBook,
    saveSession,
  };
}
