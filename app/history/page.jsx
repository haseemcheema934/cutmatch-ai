'use client';

import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import {
  Search,
  Trash2,
  Eye,
  X,
  Star,
  CheckCircle2,
  ScanFace,
  Loader2,
  ChevronLeft,
  ChevronRight,
  Lock,
  AlertCircle,
  Calendar,
} from 'lucide-react';
import { useAuth } from '@/components/AuthProvider';
import ScanResultsPanel from '@/components/ScanResultsPanel';

const SHAPE_FILTERS = ['All', 'Oval', 'Square', 'Round', 'Heart', 'Diamond', 'Oblong'];

export default function HistoryPage() {
  const { user } = useAuth();

  const [scans, setScans] = useState([]);
  const [pagination, setPagination] = useState({
    page: 1,
    limit: 9,
    total: 0,
    totalPages: 1,
  });

  const [searchInput, setSearchInput] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [shapeFilter, setShapeFilter] = useState('All');
  const [triedFilter, setTriedFilter] = useState('all'); // 'all' | 'true' | 'false'
  const [page, setPage] = useState(1);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [selectedScan, setSelectedScan] = useState(null);
  const [deletingId, setDeletingId] = useState(null);

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(searchInput.trim());
      setPage(1);
    }, 300);
    return () => clearTimeout(timer);
  }, [searchInput]);

  const fetchHistory = useCallback(async () => {
    if (!user) {
      setLoading(false);
      return;
    }

    setLoading(true);
    setError('');
    try {
      const params = new URLSearchParams({
        page: String(page),
        limit: '9',
      });
      if (debouncedSearch) params.set('search', debouncedSearch);
      if (shapeFilter !== 'All') params.set('faceShape', shapeFilter);
      if (triedFilter !== 'all') params.set('tried', triedFilter);

      const res = await fetch(`/api/scans?${params.toString()}`, {
        cache: 'no-store',
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Could not fetch scan history.');
      }

      setScans(data.scans || []);
      setPagination(
        data.pagination || { page: 1, limit: 9, total: 0, totalPages: 1 }
      );
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, [user, page, debouncedSearch, shapeFilter, triedFilter]);

  useEffect(() => {
    fetchHistory();
  }, [fetchHistory]);

  const handleDelete = async (scanId) => {
    const confirmed = window.confirm(
      'Delete this face scan permanently from your history?'
    );
    if (!confirmed) return;

    setDeletingId(scanId);
    setError('');
    try {
      const res = await fetch(`/api/scans/${scanId}`, { method: 'DELETE' });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || 'Unable to delete scan.');
        return;
      }

      setScans((prev) => prev.filter((item) => item.id !== scanId));
      setPagination((prev) => ({ ...prev, total: Math.max(0, prev.total - 1) }));
      if (selectedScan?.id === scanId) {
        setSelectedScan(null);
      }
    } catch {
      setError('Network error while deleting scan.');
    } finally {
      setDeletingId(null);
    }
  };

  const handleScanUpdated = (updatedScan) => {
    setSelectedScan(updatedScan);
    setScans((prev) =>
      prev.map((item) => (item.id === updatedScan.id ? updatedScan : item))
    );
  };

  if (!user) {
    return (
      <div className="mx-auto max-w-xl px-4 py-16">
        <div className="glass-card p-8 text-center">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl border border-emerald-400/30 bg-emerald-500/15 text-emerald-400">
            <Lock className="h-6 w-6" />
          </div>
          <h1 className="mt-4 font-display text-2xl font-bold text-white">
            Sign In to View Scan History
          </h1>
          <p className="mt-2 text-sm text-slate-400">
            Access your private archive of face-shape reports and copyable barber
            instruction cards anytime.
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

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8 space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="font-mono text-xs uppercase tracking-widest text-emerald-400">
            Personal Archive
          </p>
          <h1 className="mt-1 font-display text-2xl font-bold text-white sm:text-3xl">
            Scan History
          </h1>
          <p className="mt-1 text-sm text-slate-400">
            Search past analyses, revisit English &amp; Roman Urdu barber specs, and
            manage your saved scans.
          </p>
        </div>

        <Link href="/scan" className="btn-primary self-start sm:self-auto">
          <ScanFace className="h-4 w-4" />
          New Scan
        </Link>
      </div>

      {/* Search & Filters */}
      <div className="glass-card p-4 sm:p-5 space-y-4">
        <div className="flex flex-col gap-3 sm:flex-row">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500" />
            <input
              type="search"
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              placeholder="Search by face shape, haircut name, or beard style..."
              className="input-glass pl-10 py-2.5"
            />
          </div>

          <select
            aria-label="Filter by tried status"
            value={triedFilter}
            onChange={(e) => {
              setTriedFilter(e.target.value);
              setPage(1);
            }}
            className="input-glass py-2.5 sm:w-44"
          >
            <option value="all">All Statuses</option>
            <option value="true">Tried Looks Only</option>
            <option value="false">Not Tried Yet</option>
          </select>
        </div>

        <div className="flex flex-wrap gap-2">
          {SHAPE_FILTERS.map((shape) => (
            <button
              key={shape}
              type="button"
              onClick={() => {
                setShapeFilter(shape);
                setPage(1);
              }}
              className={`rounded-full border px-3 py-1 text-xs font-semibold transition-all ${
                shapeFilter === shape
                  ? 'border-emerald-400 bg-emerald-500/20 text-emerald-200'
                  : 'border-white/10 bg-white/5 text-slate-400 hover:border-white/25 hover:text-white'
              }`}
            >
              {shape}
            </button>
          ))}
        </div>
      </div>

      {error && (
        <div className="flex items-start gap-2.5 rounded-xl border border-red-500/35 bg-red-500/10 p-4 text-sm text-red-200">
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-red-400" />
          <span>{error}</span>
        </div>
      )}

      {/* Grid */}
      {loading ? (
        <div className="glass-card flex min-h-[300px] items-center justify-center">
          <Loader2 className="h-7 w-7 animate-spin text-emerald-400" />
        </div>
      ) : scans.length === 0 ? (
        <div className="glass-card p-10 text-center">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl border border-white/10 bg-white/5 text-slate-400">
            <ScanFace className="h-7 w-7" />
          </div>
          <h2 className="mt-4 font-display text-xl font-semibold text-white">
            {debouncedSearch || shapeFilter !== 'All' || triedFilter !== 'all'
              ? 'No Matching Scans Found'
              : 'Your Scan History Is Empty'}
          </h2>
          <p className="mt-2 mx-auto max-w-md text-sm text-slate-400">
            {debouncedSearch || shapeFilter !== 'All' || triedFilter !== 'all'
              ? 'Try clearing your search query or selecting a different face shape filter.'
              : 'Run your first AI facial-geometry scan to start building your personal grooming library.'}
          </p>
          <div className="mt-6 flex justify-center gap-3">
            {(debouncedSearch || shapeFilter !== 'All' || triedFilter !== 'all') && (
              <button
                type="button"
                onClick={() => {
                  setSearchInput('');
                  setDebouncedSearch('');
                  setShapeFilter('All');
                  setTriedFilter('all');
                  setPage(1);
                }}
                className="btn-secondary"
              >
                Reset Filters
              </button>
            )}
            <Link href="/scan" className="btn-primary">
              Scan Your Face Now
            </Link>
          </div>
        </div>
      ) : (
        <>
          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {scans.map((scan) => (
              <article
                key={scan.id}
                className="glass-card-hover flex flex-col overflow-hidden"
              >
                <div className="relative h-48 w-full bg-[#10131A]">
                  <img
                    src={scan.imageUrl}
                    alt={`${scan.faceShape} face shape scan`}
                    className="h-full w-full object-cover"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-[#0B0E14] via-transparent to-transparent" />
                  <div className="absolute left-3 top-3 flex items-center gap-1.5">
                    <span className="rounded-full border border-emerald-400/40 bg-[#0B0E14]/80 px-3 py-1 font-display text-xs font-bold text-emerald-300 backdrop-blur-md">
                      {scan.faceShape}
                    </span>
                    <span className="rounded-full border border-white/15 bg-[#0B0E14]/80 px-2.5 py-1 font-mono text-[11px] font-semibold text-cyan-300 backdrop-blur-md">
                      {scan.confidence}%
                    </span>
                  </div>
                  {scan.isTried && (
                    <span className="absolute right-3 top-3 inline-flex items-center gap-1 rounded-full border border-emerald-400/40 bg-emerald-500/20 px-2.5 py-1 text-[10px] font-semibold text-emerald-200 backdrop-blur-md">
                      <CheckCircle2 className="h-3 w-3" />
                      Tried
                    </span>
                  )}
                </div>

                <div className="flex flex-1 flex-col justify-between p-4">
                  <div>
                    <div className="flex items-center justify-between text-[11px] text-slate-400 font-mono">
                      <span className="inline-flex items-center gap-1">
                        <Calendar className="h-3 w-3" />
                        {new Date(scan.createdAt).toLocaleDateString()}
                      </span>
                      {scan.userRating && (
                        <span className="inline-flex items-center gap-1 text-amber-300">
                          <Star className="h-3 w-3 fill-amber-400 text-amber-400" />
                          {scan.userRating}/5
                        </span>
                      )}
                    </div>

                    <p className="mt-2.5 line-clamp-2 text-xs leading-relaxed text-slate-300">
                      {scan.proportionSummary}
                    </p>

                    {scan.hairstyles?.length > 0 && (
                      <div className="mt-3 flex flex-wrap gap-1.5">
                        {scan.hairstyles.slice(0, 2).map((style, idx) => (
                          <span
                            key={idx}
                            className="rounded-md border border-white/10 bg-white/5 px-2 py-0.5 text-[11px] text-slate-200"
                          >
                            {style.name}
                          </span>
                        ))}
                      </div>
                    )}
                  </div>

                  <div className="mt-4 flex items-center gap-2 border-t border-white/10 pt-3">
                    <button
                      type="button"
                      onClick={() => setSelectedScan(scan)}
                      className="btn-secondary flex-1 py-2 text-xs"
                    >
                      <Eye className="h-3.5 w-3.5" />
                      View Details
                    </button>
                    <button
                      type="button"
                      disabled={deletingId === scan.id}
                      onClick={() => handleDelete(scan.id)}
                      aria-label="Delete scan"
                      className="inline-flex items-center justify-center rounded-full border border-red-500/25 bg-red-500/10 p-2 text-red-300 transition-colors hover:border-red-400/50 hover:bg-red-500/20 disabled:opacity-50"
                    >
                      {deletingId === scan.id ? (
                        <Loader2 className="h-4 w-4 animate-spin" />
                      ) : (
                        <Trash2 className="h-4 w-4" />
                      )}
                    </button>
                  </div>
                </div>
              </article>
            ))}
          </div>

          {/* Pagination */}
          {pagination.totalPages > 1 && (
            <div className="flex items-center justify-between pt-2">
              <p className="font-mono text-xs text-slate-400">
                Showing page {pagination.page} of {pagination.totalPages} ({pagination.total}{' '}
                total)
              </p>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  disabled={page <= 1}
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                  className="btn-secondary py-2 px-3.5 text-xs"
                >
                  <ChevronLeft className="h-4 w-4" />
                  Prev
                </button>
                <button
                  type="button"
                  disabled={page >= pagination.totalPages}
                  onClick={() => setPage((p) => p + 1)}
                  className="btn-secondary py-2 px-3.5 text-xs"
                >
                  Next
                  <ChevronRight className="h-4 w-4" />
                </button>
              </div>
            </div>
          )}
        </>
      )}

      {/* Detail Modal */}
      {selectedScan && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Scan diagnostic details"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-3 sm:p-6 backdrop-blur-sm"
          onClick={(e) => {
            if (e.target === e.currentTarget) setSelectedScan(null);
          }}
        >
          <div className="relative max-h-[90vh] w-full max-w-4xl overflow-y-auto rounded-3xl border border-white/15 bg-[#0B0E14] p-5 sm:p-7 shadow-2xl">
            <div className="sticky top-0 z-20 mb-5 flex items-center justify-between border-b border-white/10 bg-[#0B0E14]/95 pb-4 backdrop-blur-md">
              <div>
                <p className="font-mono text-[11px] uppercase tracking-wider text-cyan-400">
                  Saved Diagnostic Report ·{' '}
                  {new Date(selectedScan.createdAt).toLocaleString()}
                </p>
                <h2 className="font-display text-xl font-bold text-white">
                  {selectedScan.faceShape} Face Shape Blueprint
                </h2>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  disabled={deletingId === selectedScan.id}
                  onClick={() => handleDelete(selectedScan.id)}
                  className="inline-flex items-center gap-1.5 rounded-full border border-red-500/30 bg-red-500/10 px-3 py-1.5 text-xs font-semibold text-red-300 hover:bg-red-500/20"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  Delete
                </button>
                <button
                  type="button"
                  onClick={() => setSelectedScan(null)}
                  aria-label="Close modal"
                  className="rounded-full border border-white/10 bg-white/5 p-2 text-slate-300 hover:bg-white/10 hover:text-white"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            </div>

            <ScanResultsPanel
              scan={selectedScan}
              defaultLanguage={user?.preferredLanguage || 'en'}
              onScanUpdated={handleScanUpdated}
            />
          </div>
        </div>
      )}
    </div>
  );
}
