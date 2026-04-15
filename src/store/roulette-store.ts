import { create } from 'zustand';
import {
  Dozen,
  getDozen,
  HistoryEntry,
  generateMasterPrediction,
  analyzeHistory,
  calculateWinRate,
  Prediction,
  AnalysisData,
} from '@/lib/roulette-engine';
import {
  PatternLearningData,
  buildGlobalLearningModel,
  updateLearningModel,
  getModelStats,
  getAllPatternSummaries,
} from '@/lib/advanced-learning-engine';

export interface SessionData {
  id: string;
  session_name: string;
  history: number[];
  history_entries: HistoryEntry[];
  bankroll: number;
  starting_bankroll: number;
  unique_id_counter: number;
  win_rate_stats: ReturnType<typeof calculateWinRate>;
  total_spins: number;
  created_at: string;
}

interface RouletteState {
  history: number[];
  historyEntries: HistoryEntry[];
  uniqueIdCounter: number;
  currentPrediction: Prediction | null;
  analysis: AnalysisData | null;
  winRateStats: ReturnType<typeof calculateWinRate>;
  bankroll: number;
  startingBankroll: number;
  activePrediction: {
    predictedDozens: Dozen[];
    uniqueId: number;
  } | null;
  theme: 'dark' | 'light';

  // NEW FEATURES
  botMode: boolean;           // Auto bet mode (ON/OFF)
  botAutoConfirm: boolean;    // BOT auto-confirm when confidence 76%-95%
  sessions: SessionData[];
  currentSessionId: string | null;
  isLoadingSession: boolean;
  isSavingSession: boolean;

  // AI LEARNING BRAIN
  globalLearningModel: Map<string, PatternLearningData>;
  learningStats: ReturnType<typeof getModelStats> | null;
  isLearningLoaded: boolean;
  learningSource: 'none' | 'history_only' | 'history_plus_live';
  // NEW: All-time entries for statistical predictor
  allTimeEntries: HistoryEntry[];

  addSpin: (number: number) => void;
  addMultipleSpins: (numbers: number[]) => void;
  undoLastSpin: () => void;
  clearAll: () => void;
  confirmBet: (by: 'bot' | 'human') => void;
  toggleTheme: () => void;

  // NEW ACTIONS
  setBotMode: (enabled: boolean) => void;
  setBotAutoConfirm: (enabled: boolean) => void;
  saveSession: (name?: string) => Promise<boolean>;
  loadSessions: () => Promise<void>;
  loadSession: (id: string) => Promise<boolean>;
  deleteSession: (id: string) => Promise<boolean>;
  setCurrentSessionId: (id: string | null) => void;

  // LEARNING ACTIONS
  loadLearningFromHistory: () => Promise<void>;
  getPatternSummaries: () => PatternLearningData[];
}

// Local pattern detection for store use
function isD1(n: number): boolean { return n > 0 && n < 13; }
function isD2(n: number): boolean { return n > 12 && n < 25; }
function isD3(n: number): boolean { return n > 24 && n < 37; }

