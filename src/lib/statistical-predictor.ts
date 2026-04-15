// ============================================
// ROULETTE MASTER PRO - STATISTICAL PREDICTION ENGINE
// Markov Chains, Frequency Analysis, Dozen Scoring
// ============================================

import { Dozen, getDozen, HistoryEntry } from './roulette-engine';

// ============================================
// 1. DOZEN FREQUENCY TRACKER
// Tracks which dozen actually appears after each pattern
// ============================================

export interface PatternDozenStats {
  patternCode: string;
  totalOutcomes: number;
  // How many times each dozen appeared after this pattern
  dozenCounts: Record<number, number>; // {0: x, 1: y, 2: z, 3: w}
  // Win rate when each dozen was predicted
  dozenWinRates: Record<number, { count: number; wins: number }>;
  // EMA-weighted dozen frequencies (recent data weighted more)
  emaDozenScores: Record<number, number>;
  // Most likely dozen based on all data
  bestDozen: { dozen: number; probability: number } | null;
  // Within predicted dozens, which one hits more
  bestPredictedDozen: { dozen: number; hitRate: number } | null;
}

export function buildPatternDozenTracker(entries: HistoryEntry[]): Map<string, PatternDozenStats> {
  const tracker = new Map<string, PatternDozenStats>();

  for (const entry of entries) {
    if (!entry.nextDozen || entry.nextDozen === null || entry.nextDozen === undefined) continue;
    if (!entry.patternCode || entry.patternCode === 'wait') continue;
    if (entry.isCorrect === null) continue;

    const code = entry.patternCode;
    const nextD = entry.nextDozen;

    let stats = tracker.get(code);
    if (!stats) {
      stats = {
        patternCode: code,
        totalOutcomes: 0,
        dozenCounts: { 0: 0, 1: 0, 2: 0, 3: 0 },
        dozenWinRates: {},
        emaDozenScores: { 0: 0, 1: 0, 2: 0, 3: 0 },
        bestDozen: null,
        bestPredictedDozen: null,
      };
      tracker.set(code, stats);
    }

    stats.totalOutcomes++;
    stats.dozenCounts[nextD] = (stats.dozenCounts[nextD] || 0) + 1;

    // Track EMA for each dozen (alpha=0.3, recent weighted more)
    const emaAlpha = 0.3;
    for (const d of [0, 1, 2, 3]) {
      const newVal = d === nextD ? 100 : 0;
      const prevEma = stats.emaDozenScores[d] || 0;
      stats.emaDozenScores[d] = Math.round((emaAlpha * newVal + (1 - emaAlpha) * prevEma) * 100) / 100;
    }

    // Track win rates per predicted dozen
    for (const predictedD of entry.predictedDozens) {
      if (!stats.dozenWinRates[predictedD]) {
        stats.dozenWinRates[predictedD] = { count: 0, wins: 0 };
      }
      stats.dozenWinRates[predictedD].count++;
      if (entry.isCorrect) {
        stats.dozenWinRates[predictedD].wins++;
      }
    }
  }

  // Calculate final stats
  for (const stats of tracker.values()) {
    // Best overall dozen
    let maxCount = 0;
    let bestD = 0;
    for (const [d, count] of Object.entries(stats.dozenCounts)) {
      if (Number(d) !== 0 && count > maxCount) { // Skip dozen 0
        maxCount = count;
        bestD = Number(d);
      }
    }
    stats.bestDozen = maxCount > 0
      ? { dozen: bestD, probability: Math.round((maxCount / stats.totalOutcomes) * 10000) / 100 }
      : null;

    // Best predicted dozen
    let bestPredD = 0;
    let bestPredRate = 0;
    for (const [d, data] of Object.entries(stats.dozenWinRates)) {
      const rate = data.count > 0 ? data.wins / data.count : 0;
      if (rate > bestPredRate) {
        bestPredRate = rate;
        bestPredD = Number(d);
      }
    }
    stats.bestPredictedDozen = bestPredRate > 0
      ? { dozen: bestPredD, hitRate: Math.round(bestPredRate * 10000) / 100 }
      : null;
  }

  return tracker;
}

// ============================================
// 2. MARKOV CHAIN PREDICTOR
// Transition probabilities between dozen sequences
// ============================================

