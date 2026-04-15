---
Task ID: 1
Agent: Main Agent
Task: Clone rolov4 (Roulette Master Pro) repository and set up in preview panel

Work Log:
- Cloned https://github.com/arlindglon/rolov4 to /tmp/rolov4
- Analyzed the project structure: Next.js 16 + Tailwind CSS 4 + shadcn/ui + Zustand + Framer Motion
- Identified core files: roulette-engine.ts (pattern detection), roulette-store.ts (state management), page.tsx (full UI)
- Copied roulette-engine.ts to src/lib/roulette-engine.ts
- Copied roulette-store.ts to src/store/roulette-store.ts  
- Copied use-toast.ts hook to src/hooks/use-toast.ts
- Updated Prisma schema: replaced User/Post models with Session model (id, session_name, history, history_entries, bankroll, etc.)
- Ran `bun run db:push` to sync schema with SQLite database
- Created /api/sessions/route.ts (POST, GET, DELETE) using Prisma instead of Supabase
- Created /api/sessions/[id]/route.ts (GET single session) using Prisma instead of Supabase
- Copied page.tsx (862 lines) with full Roulette Master Pro UI
- Copied layout.tsx and globals.css from the original repo
- Verified lint passes (`bun run lint`)
- Verified dev server compiles and runs correctly
- Confirmed API routes work (GET /api/sessions returns 200)

Stage Summary:
- Full clone of rolov4 (Roulette Master Pro) is complete
- Replaced Supabase with Prisma/SQLite for session persistence
- All features: pattern detection, dozen stats, bot mode, auto-confirm, session save/load, dark/light theme
- App running at preview panel with no errors
