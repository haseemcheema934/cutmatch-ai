'use client';

import { useEffect, useState } from 'react';
import { Copy, Check, Scissors, Sparkles } from 'lucide-react';

export default function BarberInstructionCard({
  item,
  badgeLabel,
  variant = 'hairstyle',
  defaultLanguage = 'en',
}) {
  const [lang, setLang] = useState(defaultLanguage === 'ur' ? 'ur' : 'en');
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    setLang(defaultLanguage === 'ur' ? 'ur' : 'en');
  }, [defaultLanguage]);

  const instructionText =
    lang === 'ur' ? item.barberInstructionsUr : item.barberInstructionsEn;

  const handleCopy = async () => {
    const formatted = `${item.name} (${lang === 'ur' ? 'Roman Urdu' : 'English'}):\n${instructionText}`;
    try {
      await navigator.clipboard.writeText(formatted);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Fallback for restricted clipboard contexts
      const textarea = document.createElement('textarea');
      textarea.value = formatted;
      document.body.appendChild(textarea);
      textarea.select();
      document.execCommand('copy');
      document.body.removeChild(textarea);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  const isBeard = variant === 'beard';

  return (
    <div className="glass-card flex flex-col justify-between p-5 transition-colors hover:border-white/20">
      <div>
        <div className="flex flex-wrap items-start justify-between gap-2">
          <div className="flex items-center gap-2">
            <span
              className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border ${
                isBeard
                  ? 'border-cyan-400/30 bg-cyan-500/15 text-cyan-300'
                  : 'border-emerald-400/30 bg-emerald-500/15 text-emerald-300'
              }`}
            >
              {isBeard ? (
                <Sparkles className="h-4 w-4" />
              ) : (
                <Scissors className="h-4 w-4" />
              )}
            </span>
            <div>
              {badgeLabel && (
                <span
                  className={`block font-mono text-[10px] uppercase tracking-wider ${
                    isBeard ? 'text-cyan-400' : 'text-emerald-400'
                  }`}
                >
                  {badgeLabel}
                </span>
              )}
              <h4 className="font-display text-base font-semibold text-white">
                {item.name}
              </h4>
            </div>
          </div>
        </div>

        <p className="mt-3 text-sm leading-relaxed text-slate-300">
          {item.whyItSuits}
        </p>
      </div>

      {/* Interactive Barber Instruction Box */}
      <div className="mt-4 rounded-xl border border-white/10 bg-[#10131A]/90 p-3.5">
        <div className="flex flex-wrap items-center justify-between gap-2 pb-2.5 border-b border-white/10">
          <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
            Barber Instructions
          </span>
          <div className="flex items-center gap-2">
            <div className="inline-flex rounded-full border border-white/10 bg-white/5 p-0.5 text-[11px]">
              <button
                type="button"
                onClick={() => setLang('en')}
                className={`rounded-full px-2.5 py-0.5 font-medium transition-colors ${
                  lang === 'en'
                    ? 'bg-emerald-500 text-slate-950 font-semibold'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                English
              </button>
              <button
                type="button"
                onClick={() => setLang('ur')}
                className={`rounded-full px-2.5 py-0.5 font-medium transition-colors ${
                  lang === 'ur'
                    ? 'bg-cyan-500 text-slate-950 font-semibold'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                Roman Urdu
              </button>
            </div>

            <button
              type="button"
              onClick={handleCopy}
              className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-1 text-[11px] font-semibold transition-all ${
                copied
                  ? 'border-emerald-400/50 bg-emerald-500/20 text-emerald-300'
                  : 'border-white/10 bg-white/5 text-slate-300 hover:border-white/25 hover:bg-white/10 hover:text-white'
              }`}
            >
              {copied ? (
                <>
                  <Check className="h-3 w-3" />
                  Copied
                </>
              ) : (
                <>
                  <Copy className="h-3 w-3" />
                  Copy
                </>
              )}
            </button>
          </div>
        </div>

        <p className="mt-2.5 font-mono text-xs leading-relaxed text-slate-200 whitespace-pre-line">
          {instructionText}
        </p>
      </div>
    </div>
  );
}