export interface MarkovChain {
  // 1st order: P(D_next | D_current)
  order1: Map<string, Record<number, number>>; // key: "D1" -> {1: 0.33, 2: 0.34, 3: 0.33}
  // 2nd order: P(D_next | D_prev, D_current)
  order2: Map<string, Record<number, number>>; // key: "D1,D2" -> {1: x, 2: y, 3: z}
  // 3rd order: P(D_next | D_prev2, D_prev1, D_current)
  order3: Map<string, Record<number, number>>; // key: "D1,D2,D3" -> {1: x, 2: y, 3: z}
  // Total samples for confidence
  order1Samples: Map<string, number>;
  order2Samples: Map<string, number>;
  order3Samples: Map<string, number>;
}

function buildTransitionMap(
  history: number[],
  order: number
): { transitions: Map<string, Record<number, number>>; samples: Map<string, number> } {
  const transitions = new Map<string, Record<number, number>>();
  const samples = new Map<string, number>();
  const dozens = history.filter(n => getDozen(n) !== 0).map(n => getDozen(n)!);

  if (dozens.length < order + 1) return { transitions, samples };

  for (let i = 0; i <= dozens.length - order - 1; i++) {
    const key = dozens.slice(i, i + order).join(',');
    const nextD = dozens[i + order];

    if (!transitions.has(key)) transitions.set(key, { 1: 0, 2: 0, 3: 0 });
    const counts = transitions.get(key)!;
    counts[nextD] = (counts[nextD] || 0) + 1;
    samples.set(key, (samples.get(key) || 0) + 1);
  }

  // Convert to probabilities
  for (const [key, counts] of transitions) {
    const total = samples.get(key) || 1;
    for (const d of [1, 2, 3]) {
      counts[d] = Math.round((counts[d] / total) * 10000) / 100;
    }
  }

  return { transitions, samples };
}

export function buildMarkovChain(history: number[]): MarkovChain {
  const o1 = buildTransitionMap(history, 1);
  const o2 = buildTransitionMap(history, 2);
  const o3 = buildTransitionMap(history, 3);

  return {
    order1: o1.transitions,
    order2: o2.transitions,
    order3: o3.transitions,
    order1Samples: o1.samples,
    order2Samples: o2.samples,
    order3Samples: o3.samples,
  };
}

export function getMarkovPrediction(chain: MarkovChain, recentDozens: number[]): {
  predictions: { dozen: number; probability: number; order: number }[];
  bestDozen: { dozen: number; probability: number } | null;
} {
  const predictions: { dozen: number; probability: number; order: number }[] = [];
  const nonZero = recentDozens.filter(d => d !== 0);

  // Try 3rd order first (most specific, most reliable if enough data)
  if (nonZero.length >= 3) {
    const key3 = nonZero.slice(-3).join(',');
    const probs3 = chain.order3.get(key3);
    const samples3 = chain.order3Samples.get(key3) || 0;
    if (probs3 && samples3 >= 5) {
      for (const d of [1, 2, 3]) {
        predictions.push({ dozen: d, probability: probs3[d], order: 3 });
      }
    }
  }

  // Try 2nd order
  if (nonZero.length >= 2) {
    const key2 = nonZero.slice(-2).join(',');
    const probs2 = chain.order2.get(key2);
    const samples2 = chain.order2Samples.get(key2) || 0;
    if (probs2 && samples2 >= 5) {
      for (const d of [1, 2, 3]) {
        // Weight: 3rd order gets 50%, 2nd order gets 35%
        const weight = predictions.length > 0 ? 0.35 : 0.5;
        predictions.push({ dozen: d, probability: probs2[d] * weight, order: 2 });
      }
    }
  }

  // Try 1st order
  if (nonZero.length >= 1) {
    const key1 = `${nonZero[nonZero.length - 1]}`;
    const probs1 = chain.order1.get(key1);
    const samples1 = chain.order1Samples.get(key1) || 0;
    if (probs1 && samples1 >= 10) {
      for (const d of [1, 2, 3]) {
        const weight = predictions.length > 0 ? 0.15 : 0.3;
        predictions.push({ dozen: d, probability: probs1[d] * weight, order: 1 });
      }
    }
  }

  // Aggregate by dozen
  const dozenScores: Record<number, number> = { 1: 0, 2: 0, 3: 0 };
  for (const p of predictions) {
    dozenScores[p.dozen] += p.probability;
  }

  let bestDozen: { dozen: number; probability: number } | null = null;
  let maxScore = 0;
  for (const [d, score] of Object.entries(dozenScores)) {
    if (score > maxScore) {
      maxScore = score;
      bestDozen = { dozen: Number(d), probability: Math.round(score * 100) / 100 };
    }
  }

  return { predictions, bestDozen };
}

