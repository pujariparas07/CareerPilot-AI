import { useState } from 'react';
import { Check, ChevronDown, ArrowRight, Star } from 'lucide-react';
import { Link } from 'react-router-dom';
import { Avatar, Badge, Button, Modal } from '@/components/ui';
import { Logo } from '@/components/layout';
import { SectionHeading } from './Features';
import { landingLinks } from './LandingNav';
import { cn } from '@/lib/utils';

const stories = [
  { name: 'Priya Nair', role: 'SDE Intern → Flipkart', quote: 'My ATS score went from 54 to 88 in one evening. Three interview calls the next week — the gap analyzer told me exactly what to learn.' },
  { name: 'Rahul Verma', role: 'Frontend Engineer → Zoho', quote: 'The mock interviews felt uncomfortably real. The rubric feedback on my answers was more useful than any YouTube video.' },
  { name: 'Sneha Iyer', role: 'Data Analyst → Deloitte', quote: 'I stopped sending the same resume everywhere. Tailored applications with my approval — and I could track every one.' },
];

export function Testimonials() {
  return (
    <section id="stories" className="scroll-mt-20 py-24">
      <div className="mx-auto max-w-6xl px-5 sm:px-6">
        <SectionHeading eyebrow="Stories" title="Shortlisted, not shortchanged" />
        <div className="mt-14 grid gap-4 md:grid-cols-3">
          {stories.map((s) => (
            <figure key={s.name} className="card flex flex-col p-6">
              <div className="flex gap-0.5 text-warning">
                {Array.from({ length: 5 }).map((_, i) => (
                  <Star key={i} size={14} fill="currentColor" />
                ))}
              </div>
              <blockquote className="mt-4 flex-1 text-[15px] leading-relaxed text-fg">“{s.quote}”</blockquote>
              <figcaption className="mt-6 flex items-center gap-3">
                <Avatar name={s.name} size="md" />
                <div>
                  <div className="text-sm font-semibold">{s.name}</div>
                  <div className="text-[13px] text-muted">{s.role}</div>
                </div>
              </figcaption>
            </figure>
          ))}
        </div>
      </div>
    </section>
  );
}

const plans = [
  {
    name: 'Starter',
    price: { monthly: 0, yearly: 0 },
    blurb: 'Everything you need to get started.',
    features: ['1 resume + 2 templates', '5 mock interviews / month', 'Job finder with match scores', 'Gap analysis for 1 role', 'Confidence Coach library'],
    cta: 'Start free',
    to: '/signup',
  },
  {
    name: 'Pro',
    price: { monthly: 299, yearly: 249 },
    blurb: 'For active job seekers who want results fast.',
    features: ['Unlimited resumes & all templates', 'Unlimited AI interviews + coding', 'Tailored resume per job', 'AI application assistant', 'Company-specific prep sheets', 'Priority AI'],
    cta: 'Start 7-day free trial',
    to: '/signup?plan=pro',
    featured: true,
  },
  {
    name: 'Campus',
    price: null,
    blurb: 'For placement cells & universities.',
    features: ['Everything in Pro for every student', 'Placement analytics dashboard', 'Bulk readiness reports', 'Dedicated success manager'],
    cta: 'Talk to us',
    href: 'mailto:campus@careerpilot.ai',
  },
];

