'use client';

import { useState } from 'react';
import { Scissors, Sparkles } from 'lucide-react';

const SHAPE_PRESETS = {
  Oval: {
    confidence: 94,
    forehead: '13.4 cm',
    cheekbone: '14.2 cm',
    jaw: '11.2 cm',
    lwRatio: '1.46 : 1',
    topCut: 'Textured Crop + Low Taper',
    guardSpec: '#1.5 (4.5 mm) sides · 2" textured scissor top',
    urduSnippet: 'Sides par 1.5 number low taper fade, upar se 2 inch textured scissor cut.',
    path: 'M100,24 C142,24 162,62 160,108 C158,156 134,194 100,198 C66,194 42,156 40,108 C38,62 58,24 100,24 Z',
  },
  Square: {
    confidence: 91,
    forehead: '14.1 cm',
    cheekbone: '14.4 cm',
    jaw: '13.8 cm',
    lwRatio: '1.18 : 1',
    topCut: 'Side-Swept Textured Quiff',
    guardSpec: '#2 (6 mm) scissor taper · 2.5" layered crown',
    urduSnippet: 'Sides par 2 number clean taper, upar se 2.5 inch layering aur natural volume.',
    path: 'M52,32 L148,32 C158,34 160,56 160,112 L156,164 C154,180 132,192 100,194 C68,192 46,180 44,164 L40,112 C40,56 42,34 52,32 Z',
  },
  Round: {
    confidence: 89,
    forehead: '13.6 cm',
    cheekbone: '15.0 cm',
    jaw: '12.6 cm',
    lwRatio: '1.08 : 1',
    topCut: 'High Skin Fade + Angular Fringe',
    guardSpec: '#0.5 to #2 high fade · 3" vertical volume on top',
    urduSnippet: 'Sides par 0.5 se 2 number high fade, upar se height rakh kar vertical texture dein.',
    path: 'M100,32 C146,32 166,70 166,112 C166,158 140,192 100,192 C60,192 34,158 34,112 C34,70 54,32 100,32 Z',
  },
  Diamond: {
    confidence: 92,
    forehead: '12.1 cm',
    cheekbone: '14.8 cm',
    jaw: '10.6 cm',
    lwRatio: '1.41 : 1',
    topCut: 'Medium Layered Curtain Fringe',
    guardSpec: 'Scissor-only sides (#4 eq.) · soft forehead framing',
    urduSnippet: 'Sides machine se zyada tight na karein, scissor se medium layers aur forehead framing rakhein.',
    path: 'M100,22 L140,52 L166,108 L134,164 L100,198 L66,164 L34,108 L60,52 Z',
  },
};

