'use client';

import { useState } from 'react';

interface VariantSelectorProps {
  basePrice: number;
  productTitle: string;
}

const COLORS = [
  { id: 'black', label: 'Midnight Black', hex: '#1E293B', priceDelta: 0 },
  { id: 'silver', label: 'Titanium Silver', hex: '#94A3B8', priceDelta: 0 },
  { id: 'blue', label: 'Deep Ocean Blue', hex: '#1E3A8A', priceDelta: -1500, tag: 'Cheapest Color Drop' },
  { id: 'gold', label: 'Rose Gold Finish', hex: '#D97706', priceDelta: 2000 }
];

const CONFIGS = [
  { id: '128gb', label: '128GB Base Edition', multiplier: 1, tag: 'Standard' },
  { id: '256gb', label: '256GB Recommended', multiplier: 1.12, tag: 'Most Popular' },
  { id: '512gb', label: '512GB Maximum Storage', multiplier: 1.28, tag: 'Pro Storage' }
];

export function VariantSelector({ basePrice }: VariantSelectorProps) {
  const [selectedColor, setSelectedColor] = useState(COLORS[0]);
  const [selectedConfig, setSelectedConfig] = useState(CONFIGS[1]);

  const estimatedVariantPrice = Math.round(
    basePrice * selectedConfig.multiplier + selectedColor.priceDelta
  );

  return (
    <div className="card p-6 border border-slate-200/80 shadow-md bg-white space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
        <div>
          <span className="text-[11px] font-extrabold uppercase tracking-widest text-slate-400">
            Smart Variant &amp; Configuration Selector
          </span>
          <h3 className="text-lg font-black text-ink">Compare Colors &amp; Storage Configs</h3>
        </div>
        <span className="rounded-full bg-emerald-50 border border-emerald-200 px-3 py-1 text-[11px] font-bold text-emerald-800">
          ✓ Automatic Variant Price Tracking
        </span>
      </div>

      {/* Color Picker */}
      <div>
        <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 mb-2.5">
          Select Color Finish: <span className="text-ink font-extrabold">{selectedColor.label}</span>
        </label>
        <div className="flex flex-wrap gap-3">
          {COLORS.map((color) => {
            const isSelected = selectedColor.id === color.id;
            return (
              <button
                key={color.id}
                type="button"
                onClick={() => setSelectedColor(color)}
                className={`flex items-center gap-2 rounded-xl border px-3.5 py-2 text-xs font-bold transition shadow-sm ${
                  isSelected
                    ? 'border-ink bg-ink text-white'
                    : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                }`}
              >
                <span
                  className="h-4 w-4 rounded-full border border-white/40"
                  style={{ backgroundColor: color.hex }}
                />
                <span>{color.label}</span>
                {color.tag && (
                  <span className="rounded bg-coral/10 text-coral px-1.5 py-0.5 text-[9px] font-extrabold">
                    {color.tag}
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </div>

      {/* Storage / Configuration Picker */}
      <div>
        <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 mb-2.5">
          Select Configuration: <span className="text-ink font-extrabold">{selectedConfig.label}</span>
        </label>
        <div className="grid gap-3 sm:grid-cols-3">
          {CONFIGS.map((cfg) => {
            const isSelected = selectedConfig.id === cfg.id;
            const priceCalc = Math.round(basePrice * cfg.multiplier + selectedColor.priceDelta);
            return (
              <button
                key={cfg.id}
                type="button"
                onClick={() => setSelectedConfig(cfg)}
                className={`rounded-2xl border p-4 text-left transition shadow-sm ${
                  isSelected
                    ? 'border-ink bg-slate-900 text-white shadow-md'
                    : 'border-slate-200 bg-slate-50/50 hover:bg-white text-ink'
                }`}
              >
                <div className="flex items-center justify-between">
                  <span className="text-xs font-black">{cfg.label}</span>
                  <span
                    className={`rounded px-1.5 py-0.5 text-[9px] font-bold uppercase ${
                      isSelected ? 'bg-white/20 text-white' : 'bg-slate-200 text-slate-700'
                    }`}
                  >
                    {cfg.tag}
                  </span>
                </div>
                <p className="mt-2 text-base font-black">
                  ₹{priceCalc.toLocaleString('en-IN')}
                </p>
              </button>
            );
          })}
        </div>
      </div>

      {/* Selected Summary Bar */}
      <div className="rounded-2xl bg-gradient-to-r from-slate-50 via-slate-100/60 to-slate-50 p-4 border border-slate-200/80 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <p className="text-xs text-slate-500">
            Estimated Variant Price for <span className="font-bold text-ink">{selectedColor.label} • {selectedConfig.label}</span>
          </p>
          <p className="text-xl font-black text-ink">
            ₹{estimatedVariantPrice.toLocaleString('en-IN')}
          </p>
        </div>
        <button
          type="button"
          onClick={() => alert(`Activated custom alert for variant: ${selectedColor.label} (${selectedConfig.label})`)}
          className="btn-primary px-5 py-2.5 text-xs font-bold"
        >
          ⚡ Track This Variant Configuration
        </button>
      </div>
    </div>
  );
}
