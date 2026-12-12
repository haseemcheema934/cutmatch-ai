'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import {
  ScanFace,
  Sparkles,
  CheckCircle2,
  Star,
  Activity,
  ArrowRight,
  Clock,
  Loader2,
  Lock,
  AlertCircle,
} from 'lucide-react';
import { useAuth } from '@/components/AuthProvider';

export default function DashboardPage() {
  const { user } = useAuth();
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!user) {
      setLoading(false);
      return;
    }

    let cancelled = false;
    setLoading(true);
    setError('');

    fetch('/api/stats', { cache: 'no-store' })
      .then(async (res) => {
        const data = await res.json();
        if (!res.ok) throw new Error(data.error || 'Failed to load dashboard stats.');
        return data.stats;
      })
      .then((data) => {
        if (!cancelled) setStats(data);
      })
      .catch((err) => {
        if (!cancelled) setError(err.message);
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [user]);

  if (!user) {
    return (
      <div className="mx-auto max-w-xl px-4 py-16">
        <div className="glass-card p-8 text-center">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl border border-emerald-400/30 bg-emerald-500/15 text-emerald-400">
            <Lock className="h-6 w-6" />
          </div>
          <h1 className="mt-4 font-display text-2xl font-bold text-white">
            Sign In to View Your Dashboard
          </h1>
          <p className="mt-2 text-sm text-slate-400">
            Track your face-shape scans, daily scan quota, tried haircuts, and average
            satisfaction ratings.
          </p>
          <div className="mt-6 flex flex-col justify-center gap-3 sm:flex-row">
            <Link href="/login" className="btn-primary">
              Sign In
            </Link>
            <Link href="/register" className="btn-secondary">
              Create Account
            </Link>
          </div>
        </div>
      </div>
    );
  }

  const dailyUsed = stats?.dailyScansUsed ?? 0;
  const dailyLimit = stats?.dailyLimit ?? 10;
  const quotaPct = Math.min(100, Math.round((dailyUsed / dailyLimit) * 100));

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8 space-y-8">
      {/* Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="font-mono text-xs uppercase tracking-widest text-cyan-400">
            Personal Telemetry
          </p>
          <h1 className="mt-1 font-display text-2xl font-bold text-white sm:text-3xl">
            Welcome back, {user.name}
          </h1>
          <p className="mt-1 text-sm text-slate-400">
            Here is your grooming analysis overview and daily Scan Quota status.
          </p>
        </div>

        <Link href="/scan" className="btn-primary self-start sm:self-auto">
          <ScanFace className="h-4 w-4" />
          New Face Scan
        </Link>
      </div>

      {error && (
        <div className="flex items-start gap-2.5 rounded-xl border border-red-500/35 bg-red-500/10 p-4 text-sm text-red-200">
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-red-400" />
          <span>{error}</span>
        </div>
      )}

      {loading ? (
        <div className="glass-card flex min-h-[280px] items-center justify-center">
          <Loader2 className="h-7 w-7 animate-spin text-emerald-400" />
        </div>
      ) : (
        <>
          {/* 4 KPI Cards */}
          <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <div className="glass-card p-5">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                  Total Scans
                </span>
                <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-500/15 text-emerald-400">
                  <Activity className="h-4 w-4" />
                </span>
              </div>
              <p className="mt-3 font-mono text-3xl font-bold tabular-nums text-white">
                {stats?.totalScans ?? 0}
              </p>
              <p className="mt-1 text-xs text-slate-400">All-time AI analyses</p>
            </div>

            <div className="glass-card p-5">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                  Top Face Shape
                </span>
                <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-cyan-500/15 text-cyan-400">
                  <Sparkles className="h-4 w-4" />
                </span>
              </div>
              <p className="mt-3 font-display text-3xl font-bold text-emerald-300">
                {stats?.mostCommonFaceShape || '—'}
              </p>
              <p className="mt-1 text-xs text-slate-400">Most frequently detected</p>
            </div>

            <div className="glass-card p-5">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                  Looks Tried
                </span>
                <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-500/15 text-emerald-400">
                  <CheckCircle2 className="h-4 w-4" />
                </span>
              </div>
              <p className="mt-3 font-mono text-3xl font-bold tabular-nums text-white">
                {stats?.triedLooksCount ?? 0}
              </p>
              <p className="mt-1 text-xs text-slate-400">Marked tried at barbershop</p>
            </div>

            <div className="glass-card p-5">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                  Average Rating
                </span>
                <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-amber-500/15 text-amber-400">
                  <Star className="h-4 w-4" />
                </span>
              </div>
              <p className="mt-3 font-mono text-3xl font-bold tabular-nums text-white">
                {stats?.averageRating != null ? `${stats.averageRating} / 5` : '—'}
              </p>
              <p className="mt-1 text-xs text-slate-400">
                {stats?.ratedCount
                  ? `Across ${stats.ratedCount} rated scan${stats.ratedCount === 1 ? '' : 's'}`
                  : 'Rate a scan to track quality'}
              </p>
            </div>
          </section>

          {/* Daily Scan Quota Progress Bar */}
          <section className="glass-card p-6">
            <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <h2 className="font-display text-lg font-semibold text-white">
                  Daily Scan Quota
                </h2>
                <p className="text-xs text-slate-400">
                  Each account includes up to {dailyLimit} AI face scans per UTC day.
                </p>
              </div>
              <div className="font-mono text-lg font-bold tabular-nums text-white">
                <span
                  className={
                    dailyUsed >= dailyLimit ? 'text-red-400' : 'text-emerald-400'
                  }
                >
                  {dailyUsed}
                </span>{' '}
                <span className="text-slate-500">/ {dailyLimit}</span>
              </div>
            </div>

            <div className="mt-4 h-3 w-full overflow-hidden rounded-full bg-white/10">
              <div
                className={`h-full rounded-full transition-all duration-500 ${
                  dailyUsed >= dailyLimit
                    ? 'bg-gradient-to-r from-red-500 to-rose-400'
                    : dailyUsed >= 8
                    ? 'bg-gradient-to-r from-amber-500 to-orange-400'
                    : 'bg-gradient-to-r from-emerald-500 to-cyan-400'
                }`}
                style={{ width: `${quotaPct}%` }}
              />
            </div>

            <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-400">
              <span>
                {dailyUsed >= dailyLimit
                  ? 'Daily quota reached. Resets at 00:00 UTC.'
                  : `${dailyLimit - dailyUsed} scan${dailyLimit - dailyUsed === 1 ? '' : 's'} remaining today.`}
              </span>
              <span className="font-mono text-cyan-300">{quotaPct}% used</span>
            </div>
          </section>

          {/* Recent Activity & Face Shape Distribution */}
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
            <section className="glass-card p-6 lg:col-span-8">
              <div className="flex items-center justify-between">
                <h2 className="font-display text-lg font-semibold text-white">
                  Recent Scan Activity
                </h2>
                <Link
                  href="/history"
                  className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-400 hover:text-emerald-300"
                >
                  View Full History
                  <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              </div>

              {stats?.recentScans?.length ? (
                <div className="mt-4 divide-y divide-white/10">
                  {stats.recentScans.map((scan) => (
                    <div
                      key={scan.id}
                      className="flex flex-col gap-3 py-3.5 sm:flex-row sm:items-center sm:justify-between"
                    >
                      <div className="flex items-center gap-3.5 min-w-0">
                        <img
                          src={scan.imageUrl}
                          alt={`${scan.faceShape} scan`}
                          className="h-12 w-12 shrink-0 rounded-xl border border-white/10 object-cover"
                        />
                        <div className="min-w-0">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="font-display text-sm font-semibold text-white">
                              {scan.faceShape}
                            </span>
                            <span className="rounded-full bg-emerald-500/15 px-2 py-0.5 font-mono text-[11px] font-semibold text-emerald-300">
                              {scan.confidence}%
                            </span>
                            {scan.isTried && (
                              <span className="rounded-full bg-cyan-500/15 px-2 py-0.5 text-[10px] font-semibold text-cyan-300">
                                Tried
                              </span>
                            )}
                          </div>
                          <p className="mt-0.5 truncate text-xs text-slate-400">
                            {scan.topHairstyle || 'Grooming analysis completed'}
                          </p>
                        </div>
                      </div>

                      <div className="flex items-center justify-between gap-4 sm:justify-end">
                        {scan.userRating && (
                          <span className="inline-flex items-center gap-1 font-mono text-xs text-amber-300">
                            <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-400" />
                            {scan.userRating}/5
                          </span>
                        )}
                        <span className="inline-flex items-center gap-1 font-mono text-[11px] text-slate-500">
                          <Clock className="h-3 w-3" />
                          {new Date(scan.createdAt).toLocaleDateString()}
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="mt-6 rounded-xl border border-dashed border-white/10 bg-[#10131A]/60 p-8 text-center">
                  <p className="text-sm font-medium text-slate-300">
                    No face scans recorded yet.
                  </p>
                  <p className="mt-1 text-xs text-slate-500">
                    Run your first AI scan to discover your exact face shape and tailored
                    barber blueprint.
                  </p>
                  <Link href="/scan" className="btn-primary mt-4 inline-flex py-2.5 text-xs">
                    Start Your First Scan
                  </Link>
                </div>
              )}
            </section>

            {/* Shape Breakdown & Profile Snapshot */}
            <section className="glass-card p-6 lg:col-span-4 space-y-6">
              <div>
                <h2 className="font-display text-lg font-semibold text-white">
                  Shape Breakdown
                </h2>
                {stats?.faceShapeDistribution?.length ? (
                  <div className="mt-4 space-y-3">
                    {stats.faceShapeDistribution.map((entry) => {
                      const pct = stats.totalScans
                        ? Math.round((entry.count / stats.totalScans) * 100)
                        : 0;
                      return (
                        <div key={entry.faceShape}>
                          <div className="flex items-center justify-between text-xs">
                            <span className="font-medium text-slate-200">
                              {entry.faceShape}
                            </span>
                            <span className="font-mono text-slate-400 tabular-nums">
                              {entry.count} ({pct}%)
                            </span>
                          </div>
                          <div className="mt-1.5 h-2 w-full overflow-hidden rounded-full bg-white/10">
                            <div
                              className="h-full rounded-full bg-gradient-to-r from-emerald-400 to-cyan-400"
                              style={{ width: `${pct}%` }}
                            />
                          </div>
                        </div>
                      );
                    })}
                  </div>
                ) : (
                  <p className="mt-3 text-xs text-slate-500">
                    Your detected face shape distribution will populate after your first
                    scan.
                  </p>
                )}
              </div>

              <div className="border-t border-white/10 pt-5">
                <div className="flex items-center justify-between">
                  <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                    Active Profile Defaults
                  </h3>
                  <Link
                    href="/profile"
                    className="text-xs font-semibold text-cyan-400 hover:text-cyan-300"
                  >
                    Edit
                  </Link>
                </div>
                <dl className="mt-3 grid grid-cols-2 gap-2.5 text-xs">
                  <div className="rounded-lg border border-white/10 bg-white/5 p-2.5">
                    <dt className="text-slate-500">Hair Type</dt>
                    <dd className="mt-0.5 font-semibold capitalize text-slate-100">
                      {user.hairType}
                    </dd>
                  </div>
                  <div className="rounded-lg border border-white/10 bg-white/5 p-2.5">
                    <dt className="text-slate-500">Beard Pref</dt>
                    <dd className="mt-0.5 font-semibold capitalize text-slate-100">
                      {user.beardPreference}
                    </dd>
                  </div>
                  <div className="rounded-lg border border-white/10 bg-white/5 p-2.5">
                    <dt className="text-slate-500">Gender</dt>
                    <dd className="mt-0.5 font-semibold capitalize text-slate-100">
                      {user.gender}
                    </dd>
                  </div>
                  <div className="rounded-lg border border-white/10 bg-white/5 p-2.5">
                    <dt className="text-slate-500">Language</dt>
                    <dd className="mt-0.5 font-semibold text-slate-100">
                      {user.preferredLanguage === 'ur' ? 'Roman Urdu' : 'English'}
                    </dd>
                  </div>
                </dl>
              </div>
            </section>
          </div>
        </>
      )}
    </div>
  );
}
