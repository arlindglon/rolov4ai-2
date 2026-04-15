// ============================================
// ROULETTE MASTER PRO - ADVANCED LEARNING ENGINE
// Self-improving AI prediction system
// ============================================

import { HistoryEntry } from './roulette-engine';

// ============================================
// CONSTANTS
// ============================================

const EMA_ALPHA = 0.35; // Recent data gets ~3.5x more weight (faster adaptation)
const BAYESIAN_PRIOR_WINS = 1; // Beta(1,1) prior — less conservative, learns faster
const BAYESIAN_PRIOR_LOSSES = 1;
const SIGNIFICANCE_THRESHOLD = 5; // Minimum 5 samples for significance (was 8 — too strict)
const TREND_COMPARISON_WINDOW = 4; // Last 4 appearances for trend (was 5)
const TREND_THRESHOLD = 8; // ±8% difference to detect trend (was 10 — more sensitive)
const MAX_REASONING_LENGTH = 4; // Max learning reasoning messages

// ============================================
// CORE LEARNING DATA STRUCTURE
// ============================================

export interface PatternLearningData {
  patternCode: string;

  // Lifetime stats (all sessions combined)
  totalAppearances: number;
  totalWins: number;
  totalLosses: number;

  // EMA-based weighted win rate (recent data gets 3x more weight)
  emaWinRate: number;

  // Bayesian confidence (considers sample size)
  bayesianConfidence: number;
  isStatisticallySignificant: boolean;

  // Trend detection
  trend: 'improving' | 'declining' | 'stable';
  recentWinRate: number;
  trendStrength: number; // -100 to +100

  // Streak analysis
  currentWinStreak: number;
  currentLossStreak: number;
  bestWinStreak: number;
  worstLossStreak: number;

  // Context-aware stats
  dangerZoneWinRate: number;
  dangerZoneAppearances: number;
  noDangerZoneWinRate: number;
  noDangerZoneAppearances: number;

  // Final calculated values
  adjustedConfidence: number; // -20 to +25 boost for predictions
  reliability: 'high' | 'medium' | 'low' | 'unknown';
  recommendation: 'strong_bet' | 'cautious_bet' | 'avoid' | 'no_data';

  // Internal tracking (not part of public API)
  _recentResults?: boolean[];
  _dangerResults?: boolean[];
  _noDangerResults?: boolean[];
}

// ============================================
// HELPER: Create empty PatternLearningData
// ============================================

function createEmptyPatternData(patternCode: string): PatternLearningData {
  return {
    patternCode,
    totalAppearances: 0,
    totalWins: 0,
    totalLosses: 0,
    emaWinRate: 50, // Start at neutral
    bayesianConfidence: 50, // Prior mean from Beta(2,2)
    isStatisticallySignificant: false,
    trend: 'stable',
    recentWinRate: 0,
    trendStrength: 0,
    currentWinStreak: 0,
    currentLossStreak: 0,
    bestWinStreak: 0,
    worstLossStreak: 0,
    dangerZoneWinRate: 0,
    dangerZoneAppearances: 0,
    noDangerZoneWinRate: 0,
    noDangerZoneAppearances: 0,
    adjustedConfidence: 0,
    reliability: 'unknown',
    recommendation: 'no_data',
    _recentResults: [],
    _dangerResults: [],
    _noDangerResults: [],
  };
}

// ============================================
// 1. EXPONENTIAL MOVING AVERAGE
// ============================================

/**
 * Calculate EMA win rate.
 * Formula: ema = alpha * newValue + (1 - alpha) * prevEma
 * With alpha=0.3, the most recent value gets ~3x the weight of older values.
 */
export function calculateEMA(
  currentWinRate: number,
  newResult: boolean,
  prevEma: number,
  alpha: number = EMA_ALPHA
): number {
  const newValue = newResult ? 100 : 0;
  return Math.round((alpha * newValue + (1 - alpha) * prevEma) * 100) / 100;
}