function detectPatternLocal(last6: number[]): { result: string; patternCode: string; predictedDozens: Dozen[] } | null {
  if (last6.length < 6) return null;
  const [n1, n2, n3, n4, n5, n6] = last6;

  if (isD1(n6) && isD2(n5) && isD3(n4)) return { result: "1st and 3rd (beem)", patternCode: "beem", predictedDozens: [1, 3] };
  if (isD2(n6) && isD3(n5) && isD1(n4)) return { result: "1st and 2nd (beem)", patternCode: "beem", predictedDozens: [1, 2] };
  if (isD3(n6) && isD1(n5) && isD2(n4)) return { result: "2nd and 3rd (beem)", patternCode: "beem", predictedDozens: [2, 3] };
  if (isD1(n6) && isD3(n5) && isD2(n4)) return { result: "1st and 2nd (beem)", patternCode: "beem", predictedDozens: [1, 2] };
  if (isD2(n6) && isD1(n5) && isD3(n4)) return { result: "2nd and 3rd (beem)", patternCode: "beem", predictedDozens: [2, 3] };
  if (isD3(n6) && isD2(n5) && isD1(n4)) return { result: "1st and 3rd (beem)", patternCode: "beem", predictedDozens: [1, 3] };

  if (isD1(n6) && isD2(n5)) return { result: "1st and 2nd (new)", patternCode: "new", predictedDozens: [1, 2] };
  if (isD1(n6) && isD2(n5) && isD2(n4)) return { result: "1st and 2nd (new)", patternCode: "new", predictedDozens: [1, 2] };
  if (isD1(n6) && isD2(n5) && isD2(n4) && isD2(n3)) return { result: "1st and 2nd (new)", patternCode: "new", predictedDozens: [1, 2] };
  if (isD1(n6) && isD2(n5) && isD2(n4) && isD2(n3) && isD2(n2)) return { result: "1st and 2nd (new)", patternCode: "new", predictedDozens: [1, 2] };
  if (isD1(n6) && isD2(n5) && isD2(n4) && isD2(n3) && isD2(n2) && isD2(n1)) return { result: "1st and 2nd (new)", patternCode: "new", predictedDozens: [1, 2] };

  if (isD2(n6) && isD3(n5)) return { result: "2nd and 3rd (i)", patternCode: "i", predictedDozens: [2, 3] };
  if (isD2(n6) && isD3(n5) && isD3(n4)) return { result: "2nd and 3rd (i)", patternCode: "i", predictedDozens: [2, 3] };
  if (isD2(n6) && isD3(n5) && isD3(n4) && isD3(n3)) return { result: "2nd and 3rd (i)", patternCode: "i", predictedDozens: [2, 3] };
  if (isD2(n6) && isD3(n5) && isD3(n4) && isD3(n3) && isD3(n2)) return { result: "2nd and 3rd (i)", patternCode: "i", predictedDozens: [2, 3] };
  if (isD2(n6) && isD3(n5) && isD3(n4) && isD3(n3) && isD3(n2) && isD3(n1)) return { result: "2nd and 3rd (i)", patternCode: "i", predictedDozens: [2, 3] };

  if (isD1(n6) && isD3(n5)) return { result: "1st and 3rd (j)", patternCode: "j", predictedDozens: [1, 3] };
  if (isD1(n6) && isD3(n5) && isD3(n4)) return { result: "1st and 3rd (j)", patternCode: "j", predictedDozens: [1, 3] };
  if (isD1(n6) && isD3(n5) && isD3(n4) && isD3(n3)) return { result: "1st and 3rd (j)", patternCode: "j", predictedDozens: [1, 3] };
  if (isD1(n6) && isD3(n5) && isD3(n4) && isD3(n3) && isD3(n2)) return { result: "1st and 3rd (j)", patternCode: "j", predictedDozens: [1, 3] };
  if (isD1(n6) && isD3(n5) && isD3(n4) && isD3(n3) && isD3(n2) && isD3(n1)) return { result: "1st and 3rd (j)", patternCode: "j", predictedDozens: [1, 3] };

  if (isD3(n6) && isD2(n5)) return { result: "2nd and 3rd (k)", patternCode: "k", predictedDozens: [2, 3] };
  if (isD3(n6) && isD2(n5) && isD2(n4)) return { result: "2nd and 3rd (k)", patternCode: "k", predictedDozens: [2, 3] };
  if (isD3(n6) && isD2(n5) && isD2(n4) && isD2(n3)) return { result: "2nd and 3rd (k)", patternCode: "k", predictedDozens: [2, 3] };
  if (isD3(n6) && isD2(n5) && isD2(n4) && isD2(n3) && isD2(n2)) return { result: "2nd and 3rd (k)", patternCode: "k", predictedDozens: [2, 3] };
  if (isD3(n6) && isD2(n5) && isD2(n4) && isD2(n3) && isD2(n2) && isD2(n1)) return { result: "2nd and 3rd (k)", patternCode: "k", predictedDozens: [2, 3] };

  if (isD3(n6) && isD1(n5)) return { result: "1st and 3rd (ll)", patternCode: "ll", predictedDozens: [1, 3] };
  if (isD3(n6) && isD1(n5) && isD1(n4)) return { result: "1st and 3rd (ll)", patternCode: "ll", predictedDozens: [1, 3] };
  if (isD3(n6) && isD1(n5) && isD1(n4) && isD1(n3)) return { result: "1st and 3rd (ll)", patternCode: "ll", predictedDozens: [1, 3] };
  if (isD3(n6) && isD1(n5) && isD1(n4) && isD1(n3) && isD1(n2)) return { result: "1st and 3rd (ll)", patternCode: "ll", predictedDozens: [1, 3] };
  if (isD3(n6) && isD1(n5) && isD1(n4) && isD1(n3) && isD1(n2) && isD1(n1)) return { result: "1st and 3rd (ll)", patternCode: "ll", predictedDozens: [1, 3] };

  if (isD2(n6) && isD1(n5)) return { result: "1st and 2nd (m)", patternCode: "m", predictedDozens: [1, 2] };
  if (isD2(n6) && isD1(n5) && isD1(n4)) return { result: "1st and 2nd (m)", patternCode: "m", predictedDozens: [1, 2] };
  if (isD2(n6) && isD1(n5) && isD1(n4) && isD1(n3)) return { result: "1st and 2nd (m)", patternCode: "m", predictedDozens: [1, 2] };
  if (isD2(n6) && isD1(n5) && isD1(n4) && isD1(n3) && isD1(n2)) return { result: "1st and 2nd (m)", patternCode: "m", predictedDozens: [1, 2] };
  if (isD2(n6) && isD1(n5) && isD1(n4) && isD1(n3) && isD1(n2) && isD1(n1)) return { result: "1st and 2nd (m)", patternCode: "m", predictedDozens: [1, 2] };

  if (isD1(n6) && isD1(n5) && isD2(n4)) return { result: "1st and 2nd (n)", patternCode: "n", predictedDozens: [1, 2] };
  if (isD1(n6) && isD1(n5) && isD1(n4) && isD2(n3)) return { result: "1st and 2nd (n)", patternCode: "n", predictedDozens: [1, 2] };
  if (isD1(n6) && isD1(n5) && isD1(n4) && isD1(n3) && isD2(n2)) return { result: "1st and 2nd (n)", patternCode: "n", predictedDozens: [1, 2] };
  if (isD1(n6) && isD1(n5) && isD1(n4) && isD1(n3) && isD1(n2) && isD2(n1)) return { result: "1st and 2nd (n)", patternCode: "n", predictedDozens: [1, 2] };

  if (isD2(n6) && isD2(n5) && isD3(n4)) return { result: "2nd and 3rd (o)", patternCode: "o", predictedDozens: [2, 3] };
  if (isD2(n6) && isD2(n5) && isD2(n4) && isD3(n3)) return { result: "2nd and 3rd (o)", patternCode: "o", predictedDozens: [2, 3] };
  if (isD2(n6) && isD2(n5) && isD2(n4) && isD2(n3) && isD3(n2)) return { result: "2nd and 3rd (o)", patternCode: "o", predictedDozens: [2, 3] };
  if (isD2(n6) && isD2(n5) && isD2(n4) && isD2(n3) && isD2(n2) && isD3(n1)) return { result: "2nd and 3rd (o)", patternCode: "o", predictedDozens: [2, 3] };

  if (isD1(n6) && isD1(n5) && isD3(n4)) return { result: "1st and 3rd (p)", patternCode: "p", predictedDozens: [1, 3] };
  if (isD1(n6) && isD1(n5) && isD1(n4) && isD3(n3)) return { result: "1st and 3rd (p)", patternCode: "p", predictedDozens: [1, 3] };
  if (isD1(n6) && isD1(n5) && isD1(n4) && isD1(n3) && isD3(n2)) return { result: "1st and 3rd (p)", patternCode: "p", predictedDozens: [1, 3] };
  if (isD1(n6) && isD1(n5) && isD1(n4) && isD1(n3) && isD1(n2) && isD3(n1)) return { result: "1st and 3rd (p)", patternCode: "p", predictedDozens: [1, 3] };

  if (isD3(n6) && isD3(n5) && isD2(n4)) return { result: "2nd and 3rd (q)", patternCode: "q", predictedDozens: [2, 3] };
  if (isD3(n6) && isD3(n5) && isD3(n4) && isD2(n3)) return { result: "2nd and 3rd (q)", patternCode: "q", predictedDozens: [2, 3] };
  if (isD3(n6) && isD3(n5) && isD3(n4) && isD3(n3) && isD2(n2)) return { result: "2nd and 3rd (q)", patternCode: "q", predictedDozens: [2, 3] };
  if (isD3(n6) && isD3(n5) && isD3(n4) && isD3(n3) && isD3(n2) && isD2(n1)) return { result: "2nd and 3rd (q)", patternCode: "q", predictedDozens: [2, 3] };

  if (isD3(n6) && isD3(n5) && isD1(n4)) return { result: "1st and 3rd (r)", patternCode: "r", predictedDozens: [1, 3] };
  if (isD3(n6) && isD3(n5) && isD3(n4) && isD1(n3)) return { result: "1st and 3rd (r)", patternCode: "r", predictedDozens: [1, 3] };
  if (isD3(n6) && isD3(n5) && isD3(n4) && isD3(n3) && isD1(n2)) return { result: "1st and 3rd (r)", patternCode: "r", predictedDozens: [1, 3] };
  if (isD3(n6) && isD3(n5) && isD3(n4) && isD3(n3) && isD3(n2) && isD1(n1)) return { result: "1st and 3rd (r)", patternCode: "r", predictedDozens: [1, 3] };

  if (isD2(n6) && isD2(n5) && isD1(n4)) return { result: "1st and 2nd (s)", patternCode: "s", predictedDozens: [1, 2] };
  if (isD2(n6) && isD2(n5) && isD2(n4) && isD1(n3)) return { result: "1st and 2nd (s)", patternCode: "s", predictedDozens: [1, 2] };
  if (isD2(n6) && isD2(n5) && isD2(n4) && isD2(n3) && isD1(n2)) return { result: "1st and 2nd (s)", patternCode: "s", predictedDozens: [1, 2] };
  if (isD2(n6) && isD2(n5) && isD2(n4) && isD2(n3) && isD2(n2) && isD1(n1)) return { result: "1st and 2nd (s)", patternCode: "s", predictedDozens: [1, 2] };

  return { result: "wait", patternCode: "wait", predictedDozens: [] };
}

