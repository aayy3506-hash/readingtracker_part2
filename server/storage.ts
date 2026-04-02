import { type User, type UpsertUser, type Book, type InsertBook, type Session, type InsertSession, type Genre, type InsertGenre, type Settings, type Friendship, type InsertFriendship, type InviteCode, type InsertInviteCode, books, readingSessions, users, genres, settings, friendships, inviteCodes } from "@shared/schema";
import { db } from "./db";
import { eq, desc, or, and, gte, sql } from "drizzle-orm";

export interface IStorage {
  // Users (Replit Auth)
  getUser(id: string): Promise<User | undefined>;
  upsertUser(user: UpsertUser): Promise<User>;
  
  // Books
  getAllBooks(): Promise<Book[]>;
  getBook(id: string): Promise<Book | undefined>;
  createBook(book: InsertBook): Promise<Book>;
  updateBook(id: string, updates: Partial<InsertBook>): Promise<Book | undefined>;
  deleteBook(id: string): Promise<void>;
  
  // Sessions
  getAllSessions(): Promise<Session[]>;
  getSessionsByBook(bookId: string): Promise<Session[]>;
  createSession(session: InsertSession): Promise<Session>;
  deleteSession(id: string): Promise<void>;
  
  // Genres
  getAllGenres(): Promise<Genre[]>;
  createGenre(genre: InsertGenre): Promise<Genre>;
  updateGenre(id: string, updates: Partial<InsertGenre>): Promise<Genre | undefined>;
  deleteGenre(id: string): Promise<void>;
  
  // Settings
  getSettings(): Promise<Settings>;
  updateSettings(updates: Partial<Settings>): Promise<Settings>;
  
  // Friendships
  getFriendships(userId: string): Promise<Friendship[]>;
  getPendingRequests(userId: string): Promise<Friendship[]>;
  createFriendRequest(userId: string, friendId: string): Promise<Friendship>;
  acceptFriendRequest(id: string): Promise<Friendship | undefined>;
  deleteFriendship(id: string): Promise<void>;
  
  // Leaderboard
  getLeaderboardData(userIds: string[], startDate: Date): Promise<{userId: string; totalTime: number; booksFinished: number}[]>;
  
  // User search
  searchUsers(query: string): Promise<User[]>;
  getAllUsers(): Promise<User[]>;
  
  // Invite codes
  createInviteCode(userId: string, code: string): Promise<InviteCode>;
  getInviteCodeByCode(code: string): Promise<InviteCode | undefined>;
  useInviteCode(code: string, usedBy: string): Promise<InviteCode | undefined>;
  getInviteCodesByUser(userId: string): Promise<InviteCode[]>;
}

export class DatabaseStorage implements IStorage {
  // Users (Replit Auth)
  async getUser(id: string): Promise<User | undefined> {
    const [user] = await db.select().from(users).where(eq(users.id, id));
    return user || undefined;
  }

  async upsertUser(userData: UpsertUser): Promise<User> {
    const [user] = await db
      .insert(users)
      .values(userData)
      .onConflictDoUpdate({
        target: users.id,
        set: {
          ...userData,
          updatedAt: new Date(),
        },
      })
      .returning();
    return user;
  }
  
  // Books
  async getAllBooks(): Promise<Book[]> {
    return await db.select().from(books).orderBy(desc(books.createdAt));
  }
  
  async getBook(id: string): Promise<Book | undefined> {
    const [book] = await db.select().from(books).where(eq(books.id, id));
    return book || undefined;
  }
  
  async createBook(insertBook: InsertBook): Promise<Book> {
    const [book] = await db.insert(books).values(insertBook).returning();
    return book;
  }
  
  async updateBook(id: string, updates: Partial<InsertBook>): Promise<Book | undefined> {
    const [book] = await db.update(books).set(updates).where(eq(books.id, id)).returning();
    return book || undefined;
  }
  
  async deleteBook(id: string): Promise<void> {
    await db.delete(books).where(eq(books.id, id));
  }
  
  // Sessions
  async getAllSessions(): Promise<Session[]> {
    return await db.select().from(readingSessions).orderBy(desc(readingSessions.date));
  }
  
  async getSessionsByBook(bookId: string): Promise<Session[]> {
    return await db.select().from(readingSessions).where(eq(readingSessions.bookId, bookId)).orderBy(desc(readingSessions.date));
  }
  
  async createSession(insertSession: InsertSession): Promise<Session> {
    const [session] = await db.insert(readingSessions).values(insertSession).returning();
    return session;
  }
  
  async deleteSession(id: string): Promise<void> {
    await db.delete(readingSessions).where(eq(readingSessions.id, id));
  }
  