export function Pricing() {
  const [cycle, setCycle] = useState('yearly');
  return (
    <section id="pricing" className="scroll-mt-20 border-y border-line bg-surface/50 py-24">
      <div className="mx-auto max-w-6xl px-5 sm:px-6">
        <SectionHeading eyebrow="Pricing" title="Student-friendly pricing" description="Start free. Upgrade when you're actively applying." />
        <div className="mt-8 flex justify-center">
          <div className="inline-flex rounded-full border border-line bg-surface p-1 text-sm">
            {['monthly', 'yearly'].map((c) => (
              <button
                key={c}
                onClick={() => setCycle(c)}
                className={cn('rounded-full px-4 py-1.5 font-medium capitalize transition-all', cycle === c ? 'bg-fg text-bg' : 'text-muted hover:text-fg')}
              >
                {c} {c === 'yearly' && <span className={cn('ml-1 text-xs', cycle === c ? 'text-bg/70' : 'text-success')}>−17%</span>}
              </button>
            ))}
          </div>
        </div>
        <div className="mt-10 grid gap-4 lg:grid-cols-3">
          {plans.map((p) => (
            <div key={p.name} className={cn('relative flex flex-col rounded-2xl border p-7', p.featured ? 'border-brand bg-surface shadow-[0_20px_60px_-20px_rgb(79_70_229/0.45)]' : 'border-line bg-surface')}>
              {p.featured && <Badge tone="brand" className="absolute -top-3 left-7">Most popular</Badge>}
              <h3 className="text-lg font-semibold">{p.name}</h3>
              <p className="mt-1 text-sm text-muted">{p.blurb}</p>
              <div className="mt-6 flex items-baseline gap-1">
                {p.price ? (
                  <>
                    <span className="font-display text-4xl font-bold tracking-tight">₹{p.price[cycle]}</span>
                    <span className="text-sm text-muted">/ month</span>
                  </>
                ) : (
                  <span className="font-display text-4xl font-bold tracking-tight">Custom</span>
                )}
              </div>
              <ul className="mt-6 flex-1 space-y-2.5">
                {p.features.map((f) => (
                  <li key={f} className="flex items-start gap-2.5 text-sm">
                    <Check size={16} className="mt-0.5 shrink-0 text-brand" /> {f}
                  </li>
                ))}
              </ul>
              <Button to={p.to} href={p.href} variant={p.featured ? 'primary' : 'secondary'} size="lg" className="mt-8 w-full">
                {p.cta}
              </Button>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

const faqs = [
  { q: 'Will my resume pass Applicant Tracking Systems?', a: 'Yes. All templates use real, selectable text, standard section headings and single-column layouts that ATS parsers read reliably. Every resume gets an ATS score with specific fixes.' },
  { q: 'Does CareerPilot apply to jobs automatically without asking?', a: 'Never. The assistant finds roles, tailors your resume and drafts the email — but nothing is sent until you review and approve it.' },
  { q: 'Will the AI invent experience I don\'t have?', a: 'No. The AI only rewrites and organises facts you provide, and shows a diff of every change. If something is missing, it asks you instead of guessing.' },
  { q: 'Is my data private?', a: 'Your data is encrypted, never sold, and never used to train AI models. You can export or permanently delete everything from Settings at any time.' },
  { q: 'Which jobs and locations are covered?', a: 'We aggregate internships and full-time roles from multiple job APIs, with a focus on India and remote-friendly roles. Coverage expands continuously.' },
];

export function Faq() {
  const [open, setOpen] = useState(0);
  return (
    <section id="faq" className="scroll-mt-20 py-24">
      <div className="mx-auto max-w-3xl px-5 sm:px-6">
        <SectionHeading eyebrow="FAQ" title="Questions, answered" />
        <div className="mt-12 divide-y divide-line rounded-2xl border border-line bg-surface">
          {faqs.map((f, i) => (
            <div key={f.q}>
              <button onClick={() => setOpen(open === i ? -1 : i)} className="flex w-full items-center justify-between gap-4 px-6 py-5 text-left" aria-expanded={open === i}>
                <span className="text-[15px] font-medium">{f.q}</span>
                <ChevronDown size={18} className={cn('shrink-0 text-subtle transition-transform duration-200', open === i && 'rotate-180')} />
              </button>
              <div className={cn('grid transition-all duration-300', open === i ? 'grid-rows-[1fr] opacity-100' : 'grid-rows-[0fr] opacity-0')}>
                <div className="overflow-hidden">
                  <p className="px-6 pb-5 text-sm leading-relaxed text-muted">{f.a}</p>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

const legal = {
  Privacy: 'We collect only what is needed to build your career profile and power AI features. Your data is encrypted in transit and at rest, never sold, and never used to train models. You can export or delete your data from Settings at any time.',
  Terms: 'CareerPilot AI provides career tools on an "as is" basis. You remain responsible for the accuracy of information in your resumes and applications. Applications are only submitted after your explicit approval.',
};

export function FooterCta() {
  const [doc, setDoc] = useState(null);
  return (
    <>
      <section className="px-5 pb-24 sm:px-6">
        <div className="relative mx-auto max-w-6xl overflow-hidden rounded-3xl bg-brand-gradient px-6 py-16 text-center text-white sm:px-12">
          <div className="pointer-events-none absolute inset-0 bg-grid opacity-30 [--grid-line:rgb(255_255_255/0.08)]" />
          <h2 className="relative text-3xl font-bold tracking-[-0.03em] sm:text-[42px]">Your next shortlist starts today.</h2>
          <p className="relative mx-auto mt-4 max-w-xl text-white/80">Build your profile in two minutes and get your readiness score, ATS resume and first job matches instantly.</p>
          <div className="relative mt-8 flex justify-center">
            <Link to="/signup" className="inline-flex h-11 items-center gap-2 rounded-xl bg-white px-6 text-[15px] font-semibold text-[#3730a3] shadow-lg transition-transform hover:-translate-y-0.5">
              Create my free account <ArrowRight size={17} />
            </Link>
          </div>
        </div>
      </section>
      <footer className="border-t border-line py-12">
        <div className="mx-auto flex max-w-6xl flex-col gap-8 px-5 sm:px-6 md:flex-row md:items-start md:justify-between">
          <div className="max-w-xs">
            <Logo />
            <p className="mt-3 text-sm text-muted">From Skills to Shortlisting – Your AI-Powered Career Assistant.</p>
          </div>
          <div className="grid grid-cols-2 gap-10 text-sm sm:grid-cols-3">
            <div>
              <div className="mb-3 font-semibold">Product</div>
              <ul className="space-y-2 text-muted">
                {landingLinks.slice(0, 4).map((l) => (
                  <li key={l.href}><a href={l.href} className="hover:text-fg">{l.label}</a></li>
                ))}
              </ul>
            </div>
            <div>
              <div className="mb-3 font-semibold">Account</div>
              <ul className="space-y-2 text-muted">
                <li><Link to="/login" className="hover:text-fg">Log in</Link></li>
                <li><Link to="/signup" className="hover:text-fg">Sign up</Link></li>
                <li><Link to="/forgot-password" className="hover:text-fg">Reset password</Link></li>
              </ul>
            </div>
            <div>
              <div className="mb-3 font-semibold">Company</div>
              <ul className="space-y-2 text-muted">
                {Object.keys(legal).map((k) => (
                  <li key={k}><button onClick={() => setDoc(k)} className="hover:text-fg">{k}</button></li>
                ))}
                <li><a href="mailto:hello@careerpilot.ai" className="hover:text-fg">Contact</a></li>
              </ul>
            </div>
          </div>
        </div>
        <div className="mx-auto mt-10 max-w-6xl px-5 text-xs text-subtle sm:px-6">© {new Date().getFullYear()} CareerPilot AI. All rights reserved.</div>
      </footer>
      <Modal open={!!doc} onClose={() => setDoc(null)} title={`${doc} policy`} footer={<Button onClick={() => setDoc(null)}>Got it</Button>}>
        <p className="text-sm leading-relaxed text-muted">{legal[doc]}</p>
      </Modal>
    </>
  );
}