// ============================================
// 2. BAYESIAN CONFIDENCE
// ============================================

/**
 * Calculate Bayesian confidence using Beta distribution intuition.
 * Prior: Beta(2, 2) — adds 2 virtual wins and 2 virtual losses.
 * This prevents extreme confidence with small sample sizes.
 *
 * Formula: confidence = (wins + 2) / (total + 4) * 100
 * Minimum 8 samples needed for statistical significance.
 */
export function calculateBayesianConfidence(wins: number, total: number): number {
  if (total === 0) return 50; // Prior mean
  return Math.round(((wins + BAYESIAN_PRIOR_WINS) / (total + BAYESIAN_PRIOR_WINS + BAYESIAN_PRIOR_LOSSES)) * 10000) / 100;
}

// ============================================
// 3. TREND DETECTION
// ============================================

/**
 * Detect if a pattern's performance is improving, declining, or stable.
 * Compares last 5 appearances vs overall win rate.
 * - 'improving' if recent > overall + 10%
 * - 'declining' if recent < overall - 10%
 * - 'stable' otherwise
 */
export function detectTrend(
  entries: HistoryEntry[],
  patternCode: string
): { trend: 'improving' | 'declining' | 'stable'; strength: number; recentWinRate: number } {
  const verified = entries.filter(e => e.patternCode === patternCode && e.isCorrect !== null);

  if (verified.length === 0) {
    return { trend: 'stable', strength: 0, recentWinRate: 0 };
  }

  // Overall win rate
  const totalWins = verified.filter(e => e.isCorrect === true).length;
  const overallWinRate = (totalWins / verified.length) * 100;

  // Recent win rate (last TREND_COMPARISON_WINDOW appearances)
  const recent = verified.slice(-TREND_COMPARISON_WINDOW);
  const recentWins = recent.filter(e => e.isCorrect === true).length;
  const recentWinRate = (recentWins / recent.length) * 100;

  // Calculate difference and strength
  const diff = recentWinRate - overallWinRate;
  const strength = Math.round(diff * 3); // Scale to -100 to +100 range

  let trend: 'improving' | 'declining' | 'stable';
  if (diff > TREND_THRESHOLD) {
    trend = 'improving';
  } else if (diff < -TREND_THRESHOLD) {
    trend = 'declining';
  } else {
    trend = 'stable';
  }

  return {
    trend,
    strength: Math.max(-100, Math.min(100, strength)),
    recentWinRate: Math.round(recentWinRate * 100) / 100,
  };
}

// ============================================
// 4. CONTEXT-AWARE STATS
// ============================================

/**
 * Calculate win rate for a pattern in a specific context (danger zone vs no danger).
 * This function works with pre-filtered entries for the given context.
 * The wasDangerActive parameter indicates which context bucket to compute for.
 *
 * Returns the win rate for the specified context.
 */
export function calculateContextStats(
  entries: HistoryEntry[],
  patternCode: string,
  wasDangerActive: boolean
): { winRate: number; appearances: number } {
  const filtered = entries.filter(
    e => e.patternCode === patternCode && e.isCorrect !== null
  );

  if (filtered.length === 0) {
    return { winRate: 0, appearances: 0 };
  }

  // Since entries don't store danger zone context directly,
  // this returns overall stats. Context-specific stats are populated
  // through updateLearningModel when danger state is known at prediction time.
  const wins = filtered.filter(e => e.isCorrect === true).length;

  return {
    winRate: Math.round((wins / filtered.length) * 10000) / 100,
    appearances: filtered.length,
  };
}

// ============================================
// 5. COMPUTE ADJUSTED CONFIDENCE & RECOMMENDATION
// ============================================

/**
 * Calculate the final adjusted confidence boost, reliability, and recommendation
 * from all the pattern learning data.
 */
