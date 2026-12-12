'use client';

export default function ConfidenceGauge({ confidence = 0, size = 88 }) {
  const clamped = Math.max(0, Math.min(100, Math.round(confidence)));
  const strokeWidth = 7;
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const dashOffset = circumference - (clamped / 100) * circumference;

  const strokeColor =
    clamped < 60 ? '#F59E0B' : clamped >= 80 ? '#10B981' : '#06B6D4';

  const textColor =
    clamped < 60
      ? 'text-amber-300'
      : clamped >= 80
      ? 'text-emerald-300'
      : 'text-cyan-300';

  return (
    <div
      className="relative inline-flex shrink-0 items-center justify-center"
      style={{ width: size, height: size }}
    >
      <svg className="-rotate-90" width={size} height={size} viewBox={`0 0 ${size} ${size}`}>
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke="rgba(255, 255, 255, 0.1)"
          strokeWidth={strokeWidth}
        />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke={strokeColor}
          strokeWidth={strokeWidth}
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={dashOffset}
          className="transition-all duration-500 ease-out"
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center">
        <span className={`font-mono text-lg font-bold tabular-nums ${textColor}`}>
          {clamped}%
        </span>
        <span className="text-[9px] uppercase tracking-wider text-slate-400">
          Match
        </span>
      </div>
    </div>
  );
}
