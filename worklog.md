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

---
Task ID: 2
Agent: Main Agent
Task: Implement Professional AI Self-Learning Engine

Work Log:
- Created `/src/lib/advanced-learning-engine.ts` - Full statistical learning engine with:
  - Exponential Moving Average (EMA) with alpha=0.3 (recent data 3x weight)
  - Bayesian Confidence using Beta(2,2) prior (8+ samples for significance)
  - Trend Detection (improving/declining/stable by comparing recent vs overall)
  - Streak Analysis (current & best win/loss streaks)
  - Context-Aware Stats (danger zone vs no-danger zone performance)
  - getLearningBoost() - main prediction interface (-20 to +25 confidence boost)
- Created `/api/sessions/learning-data/route.ts` - API to fetch ALL verified entries from ALL sessions
- Updated `/src/lib/roulette-engine.ts` - replaced old basic learning with advanced AI learning boost
- Updated `/src/store/roulette-store.ts`:
  - Added globalLearningModel, learningStats, isLearningLoaded, learningSource state
  - Auto-loads all session history on startup (loadLearningFromHistory)
  - Live learning: every verified result updates the model in real-time
  - All 3 generateMasterPrediction calls now pass globalLearningModel
  - Added getPatternSummaries() for UI
- Updated `/src/app/page.tsx`:
  - Added AI Brain badge in header (purple, shows data count)
  - Added full AI Learning Brain panel in right column with:
    - Model stats (total data, significant patterns)
    - Strong bet patterns list
    - Avoid patterns list
    - Pattern details table (pattern, data, EMA%, trend, recommendation)
- Lint passes clean, dev server compiles, API returns 200

Stage Summary:
- Professional AI learning system fully implemented
- System learns from ALL session history automatically on startup
- Live learning updates the model with every new spin result
- No manual loading needed - sessions ARE the training data
- UI shows what the AI has learned in a dedicated panel
- EMA + Bayesian + Trend + Context = much smarter predictions