function computeFinalMetrics(data: PatternLearningData): void {
  const { emaWinRate, bayesianConfidence, totalAppearances, isStatisticallySignificant, trend } = data;

  // === Reliability (lowered thresholds — learn faster) ===
  if (isStatisticallySignificant && bayesianConfidence > 60) {
    data.reliability = 'high';
  } else if (totalAppearances >= 3 && bayesianConfidence > 50) {
    data.reliability = 'medium';
  } else if (totalAppearances >= 2 && bayesianConfidence > 40) {
    data.reliability = 'low';
  } else {
    data.reliability = 'unknown';
  }

  // === Recommendation (less aggressive avoid, more proactive) ===
  if (data.reliability === 'high' && emaWinRate > 60) {
    data.recommendation = 'strong_bet';
  } else if (data.reliability !== 'unknown' && emaWinRate >= 50) {
    data.recommendation = 'cautious_bet';
  } else if (emaWinRate < 30 && totalAppearances >= SIGNIFICANCE_THRESHOLD) {
    data.recommendation = 'avoid'; // Only avoid when VERY bad (< 30%, was < 35%)
  } else {
    data.recommendation = 'cautious_bet'; // Default to cautious instead of no_data
  }

  // === Adjusted Confidence Boost (-15 to +30) ===
  // RANGE INCREASED: More positive potential, less negative damage
  let boost = 0;

  // EMA-based base adjustment (deviation from 50% baseline)
  // Now works with even small sample sizes
  if (totalAppearances >= 2) {
    const emaBoost = (emaWinRate - 50) * 0.4; // Scale: ±20 (was 0.3)
    boost += emaBoost;
    // Extra bonus for significant data
    if (isStatisticallySignificant) boost += 2;
  }

  // Trend-based adjustment (more responsive)
  if (trend === 'improving' && data.trendStrength > 10) {
    boost += Math.min(data.trendStrength * 0.15, 8); // Up to +8 (was +5)
  } else if (trend === 'declining' && data.trendStrength < -10) {
    boost -= Math.min(Math.abs(data.trendStrength) * 0.08, 5); // Max -5 (was -8)
  }

  // Streak-based adjustment
  if (data.currentWinStreak >= 2) { // Reduced from 3 to 2
    boost += Math.min(data.currentWinStreak * 1.5, 6);
  } else if (data.currentLossStreak >= 3) {
    boost -= Math.min(data.currentLossStreak * 1, 4); // Max -4 (was -5)
  }

  // Reliability bonus
  if (data.reliability === 'high') boost += 4; // Was +3
  if (data.reliability === 'medium') boost += 2; // New: medium also gets boost

  // Clamp to range (-15 to +30 — more positive range)
  data.adjustedConfidence = Math.round(Math.max(-15, Math.min(30, boost)) * 100) / 100;
}

// ============================================
// 6. BUILD GLOBAL LEARNING MODEL
// ============================================

/**
 * Build comprehensive learning data from ALL verified entries across ALL sessions.
 * Uses EMA with alpha=0.3 (recent data weighted 3x more).
 * Calculates Bayesian confidence, trends, streaks, and final recommendations.
 */