  // Genres
  async getAllGenres(): Promise<Genre[]> {
    return await db.select().from(genres);
  }
  
  async createGenre(insertGenre: InsertGenre): Promise<Genre> {
    const [genre] = await db.insert(genres).values(insertGenre).returning();
    return genre;
  }
  
  async updateGenre(id: string, updates: Partial<InsertGenre>): Promise<Genre | undefined> {
    const [genre] = await db.update(genres).set(updates).where(eq(genres.id, id)).returning();
    return genre || undefined;
  }
  
  async deleteGenre(id: string): Promise<void> {
    await db.delete(genres).where(eq(genres.id, id));
  }
  
  // Settings
  async getSettings(): Promise<Settings> {
    const [existing] = await db.select().from(settings).where(eq(settings.id, 'default'));
    if (existing) return existing;
    
    const [newSettings] = await db.insert(settings).values({ id: 'default', streakGoalMinutes: 5 }).returning();
    return newSettings;
  }
  
  async updateSettings(updates: Partial<Settings>): Promise<Settings> {
    await this.getSettings();
    const [updated] = await db.update(settings).set(updates).where(eq(settings.id, 'default')).returning();
    return updated;
  }
  
  // Friendships
  async getFriendships(userId: string): Promise<Friendship[]> {
    return await db.select().from(friendships).where(
      and(
        or(eq(friendships.userId, userId), eq(friendships.friendId, userId)),
        eq(friendships.status, 'accepted')
      )
    );
  }
  
  async getPendingRequests(userId: string): Promise<Friendship[]> {
    return await db.select().from(friendships).where(
      and(
        eq(friendships.friendId, userId),
        eq(friendships.status, 'pending')
      )
    );
  }
  
  async createFriendRequest(userId: string, friendId: string): Promise<Friendship> {
    const [friendship] = await db.insert(friendships).values({
      userId,
      friendId,
      status: 'pending'
    }).returning();
    return friendship;
  }
  
  async acceptFriendRequest(id: string): Promise<Friendship | undefined> {
    const [friendship] = await db.update(friendships)
      .set({ status: 'accepted' })
      .where(eq(friendships.id, id))
      .returning();
    return friendship || undefined;
  }
  
  async deleteFriendship(id: string): Promise<void> {
    await db.delete(friendships).where(eq(friendships.id, id));
  }
  
  // Leaderboard
  async getLeaderboardData(userIds: string[], startDate: Date): Promise<{userId: string; totalTime: number; booksFinished: number}[]> {
    const results: {userId: string; totalTime: number; booksFinished: number}[] = [];
    
    for (const userId of userIds) {
      const sessionsData = await db.select()
        .from(readingSessions)
        .where(
          and(
            eq(readingSessions.userId, userId),
            gte(readingSessions.date, startDate)
          )
        );
      
      const totalTime = sessionsData.reduce((sum, s) => sum + s.duration, 0);
      
      const finishedBooks = await db.select()
        .from(books)
        .where(
          and(
            eq(books.userId, userId),
            eq(books.status, 'finished')
          )
        );
      
      results.push({
        userId,
        totalTime,
        booksFinished: finishedBooks.length
      });
    }
    
    return results;
  }
  
  // User search
  async searchUsers(query: string): Promise<User[]> {
    const allUsers = await db.select().from(users);
    const lowerQuery = query.toLowerCase();
    return allUsers.filter(u => 
      u.firstName?.toLowerCase().includes(lowerQuery) ||
      u.lastName?.toLowerCase().includes(lowerQuery) ||
      u.email?.toLowerCase().includes(lowerQuery)
    );
  }
  
  async getAllUsers(): Promise<User[]> {
    return await db.select().from(users);
  }
  
  // Invite codes
  async createInviteCode(userId: string, code: string): Promise<InviteCode> {
    const [inviteCode] = await db.insert(inviteCodes).values({
      userId,
      code
    }).returning();
    return inviteCode;
  }
  
  async getInviteCodeByCode(code: string): Promise<InviteCode | undefined> {
    const [inviteCode] = await db.select().from(inviteCodes).where(eq(inviteCodes.code, code));
    return inviteCode || undefined;
  }
  
  async useInviteCode(code: string, usedBy: string): Promise<InviteCode | undefined> {
    const [inviteCode] = await db.update(inviteCodes)
      .set({ usedBy, usedAt: new Date() })
      .where(eq(inviteCodes.code, code))
      .returning();
    return inviteCode || undefined;
  }
  
  async getInviteCodesByUser(userId: string): Promise<InviteCode[]> {
    return await db.select().from(inviteCodes).where(eq(inviteCodes.userId, userId));
  }
}

export const storage = new DatabaseStorage();
