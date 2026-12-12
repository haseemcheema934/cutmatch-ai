'use client';

import { useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  ThumbsUp,
  ThumbsDown,
  Star,
  ShieldAlert,
  Scissors,
  Sparkles,
  Loader2,
} from 'lucide-react';
import ConfidenceGauge from '@/components/ConfidenceGauge';
import BarberInstructionCard from '@/components/BarberInstructionCard';

export default function ScanResultsPanel({
  scan,
  defaultLanguage = 'en',
  onScanUpdated,
}) {
  const [updatingField, setUpdatingField] = useState(null);
  const [feedbackError, setFeedbackError] = useState('');

  if (!scan) return null;

  const isLowConfidence = Number(scan.confidence) < 60;

  const patchFeedback = async (payload, fieldName) => {
    setUpdatingField(fieldName);
    setFeedbackError('');
    try {
      const res = await fetch(`/api/scans/${scan.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok) {
        setFeedbackError(data.error || 'Could not save feedback.');
        return;
      }
      if (onScanUpdated && data.scan) {
        onScanUpdated(data.scan);
      }
    } catch {
      setFeedbackError('Network error while saving feedback.');
    } finally {
      setUpdatingField(null);
    }
  };

  const hasRatios =
    scan.ratios &&
    (scan.ratios.forehead != null ||
      scan.ratios.cheekbone != null ||
      scan.ratios.jaw != null ||
      scan.ratios.lengthToWidth != null);

  return (
    <div className="space-y-6">
      {/* Low-Confidence Warning Banner */}
      {isLowConfidence && (
        <div
          role="alert"
          className="flex items-start gap-3 rounded-2xl border border-amber-400/35 bg-amber-500/10 p-4 text-amber-100"
        >
          <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-amber-400" />
          <div className="text-sm">
            <p className="font-semibold text-amber-300">
              Low Confidence Score ({scan.confidence}%)
            </p>
            <p className="mt-1 text-amber-200/90">
              Lighting, angle, or hair covering the forehead may have reduced geometric
              precision. For best results, retake in even front-facing light with your
              camera at eye level.
            </p>
          </div>
        </div>
      )}

      {/* Diagnostic Header Card */}
      <div className="glass-card p-5 sm:p-6">
        <div className="flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-4">
            {scan.imageUrl && (
              <img
                src={scan.imageUrl}
                alt={`Scanned portrait for ${scan.faceShape} face shape`}
                className="h-20 w-20 shrink-0 rounded-2xl border border-white/15 object-cover"
              />
            )}
            <div>
              <span className="font-mono text-[11px] uppercase tracking-widest text-cyan-400">
                Detected Face Shape
              </span>
              <div className="mt-1 flex flex-wrap items-center gap-2.5">
                <span className="inline-flex items-center rounded-full border border-emerald-400/40 bg-emerald-500/15 px-3.5 py-1 font-display text-xl font-bold text-emerald-300 shadow-glow-emerald">
                  {scan.faceShape}
                </span>
                <span className="font-mono text-xs text-slate-400">
                  {scan.modelVersion || 'gemini-2.5-flash'}
                </span>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-4 self-start sm:self-center">
            <ConfidenceGauge confidence={scan.confidence} />
          </div>
        </div>

        {/* Proportion Summary */}
        <div className="mt-5 rounded-xl border border-white/10 bg-[#10131A]/75 p-4">
          <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">
            Facial Proportion Summary
          </p>
          <p className="mt-1.5 text-sm leading-relaxed text-slate-200">
            {scan.proportionSummary}
          </p>

          {hasRatios && (
            <div className="mt-4 grid grid-cols-2 gap-2.5 sm:grid-cols-4">
              {scan.ratios.forehead != null && (
                <div className="rounded-lg border border-white/10 bg-white/5 px-3 py-2">
                  <span className="block text-[10px] uppercase text-slate-400">Forehead</span>
                  <span className="font-mono text-sm font-semibold tabular-nums text-white">
                    {scan.ratios.forehead}
                  </span>
                </div>
              )}
              {scan.ratios.cheekbone != null && (
                <div className="rounded-lg border border-white/10 bg-white/5 px-3 py-2">
                  <span className="block text-[10px] uppercase text-slate-400">Cheekbone</span>
                  <span className="font-mono text-sm font-semibold tabular-nums text-cyan-300">
                    {scan.ratios.cheekbone}
                  </span>
                </div>
              )}
              {scan.ratios.jaw != null && (
                <div className="rounded-lg border border-white/10 bg-white/5 px-3 py-2">
                  <span className="block text-[10px] uppercase text-slate-400">Jawline</span>
                  <span className="font-mono text-sm font-semibold tabular-nums text-emerald-300">
                    {scan.ratios.jaw}
                  </span>
                </div>
              )}
              {scan.ratios.lengthToWidth != null && (
                <div className="rounded-lg border border-white/10 bg-white/5 px-3 py-2">
                  <span className="block text-[10px] uppercase text-slate-400">L:W Ratio</span>
                  <span className="font-mono text-sm font-semibold tabular-nums text-white">
                    {scan.ratios.lengthToWidth} : 1
                  </span>
                </div>
              )}
            </div>
          )}
        </div>

        {/* Interactive Feedback Row: Accuracy + Mark as Tried + Star Rating */}
        <div className="mt-5 flex flex-col gap-4 border-t border-white/10 pt-5 lg:flex-row lg:items-center lg:justify-between">
          {/* Was this accurate? */}
          <div className="flex flex-wrap items-center gap-2.5">
            <span className="text-xs font-medium text-slate-300">
              Was this accurate?
            </span>
            <button
              type="button"
              disabled={updatingField === 'wasAccurate'}
              onClick={() => patchFeedback({ wasAccurate: true }, 'wasAccurate')}
              className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-semibold transition-all ${
                scan.wasAccurate === true
                  ? 'border-emerald-400 bg-emerald-500/20 text-emerald-300'
                  : 'border-white/10 bg-white/5 text-slate-300 hover:border-white/25 hover:bg-white/10'
              }`}
            >
              <ThumbsUp className="h-3.5 w-3.5" />
              Yes
            </button>
            <button
              type="button"
              disabled={updatingField === 'wasAccurate'}
              onClick={() => patchFeedback({ wasAccurate: false }, 'wasAccurate')}
              className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-semibold transition-all ${
                scan.wasAccurate === false
                  ? 'border-red-400 bg-red-500/20 text-red-300'
                  : 'border-white/10 bg-white/5 text-slate-300 hover:border-white/25 hover:bg-white/10'
              }`}
            >
              <ThumbsDown className="h-3.5 w-3.5" />
              No
            </button>
          </div>

          {/* Mark as Tried + Star Rating */}
          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              disabled={updatingField === 'isTried'}
              onClick={() => patchFeedback({ isTried: !scan.isTried }, 'isTried')}
              className={`inline-flex items-center gap-1.5 rounded-full border px-3.5 py-1.5 text-xs font-semibold transition-all ${
                scan.isTried
                  ? 'border-emerald-400/50 bg-emerald-500/20 text-emerald-300 shadow-glow-emerald'
                  : 'border-white/15 bg-white/5 text-slate-200 hover:border-emerald-400/40 hover:bg-emerald-500/10'
              }`}
            >
              {updatingField === 'isTried' ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <CheckCircle2 className="h-3.5 w-3.5" />
              )}
              {scan.isTried ? 'Marked as Tried' : 'Mark as Tried'}
            </button>

            <div className="flex items-center gap-1 rounded-full border border-white/10 bg-white/5 px-3 py-1.5">
              <span className="mr-1 text-[11px] text-slate-400">Rate:</span>
              {[1, 2, 3, 4, 5].map((starValue) => {
                const active = (scan.userRating || 0) >= starValue;
                return (
                  <button
                    key={starValue}
                    type="button"
                    disabled={updatingField === 'userRating'}
                    aria-label={`Rate ${starValue} out of 5 stars`}
                    onClick={() =>
                      patchFeedback({ userRating: starValue }, 'userRating')
                    }
                    className="p-0.5 transition-transform hover:scale-110"
                  >
                    <Star
                      className={`h-4 w-4 ${
                        active
                          ? 'fill-amber-400 text-amber-400'
                          : 'text-slate-500 hover:text-amber-300'
                      }`}
                    />
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {feedbackError && (
          <p className="mt-3 text-xs text-red-400">{feedbackError}</p>
        )}
      </div>

      {/* Top Hairstyles */}
      <section>
        <div className="mb-3 flex items-center gap-2">
          <Scissors className="h-4 w-4 text-emerald-400" />
          <h3 className="font-display text-lg font-semibold text-white">
            Top Recommended Hairstyles
          </h3>
        </div>
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
          {scan.hairstyles?.map((style, idx) => (
            <BarberInstructionCard
              key={`${style.name}-${idx}`}
              item={style}
              badgeLabel={`Hairstyle #${idx + 1}`}
              variant="hairstyle"
              defaultLanguage={defaultLanguage}
            />
          ))}
        </div>
      </section>

      {/* Beard / Styling */}
      {scan.beardOrStyling?.length > 0 && (
        <section>
          <div className="mb-3 flex items-center gap-2">
            <Sparkles className="h-4 w-4 text-cyan-400" />
            <h3 className="font-display text-lg font-semibold text-white">
              Beard &amp; Personal Styling
            </h3>
          </div>
          <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
            {scan.beardOrStyling.map((item, idx) => (
              <BarberInstructionCard
                key={`${item.name}-${idx}`}
                item={item}
                badgeLabel={`Styling #${idx + 1}`}
                variant="beard"
                defaultLanguage={defaultLanguage}
              />
            ))}
          </div>
        </section>
      )}

      {/* Red-tinted Styles to Avoid Card */}
      {scan.avoidStyles?.length > 0 && (
        <section className="rounded-2xl border border-red-500/30 bg-red-500/[0.08] p-5 backdrop-blur-md">
          <div className="flex items-center gap-2 text-red-300">
            <ShieldAlert className="h-5 w-5 text-red-400" />
            <h3 className="font-display text-lg font-semibold text-red-200">
              Styles to Avoid
            </h3>
          </div>
          <p className="mt-1 text-xs text-red-200/75">
            These silhouettes tend to work against your detected {scan.faceShape} facial
            proportions:
          </p>
          <ul className="mt-3.5 space-y-2">
            {scan.avoidStyles.map((avoid, idx) => (
              <li
                key={idx}
                className="flex items-start gap-2.5 rounded-xl border border-red-500/20 bg-red-950/30 px-3.5 py-2.5 text-sm text-red-100"
              >
                <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-red-400" />
                <span>{avoid}</span>
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}
