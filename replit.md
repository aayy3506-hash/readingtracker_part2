# BookTime - Reading Tracker

## Overview

BookTime is a personal reading tracker application that helps users log reading sessions, manage their book library, and view statistics about their reading habits. The app features a timer for tracking reading sessions, book management with cover images and genres, and detailed stats visualization including daily, weekly, and seasonal breakdowns.

## User Preferences

Preferred communication style: Simple, everyday language.

## System Architecture

### Frontend Architecture
- **Framework**: React with TypeScript
- **Routing**: Wouter (lightweight React router)
- **State Management**: TanStack React Query for server state
- **UI Components**: shadcn/ui component library built on Radix UI primitives
- **Styling**: Tailwind CSS v4 with custom theme variables
- **Charts**: Recharts for statistics visualization
- **Build Tool**: Vite

The frontend follows a page-based architecture with three main views:
- Home: Timer and book management
- Library: Genre management and book organization
- Stats: Reading statistics and visualizations

### Backend Architecture
- **Runtime**: Node.js with Express
- **Language**: TypeScript with ESM modules
- **API Pattern**: RESTful endpoints under `/api/*`
- **Database ORM**: Drizzle ORM with PostgreSQL dialect

The server provides CRUD operations for:
- Books (title, author, cover, status, genre, series, reviews)
- Sessions (reading time tracking linked to books)
- Genres (customizable categories with colors)

### Data Storage
- **Database**: PostgreSQL (configured via DATABASE_URL environment variable)
- **Schema Location**: `shared/schema.ts` using Drizzle table definitions
- **Migrations**: Managed via `drizzle-kit push` command

Key database tables:
- `users`: Basic user authentication (id, username, password)
- `books`: Book metadata including reading time, status, reviews
- `sessions`: Individual reading sessions with duration and timestamps
- `genres`: Customizable book categories

### Shared Code
The `shared/` directory contains code used by both frontend and backend:
- `schema.ts`: Drizzle table definitions and Zod validation schemas

### Build System
- Development: Vite dev server with HMR for client, tsx for server
- Production: Client built with Vite, server bundled with esbuild
- Output: `dist/public` for static assets, `dist/index.cjs` for server

## External Dependencies

### Database
- PostgreSQL database (required, connection via DATABASE_URL)
- `connect-pg-simple` for session storage
- `drizzle-orm` for database operations

### UI Framework
- Radix UI component primitives (dialogs, menus, forms)
- Tailwind CSS for styling
- Lucide React for icons
- Recharts for data visualization
- date-fns for date manipulation

### Development Tools
- Vite with React plugin
- TypeScript with strict mode
- drizzle-kit for database migrations
- esbuild for production server bundling

### Replit-Specific
- `@replit/vite-plugin-runtime-error-modal` for error overlay
- `@replit/vite-plugin-cartographer` for development navigation
- `@replit/vite-plugin-dev-banner` for development indicator
- Custom meta images plugin for OpenGraph tags with Replit domains