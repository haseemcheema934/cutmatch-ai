'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import {
  UploadCloud,
  ScanFace,
  Sparkles,
  Loader2,
  AlertCircle,
  SlidersHorizontal,
  ChevronDown,
  ChevronUp,
  X,
  Lock,
  CheckCircle2,
  Camera,
  FolderOpen,
} from 'lucide-react';
import { useAuth } from '@/components/AuthProvider';
import ScanResultsPanel from '@/components/ScanResultsPanel';
import SelfieCameraCapture from '@/components/SelfieCameraCapture';

const HAIR_OPTIONS = [
  { value: 'straight', label: 'Straight' },
  { value: 'wavy', label: 'Wavy' },
  { value: 'curly', label: 'Curly' },
  { value: 'coily', label: 'Coily' },
  { value: 'thinning', label: 'Thinning' },
];

const BEARD_OPTIONS = [
  { value: 'none', label: 'None / Clean' },
  { value: 'stubble', label: 'Stubble' },
  { value: 'short', label: 'Short Beard' },
  { value: 'full', label: 'Full Beard' },
];

/**
 * Compresses an uploaded image file via HTML5 Canvas to a maximum width of 1280px.
 */
function compressImageOnCanvas(file, maxWidth = 1280, quality = 0.85) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Could not read the selected image file.'));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error('Selected file is not a valid image.'));
      img.onload = () => {
        const scale = img.width > maxWidth ? maxWidth / img.width : 1;
        const targetWidth = Math.round(img.width * scale);
        const targetHeight = Math.round(img.height * scale);

        const canvas = document.createElement('canvas');
        canvas.width = targetWidth;
        canvas.height = targetHeight;

        const ctx = canvas.getContext('2d');
        if (!ctx) {
          reject(new Error('Canvas context unavailable in this browser.'));
          return;
        }

        ctx.drawImage(img, 0, 0, targetWidth, targetHeight);
        const dataUrl = canvas.toDataURL('image/jpeg', quality);
        const approxKb = Math.round((dataUrl.length * 3) / 4 / 1024);

        resolve({
          dataUrl,
          width: targetWidth,
          height: targetHeight,
          originalWidth: img.width,
          originalHeight: img.height,
          approxKb,
        });
      };
      img.src = reader.result;
    };
    reader.readAsDataURL(file);
  });
}

