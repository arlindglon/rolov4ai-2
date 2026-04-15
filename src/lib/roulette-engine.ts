// ============================================
// ROULETTE MASTER PRO - PREDICTION ENGINE v3
// Pattern Logic + AI Learning + Statistical Ensemble
// ============================================

import { getLearningBoost, PatternLearningData } from './advanced-learning-engine';
import {
  buildPatternDozenTracker,
  generateEnsemblePrediction,
  DozenScore,
  EnsemblePrediction,
  PatternDozenStats,
} from './statistical-predictor';

export type Dozen = 1 | 2 | 3;

export function getDozen(num: number): Dozen | 0 {
  if (num === 0) return 0;
  if (num >= 1 && num <= 12) return 1;
  if (num >= 13 && num <= 24) return 2;
  if (num >= 25 && num <= 36) return 3;
  return 0;
}

export function getDozenLabel(d: Dozen): string {
  if (d === 1) return '1st (1-12)';
  if (d === 2) return '2nd (13-24)';
  return '3rd (25-36)';
}

export function getDozenShortLabel(d: Dozen): string {
  if (d === 1) return '1st';
  if (d === 2) return '2nd';
  return '3rd';
}

function isD1(n: number): boolean { return n > 0 && n < 13; }
function isD2(n: number): boolean { return n > 12 && n < 25; }
function isD3(n: number): boolean { return n > 24 && n < 37; }

// ============================================
// PATTERN RESULT
// ============================================

export interface PatternResult {
  result: string;
  patternCode: string;
  predictedDozens: Dozen[];
}

// ============================================
// ORIGINAL PHP PATTERN DETECTION
// ============================================

