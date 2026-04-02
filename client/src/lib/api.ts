import type { Book, InsertBook, Session, InsertSession, Genre, InsertGenre, Settings } from "@shared/schema";

// Books API
export async function fetchBooks(): Promise<Book[]> {
  const res = await fetch('/api/books');
  if (!res.ok) {
    const errorData = await res.json().catch(() => ({}));
    console.error('Fetch books failed:', res.status, errorData);
    throw new Error(errorData.error || 'Failed to fetch books');
  }
  return res.json();
}

export async function createBook(book: InsertBook): Promise<Book> {
  const res = await fetch('/api/books', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(book),
  });
  if (!res.ok) {
    const errorText = await res.text();
    console.error('Create book failed:', res.status, errorText);
    throw new Error(`Error ${res.status}: ${errorText.substring(0, 200)}`);
  }
  return res.json();
}

export async function updateBook(id: string, updates: Partial<InsertBook>): Promise<Book> {
  const res = await fetch(`/api/books/${id}`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(updates),
  });
  if (!res.ok) throw new Error('Failed to update book');
  return res.json();
}

export async function deleteBook(id: string): Promise<void> {
  const res = await fetch(`/api/books/${id}`, { method: 'DELETE' });
  if (!res.ok) throw new Error('Failed to delete book');
}

// Sessions API
export async function fetchSessions(): Promise<Session[]> {
  const res = await fetch('/api/sessions');
  if (!res.ok) throw new Error('Failed to fetch sessions');
  return res.json();
}

export async function createSession(session: InsertSession): Promise<Session> {
  const res = await fetch('/api/sessions', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(session),
  });
  if (!res.ok) throw new Error('Failed to create session');
  return res.json();
}

// Genres API
export async function fetchGenres(): Promise<Genre[]> {
  const res = await fetch('/api/genres');
  if (!res.ok) throw new Error('Failed to fetch genres');
  return res.json();
}

export async function createGenre(genre: InsertGenre): Promise<Genre> {
  const res = await fetch('/api/genres', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(genre),
  });
  if (!res.ok) throw new Error('Failed to create genre');
  return res.json();
}

export async function updateGenre(id: string, updates: Partial<InsertGenre>): Promise<Genre> {
  const res = await fetch(`/api/genres/${id}`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(updates),
  });
  if (!res.ok) throw new Error('Failed to update genre');
  return res.json();
}

export async function deleteGenre(id: string): Promise<void> {
  const res = await fetch(`/api/genres/${id}`, { method: 'DELETE' });
  if (!res.ok) throw new Error('Failed to delete genre');
}

// Settings API
export async function fetchSettings(): Promise<Settings> {
  const res = await fetch('/api/settings');
  if (!res.ok) throw new Error('Failed to fetch settings');
  return res.json();
}

export async function updateSettings(updates: Partial<Settings>): Promise<Settings> {
  const res = await fetch('/api/settings', {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(updates),
  });
  if (!res.ok) throw new Error('Failed to update settings');
  return res.json();
}
