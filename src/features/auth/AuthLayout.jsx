import { CheckCircle2, Quote } from 'lucide-react';
import { Logo, ThemeToggle } from '@/components/layout';
import { Avatar } from '@/components/ui';
import { ScoreRing } from '@/components/charts';

/** Split-screen layout for auth screens: form left, brand story right. */
export function AuthLayout({ title, subtitle, children, footer }) {
  return (
    <div className="grid min-h-screen bg-bg lg:grid-cols-[1fr_minmax(0,560px)] xl:grid-cols-[1fr_640px]">
      <div className="flex flex-col px-5 py-6 sm:px-10">
        <div className="flex items-center justify-between">
          <Logo />
          <ThemeToggle />
        </div>
        <div className="flex flex-1 items-center justify-center py-10">
          <div className="w-full max-w-[400px] animate-fade-up">
            <h1 className="text-[28px] font-bold tracking-[-0.03em]">{title}</h1>
            {subtitle && <p className="mt-2 text-sm text-muted">{subtitle}</p>}
            <div className="mt-8">{children}</div>
            {footer && <div className="mt-8 text-center text-sm text-muted">{footer}</div>}
          </div>
        </div>
        <p className="text-center text-xs text-subtle">Protected by industry-standard encryption · We never share your data.</p>
      </div>

      <aside className="relative hidden overflow-hidden bg-[#0b0b1a] lg:block">
        <div className="absolute inset-0 bg-[radial-gradient(60%_50%_at_70%_20%,rgb(99_102_241/0.45),transparent),radial-gradient(50%_40%_at_20%_90%,rgb(124_58_237/0.35),transparent)]" />
        <div className="absolute inset-0 bg-grid opacity-60 [--grid-line:rgb(255_255_255/0.05)]" />
        <div className="relative flex h-full flex-col justify-between p-12 text-white">
          <div className="text-[13px] font-medium text-white/60">From Skills to Shortlisting</div>

          <div className="mx-auto w-full max-w-sm space-y-4">
            <div className="rounded-2xl border border-white/10 bg-white/[0.06] p-5 backdrop-blur-md">
              <div className="flex items-center gap-4">
                <ScoreRing value={88} size={84} stroke={8} tone="success">
                  <span className="font-display text-xl font-bold">88</span>
                </ScoreRing>
                <div>
                  <div className="text-sm font-semibold">ATS score improved</div>
                  <div className="text-[13px] text-white/60">54 → 88 after 6 AI suggestions</div>
                </div>
              </div>
            </div>
            <div className="ml-8 rounded-2xl border border-white/10 bg-white/[0.06] p-4 backdrop-blur-md">
              {['Resume tailored for Razorpay', 'Email drafted & approved', 'Interview scheduled'].map((t) => (
                <div key={t} className="flex items-center gap-2.5 py-1 text-[13px] text-white/85">
                  <CheckCircle2 size={15} className="text-emerald-400" /> {t}
                </div>
              ))}
            </div>
          </div>

          <figure className="max-w-md">
            <Quote size={22} className="text-white/30" />
            <blockquote className="mt-3 text-lg font-medium leading-relaxed">
              “CareerPilot showed me exactly what was missing. Six weeks later I had three offers.”
            </blockquote>
            <figcaption className="mt-5 flex items-center gap-3">
              <Avatar name="Ananya Rao" size="md" className="ring-white/10" />
              <div>
                <div className="text-sm font-semibold">Ananya Rao</div>
                <div className="text-[13px] text-white/60">Software Engineer, Atlassian</div>
              </div>
            </figcaption>
          </figure>
        </div>
      </aside>
    </div>
  );
}