export const useRouletteStore = create<RouletteState>((set, get) => ({
  history: [],
  historyEntries: [],
  uniqueIdCounter: 1,
  currentPrediction: null,
  analysis: null,
  winRateStats: { totalBets: 0, totalWins: 0, winRate: 0, last10WinRate: 0, recentStreak: '-' as const, streakLength: 0 },
  bankroll: 1000,
  startingBankroll: 1000,
  activePrediction: null,
  theme: 'light',

  // NEW FEATURES - defaults
  botMode: true,           // Auto bet mode ON by default
  botAutoConfirm: true,    // BOT auto-confirm ON by default
  sessions: [],
  currentSessionId: null,
  isLoadingSession: false,
  isSavingSession: false,

  // AI LEARNING BRAIN - defaults
  globalLearningModel: new Map(),
  learningStats: null,
  isLearningLoaded: false,
  learningSource: 'none' as const,
  allTimeEntries: [], // All-time verified entries for statistical predictor

  addSpin: (number: number) => {
    const state = get();
    const dozen = getDozen(number);
    const newHistory = [number, ...state.history];
    let newEntries = [...state.historyEntries];
    let newBankroll = state.bankroll;
    let newUniqueId = state.uniqueIdCounter;

    // ===== VERIFY ACTIVE PREDICTION =====
    if (state.activePrediction) {
      const lastEntryIdx = newEntries.findIndex(
        e => e.uniqueId === state.activePrediction!.uniqueId
      );

      if (lastEntryIdx !== -1) {
        const entry = newEntries[lastEntryIdx];
        const isCorrect = dozen !== 0 && state.activePrediction.predictedDozens.includes(dozen as Dozen);
        const totalChange = isCorrect ? 1 : -2;
        const prevTotal = lastEntryIdx > 0 ? newEntries[lastEntryIdx - 1].totalNumber : 0;
        const newTotal = prevTotal + totalChange;

        const nextLast6 = [...newHistory].slice(0, 6).reverse();
        const nextPattern = detectPatternLocal(nextLast6);
        const patternLabel = nextPattern && nextPattern.patternCode !== 'wait'
          ? nextPattern.result
          : entry.result;

        newEntries[lastEntryIdx] = {
          ...entry,
          nextNumber: number,
          nextDozen: dozen,
          isCorrect,
          totalNumber: newTotal,
          confirmedBy: entry.confirmedBy, // keep the confirmedBy tag
          explanation: isCorrect
            ? `✅ YES — ${number} (${dozen === 0 ? '0' : `${dozen}ডজন`}) মিলেছে ${patternLabel}`
            : `❌ NO — ${number} (${dozen === 0 ? '0' : `${dozen}ডজন`}) মেলেনি ${patternLabel}`,
        };

        // Recalculate all subsequent entries' totalNumber
        for (let i = lastEntryIdx + 1; i < newEntries.length; i++) {
          const prev = newEntries[i - 1];
          const curr = newEntries[i];
          if (curr.isCorrect !== null) {
            const change = curr.isCorrect ? 1 : -2;
            newEntries[i] = { ...curr, totalNumber: prev.totalNumber + change };
          } else {
            newEntries[i] = { ...curr, totalNumber: prev.totalNumber };
          }
        }

        if (isCorrect) newBankroll += 20;
        else newBankroll -= 10;
      }
    }

    // ===== DETECT NEW PATTERN & ADD ENTRY =====
    if (newHistory.length >= 6) {
      const last6Reversed = [...newHistory].slice(0, 6).reverse();
      const pattern = detectPatternLocal(last6Reversed);

      if (pattern && pattern.patternCode !== 'wait') {
        const prevTotal = newEntries.length > 0 ? newEntries[newEntries.length - 1].totalNumber : 0;

        newEntries.push({
          uniqueId: newUniqueId,
          result: pattern.result,
          patternCode: pattern.patternCode,
          triggerNumber: number,
          predictedDozens: pattern.predictedDozens,
          nextNumber: null,
          nextDozen: null,
          isCorrect: null,
          totalNumber: prevTotal,
          explanation: '',
          confirmedBy: null,
        });

        newUniqueId++;
      }
    }

    // Use all-time entries + current session for statistical prediction
    const allEntriesForPrediction = [...state.allTimeEntries, ...newEntries.filter(e => e.isCorrect !== null)];
    const prediction = generateMasterPrediction(
      newHistory,
      newEntries,
      state.globalLearningModel,
      allEntriesForPrediction.length > 0 ? allEntriesForPrediction : undefined
    );
    const analysis = analyzeHistory(newHistory);
    const winRateStats = calculateWinRate(newEntries);

    // ===== BOT AUTO-CONFIRM: synchronous =====
    let finalActivePrediction: { predictedDozens: Dozen[]; uniqueId: number } | null = null;
    if (get().botMode && get().botAutoConfirm && prediction && prediction.action === 'BET') {
      if (prediction.confidence >= 76 && prediction.confidence <= 95) {
        // Mark the last entry as bot-confirmed
        if (newEntries.length > 0 && newEntries[newEntries.length - 1].confirmedBy === null) {
          newEntries[newEntries.length - 1] = {
            ...newEntries[newEntries.length - 1],
            confirmedBy: 'bot' as const,
          };
        }
        finalActivePrediction = {
          predictedDozens: prediction.recommendedDozens,
          uniqueId: newUniqueId - 1,
        };
      }
    }

    // ===== LIVE LEARNING: check if a new result was verified =====
    let updatedLearningModel = state.globalLearningModel;
    let updatedLearningSource = state.learningSource;
    let updatedLearningStats = state.learningStats;
    let updatedAllTimeEntries = state.allTimeEntries;

    const oldVerifiedCount = state.historyEntries.filter(e => e.isCorrect !== null).length;
    const newVerifiedCount = newEntries.filter(e => e.isCorrect !== null).length;

    if (newVerifiedCount > oldVerifiedCount) {
      // A new result was just verified - update learning model live!
      const latestVerified = newEntries.filter(e => e.isCorrect !== null).at(-1)!;
      updatedLearningModel = updateLearningModel(
        state.globalLearningModel,
        latestVerified,
        analysis.dangerDozen.isDanger
      );
      updatedLearningSource = 'history_plus_live';
      updatedLearningStats = getModelStats(updatedLearningModel);

      // Also add to all-time entries for statistical predictor
      updatedAllTimeEntries = [...state.allTimeEntries, latestVerified];
    }

    set({
      history: newHistory,
      historyEntries: newEntries,
      uniqueIdCounter: newUniqueId,
      currentPrediction: prediction,
      analysis,
      winRateStats,
      bankroll: newBankroll,
      activePrediction: finalActivePrediction,
      globalLearningModel: updatedLearningModel,
      learningSource: updatedLearningSource,
      learningStats: updatedLearningStats,
      allTimeEntries: updatedAllTimeEntries,
    });
  },

  addMultipleSpins: (numbers: number[]) => {
    // Add spins with delay so bot auto-confirm works between each
    for (let i = 0; i < numbers.length; i++) {
      get().addSpin(numbers[i]);
    }
  },

  undoLastSpin: () => {
    const state = get();
    if (state.history.length === 0) return;
    const removedNumber = state.history[0];
    const newHistory = state.history.slice(1);
    let newEntries = [...state.historyEntries];
    let idAdjust = 0;

    if (newEntries.length > 0 && newEntries[newEntries.length - 1].triggerNumber === removedNumber && newEntries[newEntries.length - 1].isCorrect === null) {
      newEntries = newEntries.slice(0, -1);
      idAdjust = 1;
    }

    if (newEntries.length > 0) {
      const last = newEntries[newEntries.length - 1];
      if (last.nextNumber !== null) {
        const prevTotal = newEntries.length > 1 ? newEntries[newEntries.length - 2].totalNumber : 0;
        newEntries[newEntries.length - 1] = {
          ...last,
          nextNumber: null,
          nextDozen: null,
          isCorrect: null,
          totalNumber: prevTotal,
          explanation: '',
          confirmedBy: null,
        };
      }
    }

    for (let i = 0; i < newEntries.length; i++) {
      if (newEntries[i].isCorrect !== null) {
        const prevTotal = i > 0 ? newEntries[i - 1].totalNumber : 0;
        const change = newEntries[i].isCorrect ? 1 : -2;
        newEntries[i] = { ...newEntries[i], totalNumber: prevTotal + change };
      } else if (i > 0) {
        newEntries[i] = { ...newEntries[i], totalNumber: newEntries[i - 1].totalNumber };
      } else {
        newEntries[i] = { ...newEntries[i], totalNumber: 0 };
      }
    }

    const prediction = generateMasterPrediction(
      newHistory,
      newEntries,
      get().globalLearningModel,
      get().allTimeEntries.length > 0 ? get().allTimeEntries : undefined
    );
    const analysis = analyzeHistory(newHistory);
    const winRateStats = calculateWinRate(newEntries);

    set({
      history: newHistory,
      historyEntries: newEntries,
      uniqueIdCounter: Math.max(1, state.uniqueIdCounter - idAdjust),
      currentPrediction: prediction,
      analysis,
      winRateStats,
      activePrediction: null,
    });
  },

  clearAll: () => {
    set({
      history: [],
      historyEntries: [],
      uniqueIdCounter: 1,
      currentPrediction: null,
      analysis: null,
      winRateStats: { totalBets: 0, totalWins: 0, winRate: 0, last10WinRate: 0, recentStreak: '-' as const, streakLength: 0 },
      bankroll: get().startingBankroll,
      activePrediction: null,
      currentSessionId: null,
    });
  },

  confirmBet: (by: 'bot' | 'human') => {
    const state = get();
    if (state.currentPrediction && state.currentPrediction.action === 'BET') {
      set({
        activePrediction: {
          predictedDozens: state.currentPrediction.recommendedDozens,
          uniqueId: state.uniqueIdCounter - 1,
        },
      });
      // Mark the last entry with confirmedBy
      const entries = [...state.historyEntries];
      const lastEntry = entries[entries.length - 1];
      if (lastEntry && lastEntry.confirmedBy === null) {
        entries[entries.length - 1] = { ...lastEntry, confirmedBy: by };
        set({ historyEntries: entries });
      }
    }
  },

  toggleTheme: () => {
    const state = get();
    set({ theme: state.theme === 'dark' ? 'light' : 'dark' });
  },

  // ===== NEW ACTIONS =====
  setBotMode: (enabled: boolean) => {
    set({ botMode: enabled });
  },

  setBotAutoConfirm: (enabled: boolean) => {
    set({ botAutoConfirm: enabled });
  },

  saveSession: async (name?: string) => {
    const state = get();
    if (state.isSavingSession) return false;

    set({ isSavingSession: true });

    try {
      const sessionName = name || `সেশন ${new Date().toLocaleDateString('bn-BD')} ${new Date().toLocaleTimeString('bn-BD', { hour: '2-digit', minute: '2-digit' })}`;

      const body: Record<string, unknown> = {
        session_name: sessionName,
        history: state.history,
        history_entries: state.historyEntries,
        bankroll: state.bankroll,
        starting_bankroll: state.startingBankroll,
        unique_id_counter: state.uniqueIdCounter,
        win_rate_stats: state.winRateStats,
        total_spins: state.history.length,
      };

      // If updating existing session, pass the ID
      if (state.currentSessionId) {
        body.id = state.currentSessionId;
      }

      const res = await fetch('/api/sessions', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      });

      const data = await res.json();
      if (data.data) {
        set({ currentSessionId: data.data.id });
        await get().loadSessions(); // Refresh sessions list
        return true;
      }
      return false;
    } catch (error) {
      console.error('Save session error:', error);
      return false;
    } finally {
      set({ isSavingSession: false });
    }
  },

  loadSessions: async () => {
    try {
      const res = await fetch('/api/sessions');
      const data = await res.json();
      set({ sessions: data.data || [] });
    } catch (error) {
      console.error('Load sessions error:', error);
    }
  },

  loadSession: async (id: string) => {
    set({ isLoadingSession: true });
    try {
      const res = await fetch(`/api/sessions/${id}`);
      if (!res.ok) {
        console.error('Load session HTTP error:', res.status);
        return false;
      }
      const data = await res.json();
      const s = data.data;
      if (!s) {
        console.error('Load session: no data returned');
        return false;
      }

      // Parse history (handle both array and JSON string)
      let history: number[] = [];
      if (Array.isArray(s.history)) {
        history = s.history.map(Number);
      } else if (typeof s.history === 'string') {
        try { history = JSON.parse(s.history).map(Number); } catch { history = []; }
      }

      // Parse history_entries (handle both array and JSON string)
      let historyEntries: HistoryEntry[] = [];
      const rawEntries = s.history_entries || s.historyEntries || [];
      if (Array.isArray(rawEntries)) {
        historyEntries = rawEntries.map((e: Record<string, unknown>) => ({
          uniqueId: Number(e.uniqueId) || 0,
          result: String(e.result || ''),
          patternCode: String(e.patternCode || ''),
          triggerNumber: Number(e.triggerNumber) || 0,
          predictedDozens: Array.isArray(e.predictedDozens) ? (e.predictedDozens as number[]).filter((d: number) => d === 1 || d === 2 || d === 3) : [],
          nextNumber: e.nextNumber !== null && e.nextNumber !== undefined ? Number(e.nextNumber) : null,
          nextDozen: e.nextDozen !== null && e.nextDozen !== undefined ? Number(e.nextDozen) as Dozen | 0 : null,
          isCorrect: e.isCorrect !== null && e.isCorrect !== undefined ? Boolean(e.isCorrect) : null,
          totalNumber: Number(e.totalNumber) || 0,
          explanation: String(e.explanation || ''),
          confirmedBy: (e.confirmedBy === 'bot' || e.confirmedBy === 'human') ? e.confirmedBy as 'bot' | 'human' : null,
        }));
      } else if (typeof rawEntries === 'string') {
        try {
          const parsed = JSON.parse(rawEntries);
          if (Array.isArray(parsed)) {
            historyEntries = parsed.map((e: Record<string, unknown>) => ({
              uniqueId: Number(e.uniqueId) || 0,
              result: String(e.result || ''),
              patternCode: String(e.patternCode || ''),
              triggerNumber: Number(e.triggerNumber) || 0,
              predictedDozens: Array.isArray(e.predictedDozens) ? (e.predictedDozens as number[]).filter((d: number) => d === 1 || d === 2 || d === 3) : [],
              nextNumber: e.nextNumber !== null && e.nextNumber !== undefined ? Number(e.nextNumber) : null,
              nextDozen: e.nextDozen !== null && e.nextDozen !== undefined ? Number(e.nextDozen) as Dozen | 0 : null,
              isCorrect: e.isCorrect !== null && e.isCorrect !== undefined ? Boolean(e.isCorrect) : null,
              totalNumber: Number(e.totalNumber) || 0,
              explanation: String(e.explanation || ''),
              confirmedBy: (e.confirmedBy === 'bot' || e.confirmedBy === 'human') ? e.confirmedBy as 'bot' | 'human' : null,
            }));
          }
        } catch { historyEntries = []; }
      }

      // Use all-time entries + current session for statistical prediction
      const allEntriesForPrediction = [...get().allTimeEntries, ...historyEntries.filter(e => e.isCorrect !== null)];
      const prediction = generateMasterPrediction(
        history,
        historyEntries,
        get().globalLearningModel,
        allEntriesForPrediction.length > 0 ? allEntriesForPrediction : undefined
      );
      const analysis = analyzeHistory(history);
      const winRateStats = calculateWinRate(historyEntries);

      set({
        history,
        historyEntries,
        uniqueIdCounter: Number(s.unique_id_counter) || Number(s.uniqueIdCounter) || 1,
        currentPrediction: prediction,
        analysis,
        winRateStats,
        bankroll: Number(s.bankroll) || 1000,
        startingBankroll: Number(s.starting_bankroll) || Number(s.startingBankroll) || 1000,
        activePrediction: null,
        currentSessionId: id,
      });
      return true;
    } catch (error) {
      console.error('Load session error:', error);
      return false;
    } finally {
      set({ isLoadingSession: false });
    }
  },

  deleteSession: async (id: string) => {
    try {
      const res = await fetch(`/api/sessions?id=${id}`, {
        method: 'DELETE',
      });
      const data = await res.json();
      if (data.success) {
        // Refresh sessions list
        await get().loadSessions();
        // If current session was deleted, clear currentSessionId
        const state = get();
        if (state.currentSessionId === id) {
          set({ currentSessionId: null });
        }
        return true;
      }
      return false;
    } catch (error) {
      console.error('Delete session error:', error);
      return false;
    }
  },

  setCurrentSessionId: (id: string | null) => {
    set({ currentSessionId: id });
  },

  // ===== LEARNING ACTIONS =====
  loadLearningFromHistory: async () => {
    try {
      const res = await fetch('/api/sessions/learning-data');
      if (!res.ok) return;
      const data = await res.json();
      const entries: HistoryEntry[] = (data.entries || []).map((e: Record<string, unknown>) => ({
        uniqueId: Number(e.uniqueId) || 0,
        result: String(e.result || ''),
        patternCode: String(e.patternCode || ''),
        triggerNumber: Number(e.triggerNumber) || 0,
        predictedDozens: Array.isArray(e.predictedDozens)
          ? (e.predictedDozens as number[]).filter((d: number) => d === 1 || d === 2 || d === 3) as Dozen[]
          : [],
        nextNumber: e.nextNumber != null ? Number(e.nextNumber) : null,
        nextDozen: e.nextDozen != null ? Number(e.nextDozen) as Dozen | 0 : null,
        isCorrect: e.isCorrect !== null && e.isCorrect !== undefined ? Boolean(e.isCorrect) : null,
        totalNumber: Number(e.totalNumber) || 0,
        explanation: String(e.explanation || ''),
        confirmedBy: (e.confirmedBy === 'bot' || e.confirmedBy === 'human') ? e.confirmedBy as 'bot' | 'human' : null,
      }));

      if (entries.length === 0) {
        set({ isLearningLoaded: true, learningSource: 'none', allTimeEntries: [] });
        return;
      }

      const model = buildGlobalLearningModel(entries);
      const stats = getModelStats(model);

      set({
        globalLearningModel: model,
        learningStats: stats,
        isLearningLoaded: true,
        learningSource: 'history_only',
        allTimeEntries: entries, // Store for statistical predictor
      });

      console.log(`\u{1F9E0} AI Learning loaded: ${stats.totalDataPoints} data points from ${data.meta?.totalSessions || 0} sessions, ${stats.totalPatterns} patterns (${stats.significantPatterns} significant)`);
    } catch (error) {
      console.error('Load learning from history error:', error);
      set({ isLearningLoaded: true, learningSource: 'none' });
    }
  },

  getPatternSummaries: () => {
    return getAllPatternSummaries(get().globalLearningModel);
  },
}));
