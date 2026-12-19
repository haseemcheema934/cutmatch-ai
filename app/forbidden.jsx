import Link from 'next/link';
import { ShieldAlert, ArrowLeft } from 'lucide-react';

export default function ForbiddenPage() {
  return (
    <div className="mx-auto max-w-xl px-4 py-20">
      <div className="glass-card p-8 text-center">
        <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl border border-red-500/30 bg-red-500/15 text-red-400">
          <ShieldAlert className="h-7 w-7" />
        </div>
        <p className="mt-4 font-mono text-xs uppercase tracking-widest text-red-400">
          403 Forbidden
        </p>
        <h1 className="mt-2 font-display text-2xl font-bold text-white">
          Admin Access Required
        </h1>
        <p className="mt-2 text-sm text-slate-400">
          Your account does not have permission to view this page. Only the designated
          CutMatch AI administrator can access the admin overview.
        </p>
        <div className="mt-6 flex justify-center">
          <Link href="/dashboard" className="btn-secondary">
            <ArrowLeft className="h-4 w-4" />
            Back to Dashboard
          </Link>
        </div>
      </div>
    </div>
  );
}
