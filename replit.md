# replit.md

## Overview

Focus Timer is a Pomodoro-style productivity app built with Expo (React Native). It provides a focus timer with configurable work/break intervals, task management, session tracking, and statistics. The app runs on iOS, Android, and web platforms. It has a lightweight Express backend server and uses PostgreSQL with Drizzle ORM for the database schema, though the current app functionality primarily uses AsyncStorage for client-side data persistence.

## User Preferences

Preferred communication style: Simple, everyday language.

## System Architecture

### Frontend (Expo / React Native)

- **Framework**: Expo SDK 54 with React Native 0.81, using the new architecture (`newArchEnabled: true`) and React Compiler experiment
- **Routing**: expo-router with file-based routing. Tab navigation with two tabs (Timer and Stats) plus a modal settings screen
- **State Management**: React Context (`TimerProvider` in `lib/timer-context.tsx`) manages all timer state, tasks, sessions, and settings. TanStack React Query is available for server data fetching but the core timer logic is context-based
- **Local Storage**: AsyncStorage (`lib/storage.ts`) handles persisting focus sessions, tasks, and timer settings on-device. This is the primary data store for the app currently
- **UI**: Custom dark theme defined in `constants/colors.ts`. Uses react-native-reanimated for animations (circular progress), expo-haptics for tactile feedback, programmatic alarm sounds (Web Audio API on web, expo-av on native)
- **Key Components**:
  - `CircularProgress` - Animated SVG circular timer display
  - `SessionDots` - Visual indicator of completed pomodoro sessions
  - `TaskPicker` - Task selection and creation UI
  - `ErrorBoundary` - Class-based error boundary with fallback UI

### Backend (Express)

- **Server**: Express 5 in `server/index.ts` with CORS configured for Replit domains
- **Routes**: Defined in `server/routes.ts` - currently minimal with placeholder for API routes (prefix `/api`)
- **Storage**: `server/storage.ts` has a `MemStorage` class implementing `IStorage` interface with basic user CRUD. This is an in-memory store, not yet connected to Postgres
- **Static serving**: In production, serves a landing page from `server/templates/landing-page.html` and can serve static web builds

### Database Schema

- **ORM**: Drizzle ORM with PostgreSQL dialect
- **Schema** (`shared/schema.ts`): Currently defines a `users` table with id (UUID), username, and password fields. Validation via drizzle-zod
- **Migrations**: Drizzle Kit configured in `drizzle.config.ts`, output to `./migrations`. Use `npm run db:push` to push schema changes
- **Note**: The database schema is minimal (just users). The actual timer/task/session data lives in AsyncStorage on the client side. The server storage layer uses in-memory storage, not yet wired to the Postgres database

### Build & Development

- **Dev workflow**: Two processes needed - `npm run expo:dev` for the Expo dev server and `npm run server:dev` for the Express backend
- **Production build**: `npm run expo:static:build` creates a static web build, `npm run server:build` bundles the server with esbuild, `npm run server:prod` runs the production server
- **TypeScript**: Strict mode enabled, path aliases `@/*` (root) and `@shared/*` (shared directory)

### Key Design Decisions

1. **Client-side first data storage**: Timer data uses AsyncStorage rather than the server database, making the app work offline and keeping latency minimal for timer operations
2. **Shared schema directory**: `shared/` folder is accessible to both frontend and backend for type sharing
3. **Context-based timer**: A single React Context manages all timer state rather than using a state management library - keeps it simple for a focused (pun intended) single-purpose app
4. **Programmatic alarm sound**: The alarm is generated as a WAV buffer in code (`lib/alarm.ts`) rather than using an audio file asset

## External Dependencies

- **PostgreSQL**: Connected via `DATABASE_URL` environment variable. Used with Drizzle ORM but not heavily utilized yet
- **Expo Services**: Standard Expo build and development toolchain
- **No external APIs or third-party services**: The app is self-contained with no auth providers, analytics, or external API integrations currently
- **Key npm packages**: expo-router, @tanstack/react-query, drizzle-orm, express, react-native-reanimated, expo-haptics, expo-av, @react-native-async-storage/async-storage