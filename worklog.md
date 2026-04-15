---
Task ID: 1
Agent: Main Agent
Task: AI Prediction Engine Overhaul - Fix learning system not improving predictions

Work Log:
- Read and analyzed all 4 core files: advanced-learning-engine.ts, roulette-engine.ts, roulette-store.ts, page.tsx
- Diagnosed root cause: Learning only adjusted confidence numbers (-15 to +30) but NEVER changed which dozens were predicted. Pattern system hardcoded dozens (e.g., "beem" → always [1,3]), and learning couldn't influence dozen selection.
- Created new `statistical-predictor.ts` with 6 major systems:
  1. Dozen Frequency Tracker - tracks which dozen appears after each pattern
  2. Markov Chain Predictor - 1st, 2nd, 3rd order dozen transition probabilities
  3. Gap Analysis - overdue dozen detection
  4. Dozen Scoring System - combines all data sources to score each dozen 0-100
  5. Ensemble Prediction - weighted combination of pattern + statistical predictions
  6. AI Override capability - when statistical data strongly disagrees with pattern
- Rewrote `roulette-engine.ts` generateMasterPrediction() to v3:
  - Now accepts allTimeEntries parameter for statistical prediction
  - Blends pattern confidence (40%) with ensemble confidence (60%)
  - Uses AI-scored dozens instead of hardcoded pattern dozens
  - Added dozenScores and ensemblePrediction to Prediction interface
- Updated `roulette-store.ts`:
  - Added allTimeEntries state to store verified entries across sessions
  - loadLearningFromHistory now populates allTimeEntries
  - addSpin passes allTimeEntries to generateMasterPrediction
  - Live learning also adds to allTimeEntries for immediate statistical use
- Updated `page.tsx` UI:
  - Added "AI ডজন স্কোর" card showing ensemble scores for each dozen
  - Score breakdown mini-tags (Pattern:40 + Frequency:25 + Markov:20 + Gap:10 + Hot/Cold:5)
  - AI Override warning when statistical data overrides pattern prediction
  - TOP/✓ badges for recommended dozens
  - Version updated to "AI Ensemble Prediction v4"
- Verified no lint errors
- Confirmed app loads successfully in browser

Stage Summary:
- Key problem solved: AI now uses real statistical data to influence WHICH dozens to bet on, not just confidence levels
- New files: src/lib/statistical-predictor.ts (comprehensive statistical engine)
- Modified files: src/lib/roulette-engine.ts, src/store/roulette-store.ts, src/app/page.tsx
- AI can now override pattern predictions when statistical evidence is strong enough
- Markov chains learn dozen transitions from all session history
- Dozen frequency tracker learns which dozen historically follows each pattern
