import { FileText, MessagesSquare, Briefcase, BookOpenCheck, Sparkles, Send, Target, Check } from 'lucide-react';
import { cn } from '@/lib/utils';

function SectionHeading({ eyebrow, title, description, className }) {
  return (
    <div className={cn('mx-auto max-w-2xl text-center', className)}>
      <div className="text-[12.5px] font-semibold uppercase tracking-[0.1em] text-brand">{eyebrow}</div>
      <h2 className="mt-3 text-3xl font-bold tracking-[-0.03em] sm:text-[42px] sm:leading-[1.1]">{title}</h2>
      {description && <p className="mt-4 text-base leading-relaxed text-muted">{description}</p>}
    </div>
  );
}
export { SectionHeading };

function ResumeVisual() {
  return (
    <div className="mt-6 grid grid-cols-5 gap-3">
      <div className="col-span-3 space-y-2 rounded-lg border border-line bg-surface p-3">
        <div className="h-2.5 w-24 rounded bg-fg/80" />
        <div className="h-1.5 w-32 rounded bg-surface-3" />
        <div className="pt-2 space-y-1.5">
          {[90, 75, 82, 60].map((w, i) => (
            <div key={i} className="h-1.5 rounded bg-surface-3" style={{ width: `${w}%` }} />
          ))}
        </div>
        <div className="flex gap-1 pt-1">
          {['React', 'Node', 'SQL'].map((s) => (
            <span key={s} className="rounded bg-brand-soft px-1.5 py-0.5 text-[9.5px] font-medium text-brand-soft-fg">{s}</span>
          ))}
        </div>
      </div>
      <div className="col-span-2 space-y-2">
        <div className="rounded-lg border border-line bg-surface p-2.5">
          <div className="text-[10px] text-subtle">ATS score</div>
          <div className="font-display text-xl font-bold text-success">82</div>
        </div>
        <div className="rounded-lg bg-brand-soft p-2.5 text-[10.5px] leading-snug text-brand-soft-fg">“Led a team of 4” → “Led 4 engineers to ship X, +32% retention”</div>
      </div>
    </div>
  );
}

function InterviewVisual() {
  return (
    <div className="mt-6 space-y-2">
      <div className="max-w-[85%] rounded-xl rounded-tl-sm bg-surface-2 px-3 py-2 text-[12px]">How does React's reconciliation work?</div>
      <div className="ml-auto max-w-[85%] rounded-xl rounded-tr-sm bg-brand px-3 py-2 text-[12px] text-white">It diffs the virtual DOM tree using keys and…</div>
      <div className="flex gap-1.5 pt-1">
        {[['Clarity', 8.5], ['Depth', 7.2], ['Accuracy', 9.0]].map(([k, v]) => (
          <span key={k} className="rounded-md border border-line bg-surface px-2 py-1 text-[10.5px] text-muted">
            {k} <b className="text-fg">{v}</b>
          </span>
        ))}
      </div>
    </div>
  );
}

function GapVisual() {
  return (
    <div className="mt-6 space-y-2.5">
      {[
        ['React', 90, 'var(--success)'],
        ['TypeScript', 45, 'var(--warning)'],
        ['Testing', 25, 'var(--danger)'],
      ].map(([s, v, c]) => (
        <div key={s}>
          <div className="mb-1 flex justify-between text-[11px]">
            <span className="text-muted">{s}</span>
            <span className="tabular-nums text-subtle">{v}%</span>
          </div>
          <div className="h-1.5 rounded-full bg-surface-3">
            <div className="h-1.5 rounded-full" style={{ width: `${v}%`, background: c }} />
          </div>
        </div>
      ))}
    </div>
  );
}

const modules = [
  { icon: FileText, title: 'AI Resume Builder', body: 'Describe yourself in plain words. Get an ATS-friendly resume with live preview, 5 templates and one-click PDF.', span: 'lg:col-span-4', visual: <ResumeVisual />, tint: 'var(--brand)' },
  { icon: MessagesSquare, title: 'AI Interview Chatbot', body: 'Technical, HR, resume-based and coding rounds with rubric scoring and actionable feedback.', span: 'lg:col-span-2', visual: <InterviewVisual />, tint: 'var(--violet)' },
  { icon: Target, title: 'Career Gap Analyzer', body: 'See exactly which skills stand between you and your target role, with projects to prove them.', span: 'lg:col-span-2', visual: <GapVisual />, tint: 'var(--warning)' },
  { icon: Briefcase, title: 'Smart Job Finder', body: 'Internships and full-time roles by location, skills and experience — ranked by how well you fit.', span: 'lg:col-span-2', tint: 'var(--teal)' },
  { icon: Send, title: 'Application Assistant', body: 'Tailored resumes and emails for each job. You approve every application before it goes out.', span: 'lg:col-span-2', tint: 'var(--success)' },
  { icon: BookOpenCheck, title: 'Preparation Hub', body: 'Personalised question sheets, sample answers and a 7-day roadmap — downloadable as PDF.', span: 'lg:col-span-3', tint: 'var(--info)' },
  { icon: Sparkles, title: 'Confidence Coach', body: 'Curated lessons on body language, eye contact, self-introduction and professional presence.', span: 'lg:col-span-3', tint: 'var(--danger)' },
];