export function buildGlobalLearningModel(
  allEntries: HistoryEntry[]
): Map<string, PatternLearningData> {
  const model = new Map<string, PatternLearningData>();

  // Filter to verified entries only (confirmed wins/losses)
  const verified = allEntries.filter(e => e.isCorrect !== null);

  if (verified.length === 0) return model;

  // Group entries by pattern code, preserving order within each group
  const patternGroups = new Map<string, HistoryEntry[]>();
  for (const entry of verified) {
    const code = entry.patternCode;
    if (!code || code === 'wait') continue;
    if (!patternGroups.has(code)) {
      patternGroups.set(code, []);
    }
    patternGroups.get(code)!.push(entry);
  }

  // Build learning data for each pattern
  for (const [patternCode, entries] of patternGroups) {
    const data = createEmptyPatternData(patternCode);
    const recentResults: boolean[] = [];
    const dangerResults: boolean[] = [];
    const noDangerResults: boolean[] = [];

    let currentWinStreak = 0;
    let currentLossStreak = 0;
    let bestWinStreak = 0;
    let worstLossStreak = 0;
    let ema = 50; // Start at neutral

    for (let i = 0; i < entries.length; i++) {
      const entry = entries[i];
      const isWin = entry.isCorrect === true;

      // Basic stats
      data.totalAppearances++;
      if (isWin) {
        data.totalWins++;
      } else {
        data.totalLosses++;
      }

      // Track recent results (last 10)
      recentResults.push(isWin);
      if (recentResults.length > 10) recentResults.shift();

      // EMA update
      ema = calculateEMA(0, isWin, ema, EMA_ALPHA);
      data.emaWinRate = ema;

      // Streak tracking
      if (isWin) {
        currentWinStreak++;
        currentLossStreak = 0;
        if (currentWinStreak > bestWinStreak) bestWinStreak = currentWinStreak;
      } else {
        currentLossStreak++;
        currentWinStreak = 0;
        if (currentLossStreak > worstLossStreak) worstLossStreak = currentLossStreak;
      }

      // Context tracking (approximated from predicted dozens structure)
      // We track results but context determination requires live state
      // These will be properly populated through updateLearningModel
    }

    // Bayesian confidence
    data.bayesianConfidence = calculateBayesianConfidence(data.totalWins, data.totalAppearances);
    data.isStatisticallySignificant = data.totalAppearances >= SIGNIFICANCE_THRESHOLD;

    // Trend detection
    const trendResult = detectTrend(verified, patternCode);
    data.trend = trendResult.trend;
    data.trendStrength = trendResult.strength;
    data.recentWinRate = trendResult.recentWinRate;

    // Streaks
    data.currentWinStreak = currentWinStreak;
    data.currentLossStreak = currentLossStreak;
    data.bestWinStreak = bestWinStreak;
    data.worstLossStreak = worstLossStreak;

    // Context stats — populated through live updates
    // Default to "no data" state
    data.dangerZoneWinRate = 0;
    data.dangerZoneAppearances = 0;
    data.noDangerZoneWinRate = 0;
    data.noDangerZoneAppearances = 0;

    // Internal tracking for incremental updates
    data._recentResults = recentResults;
    data._dangerResults = [];
    data._noDangerResults = [];

    // Compute final metrics
    computeFinalMetrics(data);

    model.set(patternCode, data);
  }

  return model;
}

// ============================================
// 7. UPDATE LEARNING MODEL (INCREMENTAL)
// ============================================

/**
 * Incrementally update the learning model with a new result.
 * Called when a new spin confirms a prediction (live learning).
 * Optionally accepts isDangerActive to update context-specific stats.
 */
