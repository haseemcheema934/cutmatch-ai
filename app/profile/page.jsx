'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import {
  UserCircle2,
  Save,
  CheckCircle2,
  AlertCircle,
  Loader2,
  Lock,
  Languages,
} from 'lucide-react';
import { useAuth } from '@/components/AuthProvider';

const GENDER_OPTIONS = [
  { value: 'male', label: 'Male' },
  { value: 'female', label: 'Female' },
  { value: 'other', label: 'Other' },
];

const HAIR_OPTIONS = [
  { value: 'straight', label: 'Straight' },
  { value: 'wavy', label: 'Wavy' },
  { value: 'curly', label: 'Curly' },
  { value: 'coily', label: 'Coily' },
  { value: 'thinning', label: 'Thinning' },
];

const BEARD_OPTIONS = [
  { value: 'none', label: 'None / Clean Shaven' },
  { value: 'stubble', label: 'Stubble' },
  { value: 'short', label: 'Short Beard' },
  { value: 'full', label: 'Full Beard' },
];

const LANG_OPTIONS = [
  { value: 'en', label: 'English', desc: 'Clipper guards & technical terms' },
  { value: 'ur', label: 'Roman Urdu', desc: 'Conversational local barber script' },
];

export default function ProfilePage() {
  const { user, setUser } = useAuth();

  const [form, setForm] = useState({
    name: '',
    gender: 'male',
    hairType: 'straight',
    beardPreference: 'short',
    preferredLanguage: 'en',
  });
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [statusMessage, setStatusMessage] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    if (!user) {
      setLoading(false);
      return;
    }

    let cancelled = false;
    fetch('/api/profile', { cache: 'no-store' })
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (!cancelled && data?.user) {
          setForm({
            name: data.user.name || '',
            gender: data.user.gender || 'male',
            hairType: data.user.hairType || 'straight',
            beardPreference: data.user.beardPreference || 'short',
            preferredLanguage: data.user.preferredLanguage || 'en',
          });
        }
      })
      .catch(() => {})
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [user]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    setError('');
    setStatusMessage('');

    try {
      const res = await fetch('/api/profile', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(form),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || 'Could not update profile.');
        return;
      }

      if (data.user) {
        setUser(data.user);
      }
      setStatusMessage('Grooming profile saved successfully.');
    } catch {
      setError('Network error while saving profile.');
    } finally {
      setSaving(false);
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
            Sign In to Manage Your Profile
          </h1>
          <p className="mt-2 text-sm text-slate-400">
            Save your default hair type, beard preference, gender, and preferred barber
            instruction language.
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
    <div className="mx-auto max-w-3xl px-4 py-8 sm:px-6 lg:px-8 space-y-6">
      <div>
        <p className="font-mono text-xs uppercase tracking-widest text-cyan-400">
          Grooming Preferences
        </p>
        <h1 className="mt-1 font-display text-2xl font-bold text-white sm:text-3xl">
          Profile Settings
        </h1>
        <p className="mt-1 text-sm text-slate-400">
          These defaults pre-fill every new AI scan and tailor your hairstyle &amp; beard
          instructions.
        </p>
      </div>

      {loading ? (
        <div className="glass-card flex min-h-[260px] items-center justify-center">
          <Loader2 className="h-7 w-7 animate-spin text-emerald-400" />
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="glass-card p-6 sm:p-8 space-y-6">
          {/* Account Summary Banner */}
          <div className="flex items-center gap-4 rounded-xl border border-white/10 bg-[#10131A]/80 p-4">
            <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-emerald-500/25 to-cyan-500/25 border border-emerald-400/30 text-emerald-300">
              <UserCircle2 className="h-6 w-6" />
            </div>
            <div className="min-w-0">
              <p className="truncate font-display text-base font-semibold text-white">
                {user.name}
              </p>
              <p className="truncate font-mono text-xs text-slate-400">{user.email}</p>
            </div>
          </div>

          {error && (
            <div className="flex items-start gap-2.5 rounded-xl border border-red-500/35 bg-red-500/10 p-3.5 text-sm text-red-200">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-red-400" />
              <span>{error}</span>
            </div>
          )}

          {statusMessage && (
            <div className="flex items-start gap-2.5 rounded-xl border border-emerald-400/35 bg-emerald-500/10 p-3.5 text-sm text-emerald-200">
              <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-400" />
              <span>{statusMessage}</span>
            </div>
          )}

          {/* Display Name */}
          <div>
            <label
              htmlFor="profile-name"
              className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-slate-300"
            >
              Display Name
            </label>
            <input
              id="profile-name"
              type="text"
              required
              minLength={2}
              maxLength={80}
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              className="input-glass"
            />
          </div>

          {/* Gender */}
          <div>
            <span className="block text-xs font-semibold uppercase tracking-wider text-slate-300">
              Gender
            </span>
            <div className="mt-2.5 flex flex-wrap gap-2">
              {GENDER_OPTIONS.map((opt) => (
                <button
                  key={opt.value}
                  type="button"
                  onClick={() => setForm({ ...form, gender: opt.value })}
                  className={`rounded-full border px-4 py-2 text-xs font-semibold transition-all ${
                    form.gender === opt.value
                      ? 'border-emerald-400 bg-emerald-500/20 text-emerald-200'
                      : 'border-white/10 bg-white/5 text-slate-300 hover:border-white/25'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>

          {/* Hair Type */}
          <div>
            <span className="block text-xs font-semibold uppercase tracking-wider text-slate-300">
              Hair Type
            </span>
            <div className="mt-2.5 flex flex-wrap gap-2">
              {HAIR_OPTIONS.map((opt) => (
                <button
                  key={opt.value}
                  type="button"
                  onClick={() => setForm({ ...form, hairType: opt.value })}
                  className={`rounded-full border px-4 py-2 text-xs font-semibold transition-all ${
                    form.hairType === opt.value
                      ? 'border-emerald-400 bg-emerald-500/20 text-emerald-200'
                      : 'border-white/10 bg-white/5 text-slate-300 hover:border-white/25'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>

          {/* Beard Preference */}
          <div>
            <span className="block text-xs font-semibold uppercase tracking-wider text-slate-300">
              Beard Preference
            </span>
            <div className="mt-2.5 flex flex-wrap gap-2">
              {BEARD_OPTIONS.map((opt) => (
                <button
                  key={opt.value}
                  type="button"
                  onClick={() => setForm({ ...form, beardPreference: opt.value })}
                  className={`rounded-full border px-4 py-2 text-xs font-semibold transition-all ${
                    form.beardPreference === opt.value
                      ? 'border-cyan-400 bg-cyan-500/20 text-cyan-200'
                      : 'border-white/10 bg-white/5 text-slate-300 hover:border-white/25'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>

          {/* Default Language */}
          <div>
            <span className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-slate-300">
              <Languages className="h-3.5 w-3.5 text-cyan-400" />
              Default Barber Instruction Language
            </span>
            <div className="mt-2.5 grid grid-cols-1 gap-3 sm:grid-cols-2">
              {LANG_OPTIONS.map((opt) => (
                <button
                  key={opt.value}
                  type="button"
                  onClick={() => setForm({ ...form, preferredLanguage: opt.value })}
                  className={`rounded-xl border p-3.5 text-left transition-all ${
                    form.preferredLanguage === opt.value
                      ? 'border-emerald-400 bg-emerald-500/15 text-white shadow-glow-emerald'
                      : 'border-white/10 bg-white/5 text-slate-300 hover:border-white/25'
                  }`}
                >
                  <p className="text-sm font-semibold">{opt.label}</p>
                  <p className="mt-0.5 text-xs text-slate-400">{opt.desc}</p>
                </button>
              ))}
            </div>
          </div>

          <div className="pt-2">
            <button type="submit" disabled={saving} className="btn-primary w-full sm:w-auto px-8">
              {saving ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Saving Preferences...
                </>
              ) : (
                <>
                  <Save className="h-4 w-4" />
                  Save Changes
                </>
              )}
            </button>
          </div>
        </form>
      )}
    </div>
  );
}
