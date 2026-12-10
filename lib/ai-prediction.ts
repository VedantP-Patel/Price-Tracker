export type AiPredictionAction = 'BUY_NOW' | 'GOOD_PRICE' | 'WAIT' | 'HOLD_PEAK';

export interface AiPredictionResult {
  action: AiPredictionAction;
  confidenceScore: number; // 0 - 100
  percentileRank: number; // 0 - 100
  ewmaPrice: number;
  volatilityPct: number;
  badgeLabel: string;
  reasoning: string;
  colorClass: string;
  bgClass: string;
  borderClass: string;
}

function computeEwma(prices: number[], alpha = 0.3): number {
  if (prices.length === 0) return 0;
  let ewma = prices[0];
  for (let i = 1; i < prices.length; i += 1) {
    ewma = alpha * prices[i] + (1 - alpha) * ewma;
  }
  return ewma;
}

/**
 * Deterministic statistical price intelligence (EWMA + historical percentile + volatility).
 * Mirrors services/scraper-py/app/analytics.py so both Node and Python produce consistent insights.
 */
export function getAiPricePrediction(
  currentPrice: number,
  lowestPrice: number,
  highestPrice: number,
  originalPrice?: number | null,
  historyPrices?: number[]
): AiPredictionResult {
  if (!currentPrice || currentPrice <= 0) {
    return {
      action: 'WAIT',
      confidenceScore: 0,
      percentileRank: 50,
      ewmaPrice: 0,
      volatilityPct: 0,
      badgeLabel: 'Awaiting Data',
      reasoning: 'Pending initial successful scrape before computing price position.',
      colorClass: 'text-slate-700 dark:text-slate-300',
      bgClass: 'bg-slate-100 dark:bg-slate-800',
      borderClass: 'border-slate-200 dark:border-slate-700',
    };
  }

  const validHistory = (historyPrices || []).filter((p) => p > 0);
  const series = validHistory.length > 0 ? validHistory : [currentPrice];

  const lowCandidates = [lowestPrice, ...series, currentPrice].filter((p) => p > 0);
  const highCandidates = [highestPrice, originalPrice || 0, ...series, currentPrice].filter(
    (p) => p > 0
  );

  const low = Math.min(...lowCandidates);
  const high = Math.max(...highCandidates);
  const span = high - low;
  const percentileRank = span > 0 ? ((currentPrice - low) / span) * 100 : 0;

  const ewma = computeEwma(series);
  const mean = series.reduce((a, b) => a + b, 0) / series.length;
  const variance = series.reduce((acc, p) => acc + (p - mean) ** 2, 0) / series.length;
  const stdDev = Math.sqrt(variance);
  const zScore = stdDev > 1e-6 ? (currentPrice - mean) / stdDev : 0;
  const volatilityPct = mean > 0 ? (stdDev / mean) * 100 : 0;
  const ewmaDiffPct = ewma > 0 ? ((ewma - currentPrice) / ewma) * 100 : 0;
  const samples = series.length;

  // If we only have 1 price check and no MRP/range yet, be honest rather than claiming 94% Buy Now!
  if (samples <= 1 && span === 0) {
    return {
      action: 'WAIT',
      confidenceScore: 40,
      percentileRank: 0,
      ewmaPrice: currentPrice,
      volatilityPct: 0,
      badgeLabel: 'Baseline Recorded',
      reasoning: 'Single baseline check recorded. Trend confidence builds after 2+ scheduled checks.',
      colorClass: 'text-sky-700 dark:text-sky-300',
      bgClass: 'bg-sky-50 dark:bg-sky-950/60',
      borderClass: 'border-sky-200 dark:border-sky-800',
    };
  }

  if (currentPrice <= low * 1.02 || percentileRank <= 10) {
    const confidence = Math.min(96, 72 + Math.min(samples, 12) * 2);
    return {
      action: 'BUY_NOW',
      confidenceScore: confidence,
      percentileRank: Math.round(percentileRank),
      ewmaPrice: Math.round(ewma),
      volatilityPct: Number(volatilityPct.toFixed(1)),
      badgeLabel: `Buy Now · ${confidence}%`,
      reasoning:
        ewmaDiffPct > 0.5
          ? `At ${Math.round(percentileRank)}th percentile (${ewmaDiffPct.toFixed(1)}% below moving avg).`
          : `At ${Math.round(percentileRank)}th percentile near recorded floor.`,
      colorClass: 'text-emerald-700 dark:text-emerald-300',
      bgClass: 'bg-emerald-50 dark:bg-emerald-950/60',
      borderClass: 'border-emerald-200 dark:border-emerald-800',
    };
  }

  if (percentileRank <= 35 || zScore <= -0.75) {
    const confidence = Math.min(88, 65 + Math.min(samples, 10) * 2);
    return {
      action: 'GOOD_PRICE',
      confidenceScore: confidence,
      percentileRank: Math.round(percentileRank),
      ewmaPrice: Math.round(ewma),
      volatilityPct: Number(volatilityPct.toFixed(1)),
      badgeLabel: `Good Deal · ${confidence}%`,
      reasoning: `Lower third of recorded range (${Math.round(percentileRank)}th percentile).`,
      colorClass: 'text-teal-700 dark:text-teal-300',
      bgClass: 'bg-teal-50 dark:bg-teal-950/60',
      borderClass: 'border-teal-200 dark:border-teal-800',
    };
  }

  if (percentileRank <= 72) {
    const confidence = Math.min(78, 55 + Math.min(samples, 10) * 2);
    return {
      action: 'WAIT',
      confidenceScore: confidence,
      percentileRank: Math.round(percentileRank),
      ewmaPrice: Math.round(ewma),
      volatilityPct: Number(volatilityPct.toFixed(1)),
      badgeLabel: `Watch & Wait · ${confidence}%`,
      reasoning: `Mid-range (${Math.round(percentileRank)}th percentile). Set alert near ₹${Math.round(low * 1.03).toLocaleString('en-IN')}.`,
      colorClass: 'text-amber-700 dark:text-amber-300',
      bgClass: 'bg-amber-50 dark:bg-amber-950/60',
      borderClass: 'border-amber-200 dark:border-amber-800',
    };
  }

  const confidence = Math.min(85, 60 + Math.min(samples, 10) * 2);
  return {
    action: 'HOLD_PEAK',
    confidenceScore: confidence,
    percentileRank: Math.round(percentileRank),
    ewmaPrice: Math.round(ewma),
    volatilityPct: Number(volatilityPct.toFixed(1)),
    badgeLabel: 'Near Peak · Hold',
    reasoning: `At ${Math.round(percentileRank)}th percentile near peak ₹${Math.round(high).toLocaleString('en-IN')}.`,
    colorClass: 'text-rose-700 dark:text-rose-300',
    bgClass: 'bg-rose-50 dark:bg-rose-950/60',
    borderClass: 'border-rose-200 dark:border-rose-800',
  };
}