export function updateLearningModel(
  model: Map<string, PatternLearningData>,
  newEntry: HistoryEntry,
  isDangerActive?: boolean
): Map<string, PatternLearningData> {
  if (newEntry.isCorrect === null) return model;
  if (!newEntry.patternCode || newEntry.patternCode === 'wait') return model;

  const code = newEntry.patternCode;
  const isWin = newEntry.isCorrect === true;

  // Get or create pattern data
  let data = model.get(code);
  if (!data) {
    data = createEmptyPatternData(code);
    model.set(code, data);
  }

  // Update basic stats
  data.totalAppearances++;
  if (isWin) {
    data.totalWins++;
  } else {
    data.totalLosses++;
  }

  // Update EMA
  data.emaWinRate = calculateEMA(0, isWin, data.emaWinRate, EMA_ALPHA);

  // Update recent results tracking
  if (!data._recentResults) data._recentResults = [];
  data._recentResults.push(isWin);
  if (data._recentResults.length > 10) data._recentResults.shift();

  // Update streaks
  if (isWin) {
    data.currentWinStreak++;
    data.currentLossStreak = 0;
    if (data.currentWinStreak > data.bestWinStreak) {
      data.bestWinStreak = data.currentWinStreak;
    }
  } else {
    data.currentLossStreak++;
    data.currentWinStreak = 0;
    if (data.currentLossStreak > data.worstLossStreak) {
      data.worstLossStreak = data.currentLossStreak;
    }
  }

  // Update context stats if danger state is known
  if (isDangerActive !== undefined) {
    if (isDangerActive) {
      if (!data._dangerResults) data._dangerResults = [];
      data._dangerResults.push(isWin);
      if (data._dangerResults.length > 20) data._dangerResults.shift();
      data.dangerZoneAppearances = data._dangerResults.length;
      data.dangerZoneWinRate = Math.round(
        (data._dangerResults.filter(r => r).length / data._dangerResults.length) * 10000
      ) / 100;
    } else {
      if (!data._noDangerResults) data._noDangerResults = [];
      data._noDangerResults.push(isWin);
      if (data._noDangerResults.length > 20) data._noDangerResults.shift();
      data.noDangerZoneAppearances = data._noDangerResults.length;
      data.noDangerZoneWinRate = Math.round(
        (data._noDangerResults.filter(r => r).length / data._noDangerResults.length) * 10000
      ) / 100;
    }
  }

  // Recalculate Bayesian confidence
  data.bayesianConfidence = calculateBayesianConfidence(data.totalWins, data.totalAppearances);
  data.isStatisticallySignificant = data.totalAppearances >= SIGNIFICANCE_THRESHOLD;

  // Recalculate trend from recent results
  if (data._recentResults && data._recentResults.length >= 3) {
    const recentSlice = data._recentResults.slice(-TREND_COMPARISON_WINDOW);
    const recentWins = recentSlice.filter(r => r).length;
    const recentRate = (recentWins / recentSlice.length) * 100;
    const overallRate = data.totalAppearances > 0
      ? (data.totalWins / data.totalAppearances) * 100
      : 50;
    const diff = recentRate - overallRate;

    if (diff > TREND_THRESHOLD) {
      data.trend = 'improving';
    } else if (diff < -TREND_THRESHOLD) {
      data.trend = 'declining';
    } else {
      data.trend = 'stable';
    }

    data.recentWinRate = Math.round(recentRate * 100) / 100;
    data.trendStrength = Math.max(-100, Math.min(100, Math.round(diff * 3)));
  }

  // Recalculate final metrics
  computeFinalMetrics(data);

  return model;
}

// ============================================
// 8. GET LEARNING BOOST (MAIN PREDICTION INTERFACE)
// ============================================

export interface LearningBoostResult {
  confidenceBoost: number;    // -20 to +25
  betSizeAdjust: number;      // -2 to +2
  reasoning: string[];
}

/**
 * Get the learning-based confidence boost for a pattern prediction.
 * This is the main function called by the prediction engine.
 *
 * Returns:
 * - confidenceBoost: How much to adjust confidence (-20 to +25)
 * - betSizeAdjust: How much to adjust bet size (-2 to +2)
 * - reasoning: Human-readable messages about what the system learned
 */
