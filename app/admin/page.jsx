import { redirect, forbidden } from 'next/navigation';
import {
  ShieldCheck,
  Users,
  ScanFace,
  Activity,
  CheckCircle2,
  UserCheck,
} from 'lucide-react';
import connectDB from '@/lib/db';
import User from '@/models/User';
import Scan from '@/models/Scan';
import { ADMIN_EMAIL, getCurrentUser, isAdminUser } from '@/lib/auth';

export const dynamic = 'force-dynamic';

function getUtcStartOfToday() {
  const now = new Date();
  now.setUTCHours(0, 0, 0, 0);
  return now;
}

export default async function AdminPage() {
  const currentUser = await getCurrentUser();

  if (!currentUser) {
    redirect('/login');
  }

  if (!isAdminUser(currentUser)) {
    forbidden();
  }

  await connectDB();
  const startOfToday = getUtcStartOfToday();

  const [
    totalUsers,
    adminUsers,
    totalScans,
    scansToday,
    triedLooksCount,
    faceShapeDistribution,
    recentUsers,
  ] = await Promise.all([
    User.countDocuments({}),
    User.countDocuments({ role: 'admin', email: ADMIN_EMAIL }),
    Scan.countDocuments({}),
    Scan.countDocuments({ createdAt: { $gte: startOfToday } }),
    Scan.countDocuments({ isTried: true }),
    Scan.aggregate([
      { $group: { _id: '$faceShape', count: { $sum: 1 } } },
      { $sort: { count: -1, _id: 1 } },
    ]),
    User.find({})
      .sort({ createdAt: -1 })
      .limit(10)
      .select('name email role createdAt')
      .lean(),
  ]);

  const standardUsers = Math.max(0, totalUsers - adminUsers);

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8 space-y-8">
      {/* Header */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="inline-flex items-center gap-1.5 font-mono text-xs uppercase tracking-widest text-emerald-400">
            <ShieldCheck className="h-3.5 w-3.5" />
            Admin Overview
          </p>
          <h1 className="mt-1 font-display text-2xl font-bold text-white sm:text-3xl">
            Platform Summary
          </h1>
          <p className="mt-1 text-sm text-slate-400">
            Signed in as administrator{' '}
            <span className="font-mono text-slate-200">{currentUser.email}</span>
          </p>
        </div>

        <span className="inline-flex self-start items-center gap-2 rounded-full border border-emerald-400/30 bg-emerald-500/10 px-4 py-1.5 font-mono text-xs text-emerald-300 sm:self-auto">
          <UserCheck className="h-3.5 w-3.5" />
          Restricted to {ADMIN_EMAIL}
        </span>
      </div>

      {/* KPI Cards */}
      <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="glass-card p-5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-slate-400">
              Total Users
            </span>
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-500/15 text-emerald-400">
              <Users className="h-4 w-4" />
            </span>
          </div>
          <p className="mt-3 font-mono text-3xl font-bold tabular-nums text-white">
            {totalUsers}
          </p>
          <p className="mt-1 text-xs text-slate-400">
            {adminUsers} admin · {standardUsers} standard
          </p>
        </div>

        <div className="glass-card p-5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-slate-400">
              Total Scans
            </span>
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-cyan-500/15 text-cyan-400">
              <ScanFace className="h-4 w-4" />
            </span>
          </div>
          <p className="mt-3 font-mono text-3xl font-bold tabular-nums text-white">
            {totalScans}
          </p>
          <p className="mt-1 text-xs text-slate-400">All-time saved analyses</p>
        </div>

        <div className="glass-card p-5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-slate-400">
              Scans Today
            </span>
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-500/15 text-emerald-400">
              <Activity className="h-4 w-4" />
            </span>
          </div>
          <p className="mt-3 font-mono text-3xl font-bold tabular-nums text-white">
            {scansToday}
          </p>
          <p className="mt-1 text-xs text-slate-400">Since 00:00 UTC</p>
        </div>

        <div className="glass-card p-5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-slate-400">
              Tried Looks
            </span>
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-cyan-500/15 text-cyan-400">
              <CheckCircle2 className="h-4 w-4" />
            </span>
          </div>
          <p className="mt-3 font-mono text-3xl font-bold tabular-nums text-white">
            {triedLooksCount}
          </p>
          <p className="mt-1 text-xs text-slate-400">Marked tried by users</p>
        </div>
      </section>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Recent Users (no secrets exposed) */}
        <section className="glass-card p-6 lg:col-span-8">
          <h2 className="font-display text-lg font-semibold text-white">
            Recent Accounts
          </h2>
          <p className="mt-0.5 text-xs text-slate-400">
            Displays account name, email, role, and signup date only.
          </p>

          <div className="mt-4 overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-white/10 text-[11px] uppercase tracking-wider text-slate-400">
                  <th className="pb-2.5 pr-4 font-semibold">Name</th>
                  <th className="pb-2.5 pr-4 font-semibold">Email</th>
                  <th className="pb-2.5 pr-4 font-semibold">Role</th>
                  <th className="pb-2.5 font-semibold text-right">Joined</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/5">
                {recentUsers.map((u) => {
                  const effectiveRole =
                    u.role === 'admin' && u.email?.toLowerCase() === ADMIN_EMAIL
                      ? 'admin'
                      : 'user';
                  return (
                    <tr key={u._id.toString()} className="text-slate-200">
                      <td className="py-3 pr-4 font-medium">{u.name}</td>
                      <td className="py-3 pr-4 font-mono text-xs text-slate-300">
                        {u.email}
                      </td>
                      <td className="py-3 pr-4">
                        <span
                          className={`inline-flex rounded-full border px-2.5 py-0.5 font-mono text-[11px] font-semibold ${
                            effectiveRole === 'admin'
                              ? 'border-emerald-400/40 bg-emerald-500/15 text-emerald-300'
                              : 'border-white/10 bg-white/5 text-slate-300'
                          }`}
                        >
                          {effectiveRole}
                        </span>
                      </td>
                      <td className="py-3 text-right font-mono text-xs text-slate-400">
                        {new Date(u.createdAt).toLocaleDateString()}
                      </td>
                    </tr>
                  );
                })}
                {recentUsers.length === 0 && (
                  <tr>
                    <td colSpan={4} className="py-6 text-center text-xs text-slate-500">
                      No users found.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </section>

        {/* Face Shape Distribution */}
        <section className="glass-card p-6 lg:col-span-4">
          <h2 className="font-display text-lg font-semibold text-white">
            Face Shape Distribution
          </h2>
          {faceShapeDistribution.length > 0 ? (
            <div className="mt-4 space-y-3">
              {faceShapeDistribution.map((entry) => {
                const pct = totalScans ? Math.round((entry.count / totalScans) * 100) : 0;
                return (
                  <div key={entry._id}>
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-medium text-slate-200">{entry._id}</span>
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
              No scan data recorded yet.
            </p>
          )}
        </section>
      </div>
    </div>
  );
}