export function detectPattern(last6: number[]): PatternResult | null {
  if (last6.length < 6) return null;
  const [n1, n2, n3, n4, n5, n6] = last6;

  // BEEM (3 different dozens alternating) — HIGHEST PRIORITY
  if (isD1(n6) && isD2(n5) && isD3(n4)) return { result: "1st and 3rd (beem)", patternCode: "beem", predictedDozens: [1, 3] };
  if (isD2(n6) && isD3(n5) && isD1(n4)) return { result: "1st and 2nd (beem)", patternCode: "beem", predictedDozens: [1, 2] };
  if (isD3(n6) && isD1(n5) && isD2(n4)) return { result: "2nd and 3rd (beem)", patternCode: "beem", predictedDozens: [2, 3] };
  if (isD1(n6) && isD3(n5) && isD2(n4)) return { result: "1st and 2nd (beem)", patternCode: "beem", predictedDozens: [1, 2] };
  if (isD2(n6) && isD1(n5) && isD3(n4)) return { result: "2nd and 3rd (beem)", patternCode: "beem", predictedDozens: [2, 3] };
  if (isD3(n6) && isD2(n5) && isD1(n4)) return { result: "1st and 3rd (beem)", patternCode: "beem", predictedDozens: [1, 3] };

  // new (12)
  if (isD1(n6) && isD2(n5)) return { result: "1st and 2nd (new)", patternCode: "new", predictedDozens: [1, 2] };
  if (isD1(n6) && isD2(n5) && isD2(n4)) return { result: "1st and 2nd (new)", patternCode: "new", predictedDozens: [1, 2] };
  if (isD1(n6) && isD2(n5) && isD2(n4) && isD2(n3)) return { result: "1st and 2nd (new)", patternCode: "new", predictedDozens: [1, 2] };
  if (isD1(n6) && isD2(n5) && isD2(n4) && isD2(n3) && isD2(n2)) return { result: "1st and 2nd (new)", patternCode: "new", predictedDozens: [1, 2] };
  if (isD1(n6) && isD2(n5) && isD2(n4) && isD2(n3) && isD2(n2) && isD2(n1)) return { result: "1st and 2nd (new)", patternCode: "new", predictedDozens: [1, 2] };

  // i (23)
  if (isD2(n6) && isD3(n5)) return { result: "2nd and 3rd (i)", patternCode: "i", predictedDozens: [2, 3] };
  if (isD2(n6) && isD3(n5) && isD3(n4)) return { result: "2nd and 3rd (i)", patternCode: "i", predictedDozens: [2, 3] };
  if (isD2(n6) && isD3(n5) && isD3(n4) && isD3(n3)) return { result: "2nd and 3rd (i)", patternCode: "i", predictedDozens: [2, 3] };
  if (isD2(n6) && isD3(n5) && isD3(n4) && isD3(n3) && isD3(n2)) return { result: "2nd and 3rd (i)", patternCode: "i", predictedDozens: [2, 3] };
  if (isD2(n6) && isD3(n5) && isD3(n4) && isD3(n3) && isD3(n2) && isD3(n1)) return { result: "2nd and 3rd (i)", patternCode: "i", predictedDozens: [2, 3] };

  // j (13)
  if (isD1(n6) && isD3(n5)) return { result: "1st and 3rd (j)", patternCode: "j", predictedDozens: [1, 3] };
  if (isD1(n6) && isD3(n5) && isD3(n4)) return { result: "1st and 3rd (j)", patternCode: "j", predictedDozens: [1, 3] };
  if (isD1(n6) && isD3(n5) && isD3(n4) && isD3(n3)) return { result: "1st and 3rd (j)", patternCode: "j", predictedDozens: [1, 3] };
  if (isD1(n6) && isD3(n5) && isD3(n4) && isD3(n3) && isD3(n2)) return { result: "1st and 3rd (j)", patternCode: "j", predictedDozens: [1, 3] };
  if (isD1(n6) && isD3(n5) && isD3(n4) && isD3(n3) && isD3(n2) && isD3(n1)) return { result: "1st and 3rd (j)", patternCode: "j", predictedDozens: [1, 3] };

  // k (32)
  if (isD3(n6) && isD2(n5)) return { result: "2nd and 3rd (k)", patternCode: "k", predictedDozens: [2, 3] };
  if (isD3(n6) && isD2(n5) && isD2(n4)) return { result: "2nd and 3rd (k)", patternCode: "k", predictedDozens: [2, 3] };
  if (isD3(n6) && isD2(n5) && isD2(n4) && isD2(n3)) return { result: "2nd and 3rd (k)", patternCode: "k", predictedDozens: [2, 3] };
  if (isD3(n6) && isD2(n5) && isD2(n4) && isD2(n3) && isD2(n2)) return { result: "2nd and 3rd (k)", patternCode: "k", predictedDozens: [2, 3] };
  if (isD3(n6) && isD2(n5) && isD2(n4) && isD2(n3) && isD2(n2) && isD2(n1)) return { result: "2nd and 3rd (k)", patternCode: "k", predictedDozens: [2, 3] };

  // ll (31)
  if (isD3(n6) && isD1(n5)) return { result: "1st and 3rd (ll)", patternCode: "ll", predictedDozens: [1, 3] };
  if (isD3(n6) && isD1(n5) && isD1(n4)) return { result: "1st and 3rd (ll)", patternCode: "ll", predictedDozens: [1, 3] };
  if (isD3(n6) && isD1(n5) && isD1(n4) && isD1(n3)) return { result: "1st and 3rd (ll)", patternCode: "ll", predictedDozens: [1, 3] };
  if (isD3(n6) && isD1(n5) && isD1(n4) && isD1(n3) && isD1(n2)) return { result: "1st and 3rd (ll)", patternCode: "ll", predictedDozens: [1, 3] };
  if (isD3(n6) && isD1(n5) && isD1(n4) && isD1(n3) && isD1(n2) && isD1(n1)) return { result: "1st and 3rd (ll)", patternCode: "ll", predictedDozens: [1, 3] };

  // m (21)
  if (isD2(n6) && isD1(n5)) return { result: "1st and 2nd (m)", patternCode: "m", predictedDozens: [1, 2] };
  if (isD2(n6) && isD1(n5) && isD1(n4)) return { result: "1st and 2nd (m)", patternCode: "m", predictedDozens: [1, 2] };
  if (isD2(n6) && isD1(n5) && isD1(n4) && isD1(n3)) return { result: "1st and 2nd (m)", patternCode: "m", predictedDozens: [1, 2] };
  if (isD2(n6) && isD1(n5) && isD1(n4) && isD1(n3) && isD1(n2)) return { result: "1st and 2nd (m)", patternCode: "m", predictedDozens: [1, 2] };
  if (isD2(n6) && isD1(n5) && isD1(n4) && isD1(n3) && isD1(n2) && isD1(n1)) return { result: "1st and 2nd (m)", patternCode: "m", predictedDozens: [1, 2] };

  // n (112)
  if (isD1(n6) && isD1(n5) && isD2(n4)) return { result: "1st and 2nd (n)", patternCode: "n", predictedDozens: [1, 2] };
  if (isD1(n6) && isD1(n5) && isD1(n4) && isD2(n3)) return { result: "1st and 2nd (n)", patternCode: "n", predictedDozens: [1, 2] };
  if (isD1(n6) && isD1(n5) && isD1(n4) && isD1(n3) && isD2(n2)) return { result: "1st and 2nd (n)", patternCode: "n", predictedDozens: [1, 2] };
  if (isD1(n6) && isD1(n5) && isD1(n4) && isD1(n3) && isD1(n2) && isD2(n1)) return { result: "1st and 2nd (n)", patternCode: "n", predictedDozens: [1, 2] };

  // o (223)
  if (isD2(n6) && isD2(n5) && isD3(n4)) return { result: "2nd and 3rd (o)", patternCode: "o", predictedDozens: [2, 3] };
  if (isD2(n6) && isD2(n5) && isD2(n4) && isD3(n3)) return { result: "2nd and 3rd (o)", patternCode: "o", predictedDozens: [2, 3] };
  if (isD2(n6) && isD2(n5) && isD2(n4) && isD2(n3) && isD3(n2)) return { result: "2nd and 3rd (o)", patternCode: "o", predictedDozens: [2, 3] };
  if (isD2(n6) && isD2(n5) && isD2(n4) && isD2(n3) && isD2(n2) && isD3(n1)) return { result: "2nd and 3rd (o)", patternCode: "o", predictedDozens: [2, 3] };

  // p (113)
  if (isD1(n6) && isD1(n5) && isD3(n4)) return { result: "1st and 3rd (p)", patternCode: "p", predictedDozens: [1, 3] };
  if (isD1(n6) && isD1(n5) && isD1(n4) && isD3(n3)) return { result: "1st and 3rd (p)", patternCode: "p", predictedDozens: [1, 3] };
  if (isD1(n6) && isD1(n5) && isD1(n4) && isD1(n3) && isD3(n2)) return { result: "1st and 3rd (p)", patternCode: "p", predictedDozens: [1, 3] };
  if (isD1(n6) && isD1(n5) && isD1(n4) && isD1(n3) && isD1(n2) && isD3(n1)) return { result: "1st and 3rd (p)", patternCode: "p", predictedDozens: [1, 3] };

  // q (332)
  if (isD3(n6) && isD3(n5) && isD2(n4)) return { result: "2nd and 3rd (q)", patternCode: "q", predictedDozens: [2, 3] };
  if (isD3(n6) && isD3(n5) && isD3(n4) && isD2(n3)) return { result: "2nd and 3rd (q)", patternCode: "q", predictedDozens: [2, 3] };
  if (isD3(n6) && isD3(n5) && isD3(n4) && isD3(n3) && isD2(n2)) return { result: "2nd and 3rd (q)", patternCode: "q", predictedDozens: [2, 3] };
  if (isD3(n6) && isD3(n5) && isD3(n4) && isD3(n3) && isD3(n2) && isD2(n1)) return { result: "2nd and 3rd (q)", patternCode: "q", predictedDozens: [2, 3] };

  // r (331)
  if (isD3(n6) && isD3(n5) && isD1(n4)) return { result: "1st and 3rd (r)", patternCode: "r", predictedDozens: [1, 3] };
  if (isD3(n6) && isD3(n5) && isD3(n4) && isD1(n3)) return { result: "1st and 3rd (r)", patternCode: "r", predictedDozens: [1, 3] };
  if (isD3(n6) && isD3(n5) && isD3(n4) && isD3(n3) && isD1(n2)) return { result: "1st and 3rd (r)", patternCode: "r", predictedDozens: [1, 3] };
  if (isD3(n6) && isD3(n5) && isD3(n4) && isD3(n3) && isD3(n2) && isD1(n1)) return { result: "1st and 3rd (r)", patternCode: "r", predictedDozens: [1, 3] };

  // s (221)
  if (isD2(n6) && isD2(n5) && isD1(n4)) return { result: "1st and 2nd (s)", patternCode: "s", predictedDozens: [1, 2] };
  if (isD2(n6) && isD2(n5) && isD2(n4) && isD1(n3)) return { result: "1st and 2nd (s)", patternCode: "s", predictedDozens: [1, 2] };
  if (isD2(n6) && isD2(n5) && isD2(n4) && isD2(n3) && isD1(n2)) return { result: "1st and 2nd (s)", patternCode: "s", predictedDozens: [1, 2] };
  if (isD2(n6) && isD2(n5) && isD2(n4) && isD2(n3) && isD2(n2) && isD1(n1)) return { result: "1st and 2nd (s)", patternCode: "s", predictedDozens: [1, 2] };

  // DEFAULT
  return { result: "wait", patternCode: "wait", predictedDozens: [] };
}