export default function ScanPage() {
  const { user } = useAuth();
  const fileInputRef = useRef(null);

  const [hairType, setHairType] = useState(user?.hairType || 'straight');
  const [beardPreference, setBeardPreference] = useState(
    user?.beardPreference || 'short'
  );
  const [showRatios, setShowRatios] = useState(false);
  const [ratios, setRatios] = useState({
    forehead: '',
    cheekbone: '',
    jaw: '',
    lengthToWidth: '',
  });

  const [isDragging, setIsDragging] = useState(false);
  const [compressedImage, setCompressedImage] = useState(null);
  const [imageSource, setImageSource] = useState(null); // 'upload' | 'camera'
  const [cameraOpen, setCameraOpen] = useState(false);
  const [compressing, setCompressing] = useState(false);
  const [analyzing, setAnalyzing] = useState(false);
  const [error, setError] = useState('');
  const [resultScan, setResultScan] = useState(null);
  const [quota, setQuota] = useState({ used: null, limit: 10 });

  useEffect(() => {
    if (user) {
      setHairType(user.hairType || 'straight');
      setBeardPreference(user.beardPreference || 'short');
      fetch('/api/stats', { cache: 'no-store' })
        .then((res) => (res.ok ? res.json() : null))
        .then((data) => {
          if (data?.stats) {
            setQuota({
              used: data.stats.dailyScansUsed,
              limit: data.stats.dailyLimit || 10,
            });
          }
        })
        .catch(() => {});
    }
  }, [user]);

  const handleFile = useCallback(async (file) => {
    setError('');
    if (!file) return;

    const validTypes = ['image/jpeg', 'image/jpg', 'image/png', 'image/webp'];
    if (!validTypes.includes(file.type)) {
      setError('Unsupported file format. Please select a JPEG, PNG, or WebP photo.');
      return;
    }

    if (file.size > 15 * 1024 * 1024) {
      setError('Original file is larger than 15 MB. Please choose a smaller photo.');
      return;
    }

    setCompressing(true);
    try {
      const compressed = await compressImageOnCanvas(file, 1280, 0.85);
      setCompressedImage(compressed);
      setImageSource('upload');
      setCameraOpen(false);
    } catch (err) {
      setError(err.message || 'Failed to process image.');
    } finally {
      setCompressing(false);
    }
  }, []);

  const handleCameraCapture = useCallback((captured) => {
    setError('');
    setCompressedImage(captured);
    setImageSource('camera');
    setCameraOpen(false);
  }, []);

  const onDrop = (e) => {
    e.preventDefault();
    setIsDragging(false);
    const file = e.dataTransfer?.files?.[0];
    if (file) handleFile(file);
  };

  const parseOptionalNumber = (value) => {
    if (value === '' || value === null || value === undefined) return null;
    const num = Number(value);
    return Number.isFinite(num) ? num : null;
  };

  const handleAnalyze = async (e) => {
    e.preventDefault();
    setError('');

    if (!compressedImage?.dataUrl) {
      setError('Please upload a front-facing selfie before running analysis.');
      return;
    }

    setAnalyzing(true);
    try {
      const payload = {
        image: compressedImage.dataUrl,
        hairType,
        beardPreference,
        ratios: {
          forehead: parseOptionalNumber(ratios.forehead),
          cheekbone: parseOptionalNumber(ratios.cheekbone),
          jaw: parseOptionalNumber(ratios.jaw),
          lengthToWidth: parseOptionalNumber(ratios.lengthToWidth),
        },
      };

      const res = await fetch('/api/scans', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });

      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(
          data.error || `Face scan request failed with status ${res.status}.`
        );
        if (res.status === 429 && data.dailyScansUsed != null) {
          setQuota({ used: data.dailyScansUsed, limit: data.dailyLimit || 10 });
        }
        return;
      }

      setResultScan(data.scan);
      if (data.quota) {
        setQuota(data.quota);
      }
    } catch (err) {
      setError(
        err?.message
          ? `Network error during AI analysis: ${err.message}`
          : 'Network error during AI analysis. Please try again.'
      );
    } finally {
      setAnalyzing(false);
    }
  };

  if (!user) {
    return (
      <div className="mx-auto max-w-xl px-4 py-16">
        <div className="glass-card p-8 text-center">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl border border-emerald-400/30 bg-emerald-500/15 text-emerald-400">
            <Lock className="h-6 w-6" />
          </div>
          <h1 className="mt-4 font-display text-2xl font-bold text-white">
            Sign In to Run AI Face Scans
          </h1>
          <p className="mt-2 text-sm text-slate-400">
            Create a free account to analyze your face shape, track daily scan quota,
            and save personalized English &amp; Roman Urdu barber instructions.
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
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      {/* Header */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="font-mono text-xs uppercase tracking-widest text-emerald-400">
            AI Diagnostic Workspace
          </p>
          <h1 className="mt-1 font-display text-2xl font-bold text-white sm:text-3xl">
            New Face-Shape &amp; Grooming Scan
          </h1>
        </div>
        {quota.used !== null && (
          <div className="inline-flex items-center gap-2 self-start rounded-full border border-white/10 bg-white/5 px-4 py-1.5 text-xs font-mono text-slate-300 sm:self-auto">
            <span
              className={`h-2 w-2 rounded-full ${
                quota.used >= quota.limit ? 'bg-red-400' : 'bg-emerald-400'
              }`}
            />
            Scan Quota:{' '}
            <strong className="text-white tabular-nums">
              {quota.used}/{quota.limit}
            </strong>{' '}
            today
          </div>
        )}
      </div>

      <div className="mt-8 grid grid-cols-1 gap-8 lg:grid-cols-12">
        {/* Left: Upload & Controls */}
        <form onSubmit={handleAnalyze} className="lg:col-span-5 space-y-6">
          {/* Drag-and-Drop Selfie Zone */}
          <div className="glass-card p-5">
            <div className="flex items-center justify-between mb-3">
              <span className="text-xs font-semibold uppercase tracking-wider text-slate-300">
                1. Portrait Selfie
              </span>
              {compressedImage && (
                <button
                  type="button"
                  onClick={() => {
                    setCompressedImage(null);
                    setImageSource(null);
                    if (fileInputRef.current) fileInputRef.current.value = '';
                  }}
                  className="inline-flex items-center gap-1 text-xs text-slate-400 hover:text-red-300"
                >
                  <X className="h-3.5 w-3.5" />
                  Clear
                </button>
              )}
            </div>

            {cameraOpen && !compressedImage ? (
              <SelfieCameraCapture
                onCapture={handleCameraCapture}
                onCancel={() => setCameraOpen(false)}
                maxWidth={1280}
                quality={0.85}
              />
            ) : !compressedImage ? (
              <div
                onDragOver={(e) => {
                  e.preventDefault();
                  setIsDragging(true);
                }}
                onDragLeave={() => setIsDragging(false)}
                onDrop={onDrop}
                onClick={() => fileInputRef.current?.click()}
                role="button"
                tabIndex={0}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') fileInputRef.current?.click();
                }}
                className={`flex cursor-pointer flex-col items-center justify-center rounded-xl border-2 border-dashed px-5 py-10 text-center transition-all ${
                  isDragging
                    ? 'border-emerald-400 bg-emerald-500/10'
                    : 'border-white/15 bg-[#10131A]/70 hover:border-emerald-400/50 hover:bg-white/[0.04]'
                }`}
              >
                {compressing ? (
                  <Loader2 className="h-10 w-10 animate-spin text-emerald-400" />
                ) : (
                  <UploadCloud className="h-10 w-10 text-emerald-400" />
                )}
                <p className="mt-3 text-sm font-semibold text-white">
                  {compressing
                    ? 'Optimizing photo via Canvas...'
                    : 'Drag & drop a front-facing selfie'}
                </p>
                <p className="mt-1 text-xs text-slate-400">
                  or click to browse · JPEG, PNG, WebP · Auto-compressed to 1280px max
                </p>
              </div>
            ) : (
              <div className="relative overflow-hidden rounded-xl border border-emerald-400/30 bg-[#10131A]">
                <img
                  src={compressedImage.dataUrl}
                  alt="Compressed selfie preview"
                  className="max-h-72 w-full object-contain bg-black/40"
                />
                <div className="flex flex-wrap items-center justify-between gap-2 border-t border-white/10 bg-black/50 px-3 py-2 font-mono text-[11px] text-slate-300">
                  <span className="inline-flex items-center gap-1 text-emerald-300">
                    {imageSource === 'camera' ? (
                      <Camera className="h-3.5 w-3.5" />
                    ) : (
                      <CheckCircle2 className="h-3.5 w-3.5" />
                    )}
                    {imageSource === 'camera' ? 'Camera Selfie' : 'Canvas Optimized'}
                  </span>
                  <span className="tabular-nums">
                    {compressedImage.width}×{compressedImage.height}px ·{' '}
                    {compressedImage.approxKb} KB
                  </span>
                </div>
              </div>
            )}

            {/* Source toggle: browse files or take a live selfie */}
            {!compressedImage && (
              <div className="mt-3 grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setCameraOpen(false);
                    fileInputRef.current?.click();
                  }}
                  disabled={compressing}
                  className="btn-secondary px-3 py-2 text-xs"
                >
                  <FolderOpen className="h-3.5 w-3.5" />
                  Browse Files
                </button>
                <button
                  type="button"
                  aria-pressed={cameraOpen}
                  onClick={() => {
                    setError('');
                    setCameraOpen((open) => !open);
                  }}
                  disabled={compressing}
                  className={`inline-flex items-center justify-center gap-2 rounded-full border px-3 py-2 text-xs font-semibold transition-all disabled:cursor-not-allowed disabled:opacity-50 ${
                    cameraOpen
                      ? 'border-cyan-400 bg-cyan-500/20 text-cyan-200 shadow-glow-cyan'
                      : 'border-white/15 bg-white/5 text-slate-100 hover:border-cyan-400/50 hover:bg-cyan-500/10'
                  }`}
                >
                  <Camera className="h-3.5 w-3.5" />
                  {cameraOpen ? 'Close Camera' : 'Take Selfie'}
                </button>
              </div>
            )}

            <input
              ref={fileInputRef}
              type="file"
              accept="image/jpeg,image/png,image/webp"
              className="hidden"
              onChange={(e) => handleFile(e.target.files?.[0])}
            />
          </div>

          {/* Hair Type & Beard Preference Quick Selectors */}
          <div className="glass-card p-5 space-y-5">
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-slate-300">
                2. Hair Type
              </label>
              <div className="mt-2.5 flex flex-wrap gap-2">
                {HAIR_OPTIONS.map((opt) => (
                  <button
                    key={opt.value}
                    type="button"
                    onClick={() => setHairType(opt.value)}
                    className={`rounded-full border px-3.5 py-1.5 text-xs font-semibold transition-all ${
                      hairType === opt.value
                        ? 'border-emerald-400 bg-emerald-500/20 text-emerald-200 shadow-glow-emerald'
                        : 'border-white/10 bg-white/5 text-slate-300 hover:border-white/25 hover:text-white'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-slate-300">
                3. Beard Preference
              </label>
              <div className="mt-2.5 flex flex-wrap gap-2">
                {BEARD_OPTIONS.map((opt) => (
                  <button
                    key={opt.value}
                    type="button"
                    onClick={() => setBeardPreference(opt.value)}
                    className={`rounded-full border px-3.5 py-1.5 text-xs font-semibold transition-all ${
                      beardPreference === opt.value
                        ? 'border-cyan-400 bg-cyan-500/20 text-cyan-200 shadow-glow-cyan'
                        : 'border-white/10 bg-white/5 text-slate-300 hover:border-white/25 hover:text-white'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Collapsible Optional Facial Ratio Inputs */}
            <div className="border-t border-white/10 pt-4">
              <button
                type="button"
                onClick={() => setShowRatios((prev) => !prev)}
                className="flex w-full items-center justify-between text-left text-xs font-semibold uppercase tracking-wider text-slate-300 hover:text-white"
              >
                <span className="inline-flex items-center gap-2">
                  <SlidersHorizontal className="h-3.5 w-3.5 text-cyan-400" />
                  Optional Facial Ratio Measurements
                </span>
                {showRatios ? (
                  <ChevronUp className="h-4 w-4 text-slate-400" />
                ) : (
                  <ChevronDown className="h-4 w-4 text-slate-400" />
                )}
              </button>

              {showRatios && (
                <div className="mt-3.5 grid grid-cols-2 gap-3">
                  <div>
                    <label className="mb-1 block text-[11px] text-slate-400">
                      Forehead (cm)
                    </label>
                    <input
                      type="number"
                      step="0.1"
                      min="0.1"
                      max="100"
                      placeholder="e.g. 13.5"
                      value={ratios.forehead}
                      onChange={(e) =>
                        setRatios({ ...ratios, forehead: e.target.value })
                      }
                      className="input-glass py-2 font-mono text-xs"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-[11px] text-slate-400">
                      Cheekbone (cm)
                    </label>
                    <input
                      type="number"
                      step="0.1"
                      min="0.1"
                      max="100"
                      placeholder="e.g. 14.2"
                      value={ratios.cheekbone}
                      onChange={(e) =>
                        setRatios({ ...ratios, cheekbone: e.target.value })
                      }
                      className="input-glass py-2 font-mono text-xs"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-[11px] text-slate-400">
                      Jawline (cm)
                    </label>
                    <input
                      type="number"
                      step="0.1"
                      min="0.1"
                      max="100"
                      placeholder="e.g. 11.4"
                      value={ratios.jaw}
                      onChange={(e) =>
                        setRatios({ ...ratios, jaw: e.target.value })
                      }
                      className="input-glass py-2 font-mono text-xs"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-[11px] text-slate-400">
                      Length:Width Ratio
                    </label>
                    <input
                      type="number"
                      step="0.01"
                      min="0.5"
                      max="3.0"
                      placeholder="e.g. 1.42"
                      value={ratios.lengthToWidth}
                      onChange={(e) =>
                        setRatios({ ...ratios, lengthToWidth: e.target.value })
                      }
                      className="input-glass py-2 font-mono text-xs"
                    />
                  </div>
                </div>
              )}
            </div>
          </div>

          {error && (
            <div
              role="alert"
              className="flex items-start gap-2.5 rounded-xl border border-red-500/35 bg-red-500/10 p-3.5 text-sm text-red-200"
            >
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-red-400" />
              <span className="min-w-0 break-words">{error}</span>
            </div>
          )}

          <button
            type="submit"
            disabled={analyzing || !compressedImage}
            className="btn-primary w-full py-3.5 text-base"
          >
            {analyzing ? (
              <>
                <Loader2 className="h-5 w-5 animate-spin" />
                Analyzing Facial Geometry...
              </>
            ) : (
              <>
                <Sparkles className="h-5 w-5" />
                Analyze Face Shape &amp; Get Haircuts
              </>
            )}
          </button>
        </form>

        {/* Right: Loading State / Empty State / Results Panel */}
        <div className="lg:col-span-7">
          {analyzing ? (
            <div className="glass-card flex min-h-[460px] flex-col items-center justify-center p-8 text-center">
              <div className="relative flex h-20 w-20 items-center justify-center">
                <span className="absolute inset-0 rounded-full border-2 border-emerald-400/30 animate-ping" />
                <div className="flex h-16 w-16 items-center justify-center rounded-full border border-emerald-400/50 bg-emerald-500/15 text-emerald-400">
                  <Loader2 className="h-8 w-8 animate-spin" />
                </div>
              </div>
              <h2 className="mt-6 font-display text-xl font-bold text-white">
                Running 7-Step AI Grooming Pipeline
              </h2>
              <p className="mt-2 max-w-md text-sm text-slate-400">
                Uploading encrypted portrait to Cloudinary, mapping forehead-cheek-jaw
                geometry with Gemini Vision, and generating bilingual English &amp; Roman
                Urdu barber specs...
              </p>
            </div>
          ) : resultScan ? (
            <ScanResultsPanel
              scan={resultScan}
              defaultLanguage={user?.preferredLanguage || 'en'}
              onScanUpdated={(updated) => setResultScan(updated)}
            />
          ) : (
            <div className="glass-card flex min-h-[460px] flex-col items-center justify-center p-8 text-center">
              <div className="flex h-16 w-16 items-center justify-center rounded-2xl border border-cyan-400/25 bg-cyan-500/10 text-cyan-400">
                <ScanFace className="h-8 w-8" />
              </div>
              <h2 className="mt-5 font-display text-xl font-semibold text-white">
                Your Diagnostic Results Will Appear Here
              </h2>
              <p className="mt-2 max-w-md text-sm text-slate-400">
                Upload a well-lit, front-facing selfie on the left, pick your hair texture
                and beard preference, and click Analyze to unlock your face shape badge,
                top 3 haircuts, and copyable barber cards.
              </p>
              <div className="mt-6 grid grid-cols-1 gap-2.5 text-left text-xs text-slate-400 sm:grid-cols-3">
                <div className="rounded-xl border border-white/10 bg-white/5 p-3">
                  <p className="font-semibold text-emerald-300">Good Lighting</p>
                  <p className="mt-0.5">Face a window or even room light.</p>
                </div>
                <div className="rounded-xl border border-white/10 bg-white/5 p-3">
                  <p className="font-semibold text-cyan-300">Neutral Angle</p>
                  <p className="mt-0.5">Hold camera straight at eye level.</p>
                </div>
                <div className="rounded-xl border border-white/10 bg-white/5 p-3">
                  <p className="font-semibold text-emerald-300">Clear Forehead</p>
                  <p className="mt-0.5">Keep hairline and jawline visible.</p>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
