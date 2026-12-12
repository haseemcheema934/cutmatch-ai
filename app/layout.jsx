import { Wix_Madefor_Display, Instrument_Sans, Red_Hat_Mono } from 'next/font/google';
import './globals.css';
import { getCurrentUser } from '@/lib/auth';
import { AuthProvider } from '@/components/AuthProvider';
import Navbar from '@/components/Navbar';

const wixDisplay = Wix_Madefor_Display({
  subsets: ['latin'],
  weight: ['500', '600', '700'],
  variable: '--font-display',
  display: 'swap',
});

const instrumentSans = Instrument_Sans({
  subsets: ['latin'],
  weight: ['400', '500', '600', '700'],
  variable: '--font-sans',
  display: 'swap',
});

const redHatMono = Red_Hat_Mono({
  subsets: ['latin'],
  weight: ['400', '500', '600'],
  variable: '--font-mono',
  display: 'swap',
});

export const metadata = {
  title: 'CutMatch AI — Face-Shape & Personal Grooming Advisor',
  description:
    'Discover your exact face shape, biometric proportions, tailored haircuts, and bilingual English & Roman Urdu barber instructions powered by AI.',
};

export default async function RootLayout({ children }) {
  const initialUser = await getCurrentUser();

  return (
    <html
      lang="en"
      className={`${wixDisplay.variable} ${instrumentSans.variable} ${redHatMono.variable} dark`}
    >
      <body className="font-sans bg-[#0B0E14] text-[#E1E2EB] antialiased selection:bg-emerald-500/30 selection:text-emerald-200">
        {/* Ambient obsidian glow background */}
        <div
          aria-hidden="true"
          className="pointer-events-none fixed inset-0 -z-10 overflow-hidden"
        >
          <div className="absolute -top-40 left-1/2 h-[480px] w-[680px] -translate-x-1/2 rounded-full bg-emerald-500/10 blur-[120px]" />
          <div className="absolute top-1/3 -right-32 h-[360px] w-[360px] rounded-full bg-cyan-500/10 blur-[110px]" />
          <div className="absolute bottom-0 -left-32 h-[320px] w-[320px] rounded-full bg-emerald-600/8 blur-[110px]" />
        </div>

        <AuthProvider initialUser={initialUser}>
          <div className="flex min-h-screen flex-col">
            <Navbar />
            <main className="flex-1">{children}</main>
            <footer className="border-t border-white/10 bg-[#0B0E14]/80 py-6 text-center text-xs text-slate-500">
              <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-2 px-4 sm:flex-row sm:px-6 lg:px-8">
                <p>
                  CutMatch AI — Precision Facial-Geometry &amp; Personal Grooming Advisor
                </p>
                <p className="font-mono text-[11px] text-slate-500">
                  Gemini Vision · Cloudinary · MongoDB · Next.js App Router
                </p>
              </div>
            </footer>
          </div>
        </AuthProvider>
      </body>
    </html>
  );
}
