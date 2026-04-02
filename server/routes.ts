import type { Express } from "express";
import { createServer, type Server } from "http";
import { storage } from "./storage";
import { insertBookSchema, insertSessionSchema, insertGenreSchema } from "@shared/schema";
import { setupAuth, isAuthenticated } from "./replitAuth";

export async function registerRoutes(
  httpServer: Server,
  app: Express
): Promise<Server> {
  // Auth middleware
  await setupAuth(app);

  // Auth routes
  app.get('/api/auth/user', async (req: any, res) => {
    try {
      if (!req.isAuthenticated() || !req.user?.claims?.sub) {
        return res.status(401).json({ message: "Unauthorized" });
      }
      const userId = req.user.claims.sub;
      const user = await storage.getUser(userId);
      res.json(user);
    } catch (error) {
      console.error("Error fetching user:", error);
      res.status(500).json({ message: "Failed to fetch user" });
    }
  });

  // Books API
  app.get("/api/books", async (req, res) => {
    try {
      const books = await storage.getAllBooks();
      res.json(books);
    } catch (error) {
      console.error("Error fetching books:", error);
      res.status(500).json({ error: "Failed to fetch books" });
    }
  });

  app.get("/api/books/:id", async (req, res) => {
    try {
      const book = await storage.getBook(req.params.id);
      if (!book) {
        return res.status(404).json({ error: "Book not found" });
      }
      res.json(book);
    } catch (error) {
      console.error("Error fetching book:", error);
      res.status(500).json({ error: "Failed to fetch book" });
    }
  });

  app.post("/api/books", async (req, res) => {
    try {
      // Handle date conversion if lastRead is a string
      const bodyData = { ...req.body };
      if (bodyData.lastRead && typeof bodyData.lastRead === 'string') {
        bodyData.lastRead = new Date(bodyData.lastRead);
      }
      const validatedData = insertBookSchema.parse(bodyData);
      const book = await storage.createBook(validatedData);
      res.status(201).json(book);
    } catch (error: any) {
      console.error("Error creating book:", error);
      const errorMessage = error?.errors?.[0]?.message || error?.message || "Failed to create book";
      res.status(400).json({ error: errorMessage });
    }
  });

  app.patch("/api/books/:id", async (req, res) => {
    try {
      const updates = { ...req.body };
      if (updates.lastRead && typeof updates.lastRead === 'string') {
        updates.lastRead = new Date(updates.lastRead);
      }
      const book = await storage.updateBook(req.params.id, updates);
      if (!book) {
        return res.status(404).json({ error: "Book not found" });
      }
      res.json(book);
    } catch (error) {
      console.error("Error updating book:", error);
      res.status(500).json({ error: "Failed to update book" });
    }
  });

  app.delete("/api/books/:id", async (req, res) => {
    try {
      await storage.deleteBook(req.params.id);
      res.status(204).send();
    } catch (error) {
      console.error("Error deleting book:", error);
      res.status(500).json({ error: "Failed to delete book" });
    }
  });

  // Sessions API
  app.get("/api/sessions", async (req, res) => {
    try {
      const sessions = await storage.getAllSessions();
      res.json(sessions);
    } catch (error) {
      console.error("Error fetching sessions:", error);
      res.status(500).json({ error: "Failed to fetch sessions" });
    }
  });

  app.get("/api/sessions/book/:bookId", async (req, res) => {
    try {
      const sessions = await storage.getSessionsByBook(req.params.bookId);
      res.json(sessions);
    } catch (error) {
      console.error("Error fetching book sessions:", error);
      res.status(500).json({ error: "Failed to fetch book sessions" });
    }
  });

  app.post("/api/sessions", async (req, res) => {
    try {
      const validatedData = insertSessionSchema.parse(req.body);
      const session = await storage.createSession(validatedData);
      res.status(201).json(session);
    } catch (error) {
      console.error("Error creating session:", error);
      res.status(400).json({ error: "Failed to create session" });
    }
  });

  app.delete("/api/sessions/:id", async (req, res) => {
    try {
      await storage.deleteSession(req.params.id);
      res.status(204).send();
    } catch (error) {
      console.error("Error deleting session:", error);
      res.status(500).json({ error: "Failed to delete session" });
    }
  });

  // Genres API
  app.get("/api/genres", async (req, res) => {
    try {
      const genres = await storage.getAllGenres();
      res.json(genres);
    } catch (error) {
      console.error("Error fetching genres:", error);
      res.status(500).json({ error: "Failed to fetch genres" });
    }
  });

  app.post("/api/genres", async (req, res) => {
    try {
      const validatedData = insertGenreSchema.parse(req.body);
      const genre = await storage.createGenre(validatedData);
      res.status(201).json(genre);
    } catch (error) {
      console.error("Error creating genre:", error);
      res.status(400).json({ error: "Failed to create genre" });
    }
  });

  app.patch("/api/genres/:id", async (req, res) => {
    try {
      const genre = await storage.updateGenre(req.params.id, req.body);
      if (!genre) {
        return res.status(404).json({ error: "Genre not found" });
      }
      res.json(genre);
    } catch (error) {
      console.error("Error updating genre:", error);
      res.status(500).json({ error: "Failed to update genre" });
    }
  });

  app.delete("/api/genres/:id", async (req, res) => {
    try {
      await storage.deleteGenre(req.params.id);
      res.status(204).send();
    } catch (error) {
      console.error("Error deleting genre:", error);
      res.status(500).json({ error: "Failed to delete genre" });
    }
  });

  // Settings API
  app.get("/api/settings", async (req, res) => {
    try {
      const settings = await storage.getSettings();
      res.json(settings);
    } catch (error) {
      console.error("Error fetching settings:", error);
      res.status(500).json({ error: "Failed to fetch settings" });
    }
  });

  app.patch("/api/settings", async (req, res) => {
    try {
      const settings = await storage.updateSettings(req.body);
      res.json(settings);
    } catch (error) {
      console.error("Error updating settings:", error);
      res.status(500).json({ error: "Failed to update settings" });
    }
  });

  // Friends API
  app.get("/api/friends", isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const friendships = await storage.getFriendships(userId);
      const allUsers = await storage.getAllUsers();
      
      const friends = friendships.map(f => {
        const friendId = f.userId === userId ? f.friendId : f.userId;
        const friendUser = allUsers.find(u => u.id === friendId);
        return {
          friendshipId: f.id,
          friend: friendUser
        };
      }).filter(f => f.friend);
      
      res.json(friends);
    } catch (error) {
      console.error("Error fetching friends:", error);
      res.status(500).json({ error: "Failed to fetch friends" });
    }
  });

  app.get("/api/friends/pending", isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const pending = await storage.getPendingRequests(userId);
      const allUsers = await storage.getAllUsers();
      
      const requests = pending.map(p => ({
        requestId: p.id,
        from: allUsers.find(u => u.id === p.userId)
      })).filter(r => r.from);
      
      res.json(requests);
    } catch (error) {
      console.error("Error fetching pending requests:", error);
      res.status(500).json({ error: "Failed to fetch pending requests" });
    }
  });

  app.post("/api/friends/request", isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const { friendId } = req.body;
      
      if (!friendId) {
        return res.status(400).json({ error: "Friend ID is required" });
      }
      
      if (friendId === userId) {
        return res.status(400).json({ error: "Cannot send friend request to yourself" });
      }
      
      const friendship = await storage.createFriendRequest(userId, friendId);
      res.status(201).json(friendship);
    } catch (error) {
      console.error("Error sending friend request:", error);
      res.status(500).json({ error: "Failed to send friend request" });
    }
  });

  app.post("/api/friends/accept/:id", isAuthenticated, async (req: any, res) => {
    try {
      const friendship = await storage.acceptFriendRequest(req.params.id);
      if (!friendship) {
        return res.status(404).json({ error: "Friend request not found" });
      }
      res.json(friendship);
    } catch (error) {
      console.error("Error accepting friend request:", error);
      res.status(500).json({ error: "Failed to accept friend request" });
    }
  });

  app.delete("/api/friends/:id", isAuthenticated, async (req: any, res) => {
    try {
      await storage.deleteFriendship(req.params.id);
      res.status(204).send();
    } catch (error) {
      console.error("Error removing friend:", error);
      res.status(500).json({ error: "Failed to remove friend" });
    }
  });

  // User search for adding friends
  app.get("/api/users/search", isAuthenticated, async (req: any, res) => {
    try {
      const query = req.query.q as string;
      if (!query || query.length < 2) {
        return res.json([]);
      }
      const users = await storage.searchUsers(query);
      const currentUserId = req.user.claims.sub;
      res.json(users.filter(u => u.id !== currentUserId));
    } catch (error) {
      console.error("Error searching users:", error);
      res.status(500).json({ error: "Failed to search users" });
    }
  });

  // Leaderboard API
  app.get("/api/leaderboard", isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const period = req.query.period as string || 'week';
      
      const friendships = await storage.getFriendships(userId);
      const friendIds = friendships.map(f => 
        f.userId === userId ? f.friendId : f.userId
      );
      
      const userIds = [userId, ...friendIds];
      
      const now = new Date();
      let startDate: Date;
      
      switch (period) {
        case 'day':
          startDate = new Date(now.getFullYear(), now.getMonth(), now.getDate());
          break;
        case 'week':
          const dayOfWeek = now.getDay();
          const daysToMonday = dayOfWeek === 0 ? 6 : dayOfWeek - 1;
          startDate = new Date(now.getFullYear(), now.getMonth(), now.getDate() - daysToMonday);
          break;
        case 'month':
          startDate = new Date(now.getFullYear(), now.getMonth(), 1);
          break;
        case 'year':
          startDate = new Date(now.getFullYear(), 0, 1);
          break;
        default:
          startDate = new Date(now.getFullYear(), now.getMonth(), now.getDate() - 7);
      }
      
      const leaderboardData = await storage.getLeaderboardData(userIds, startDate);
      const allUsers = await storage.getAllUsers();
      
      const leaderboard = leaderboardData.map(data => ({
        ...data,
        user: allUsers.find(u => u.id === data.userId)
      })).sort((a, b) => b.totalTime - a.totalTime);
      
      res.json({ period, startDate, leaderboard });
    } catch (error) {
      console.error("Error fetching leaderboard:", error);
      res.status(500).json({ error: "Failed to fetch leaderboard" });
    }
  });

  // Invite codes API
  app.post("/api/invite/generate", isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const code = Math.random().toString(36).substring(2, 10).toUpperCase();
      const inviteCode = await storage.createInviteCode(userId, code);
      res.status(201).json(inviteCode);
    } catch (error) {
      console.error("Error generating invite code:", error);
      res.status(500).json({ error: "Failed to generate invite code" });
    }
  });

  app.get("/api/invite/:code", async (req, res) => {
    try {
      const inviteCode = await storage.getInviteCodeByCode(req.params.code);
      if (!inviteCode) {
        return res.status(404).json({ error: "Invite code not found" });
      }
      if (inviteCode.usedBy) {
        return res.status(400).json({ error: "Invite code already used" });
      }
      const inviter = await storage.getUser(inviteCode.userId);
      res.json({ inviteCode, inviter });
    } catch (error) {
      console.error("Error fetching invite code:", error);
      res.status(500).json({ error: "Failed to fetch invite code" });
    }
  });

  app.post("/api/invite/accept/:code", isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const inviteCode = await storage.getInviteCodeByCode(req.params.code);
      
      if (!inviteCode) {
        return res.status(404).json({ error: "Invite code not found" });
      }
      if (inviteCode.usedBy) {
        return res.status(400).json({ error: "Invite code already used" });
      }
      if (inviteCode.userId === userId) {
        return res.status(400).json({ error: "Cannot use your own invite code" });
      }
      
      await storage.useInviteCode(req.params.code, userId);
      const friendship = await storage.createFriendRequest(inviteCode.userId, userId);
      await storage.acceptFriendRequest(friendship.id);
      
      res.json({ success: true, friendship });
    } catch (error) {
      console.error("Error accepting invite:", error);
      res.status(500).json({ error: "Failed to accept invite" });
    }
  });

  app.get("/api/invite/my-codes", isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const codes = await storage.getInviteCodesByUser(userId);
      res.json(codes);
    } catch (error) {
      console.error("Error fetching invite codes:", error);
      res.status(500).json({ error: "Failed to fetch invite codes" });
    }
  });

  return httpServer;
}