// ============================================
// 3. GAP & CYCLE ANALYSIS
// ============================================

export interface GapAnalysis {
  // Gap since each dozen last appeared
  gaps: Record<number, number>;
  // Average gap between appearances for each dozen
  avgGaps: Record<number, number>;
  // Is each dozen overdue (gap > avg gap * 1.5)?
  overdue: Record<number, boolean>;
  // Most overdue dozen
  mostOverdue: { dozen: number; gap: number; avgGap: number } | null;
}

export function analyzeGaps(history: number[]): GapAnalysis {
  const gaps: Record<number, number> = { 1: 999, 2: 999, 3: 999 };
  const appearances: Record<number, number[]> = { 1: [], 2: [], 3: [] };

  for (let i = 0; i < history.length; i++) {
    const d = getDozen(history[i]);
    if (d === 0 || d === null) continue;
    if (gaps[d] === 999) gaps[d] = i;
    appearances[d].push(i);
  }

  const avgGaps: Record<number, number> = { 1: 3, 2: 3, 3: 3 };
  const overdue: Record<number, boolean> = { 1: false, 2: false, 3: false };

  for (const d of [1, 2, 3]) {
    const positions = appearances[d];
    if (positions.length >= 2) {
      const gapSum = positions.slice(1).reduce((sum, pos, i) => sum + (pos - positions[i]), 0);
      avgGaps[d] = Math.round((gapSum / (positions.length - 1)) * 100) / 100;
    }
    overdue[d] = gaps[d] > avgGaps[d] * 1.5 && gaps[d] >= 3;
  }

  let mostOverdue: { dozen: number; gap: number; avgGap: number } | null = null;
  let maxDeviation = 0;
  for (const d of [1, 2, 3]) {
    if (gaps[d] < 999) {
      const deviation = gaps[d] - avgGaps[d];
      if (deviation > maxDeviation) {
        maxDeviation = deviation;
        mostOverdue = { dozen: d, gap: gaps[d], avgGap: avgGaps[d] };
      }
    }
  }

  return { gaps, avgGaps, overdue, mostOverdue };
}

// ============================================
// 4. DOZEN SCORING SYSTEM (ENSEMBLE)
// Combines ALL data sources to score each dozen
// ============================================

export interface DozenScore {
  dozen: number;
  totalScore: number;        // 0-100
  patternScore: number;      // 0-40 (is this dozen in the pattern prediction?)
  frequencyScore: number;    // 0-25 (does this dozen historically follow the pattern?)
  markovScore: number;       // 0-20 (Markov chain probability)
  gapScore: number;          // 0-10 (is this dozen overdue?)
  hotColdScore: number;      // 0-5 (is this dozen hot right now?)
  reasoning: string[];
}

