import Link from 'next/link';
import {
  ScanFace,
  Camera,
  Cpu,
  Scissors,
  ShieldCheck,
  Languages,
  ArrowRight,
  CheckCircle2,
} from 'lucide-react';
import ProportionPreviewCard from '@/components/ProportionPreviewCard';

const WORKFLOW_STEPS = [
  {
    step: '01',
    icon: Camera,
    title: 'Upload & Auto-Optimize Selfie',
    description:
      'Drag and drop a front-facing portrait. Client-side HTML5 Canvas compresses it to 1280px max width before securely uploading to Cloudinary—zero local disk writes.',
    accent: 'text-emerald-400 border-emerald-400/30 bg-emerald-500/10',
  },
  {
    step: '02',
    icon: Cpu,
    title: '7-Step Biometric AI Analysis',
    description:
      'Our engineered Gemini Vision pipeline combines your portrait, hair texture, beard preference, and optional facial ratios, strictly validating output through Zod.',
    accent: 'text-cyan-400 border-cyan-400/30 bg-cyan-500/10',
  },
  {
    step: '03',
    icon: Scissors,
    title: 'Barber-Ready English & Roman Urdu Cards',
    description:
      'Get exact Clipper Guard specs (#1.5 / 4.5 mm), fade heights, beard line geometry, styles to avoid, and one-tap Roman Urdu scripts to show your barber.',
    accent: 'text-emerald-300 border-emerald-400/30 bg-emerald-500/10',
  },
];

export default function LandingPage() {
  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 sm:py-16 lg:px-8">
      {/* Hero Section */}
      <section className="grid grid-cols-1 items-center gap-10 lg:grid-cols-12 lg:gap-12">
        <div className="lg:col-span-6 space-y-6">
          <div className="inline-flex items-center gap-2 rounded-full border border-emerald-400/30 bg-emerald-500/10 px-3.5 py-1.5 text-xs font-semibold text-emerald-300">
            <ScanFace className="h-3.5 w-3.5" />
            <span>AI Facial-Geometry &amp; Personal Grooming Advisor</span>
          </div>

          <h1 className="font-display text-3xl font-bold tracking-tight text-white sm:text-5xl sm:leading-[1.12]">
            Discover Your Exact Face Shape &amp; Perfect Haircut with{' '}
            <span className="bg-gradient-to-r from-emerald-400 via-teal-300 to-cyan-400 bg-clip-text text-transparent">
              AI
            </span>
          </h1>

          <p className="max-w-xl text-base leading-relaxed text-slate-300 sm:text-lg">
            Stop guessing at the barbershop. CutMatch AI analyzes your forehead, cheekbone,
            and jawline proportions to match your hair texture with precision cuts, beard
            styling, and instant English &amp; Roman Urdu barber instructions.
          </p>

          <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
            <Link href="/scan" className="btn-primary text-base px-7 py-3.5">
              <ScanFace className="h-5 w-5" />
              Scan Your Face Now
              <ArrowRight className="h-4 w-4" />
            </Link>
            <Link href="/dashboard" className="btn-secondary py-3.5">
              Open Dashboard
            </Link>
          </div>

          <div className="grid grid-cols-1 gap-2.5 pt-2 sm:grid-cols-3">
            <div className="flex items-center gap-2 text-xs text-slate-400">
              <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-400" />
              <span>6 Face Shape Models</span>
            </div>
            <div className="flex items-center gap-2 text-xs text-slate-400">
              <Languages className="h-4 w-4 shrink-0 text-cyan-400" />
              <span>English &amp; Roman Urdu</span>
            </div>
            <div className="flex items-center gap-2 text-xs text-slate-400">
              <ShieldCheck className="h-4 w-4 shrink-0 text-emerald-400" />
              <span>Private &amp; Encrypted Auth</span>
            </div>
          </div>
        </div>

        {/* Interactive Facial-Proportion Preview Card */}
        <div className="lg:col-span-6">
          <ProportionPreviewCard />
        </div>
      </section>

      {/* 3-Step Workflow Section */}
      <section className="mt-20 sm:mt-28">
        <div className="text-center max-w-2xl mx-auto">
          <p className="font-mono text-xs uppercase tracking-widest text-cyan-400">
            How CutMatch AI Works
          </p>
          <h2 className="mt-2 font-display text-2xl font-bold text-white sm:text-3xl">
            From Selfie to Master Barber Blueprint in 3 Steps
          </h2>
          <p className="mt-3 text-sm text-slate-400 sm:text-base">
            Built on a serverless Next.js + MongoDB + Cloudinary + Gemini Vision pipeline with
            strict schema validation and daily quota protection.
          </p>
        </div>

        <div className="mt-10 grid grid-cols-1 gap-6 md:grid-cols-3">
          {WORKFLOW_STEPS.map(({ step, icon: Icon, title, description, accent }) => (
            <div key={step} className="glass-card-hover flex flex-col p-6">
              <div className="flex items-center justify-between">
                <span
                  className={`flex h-11 w-11 items-center justify-center rounded-xl border ${accent}`}
                >
                  <Icon className="h-5 w-5" />
                </span>
                <span className="font-mono text-sm font-semibold text-slate-500">
                  STEP {step}
                </span>
              </div>
              <h3 className="mt-5 font-display text-lg font-semibold text-white">
                {title}
              </h3>
              <p className="mt-2.5 text-sm leading-relaxed text-slate-400">
                {description}
              </p>
            </div>
          ))}
        </div>
      </section>

      {/* Bottom CTA */}
      <section className="mt-20 glass-card relative overflow-hidden p-8 sm:p-10 text-center">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-24 left-1/2 h-48 w-96 -translate-x-1/2 rounded-full bg-emerald-500/20 blur-3xl"
        />
        <div className="relative z-10 mx-auto max-w-xl">
          <h2 className="font-display text-2xl font-bold text-white sm:text-3xl">
            Ready for Your Best Haircut Yet?
          </h2>
          <p className="mt-3 text-sm text-slate-300 sm:text-base">
            Create a free account to unlock up to 10 AI face scans per day, save your grooming
            history, track tried looks, and rate accuracy.
          </p>
          <div className="mt-6 flex flex-col justify-center gap-3 sm:flex-row">
            <Link href="/register" className="btn-primary px-8 py-3.5">
              Create Free Account
            </Link>
            <Link href="/login" className="btn-secondary px-8 py-3.5">
              Sign In
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}
