import { ArrowRight, Play, Sparkles, CheckCircle2, MapPin, Mic } from 'lucide-react';
import { Button, Badge, CompanyLogo } from '@/components/ui';
import { ScoreRing } from '@/components/charts';
import { companies } from '@/data/mock';

function WindowChrome({ children }) {
  return (
    <div className="overflow-hidden rounded-2xl border border-line bg-surface shadow-[0_30px_80px_-20px_hsl(var(--shadow-color)/0.35)]">
      <div className="flex h-9 items-center gap-1.5 border-b border-line bg-surface-2/60 px-4">
        <span className="h-2.5 w-2.5 rounded-full bg-[#ff5f57]" />
        <span className="h-2.5 w-2.5 rounded-full bg-[#febc2e]" />
        <span className="h-2.5 w-2.5 rounded-full bg-[#28c840]" />
        <span className="mx-auto rounded-md bg-surface px-3 py-0.5 font-mono text-[10.5px] text-subtle">app.careerpilot.ai/dashboard</span>
      </div>
      {children}
    </div>
  );
}

/** Product preview composed from real UI primitives (no static screenshot). */
function HeroPreview() {
  const matches = [
    { c: companies.razorpay, role: 'Frontend Engineer Intern', loc: 'Bengaluru', m: 92 },
    { c: companies.atlassian, role: 'Software Engineer I', loc: 'Remote', m: 86 },
    { c: companies.freshworks, role: 'React Developer', loc: 'Chennai', m: 81 },
  ];
  return (
    <div className="relative">
      <WindowChrome>
        <div className="grid gap-4 p-4 sm:grid-cols-5 sm:p-5">
          <div className="space-y-4 sm:col-span-3">
            <div className="rounded-xl border border-line p-4">
              <div className="flex items-center justify-between">
                <div>
                  <div className="text-xs text-muted">Career readiness</div>
                  <div className="mt-1 font-display text-lg font-semibold">Frontend Developer</div>
                </div>
                <Badge tone="success" dot>+6 this week</Badge>
              </div>
              <div className="mt-4 grid grid-cols-4 gap-3">
                {[
                  ['Resume', 86, 'var(--success)'],
                  ['Skills', 68, 'var(--warning)'],
                  ['Interview', 74, 'var(--brand)'],
                  ['Applied', 58, 'var(--teal)'],
                ].map(([l, v, c]) => (
                  <div key={l}>
                    <div className="text-[11px] text-subtle">{l}</div>
                    <div className="mt-1 text-sm font-semibold tabular-nums">{v}%</div>
                    <div className="mt-1.5 h-1 rounded-full bg-surface-3">
                      <div className="h-1 rounded-full" style={{ width: `${v}%`, background: c }} />
                    </div>
                  </div>
                ))}
              </div>
            </div>
            <div className="rounded-xl border border-line p-4">
              <div className="mb-3 flex items-center justify-between text-xs">
                <span className="font-medium text-fg">Top job matches</span>
                <span className="text-subtle">Updated 2m ago</span>
              </div>
              <div className="space-y-2.5">
                {matches.map((j) => (
                  <div key={j.role} className="flex items-center gap-3">
                    <CompanyLogo name={j.c.name} color={j.c.color} size="sm" />
                    <div className="min-w-0 flex-1">
                      <div className="truncate text-[13px] font-medium">{j.role}</div>
                      <div className="flex items-center gap-1 text-[11px] text-subtle">
                        {j.c.name} · <MapPin size={10} /> {j.loc}
                      </div>
                    </div>
                    <span className="rounded-md bg-success-soft px-1.5 py-0.5 text-[11px] font-semibold tabular-nums text-success">{j.m}%</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
          <div className="space-y-4 sm:col-span-2">
            <div className="flex flex-col items-center rounded-xl border border-line p-4">
              <div className="self-start text-xs text-muted">ATS score</div>
              <ScoreRing value={82} size={112} stroke={9} label="of 100" className="my-2" />
              <div className="w-full space-y-1.5 text-[11.5px]">
                {['Keywords matched', 'Clean formatting', 'Quantified impact'].map((t) => (
                  <div key={t} className="flex items-center gap-1.5 text-muted">
                    <CheckCircle2 size={12} className="text-success" /> {t}
                  </div>
                ))}
              </div>
            </div>
            <div className="rounded-xl border border-line bg-surface-2/50 p-3">
              <div className="mb-2 flex items-center gap-1.5 text-[11px] font-medium text-brand">
                <Mic size={12} /> Interview AI
              </div>
              <p className="rounded-lg rounded-tl-sm bg-surface p-2.5 text-[12px] leading-relaxed text-fg shadow-[var(--shadow-card)]">
                Great use of STAR. Add a metric to your result — e.g. “cut load time by 40%”.
              </p>
              <div className="mt-2 flex items-center gap-1.5 text-[11px] text-subtle">
                Answer score <span className="font-semibold text-success">8.4/10</span>
              </div>
            </div>
          </div>
        </div>
      </WindowChrome>

      <div className="absolute -left-6 top-24 hidden rounded-xl border border-line bg-surface p-3 shadow-[var(--shadow-pop)] animate-float lg:block">
        <div className="flex items-center gap-2.5">
          <span className="grid h-8 w-8 place-items-center rounded-lg bg-success-soft text-success">
            <CheckCircle2 size={16} />
          </span>
          <div>
            <div className="text-[12px] font-semibold">Shortlisted at Razorpay</div>
            <div className="text-[11px] text-subtle">Interview on Friday, 11:00</div>
          </div>
        </div>
      </div>
      <div className="absolute -right-5 bottom-16 hidden rounded-xl border border-line bg-surface p-3 shadow-[var(--shadow-pop)] animate-float [animation-delay:1.5s] lg:block">
        <div className="text-[11px] text-subtle">Skill gap closed</div>
        <div className="mt-1 flex items-center gap-1.5">
          <Badge tone="brand">TypeScript</Badge>
          <ArrowRight size={12} className="text-subtle" />
          <span className="text-[12px] font-semibold text-success">+8% match</span>
        </div>
      </div>
    </div>
  );
}

export function Hero() {
  return (
    <section className="relative overflow-hidden pb-20 pt-32 sm:pt-40">
      <div className="pointer-events-none absolute inset-0 bg-grid [mask-image:radial-gradient(ellipse_70%_55%_at_50%_0%,black,transparent)]" />
      <div className="pointer-events-none absolute left-1/2 top-0 h-[520px] w-[900px] -translate-x-1/2 rounded-full bg-[radial-gradient(closest-side,rgb(99_102_241/0.22),transparent)] blur-2xl" />

      <div className="relative mx-auto max-w-6xl px-5 sm:px-6">
        <div className="mx-auto max-w-3xl text-center">
          <a href="#features" className="inline-flex items-center gap-2 rounded-full border border-line bg-surface/80 py-1 pl-1 pr-3 text-[13px] text-muted shadow-[var(--shadow-xs)] backdrop-blur transition-colors hover:border-line-strong animate-fade-up">
            <span className="inline-flex items-center gap-1 rounded-full bg-brand-soft px-2 py-0.5 text-[11.5px] font-semibold text-brand-soft-fg">
              <Sparkles size={12} /> New
            </span>
            AI Job Application Assistant is here
            <ArrowRight size={13} />
          </a>
          <h1 className="mt-6 text-[40px] font-bold leading-[1.05] tracking-[-0.035em] sm:text-6xl lg:text-[68px] animate-fade-up [animation-delay:80ms]">
            From skills to <span className="text-gradient">shortlisting</span>.
          </h1>
          <p className="mx-auto mt-5 max-w-2xl text-base leading-relaxed text-muted sm:text-lg animate-fade-up [animation-delay:160ms]">
            CareerPilot AI turns what you know into ATS-ready resumes, realistic mock interviews, matched jobs and a clear plan to close every skill gap — all in one calm workspace.
          </p>
          <div className="mt-8 flex flex-col items-center justify-center gap-3 sm:flex-row animate-fade-up [animation-delay:240ms]">
            <Button to="/signup" size="lg" variant="gradient" iconRight={ArrowRight}>
              Start free — no card needed
            </Button>
            <Button href="#how" size="lg" variant="secondary" icon={Play}>
              See how it works
            </Button>
          </div>
          <p className="mt-4 text-xs text-subtle animate-fade-up [animation-delay:300ms]">Free forever plan · 2-minute setup · Built for students & early-career talent</p>
        </div>

        <div className="mx-auto mt-16 max-w-5xl animate-fade-up [animation-delay:380ms]">
          <HeroPreview />
        </div>
      </div>
    </section>
  );
}