// ============================================
// HISTORY ENTRY (with confirmedBy)
// ============================================

export interface HistoryEntry {
  uniqueId: number;
  result: string;
  patternCode: string;
  triggerNumber: number;
  predictedDozens: Dozen[];
  nextNumber: number | null;
  nextDozen: Dozen | 0 | null;
  isCorrect: boolean | null;
  totalNumber: number;
  explanation: string;
  confirmedBy: 'bot' | 'human' | null;
}

// ============================================
// DANGER DOZEN
// ============================================

export function calculateDangerDozen(history: number[]): { dozen: Dozen | null; count: number; isDanger: boolean } {
  if (history.length === 0) return { dozen: null, count: 0, isDanger: false };
  const recentDozen = getDozen(history[0]);
  if (recentDozen === 0) return { dozen: null, count: 0, isDanger: false };
  let count = 0;
  for (const num of history) {
    if (getDozen(num) === recentDozen) count++;
    else break;
  }
  return { dozen: recentDozen as Dozen, count, isDanger: count >= 3 };
}

// ============================================
// ANALYSIS DATA
// ============================================

export interface Prediction {
  action: 'BET' | 'STOP' | 'WATCH';
  confidence: number;
  recommendedDozens: Dozen[];
  reasoning: string[];
  riskLevel: 'LOW' | 'MEDIUM' | 'HIGH';
  suggestedBetSize: number;
  patternName: string;
  patternResult: PatternResult | null;
  // NEW: Ensemble data
  dozenScores: DozenScore[];
  ensemblePrediction: EnsemblePrediction | null;
}

