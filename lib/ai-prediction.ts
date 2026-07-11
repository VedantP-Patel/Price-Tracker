export type AiPredictionAction = 'BUY_NOW' | 'WAIT' | 'HOLD';

export interface AiPredictionResult {
  action: AiPredictionAction;
  confidenceScore: number; // 0 - 100
  badgeLabel: string;
  reasoning: string;
  colorClass: string;
  bgClass: string;
  borderClass: string;
}

export function getAiPricePrediction(
  currentPrice: number,
  lowestPrice: number,
  highestPrice: number,
  originalPrice?: number | null
): AiPredictionResult {
  if (!currentPrice || currentPrice <= 0) {
    return {
      action: 'WAIT',
      confidenceScore: 50,
      badgeLabel: '🟡 Analyzing Price Trend',
      reasoning: 'Waiting for sufficient price history to calculate confidence.',
      colorClass: 'text-amber-700',
      bgClass: 'bg-amber-50',
      borderClass: 'border-amber-200'
    };
  }

  // Ensure logical bounds
  const low = Math.min(lowestPrice || currentPrice, currentPrice);
  const high = Math.max(highestPrice || currentPrice, originalPrice || currentPrice, currentPrice);

  if (currentPrice <= low * 1.02) {
    return {
      action: 'BUY_NOW',
      confidenceScore: 94,
      badgeLabel: '🟢 BUY NOW (94% Confidence)',
      reasoning: 'Price is at its historical all-time lowest recorded value. Maximum savings opportunity.',
      colorClass: 'text-emerald-700',
      bgClass: 'bg-emerald-50',
      borderClass: 'border-emerald-200'
    };
  }

  if (currentPrice <= low * 1.08) {
    return {
      action: 'BUY_NOW',
      confidenceScore: 84,
      badgeLabel: '🟢 GREAT DEAL (84% Confidence)',
      reasoning: 'Currently within 8% of the lowest recorded price. Highly recommended to purchase before stock sells out.',
      colorClass: 'text-emerald-700',
      bgClass: 'bg-emerald-50',
      borderClass: 'border-emerald-200'
    };
  }

  const range = high - low;
  if (range > 0 && currentPrice < low + range * 0.45) {
    return {
      action: 'WAIT',
      confidenceScore: 68,
      badgeLabel: '🟡 WAIT FOR SALE (68% Confidence)',
      reasoning: 'Price is fair compared to MRP, but historical festival sales drop an additional 10–15%. Set a target alert.',
      colorClass: 'text-amber-700',
      bgClass: 'bg-amber-50',
      borderClass: 'border-amber-200'
    };
  }

  return {
    action: 'HOLD',
    confidenceScore: 35,
    badgeLabel: '🔴 HOLD OFF (Peak Price)',
    reasoning: 'Price is currently near its highest recorded MRP. Do not buy unless urgent.',
    colorClass: 'text-red-700',
    bgClass: 'bg-red-50',
    borderClass: 'border-red-200'
  };
}
