import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useState, useEffect, useCallback } from 'react';
import type { Book, InsertBook, Session, InsertSession, Genre, InsertGenre, Settings } from '@shared/schema';
import * as api from './api';
import { saveToLocal, getFromLocal, addPendingChange, syncPendingChanges, getPendingChanges, isOnline } from './offline-storage';
import { toast } from 'sonner';

export { type Book, type Session, type Genre, type Settings } from '@shared/schema';

export function useBooks() {
  const queryClient = useQueryClient();
  const [online, setOnline] = useState(isOnline());
  const [pendingCount, setPendingCount] = useState(0);
  const [syncing, setSyncing] = useState(false);

  useEffect(() => {
    const handleOnline = async () => {
      setOnline(true);
      await syncChanges();
    };
    const handleOffline = () => setOnline(false);

    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);

    getPendingChanges().then(changes => setPendingCount(changes.length));

    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, []);

  const syncChanges = useCallback(async () => {
    if (!isOnline() || syncing) return;
    
    setSyncing(true);
    try {
      const result = await syncPendingChanges();
      if (result.success > 0) {
        queryClient.invalidateQueries({ queryKey: ['books'] });
        queryClient.invalidateQueries({ queryKey: ['sessions'] });
        queryClient.invalidateQueries({ queryKey: ['genres'] });
        queryClient.invalidateQueries({ queryKey: ['settings'] });
      }
      const remaining = await getPendingChanges();
      setPendingCount(remaining.length);
    } finally {
      setSyncing(false);
    }
  }, [queryClient, syncing]);

  const { data: books = [], isLoading: booksLoading } = useQuery({
    queryKey: ['books'],
    queryFn: async () => {
      try {
        const data = await api.fetchBooks();
        await saveToLocal('books', data);
        return data;
      } catch (error) {
        if (!isOnline()) {
          return await getFromLocal<Book>('books');
        }
        throw error;
      }
    },
  });

  const { data: sessions = [], isLoading: sessionsLoading } = useQuery({
    queryKey: ['sessions'],
    queryFn: async () => {
      try {
        const data = await api.fetchSessions();
        await saveToLocal('sessions', data);
        return data;
      } catch (error) {
        if (!isOnline()) {
          return await getFromLocal<Session>('sessions');
        }
        throw error;
      }
    },
  });

  const { data: genres = [], isLoading: genresLoading } = useQuery({
    queryKey: ['genres'],
    queryFn: async () => {
      try {
        const data = await api.fetchGenres();
        await saveToLocal('genres', data);
        return data;
      } catch (error) {
        if (!isOnline()) {
          return await getFromLocal<Genre>('genres');
        }
        throw error;
      }
    },
  });

  const { data: settings, isLoading: settingsLoading } = useQuery({
    queryKey: ['settings'],
    queryFn: async () => {
      try {
        const data = await api.fetchSettings();
        await saveToLocal('settings', [data]);
        return data;
      } catch (error) {
        if (!isOnline()) {
          const cached = await getFromLocal<Settings>('settings');
          return cached[0] || null;
        }
        throw error;
      }
    },
  });

  const updateSettingsMutation = useMutation({
    mutationFn: (updates: Partial<Settings>) => api.updateSettings(updates),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['settings'] });
    },
  });

  const addBookMutation = useMutation({
    mutationFn: (book: InsertBook) => api.createBook(book),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['books'] });
      toast.success('book added successfully');
    },
    onError: (error: Error) => {
      console.error('Failed to add book:', error);
      toast.error(error.message || 'failed to add book. please try again.');
    },
  });

  const updateBookMutation = useMutation({
    mutationFn: ({ id, updates }: { id: string; updates: Partial<InsertBook> }) => 
      api.updateBook(id, updates),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['books'] });
    },
  });

  const deleteBookMutation = useMutation({
    mutationFn: (id: string) => api.deleteBook(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['books'] });
      queryClient.invalidateQueries({ queryKey: ['sessions'] });
    },
  });

  const addSessionMutation = useMutation({
    mutationFn: (session: InsertSession) => api.createSession(session),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['sessions'] });
      queryClient.invalidateQueries({ queryKey: ['books'] });
    },
  });

  const addGenreMutation = useMutation({
    mutationFn: (genre: InsertGenre) => api.createGenre(genre),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['genres'] });
    },
  });

  const updateGenreMutation = useMutation({
    mutationFn: ({ id, updates }: { id: string; updates: Partial<InsertGenre> }) => 
      api.updateGenre(id, updates),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['genres'] });
    },
  });

  const deleteGenreMutation = useMutation({
    mutationFn: (id: string) => api.deleteGenre(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['genres'] });
    },
  });

  const addBook = (title: string, author: string, coverUrl?: string, series?: string, genres?: string[], initialTime?: number, language?: string, format?: string) => {
    console.log('addBook called with:', { title, author, coverUrl: coverUrl?.substring(0, 50), series, genres, initialTime, language, format });
    toast.info('adding book...');
    addBookMutation.mutate({
      title,
      author,
      coverUrl: coverUrl || null,
      series: series || null,
      genres: genres || null,
      language: language || null,
      format: format || null,
      color: null,
      totalTime: initialTime || 0,
      status: initialTime && initialTime > 0 ? 'reading' : 'to-read',
      lastRead: initialTime && initialTime > 0 ? new Date().toISOString() as any : null,
      review: null,
      rating: null,
      seriesOrder: null,
    });
  };

  const addGenre = (name: string, color: string) => {
    addGenreMutation.mutate({ name, color });
  };

  const updateGenre = (id: string, updates: Partial<InsertGenre>) => {
    updateGenreMutation.mutate({ id, updates });
  };

  const deleteGenre = (id: string) => {
    deleteGenreMutation.mutate(id);
  };

  const updateStreakGoal = (minutes: number) => {
    updateSettingsMutation.mutate({ streakGoalMinutes: minutes });
  };

  const updatePrimaryColor = (color: string) => {
    updateSettingsMutation.mutate({ primaryColor: color });
  };

  const updateFeedbackFormUrl = (url: string) => {
    updateSettingsMutation.mutate({ feedbackFormUrl: url });
  };

  const updateMultiLanguage = (enabled: boolean, languages?: string[]) => {
    updateSettingsMutation.mutate({ 
      multiLanguageEnabled: enabled ? 'true' : 'false',
      languages: languages || null
    });
  };

  const updateCompetitionEnabled = (enabled: boolean) => {
    updateSettingsMutation.mutate({ 
      competitionEnabled: enabled ? 'true' : 'false'
    });
  };

  // Calculate today's reading time in milliseconds
  const getTodayReadingTime = (): number => {
    const today = new Date().toDateString();
    return sessions
      .filter(session => new Date(session.date).toDateString() === today)
      .reduce((total, session) => total + session.duration, 0);
  };

  const todayReadingTime = getTodayReadingTime();

  // Calculate streak based on sessions and settings
  const calculateStreak = (): number => {
    const goalMs = (settings?.streakGoalMinutes || 5) * 60 * 1000;
    
    // Group sessions by date
    const sessionsByDate = new Map<string, number>();
    sessions.forEach(session => {
      const dateStr = new Date(session.date).toDateString();
      sessionsByDate.set(dateStr, (sessionsByDate.get(dateStr) || 0) + session.duration);
    });
    
    // Count consecutive days
    let streak = 0;
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    
    // Check today first
    const todayStr = today.toDateString();
    const todayMs = sessionsByDate.get(todayStr) || 0;
    
    if (todayMs >= goalMs) {
      // Today counts, start from today
      streak = 1;
      // Check previous days
      for (let i = 1; i < 365; i++) {
        const checkDate = new Date(today);
        checkDate.setDate(checkDate.getDate() - i);
        const dateStr = checkDate.toDateString();
        const totalMs = sessionsByDate.get(dateStr) || 0;
        
        if (totalMs >= goalMs) {
          streak++;
        } else {
          break;
        }
      }
    } else {
      // Today not met yet, start from yesterday
      for (let i = 1; i < 365; i++) {
        const checkDate = new Date(today);
        checkDate.setDate(checkDate.getDate() - i);
        const dateStr = checkDate.toDateString();
        const totalMs = sessionsByDate.get(dateStr) || 0;
        
        if (totalMs >= goalMs) {
          streak++;
        } else {
          break;
        }
      }
    }
    
    return streak;
  };

  const streak = calculateStreak();

  const updateBook = (id: string, updates: Partial<InsertBook>) => {
    updateBookMutation.mutate({ id, updates });
  };

  const deleteBook = (id: string) => {
    deleteBookMutation.mutate(id);
  };

  const saveSession = (bookId: string, duration: number) => {
    // Update book's lastRead, totalTime, and status
    const book = books.find(b => b.id === bookId);
    if (book) {
      updateBook(bookId, {
        lastRead: new Date(),
        totalTime: (book.totalTime || 0) + duration,
        status: 'reading',
      });
    }

    // Create session record
    addSessionMutation.mutate({ bookId, duration });
  };

  return {
    books,
    sessions,
    genres,
    settings,
    streak,
    todayReadingTime,
    booksLoading,
    sessionsLoading,
    genresLoading,
    settingsLoading,
    addBook,
    updateBook,
    deleteBook,
    saveSession,
    addGenre,
    updateGenre,
    deleteGenre,
    updateStreakGoal,
    updatePrimaryColor,
    updateFeedbackFormUrl,
    updateMultiLanguage,
    updateCompetitionEnabled,
    online,
    pendingCount,
    syncing,
    syncChanges,
  };
}