export function Features() {
  return (
    <section id="features" className="scroll-mt-20 py-24">
      <div className="mx-auto max-w-6xl px-5 sm:px-6">
        <SectionHeading
          eyebrow="One platform, seven copilots"
          title="Everything between you and the offer letter"
          description="Each module shares one career profile, so every resume, interview and job match gets smarter as you grow."
        />
        <div className="mt-14 grid gap-4 sm:grid-cols-2 lg:grid-cols-6">
          {modules.map((m, i) => (
            <article
              key={m.title}
              className={cn('group card relative overflow-hidden p-6 transition-all duration-300 hover:-translate-y-0.5 hover:shadow-[var(--shadow-pop)]', m.span)}
              style={{ animationDelay: `${i * 60}ms` }}
            >
              <div
                className="pointer-events-none absolute -right-16 -top-16 h-40 w-40 rounded-full opacity-0 blur-3xl transition-opacity duration-500 group-hover:opacity-30"
                style={{ background: m.tint }}
              />
              <span className="grid h-10 w-10 place-items-center rounded-xl border border-line" style={{ color: m.tint, background: `color-mix(in srgb, ${m.tint} 10%, var(--surface))` }}>
                <m.icon size={19} />
              </span>
              <h3 className="mt-5 text-[17px] font-semibold">{m.title}</h3>
              <p className="mt-1.5 text-sm leading-relaxed text-muted">{m.body}</p>
              {m.visual}
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}

const steps = [
  { n: '01', title: 'Tell us about you', body: 'Chat naturally or import an existing resume. We extract education, skills, projects and experience into one profile.', points: ['2-minute onboarding', 'Resume import'] },
  { n: '02', title: 'Get your career plan', body: 'Your readiness score, skill gaps and an ATS-optimised resume are generated instantly for your target role.', points: ['Gap analysis', '5 ATS-safe templates'] },
  { n: '03', title: 'Practice & apply', body: 'Rehearse with AI interviewers, discover matched jobs, and send tailored applications you approve.', points: ['Mock interviews', 'Application tracking'] },
];

export function HowItWorks() {
  return (
    <section id="how" className="scroll-mt-20 border-y border-line bg-surface/50 py-24">
      <div className="mx-auto max-w-6xl px-5 sm:px-6">
        <SectionHeading eyebrow="How it works" title="Three steps to your next shortlist" />
        <div className="mt-14 grid gap-6 md:grid-cols-3">
          {steps.map((s, i) => (
            <div key={s.n} className="relative">
              {i < steps.length - 1 && <div className="absolute left-[calc(50%+40px)] right-[-20%] top-6 hidden h-px bg-gradient-to-r from-line-strong to-transparent md:block" />}
              <div className="grid h-12 w-12 place-items-center rounded-2xl border border-line bg-surface font-mono text-sm font-semibold text-brand shadow-[var(--shadow-card)]">{s.n}</div>
              <h3 className="mt-5 text-lg font-semibold">{s.title}</h3>
              <p className="mt-2 text-sm leading-relaxed text-muted">{s.body}</p>
              <ul className="mt-4 space-y-1.5">
                {s.points.map((p) => (
                  <li key={p} className="flex items-center gap-2 text-[13px] text-fg">
                    <Check size={14} className="text-success" /> {p}
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

export function LogoStrip() {
  const names = ['IIT Madras', 'BITS Pilani', 'VIT', 'NIT Trichy', 'Manipal', 'SRM', 'IIIT Hyderabad'];
  return (
    <section className="py-10">
      <div className="mx-auto max-w-6xl px-5 sm:px-6">
        <p className="text-center text-[13px] text-subtle">Trusted by students from 120+ campuses</p>
        <div className="mt-6 flex flex-wrap items-center justify-center gap-x-10 gap-y-4">
          {names.map((n) => (
            <span key={n} className="font-display text-[15px] font-semibold tracking-tight text-subtle/80 transition-colors hover:text-muted">
              {n}
            </span>
          ))}
        </div>
        <div className="mx-auto mt-14 grid max-w-4xl grid-cols-2 gap-6 sm:grid-cols-4">
          {[
            ['48k+', 'Resumes generated'],
            ['3.2×', 'More interview calls'],
            ['120k', 'Mock interviews'],
            ['89%', 'Avg. ATS score'],
          ].map(([v, l]) => (
            <div key={l} className="text-center">
              <div className="font-display text-3xl font-bold tracking-tight">{v}</div>
              <div className="mt-1 text-[13px] text-muted">{l}</div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