export function getLearningBoost(
  model: Map<string, PatternLearningData>,
  patternCode: string,
  isDangerActive: boolean
): LearningBoostResult {
  const defaultResult: LearningBoostResult = {
    confidenceBoost: 0,
    betSizeAdjust: 0,
    reasoning: [],
  };

  if (!model || model.size === 0) return defaultResult;

  const data = model.get(patternCode);
  if (!data || data.totalAppearances < 1) return defaultResult;

  // === NEW: Cross-pattern learning ===
  // If this specific pattern has no data, but similar patterns do, use that knowledge
  if (data.totalAppearances === 0) {
    const allPatterns = Array.from(model.values());
    const avgEma = allPatterns.length > 0
      ? allPatterns.reduce((s, p) => s + p.emaWinRate, 0) / allPatterns.length
      : 50;
    // Small general boost based on overall system performance
    if (avgEma > 55) {
      return {
        confidenceBoost: 3,
        betSizeAdjust: 0,
        reasoning: ['🧠 সিস্টেম গড় জেতার হার ভালো (' + Math.round(avgEma) + '%)'],
      };
    }
    return defaultResult;
  }

  const reasoning: string[] = [];
  let confidenceBoost = 0;
  let betSizeAdjust = 0;

  // === Base: Use adjusted confidence from the model ===
  confidenceBoost += data.adjustedConfidence;

  // === Reliability-based reasoning ===
  if (data.isStatisticallySignificant) {
    reasoning.push(
      `🧠 ডেটা: ${data.totalAppearances} নমুনা (${data.totalWins}W/${data.totalLosses}L) — পরিসংখ্যানগতভাবে তাৎপর্যপূর্ণ`
    );
  } else {
    reasoning.push(
      `🧠 ডেটা: ${data.totalAppearances} নমুনা (${data.totalWins}W/${data.totalLosses}L) — আরও ডেটা প্রয়োজন (${SIGNIFICANCE_THRESHOLD}+ প্রয়োজন)`
    );
  }

  // === EMA Win Rate reasoning ===
  if (data.emaWinRate >= 70) {
    reasoning.push(
      `📈 ওজনযুক্ত জেতার হার (EMA): ${Math.round(data.emaWinRate)}% — দক্ষ!`
    );
    betSizeAdjust += 1;
  } else if (data.emaWinRate >= 55) {
    reasoning.push(
      `📊 ওজনযুক্ত জেতার হার (EMA): ${Math.round(data.emaWinRate)}% — ভালো`
    );
  } else if (data.emaWinRate <= 35) {
    reasoning.push(
      `📉 ওজনযুক্ত জেতার হার (EMA): ${Math.round(data.emaWinRate)}% — দুর্বল!`
    );
    betSizeAdjust -= 1;
  }

  // === Trend reasoning ===
  if (data.trend === 'improving') {
    reasoning.push(
      `🚀 ট্রেন্ড: উন্নতি হচ্ছে (সাম্প্রতিক ${Math.round(data.recentWinRate)}%)`
    );
    confidenceBoost += 3;
  } else if (data.trend === 'declining') {
    reasoning.push(
      `⬇️ ট্রেন্ড: হ্রাস পাচ্ছে (সাম্প্রতিক ${Math.round(data.recentWinRate)}%)`
    );
    confidenceBoost -= 3;
  }

  // === Streak reasoning ===
  if (data.currentWinStreak >= 3) {
    reasoning.push(
      `🔥 ${data.currentWinStreak} পরপর জেতা!`
    );
    confidenceBoost += 2;
    betSizeAdjust += 1;
  } else if (data.currentLossStreak >= 3) {
    reasoning.push(
      `❌ ${data.currentLossStreak} পরপর হেরেছে — সতর্ক!`
    );
    confidenceBoost -= 4;
    betSizeAdjust -= 1;
  }

  // === Context-aware reasoning (danger zone) ===
  if (isDangerActive) {
    if (data.dangerZoneAppearances >= 3) {
      if (data.dangerZoneWinRate >= 60) {
        reasoning.push(
          `🛡️ ডেঞ্জার জোনে জেতার হার: ${Math.round(data.dangerZoneWinRate)}% (${data.dangerZoneAppearances} বার) — শক্তিশালী!`
        );
        confidenceBoost += 3;
      } else if (data.dangerZoneWinRate <= 35) {
        reasoning.push(
          `⚠️ ডেঞ্জার জোনে জেতার হার: ${Math.round(data.dangerZoneWinRate)}% (${data.dangerZoneAppearances} বার) — দুর্বল!`
        );
        confidenceBoost -= 5;
        betSizeAdjust -= 1;
      } else {
        reasoning.push(
          `📊 ডেঞ্জার জোনে জেতার হার: ${Math.round(data.dangerZoneWinRate)}% (${data.dangerZoneAppearances} বার)`
        );
      }
    } else {
      reasoning.push(
        `🔍 ডেঞ্জার জোন কন্টেক্সট: পর্যাপ্ত ডেটা নেই`
      );
    }
  } else {
    if (data.noDangerZoneAppearances >= 3) {
      if (data.noDangerZoneWinRate >= 60) {
        reasoning.push(
          `✅ স্বাভাবিক অবস্থায় জেতার হার: ${Math.round(data.noDangerZoneWinRate)}%`
        );
        confidenceBoost += 2;
      } else if (data.noDangerZoneWinRate <= 35) {
        reasoning.push(
          `⚠️ স্বাভাবিক অবস্থায় জেতার হার: ${Math.round(data.noDangerZoneWinRate)}%`
        );
        confidenceBoost -= 3;
      }
    }
  }

  // === Recommendation reasoning ===
  if (data.recommendation === 'strong_bet') {
    reasoning.push(`💡 AI: শক্তিশালী বেট! (${data.reliability})`);
    confidenceBoost += 3; // Extra bonus for strong bet
  } else if (data.recommendation === 'cautious_bet') {
    reasoning.push(`💡 AI: সতর্ক বেট (${data.reliability})`);
  } else if (data.recommendation === 'avoid') {
    reasoning.push(`💡 AI: সতর্ক — এই প্যাটার্নে কম জেতা যাচ্ছে`);
    confidenceBoost -= 3; // Was -5 — too harsh
    betSizeAdjust -= 1;
  }

  // === NEW: Recent momentum bonus ===
  if (data._recentResults && data._recentResults.length >= 2) {
    const last2 = data._recentResults.slice(-2);
    if (last2.every(r => r)) { // Last 2 both wins
      confidenceBoost += 3;
      reasoning.push('🔥 শেষ ২টি জিতেছে — মোমেন্টাম ভালো!');
    }
  }

  // === Clamp values ===
  confidenceBoost = Math.max(-15, Math.min(30, Math.round(confidenceBoost * 100) / 100));
  betSizeAdjust = Math.max(-1, Math.min(2, betSizeAdjust)); // Min -1 (was -2)

  // Limit reasoning length
  return {
    confidenceBoost,
    betSizeAdjust,
    reasoning: reasoning.slice(0, MAX_REASONING_LENGTH + 1), // +1 for recommendation
  };
}