export function scoreDozens(params: {
  patternPredictedDozens: Dozen[];
  patternCode: string;
  patternDozenStats: Map<string, PatternDozenStats>;
  markovPrediction: ReturnType<typeof getMarkovPrediction>;
  gapAnalysis: GapAnalysis;
  dozenStats: { dozen: Dozen; count: number; percentage: number; gap: number }[];
  recentDozens: number[];
}): DozenScore[] {
  const {
    patternPredictedDozens,
    patternCode,
    patternDozenStats,
    markovPrediction,
    gapAnalysis,
    dozenStats,
    recentDozens,
  } = params;

  const scores: DozenScore[] = [];

  for (const d of [1, 2, 3]) {
    let patternScore = 0;
    let frequencyScore = 0;
    let markovScore = 0;
    let gapScore = 0;
    let hotColdScore = 0;
    const reasoning: string[] = [];

    // === PATTERN SCORE (0-40) ===
    if (patternPredictedDozens.includes(d)) {
      patternScore = 40;
      reasoning.push(`✅ প্যাটার্ন দ্বারা প্রেডিক্টেড (${patternCode})`);
    } else {
      patternScore = 0;
    }

    // === FREQUENCY SCORE (0-25) ===
    const pStats = patternDozenStats.get(patternCode);
    if (pStats && pStats.totalOutcomes >= 3) {
      const count = pStats.dozenCounts[d] || 0;
      const prob = count / pStats.totalOutcomes;
      // EMA-weighted score (recent data matters more)
      const emaScore = pStats.emaDozenScores[d] || 50;

      // Combined: 60% EMA, 40% historical
      const combinedFreq = emaScore * 0.6 + prob * 100 * 0.4;
      frequencyScore = Math.round((combinedFreq / 100) * 25 * 100) / 100;

      if (pStats.bestDozen && pStats.bestDozen.dozen === d) {
        frequencyScore = Math.min(frequencyScore + 5, 25);
        reasoning.push(`📊 ${patternCode} প্যাটার্নে ${d}ডজন সবচেয়ে বেশি আসে (${pStats.bestDozen.probability}%)`);
      }
    }

    // === MARKOV SCORE (0-20) ===
    if (markovPrediction.bestDozen) {
      const markovPreds = markovPrediction.predictions.filter(p => p.dozen === d);
      if (markovPreds.length > 0) {
        const maxProb = Math.max(...markovPreds.map(p => p.probability));
        // Normalize: 33% = neutral, higher = bonus
        const normalized = (maxProb - 33) * 2; // 66% → ~66 score, 33% → 0
        markovScore = Math.round(Math.max(0, Math.min(normalized, 20)) * 100) / 100;

        if (markovPrediction.bestDozen.dozen === d && markovPrediction.bestDozen.probability > 38) {
          reasoning.push(`🔗 Markov: ${d}ডজন সম্ভাব্যতা বেশি (${markovPrediction.bestDozen.probability}%)`);
        }
      }
    }

    // === GAP SCORE (0-10) ===
    const gap = gapAnalysis.gaps[d] || 0;
    const avgGap = gapAnalysis.avgGaps[d] || 3;
    if (gapAnalysis.overdue[d]) {
      gapScore = 10;
      reasoning.push(`⏰ ${d}ডজন ওভারডিউ (গ্যাপ: ${gap}, গড়: ${avgGap})`);
    } else if (gap > avgGap) {
      gapScore = Math.round((gap / avgGap) * 5 * 100) / 100;
      if (gapScore > 3) {
        reasoning.push(`⏰ ${d}ডজন গ্যাপ বেশি (${gap}/${avgGap})`);
      }
    }

    // === HOT/COLD SCORE (0-5) ===
    const dStat = dozenStats.find(s => s.dozen === d);
    if (dStat) {
      if (dStat.percentage > 38) {
        hotColdScore = 5;
        reasoning.push(`🔥 ${d}ডজন হট (${dStat.percentage}%)`);
      } else if (dStat.percentage < 25) {
        hotColdScore = 1;
        reasoning.push(`❄️ ${d}ডজন কোল্ড (${dStat.percentage}%)`);
      } else {
        hotColdScore = 3;
      }
    }

    const totalScore = Math.round(
      Math.min(patternScore + frequencyScore + markovScore + gapScore + hotColdScore, 100) * 100
    ) / 100;

    scores.push({
      dozen: d,
      totalScore,
      patternScore,
      frequencyScore,
      markovScore,
      gapScore,
      hotColdScore,
      reasoning,
    });
  }

  // Sort by total score descending
  return scores.sort((a, b) => b.totalScore - a.totalScore);
}

// ============================================
// 5. ENSEMBLE PREDICTION
// Main function that combines everything
// ============================================

export interface EnsemblePrediction {
  // Ranked dozens by combined score
  rankedDozens: DozenScore[];
  // Recommended dozens (top 1 or 2 based on scoring)
  recommendedDozens: Dozen[];
  // Primary dozen (highest score)
  primaryDozen: number | null;
  // Secondary dozen
  secondaryDozen: number | null;
  // Should we recommend a non-pattern dozen?
  overridePattern: boolean;
  // Confidence based on score gap
  ensembleConfidence: number;
  // AI reasoning
  reasoning: string[];
}