export default function ProportionPreviewCard() {
  const [selectedShape, setSelectedShape] = useState('Oval');
  const [lang, setLang] = useState('en');
  const data = SHAPE_PRESETS[selectedShape];

  const radius = 32;
  const circumference = 2 * Math.PI * radius;
  const dashOffset = circumference - (data.confidence / 100) * circumference;

  return (
    <div className="glass-card relative overflow-hidden p-5 sm:p-6 shadow-glow-cyan">
      {/* Subtle diagnostic scan grid */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 opacity-20"
        style={{
          backgroundImage:
            'radial-gradient(circle at 1px 1px, rgba(76, 215, 246, 0.35) 1px, transparent 0)',
          backgroundSize: '20px 20px',
        }}
      />

      <div className="relative z-10">
        {/* Header */}
        <div className="flex flex-wrap items-center justify-between gap-2 pb-4 border-b border-white/10">
          <div className="flex items-center gap-2">
            <span className="h-2 w-2 rounded-full bg-emerald-400 animate-pulse" />
            <span className="font-mono text-xs uppercase tracking-wider text-emerald-300">
              Live Proportion Telemetry
            </span>
          </div>
          <div className="flex flex-wrap gap-1">
            {Object.keys(SHAPE_PRESETS).map((shape) => (
              <button
                key={shape}
                type="button"
                onClick={() => setSelectedShape(shape)}
                className={`rounded-full px-2.5 py-1 text-xs font-medium transition-all duration-150 ${
                  selectedShape === shape
                    ? 'bg-emerald-500 text-slate-950 font-semibold'
                    : 'bg-white/5 text-slate-400 hover:bg-white/10 hover:text-white'
                }`}
              >
                {shape}
              </button>
            ))}
          </div>
        </div>

        {/* Biometric SVG + Radial Confidence */}
        <div className="mt-5 grid grid-cols-1 gap-5 sm:grid-cols-2 items-center">
          <div className="relative flex items-center justify-center rounded-xl border border-white/10 bg-[#10131A]/80 p-4">
            <svg
              viewBox="0 0 200 220"
              className="h-44 w-44"
              role="img"
              aria-label={`${selectedShape} face shape biometric geometry preview`}
            >
              {/* Axis lines */}
              <line
                x1="100"
                y1="14"
                x2="100"
                y2="208"
                stroke="rgba(6, 182, 212, 0.35)"
                strokeDasharray="4 4"
              />
              <line
                x1="34"
                y1="62"
                x2="166"
                y2="62"
                stroke="rgba(16, 185, 129, 0.35)"
                strokeDasharray="3 3"
              />
              <line
                x1="28"
                y1="108"
                x2="172"
                y2="108"
                stroke="rgba(6, 182, 212, 0.55)"
                strokeDasharray="3 3"
              />
              <line
                x1="44"
                y1="162"
                x2="156"
                y2="162"
                stroke="rgba(16, 185, 129, 0.35)"
                strokeDasharray="3 3"
              />

              {/* Face Contour */}
              <path
                d={data.path}
                fill="rgba(16, 185, 129, 0.09)"
                stroke="#4EDEA3"
                strokeWidth="2.2"
                className="transition-all duration-300"
              />

              {/* Key Landmark Nodes */}
              <circle cx="100" cy="24" r="3" fill="#4CD7F6" />
              <circle cx="42" cy="108" r="3" fill="#4CD7F6" />
              <circle cx="158" cy="108" r="3" fill="#4CD7F6" />
              <circle cx="100" cy="196" r="3" fill="#4EDEA3" />
            </svg>
            <span className="absolute bottom-2.5 left-3 rounded-md bg-black/50 px-2 py-0.5 font-mono text-[10px] text-cyan-300">
              L:W {data.lwRatio}
            </span>
          </div>

          <div className="space-y-3.5">
            <div className="flex items-center gap-4">
              <div className="relative h-20 w-20 shrink-0">
                <svg className="h-20 w-20 -rotate-90" viewBox="0 0 80 80">
                  <circle
                    cx="40"
                    cy="40"
                    r={radius}
                    fill="none"
                    stroke="rgba(255,255,255,0.1)"
                    strokeWidth="6"
                  />
                  <circle
                    cx="40"
                    cy="40"
                    r={radius}
                    fill="none"
                    stroke="#10B981"
                    strokeWidth="6"
                    strokeLinecap="round"
                    strokeDasharray={circumference}
                    strokeDashoffset={dashOffset}
                    className="transition-all duration-500"
                  />
                </svg>
                <div className="absolute inset-0 flex flex-col items-center justify-center">
                  <span className="font-mono text-lg font-bold tabular-nums text-white">
                    {data.confidence}%
                  </span>
                </div>
              </div>
              <div>
                <p className="text-xs uppercase tracking-wider text-slate-400">
                  Detected Face Shape
                </p>
                <p className="font-display text-2xl font-bold text-emerald-400">
                  {selectedShape}
                </p>
                <p className="text-xs text-cyan-300">Confidence Score Verified</p>
              </div>
            </div>

            <div className="grid grid-cols-3 gap-2">
              <div className="rounded-xl border border-white/10 bg-white/5 p-2.5 text-center">
                <p className="text-[10px] uppercase text-slate-400">Forehead</p>
                <p className="mt-0.5 font-mono text-xs font-semibold tabular-nums text-slate-100">
                  {data.forehead}
                </p>
              </div>
              <div className="rounded-xl border border-white/10 bg-white/5 p-2.5 text-center">
                <p className="text-[10px] uppercase text-slate-400">Cheek</p>
                <p className="mt-0.5 font-mono text-xs font-semibold tabular-nums text-cyan-300">
                  {data.cheekbone}
                </p>
              </div>
              <div className="rounded-xl border border-white/10 bg-white/5 p-2.5 text-center">
                <p className="text-[10px] uppercase text-slate-400">Jawline</p>
                <p className="mt-0.5 font-mono text-xs font-semibold tabular-nums text-emerald-300">
                  {data.jaw}
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* Sample Barber Output */}
        <div className="mt-5 rounded-xl border border-emerald-400/20 bg-emerald-500/[0.06] p-3.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2 text-xs font-semibold text-emerald-300">
              <Scissors className="h-3.5 w-3.5" />
              <span>Top Match: {data.topCut}</span>
            </div>
            <div className="inline-flex rounded-full border border-white/10 bg-black/30 p-0.5 text-[11px]">
              <button
                type="button"
                onClick={() => setLang('en')}
                className={`rounded-full px-2.5 py-0.5 font-medium transition-colors ${
                  lang === 'en' ? 'bg-emerald-500 text-slate-950' : 'text-slate-400'
                }`}
              >
                English
              </button>
              <button
                type="button"
                onClick={() => setLang('ur')}
                className={`rounded-full px-2.5 py-0.5 font-medium transition-colors ${
                  lang === 'ur' ? 'bg-cyan-500 text-slate-950' : 'text-slate-400'
                }`}
              >
                Roman Urdu
              </button>
            </div>
          </div>
          <p className="mt-2 font-mono text-xs leading-relaxed text-slate-200">
            {lang === 'en' ? data.guardSpec : data.urduSnippet}
          </p>
        </div>

        <div className="mt-3 flex items-center justify-between text-[11px] text-slate-400">
          <span className="inline-flex items-center gap-1">
            <Sparkles className="h-3 w-3 text-cyan-400" />
            Interactive demo · Click a face shape above
          </span>
          <span className="font-mono text-emerald-400">Gemini Vision</span>
        </div>
      </div>
    </div>
  );
}