export interface AnalysisData {
  dozenStats: { dozen: Dozen; count: number; percentage: number; gap: number }[];
  currentStreak: { dozen: Dozen | 0; length: number };
  hotDozens: Dozen[];
  coldDozens: Dozen[];
  totalSpins: number;
  dangerDozen: { dozen: Dozen | null; count: number; isDanger: boolean };
}

function calculateDozenStats(history: number[]): AnalysisData['dozenStats'] {
  const totalNonZero = history.filter(n => getDozen(n) !== 0).length;
  const stats: Record<Dozen, { count: number; lastSeen: number }> = {
    1: { count: 0, lastSeen: -1 },
    2: { count: 0, lastSeen: -1 },
    3: { count: 0, lastSeen: -1 },
  };
  history.forEach((num, idx) => {
    const d = getDozen(num);
    if (d !== 0) {
      stats[d as Dozen].count++;
      if (stats[d as Dozen].lastSeen === -1) stats[d as Dozen].lastSeen = idx;
    }
  });
  return ([1, 2, 3] as Dozen[]).map(d => ({
    dozen: d,
    count: stats[d].count,
    percentage: totalNonZero > 0 ? Math.round((stats[d].count / totalNonZero) * 100) : 33,
    gap: stats[d].lastSeen === -1 ? history.length : stats[d].lastSeen,
  }));
}

