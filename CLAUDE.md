# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Commands

```bash
# First-time setup (installs deps, generates Prisma client, runs migrations)
npm run setup

# Development server (uses Turbopack + node-compat shim)
npm run dev

# Run all tests
npm test

# Run a single test file
npx vitest run src/components/chat/__tests__/ChatInterface.test.tsx

# Lint
npm run lint

# Build for production
npm run build

# Reset the database
npm run db:reset
```

## Environment

Create a `.env` file at the project root. The app runs without an API key (using a mock provider), but for real AI generation:

```
ANTHROPIC_API_KEY=your-key-here
```

The `node-compat.cjs` shim is required for Node.js compatibility and is injected via `NODE_OPTIONS` in all `next` commands — don't remove it.

## Architecture

### Overview

UIGen is a Next.js 15 App Router app where users describe React components in a chat, Claude generates the code via tool calls, and the result is previewed live in an iframe — all without writing files to disk.

### Data flow

1. **User sends a message** → `ChatContext` (`src/lib/contexts/chat-context.tsx`) calls `/api/chat` with the current messages and serialized virtual file system.
2. **API route** (`src/app/api/chat/route.ts`) reconstructs a `VirtualFileSystem`, calls `streamText` (Vercel AI SDK) with two tools: `str_replace_editor` and `file_manager`, and streams back the response.
3. **AI tool calls arrive** → `ChatContext.onToolCall` dispatches to `FileSystemContext.handleToolCall`, which applies `create`/`str_replace`/`insert`/`rename`/`delete` operations to the in-memory `VirtualFileSystem`.
4. **File changes** → trigger a `refreshTrigger` counter bump in `FileSystemContext`, which causes `PreviewFrame` to re-render.
5. **PreviewFrame** (`src/components/preview/PreviewFrame.tsx`) calls `createImportMap` + `createPreviewHTML` from `src/lib/transform/jsx-transformer.ts`, which uses Babel standalone to transpile JSX/TSX to JS, creates Blob URLs for each file, builds an ES module import map, and injects it into an `<iframe srcdoc>`.
6. **Project persistence**: On stream completion, if the user is authenticated and a `projectId` exists, the API route saves messages and the serialized VFS to the `Project` record in SQLite via Prisma.

### Key abstractions

- **`VirtualFileSystem`** (`src/lib/file-system.ts`): In-memory tree of `FileNode` objects. Supports CRUD, rename, insert/replace at line, serialization/deserialization. The serialized form (`Record<string, FileNode>`) is what's stored in `Project.data` (JSON string) and sent in each chat API request.
- **`FileSystemContext`** (`src/lib/contexts/file-system-context.tsx`): React context wrapping `VirtualFileSystem`. Exposes mutation helpers that trigger re-renders and handles incoming AI tool calls.
- **`ChatContext`** (`src/lib/contexts/chat-context.tsx`): Wraps Vercel AI SDK's `useChat`, wires tool calls to `FileSystemContext.handleToolCall`, and tracks anonymous work in `localStorage` via `anon-work-tracker`.
- **JSX transformer** (`src/lib/transform/jsx-transformer.ts`): Transpiles virtual files in-browser using `@babel/standalone`, resolves imports (local files → Blob URLs, third-party packages → `esm.sh`), creates placeholder modules for missing imports, and outputs an HTML string for the iframe.
- **AI tools** (`src/lib/tools/`): `str_replace_editor` supports `view`/`create`/`str_replace`/`insert` commands; `file_manager` supports `rename`/`delete`. Both operate on the `VirtualFileSystem` instance constructed server-side.
- **Provider** (`src/lib/provider.ts`): Returns a real `anthropic("claude-haiku-4-5")` model when `ANTHROPIC_API_KEY` is set, otherwise returns `MockLanguageModel` which streams static responses without hitting the API.

### Auth

JWT-based sessions via `jose`, stored in an httpOnly cookie (`auth-token`). The `getSession()` / `verifySession()` functions are in `src/lib/auth.ts`. Middleware (`src/middleware.ts`) protects `/api/projects` and `/api/filesystem` routes. The chat API route (`/api/chat`) is intentionally public — project saving is gated on session check inside `onFinish`.

### Pages

- `/` (`src/app/page.tsx`): Home page; anonymous users can generate components (tracked in localStorage), authenticated users see their projects.
- `/[projectId]` (`src/app/[projectId]/page.tsx`): Authenticated-only project page; loads project data and passes to `MainContent`.
- `MainContent` (`src/app/main-content.tsx`): The main three-panel layout (chat | preview/code) wrapped in `FileSystemProvider` + `ChatProvider`.

### Database

The database schema is defined in `prisma/schema.prisma`. Reference it anytime you need to understand the structure of data stored in the database.

Prisma with SQLite (`prisma/dev.db`). Two models: `User` (email + bcrypt password) and `Project` (messages stored as JSON string, VFS data stored as JSON string). The Prisma client is generated to `src/generated/prisma`.

### Tests

Vitest + jsdom + React Testing Library. Test files live alongside their sources in `__tests__/` subdirectories. Run a single test with `npx vitest run <path>`.