// ============================================
// 9. UTILITY: Get pattern summary (for debugging/UI)
// ============================================

export function getPatternSummary(
  model: Map<string, PatternLearningData>,
  patternCode: string
): PatternLearningData | null {
  return model.get(patternCode) ?? null;
}

export function getAllPatternSummaries(
  model: Map<string, PatternLearningData>
): PatternLearningData[] {
  return Array.from(model.values()).sort((a, b) => b.totalAppearances - a.totalAppearances);
}

export function getModelStats(model: Map<string, PatternLearningData>): {
  totalPatterns: number;
  totalDataPoints: number;
  significantPatterns: number;
  averageConfidence: number;
  strongBetPatterns: string[];
  avoidPatterns: string[];
} {
  const all = Array.from(model.values());
  const significant = all.filter(p => p.isStatisticallySignificant);
  const avgConf = all.length > 0
    ? Math.round(all.reduce((s, p) => s + p.bayesianConfidence, 0) / all.length * 100) / 100
    : 0;

  return {
    totalPatterns: all.length,
    totalDataPoints: all.reduce((s, p) => s + p.totalAppearances, 0),
    significantPatterns: significant.length,
    averageConfidence: avgConf,
    strongBetPatterns: all.filter(p => p.recommendation === 'strong_bet').map(p => p.patternCode),
    avoidPatterns: all.filter(p => p.recommendation === 'avoid').map(p => p.patternCode),
  };
}