function getCurrentStreak(history: number[]): AnalysisData['currentStreak'] {
  if (history.length === 0) return { dozen: 0, length: 0 };
  const lastDozen = getDozen(history[0]);
  let length = 0;
  for (const num of history) {
    if (getDozen(num) === lastDozen) length++;
    else break;
  }
  return { dozen: lastDozen, length };
}

export function analyzeHistory(history: number[]): AnalysisData {
  const dozenStats = calculateDozenStats(history);
  const currentStreak = getCurrentStreak(history);
  const dangerDozen = calculateDangerDozen(history);
  const hot = dozenStats.filter(s => s.percentage > 36).map(s => s.dozen);
  const cold = dozenStats.filter(s => s.percentage < 28).map(s => s.dozen);
  return { dozenStats, currentStreak, hotDozens: hot, coldDozens: cold, totalSpins: history.length, dangerDozen };
}

// ============================================
// MASTER PREDICTION v3 — ENSEMBLE AI ENGINE
// Combines: Pattern + Learning + Markov + Frequency + Gap
// ============================================

export function generateMasterPrediction(
  history: number[],
  historyEntries: HistoryEntry[],
  globalLearningModel?: Map<string, PatternLearningData>,
  allTimeEntries?: HistoryEntry[]
): Prediction {
  if (history.length < 6) {
    return {
      action: 'STOP',
      confidence: 0,
      recommendedDozens: [],
      reasoning: ['৬টি নম্বর সিলেক্ট করুন — প্যাটার্ন ডিটেকশন শুরু হবে'],
      riskLevel: 'LOW',
      suggestedBetSize: 0,
      patternName: 'Data Needed',
      patternResult: null,
      dozenScores: [],
      ensemblePrediction: null,
    };
  }

  const analysis = analyzeHistory(history);
  const last6Reversed = [...history].slice(0, 6).reverse();
  const pattern = detectPattern(last6Reversed);

  if (!pattern || pattern.patternCode === 'wait') {
    const recentWrong = historyEntries.slice(-5).filter(e => e.isCorrect === false).length;
    if (recentWrong >= 3) {
      return {
        action: 'STOP', confidence: 10, recommendedDozens: [],
        reasoning: ['কোনো স্পষ্ট প্যাটার্ন নেই', '৩+ ভুল — বেট করবেন না!', 'প্যাটার্ন তৈরি হওয়া পর্যন্ত অপেক্ষা করুন'],
        riskLevel: 'HIGH', suggestedBetSize: 0, patternName: 'wait', patternResult: pattern,
        dozenScores: [], ensemblePrediction: null,
      };
    }
    return {
      action: 'STOP', confidence: 20, recommendedDozens: [],
      reasoning: ['কোনো স্পষ্ট প্যাটার্ন নেই', 'অপেক্ষা করুন — প্যাটার্ন তৈরি হলে সিগন্যাল আসবে'],
      riskLevel: 'LOW', suggestedBetSize: 0, patternName: 'wait', patternResult: pattern,
      dozenScores: [], ensemblePrediction: null,
    };
  }

  let reasoning: string[] = [];
  let riskLevel: 'LOW' | 'MEDIUM' | 'HIGH' = 'MEDIUM';
  let suggestedBetSize = 2;

  // ===== 1. PATTERN BASE CONFIDENCE =====
  let baseConfidence = 55;
  if (pattern.patternCode === 'beem') {
    baseConfidence = 82;
    reasoning.push('🔥 BEEM — ৩ আলাদা ডজন এলটারনেটিং (সবচেয়ে শক্তিশালী!)');
    riskLevel = 'LOW';
    suggestedBetSize = 4;
  } else if (['new', 'i', 'j', 'k', 'll', 'm'].includes(pattern.patternCode)) {
    baseConfidence = 72;
    reasoning.push(`⚡ ${pattern.result} — ২ আলাদা ডজন প্যাটার্ন`);
    riskLevel = 'LOW';
    suggestedBetSize = 3;
  } else if (['n', 'o', 'p', 'q', 'r', 's'].includes(pattern.patternCode)) {
    baseConfidence = 62;
    reasoning.push(`📊 ${pattern.result} — ডবল ডজন প্যাটার্ন`);
    riskLevel = 'MEDIUM';
    suggestedBetSize = 2;
  }

  // ===== 2. BUILD PATTERN DOZEN TRACKER (from all available data) =====
  const allEntriesForStats = allTimeEntries && allTimeEntries.length > 0
    ? allTimeEntries
    : historyEntries;
  const patternDozenStats = buildPatternDozenTracker(allEntriesForStats);

  // ===== 3. ENSEMBLE PREDICTION (Markov + Frequency + Gap + Hot/Cold) =====
  const ensemble = generateEnsemblePrediction({
    patternPredictedDozens: pattern.predictedDozens,
    patternCode: pattern.patternCode,
    history,
    patternDozenStats,
    dozenStats: analysis.dozenStats,
  });

  // ===== 4. COMBINE CONFIDENCES (weighted blend) =====
  // Pattern confidence: 40%, Ensemble confidence: 60%
  let confidence = Math.round(baseConfidence * 0.4 + ensemble.ensembleConfidence * 0.6);

  // ===== 5. USE ENSEMBLE DOZENS (AI-ranked) =====
  const finalDozens = ensemble.recommendedDozens;

  // Add ensemble reasoning
  reasoning.push(...ensemble.reasoning);

  // Show dozen score reasoning
  const topScore = ensemble.rankedDozens[0];
  if (topScore && topScore.totalScore > 60) {
    reasoning.push(`🧠 AI স্কোর: ${topScore.dozen}ডজন = ${Math.round(topScore.totalScore)}/100`);
  }

  // ===== 6. AI LEARNING BOOST =====
  const isDangerActive = analysis.dangerDozen.isDanger;
  if (globalLearningModel) {
    const learningBoost = getLearningBoost(globalLearningModel, pattern.patternCode, isDangerActive);
    if (learningBoost.confidenceBoost !== 0) {
      confidence = Math.max(25, Math.min(confidence + learningBoost.confidenceBoost, 95));
    }
    suggestedBetSize = Math.max(1, Math.min(suggestedBetSize + learningBoost.betSizeAdjust, 5));
    reasoning.push(...learningBoost.reasoning);
  }

  // ===== 7. STREAK BOOST =====
  if (analysis.currentStreak.length >= 4) {
    confidence = Math.min(confidence + 8, 95);
    reasoning.push(`📈 ${getDozenShortLabel(analysis.currentStreak.dozen as Dozen)} ${analysis.currentStreak.length}x স্ট্রিক — রিভার্সাল সম্ভব!`);
  }

  // ===== 8. DANGER DOZEN =====
  if (analysis.dangerDozen.isDanger) {
    reasoning.push(`⚠️ Danger: ${getDozenShortLabel(analysis.dangerDozen.dozen!)} ${analysis.dangerDozen.count}x একটানা`);
  }

  // ===== 9. HOT DOZEN MATCH =====
  if (analysis.hotDozens.length > 0) {
    const hotMatch = finalDozens.some(d => analysis.hotDozens.includes(d));
    if (hotMatch) {
      confidence = Math.min(confidence + 4, 95);
      reasoning.push('🔥 হট ডজন প্রেডিকশনের সাথে মিলছে');
    }
  }

  // ===== 10. RECENT ACCURACY =====
  const last7 = historyEntries.slice(-7);
  const recentCorrect = last7.filter(e => e.isCorrect === true).length;
  const recentWrong = last7.filter(e => e.isCorrect === false).length;

  if (recentCorrect >= 4) {
    confidence = Math.min(confidence + 8, 95);
    reasoning.push(`✅ সাম্প্রতিক ${recentCorrect}/${last7.length} সঠিক — ফর্ম ভালো!`);
    suggestedBetSize = Math.min(suggestedBetSize + 1, 5);
  } else if (recentWrong >= 4) {
    confidence = Math.max(confidence - 10, 30);
    reasoning.push(`❌ সাম্প্রতিক ${recentWrong}/${last7.length} ভুল — সতর্ক`);
    suggestedBetSize = Math.max(suggestedBetSize - 1, 1);
    riskLevel = 'HIGH';
  }

  // ===== 5+ LOSS = FORCE STOP =====
  if (recentWrong >= 5) {
    return {
      action: 'STOP', confidence: 10, recommendedDozens: [],
      reasoning: ['🚫 ৫+ পরপর ভুল!', 'ব্রেক নিন — বেট করবেন না!'],
      riskLevel: 'HIGH', suggestedBetSize: 0, patternName: pattern.result, patternResult: pattern,
      dozenScores: ensemble.rankedDozens, ensemblePrediction: ensemble,
    };
  }

  // ===== 11. DETERMINE ACTION =====
  let action: Prediction['action'];
  if (confidence >= 55) {
    action = 'BET';
  } else if (confidence >= 40) {
    action = 'WATCH';
    reasoning.unshift('💡 কনফিডেন্স মাঝারি — ছোট বেট বা অপেক্ষা');
  } else {
    action = 'STOP';
    reasoning.unshift('🛑 কনফিডেন্স কম — বেট করবেন না');
    suggestedBetSize = 0;
  }

  reasoning.unshift(`🎯 প্যাটার্ন: ${pattern.result}`);
  reasoning.push(`💰 বেট সাইজ: ${suggestedBetSize}x`);

  return {
    action,
    confidence: Math.min(confidence, 95),
    recommendedDozens: finalDozens,
    reasoning: reasoning.slice(0, 10),
    riskLevel,
    suggestedBetSize,
    patternName: pattern.result,
    patternResult: pattern,
    dozenScores: ensemble.rankedDozens,
    ensemblePrediction: ensemble,
  };
}

// ============================================
// WIN RATE CALCULATION
// ============================================

export function calculateWinRate(entries: HistoryEntry[]) {
  const verified = entries.filter(e => e.isCorrect !== null);
  if (verified.length === 0) {
    return { totalBets: 0, totalWins: 0, winRate: 0, last10WinRate: 0, recentStreak: '-' as const, streakLength: 0 };
  }
  const totalBets = verified.length;
  const totalWins = verified.filter(e => e.isCorrect === true).length;
  const winRate = Math.round((totalWins / totalBets) * 100);
  const last10 = verified.slice(-10);
  const last10WinRate = Math.round((last10.filter(e => e.isCorrect === true).length / last10.length) * 100);
  let recentStreak: 'W' | 'L' | '-' = '-';
  let streakLength = 0;
  if (verified.length > 0) {
    recentStreak = verified[verified.length - 1].isCorrect ? 'W' : 'L';
    for (let i = verified.length - 1; i >= 0; i--) {
      if ((verified[i].isCorrect ? 'W' : 'L') === recentStreak) streakLength++;
      else break;
    }
  }
  return { totalBets, totalWins, winRate, last10WinRate, recentStreak, streakLength };
}
