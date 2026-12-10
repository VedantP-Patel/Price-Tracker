import { describe, expect, it } from 'vitest';
import { getAiPricePrediction } from '@/lib/ai-prediction';
import { sanitizeCsvCell } from '@/lib/csv';

describe('statistical price intelligence & CSV sanitization', () => {
  it('reports Baseline Recorded instead of false 94% Buy Now on a single check', () => {
    const res = getAiPricePrediction(25000, 25000, 25000, null, [25000]);
    expect(res.badgeLabel).toBe('Baseline Recorded');
    expect(res.confidenceScore).toBe(40);
  });

  it('reports BUY_NOW when current price is at lowest of multi-point history', () => {
    const res = getAiPricePrediction(24989, 24989, 34990, 34990, [34990, 31000, 27500, 24989]);
    expect(res.action).toBe('BUY_NOW');
    expect(res.percentileRank).toBe(0);
    expect(res.ewmaPrice).toBeGreaterThan(24989);
  });

  it('neutralizes formula injection characters in CSV exports', () => {
    expect(sanitizeCsvCell('=CMD|"/C calc"!A0')).toBe('"\'=CMD|""/C calc""!A0"');
    expect(sanitizeCsvCell('+SUM(A1:A2)')).toBe('"\'+SUM(A1:A2)"');
    expect(sanitizeCsvCell('Sony "XM5" Headphones')).toBe('"Sony ""XM5"" Headphones"');
  });
});