export function generateEnsemblePrediction(params: {
  patternPredictedDozens: Dozen[];
  patternCode: string;
  history: number[];
  patternDozenStats: Map<string, PatternDozenStats>;
  dozenStats: { dozen: Dozen; count: number; percentage: number; gap: number }[];
}): EnsemblePrediction {
  const { patternPredictedDozens, patternCode, history, patternDozenStats, dozenStats } = params;

  // Build Markov chain from history
  const chain = buildMarkovChain(history);
  const recentDozens = history.slice(0, 10).filter(n => getDozen(n) !== 0).map(n => getDozen(n)!).reverse();
  const markovPrediction = getMarkovPrediction(chain, recentDozens);

  // Gap analysis
  const gapAnalysis = analyzeGaps(history);

  // Score all dozens
  const scoredDozens = scoreDozens({
    patternPredictedDozens,
    patternCode,
    patternDozenStats,
    markovPrediction,
    gapAnalysis,
    dozenStats,
    recentDozens,
  });

  const reasoning: string[] = [];

  // Primary and secondary dozens
  const primaryDozen = scoredDozens[0].dozen;
  const secondaryDozen = scoredDozens.length > 1 ? scoredDozens[1].dozen : null;

  // Score gap between top 2
  const scoreGap = scoredDozens.length > 1
    ? scoredDozens[0].totalScore - scoredDozens[1].totalScore
    : 100;

  // Check if non-pattern dozen is scoring higher
  const overridePattern = !patternPredictedDozens.includes(primaryDozen);

  // Determine recommended dozens
  let recommendedDozens: Dozen[];
  let ensembleConfidence: number;

  if (overridePattern && scoredDozens[0].totalScore > 50) {
    // Statistical override: non-pattern dozen scores much higher
    // Still include at least one pattern dozen for safety
    const patternDozenInTop2 = scoredDozens.find(s => patternPredictedDozens.includes(s.dozen as Dozen));

    if (patternDozenInTop2 && scoredDozens[0].totalScore > patternDozenInTop2.totalScore + 15) {
      // Strong override: recommend the non-pattern dozen + best pattern dozen
      recommendedDozens = [primaryDozen as Dozen, patternDozenInTop2.dozen as Dozen];
      ensembleConfidence = Math.round(scoredDozens[0].totalScore * 0.7);
      reasoning.push(`🧠 AI ওভাররাইড: ${primaryDozen}ডজন প্যাটার্নে নেই কিন্তু স্ট্যাটিস্টিক্যালি শক্তিশালী (স্কোর: ${scoredDozens[0].totalScore})`);
    } else {
      // Moderate: stick with pattern but prioritize the better-scoring one
      recommendedDozens = patternPredictedDozens
        .map(d => scoredDozens.find(s => s.dozen === d)!)
        .filter(Boolean)
        .sort((a, b) => b.totalScore - a.totalScore)
        .map(s => s.dozen as Dozen);
      ensembleConfidence = Math.round((scoredDozens[0].totalScore + scoredDozens[1]?.totalScore) / 2 * 0.65);
    }
  } else {
    // Normal: recommend pattern dozens, ordered by score
    recommendedDozens = patternPredictedDozens
      .map(d => scoredDozens.find(s => s.dozen === d)!)
      .filter(Boolean)
      .sort((a, b) => b.totalScore - a.totalScore)
      .map(s => s.dozen as Dozen);

    ensembleConfidence = Math.round(
      (recommendedDozens.reduce((sum, d) => {
        const score = scoredDozens.find(s => s.dozen === d);
        return sum + (score?.totalScore || 0);
      }, 0) / recommendedDozens.length) * 0.65
    );
  }

  // Add reasoning from top dozens
  for (const s of scoredDozens.slice(0, 2)) {
    reasoning.push(...s.reasoning);
  }

  // Score gap reasoning
  if (scoreGap > 20) {
    reasoning.push(`📊 ${primaryDozen}ডজন অন্যদের চেয়ে অনেক এগিয়ে (+${Math.round(scoreGap)} পয়েন্ট)`);
  }

  return {
    rankedDozens: scoredDozens,
    recommendedDozens,
    primaryDozen,
    secondaryDozen,
    overridePattern,
    ensembleConfidence: Math.min(95, Math.max(25, ensembleConfidence)),
    reasoning: reasoning.slice(0, 6),
  };
}

// ============================================
// 6. INCREMENTAL MARKOV UPDATE
// ============================================

let cachedChain: MarkovChain | null = null;
let cachedHistoryHash = '';

export function getCachedMarkovChain(history: number[]): MarkovChain {
  const hash = history.join(',');
  if (hash === cachedHistoryHash && cachedChain) return cachedChain;
  cachedChain = buildMarkovChain(history);
  cachedHistoryHash = hash;
  return cachedChain;
}

export function invalidateMarkovCache(): void {
  cachedChain = null;
  cachedHistoryHash = '';
}
