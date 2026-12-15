import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowLeft, ArrowRight, Code2, Database, Palette, Brain, Smartphone, ShieldCheck, Cloud, LineChart, FileUp, Wand2, CheckCircle2, Loader2 } from 'lucide-react';
import { Logo, ThemeToggle } from '@/components/layout';
import { Button, Field, Input, Select, Stepper, TagInput, Textarea, AiTag, useToast } from '@/components/ui';
import { useAuth } from '@/app/providers/AuthProvider';
import { cn, delay } from '@/lib/utils';

const roles = [
  { id: 'Frontend Developer', icon: Palette, skills: ['JavaScript', 'React', 'TypeScript', 'HTML', 'CSS', 'Tailwind CSS', 'Git'] },
  { id: 'Backend Developer', icon: Database, skills: ['Node.js', 'Python', 'SQL', 'PostgreSQL', 'REST APIs', 'Docker', 'Git'] },
  { id: 'Full-Stack Developer', icon: Code2, skills: ['JavaScript', 'React', 'Node.js', 'SQL', 'MongoDB', 'REST APIs', 'Git'] },
  { id: 'Data Analyst', icon: LineChart, skills: ['SQL', 'Excel', 'Python', 'Pandas', 'Power BI', 'Statistics'] },
  { id: 'ML Engineer', icon: Brain, skills: ['Python', 'PyTorch', 'scikit-learn', 'NumPy', 'SQL', 'MLOps'] },
  { id: 'Mobile Developer', icon: Smartphone, skills: ['Kotlin', 'Swift', 'React Native', 'Flutter', 'Firebase'] },
  { id: 'Cloud / DevOps', icon: Cloud, skills: ['AWS', 'Docker', 'Kubernetes', 'Linux', 'CI/CD', 'Terraform'] },
  { id: 'Cybersecurity', icon: ShieldCheck, skills: ['Networking', 'Linux', 'Python', 'OWASP', 'SIEM', 'Cryptography'] },
];

const levels = [
  { id: 'student', label: 'Student', sub: 'Still studying' },
  { id: 'fresher', label: 'Fresher', sub: '0–1 years' },
  { id: 'junior', label: 'Junior', sub: '1–3 years' },
  { id: 'mid', label: 'Mid-level', sub: '3+ years' },
];

const STEPS = ['Goal', 'Education', 'Skills', 'Import'];

function OptionCard({ active, onClick, children, className }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={active}
      className={cn(
        'rounded-xl border p-3.5 text-left transition-all duration-150',
        active ? 'border-brand bg-brand-soft ring-4 ring-[var(--ring)]' : 'border-line bg-surface hover:border-line-strong hover:bg-surface-2',
        className,
      )}
    >
      {children}
    </button>
  );
}

export default function OnboardingPage() {
  const { user, updateUser } = useAuth();
  const navigate = useNavigate();
  const toast = useToast();
  const [step, setStep] = useState(0);
  const [finishing, setFinishing] = useState(false);
  const [extracting, setExtracting] = useState(false);
  const [data, setData] = useState({
    targetRole: user?.targetRole && user?.onboardingCompleted ? user.targetRole : '',
    experienceLevel: 'student',
    jobTypes: ['Internship'],
    institution: '',
    degree: 'B.Tech',
    field: 'Computer Science',
    gradYear: '2027',
    skills: user?.skills || [],
    resumeText: '',
  });

  const set = (patch) => setData((d) => ({ ...d, ...patch }));
  const role = roles.find((r) => r.id === data.targetRole);

  const canNext = [
    !!data.targetRole && data.jobTypes.length > 0,
    data.institution.trim().length > 1,
    data.skills.length >= 3,
    true,
  ][step];

  const extract = async () => {
    setExtracting(true);
    await delay(1400);
    const text = data.resumeText.toLowerCase();
    const known = ['javascript', 'react', 'node.js', 'python', 'sql', 'git', 'java', 'html', 'css', 'mongodb', 'typescript', 'docker', 'aws', 'c++'];
    const found = known.filter((k) => text.includes(k.replace('.js', ''))).map((k) => k.replace(/(^|\.)\w/g, (m) => m.toUpperCase()));
    const merged = [...new Set([...data.skills, ...found])];
    set({ skills: merged });
    setExtracting(false);
    toast({ type: found.length ? 'success' : 'info', title: found.length ? `Extracted ${found.length} skills` : 'No new skills found', description: found.length ? found.join(', ') : 'You can add them manually in the previous step.' });
  };

  const finish = async () => {
    setFinishing(true);
    await delay(1200);
    await updateUser({
      targetRole: data.targetRole,
      experienceLevel: data.experienceLevel,
      jobTypes: data.jobTypes,
      skills: data.skills,
      education: [{ institution: data.institution, degree: data.degree, field: data.field, endYear: data.gradYear }],
      onboardingCompleted: true,
    });
    toast({ title: 'Your workspace is ready', description: `Personalised for ${data.targetRole}.` });
    navigate('/dashboard', { replace: true });
  };

  if (finishing) {
    return (
      <div className="grid min-h-screen place-items-center bg-bg p-6">
        <div className="text-center animate-fade-up">
          <Loader2 size={32} className="mx-auto animate-spin text-brand" />
          <h1 className="mt-5 text-xl font-semibold">Building your career workspace…</h1>
          <div className="mt-5 space-y-2 text-left text-sm text-muted">
            {['Analysing your skills', `Matching ${data.targetRole} requirements`, 'Finding jobs near you'].map((t, i) => (
              <div key={t} className="flex items-center gap-2 animate-fade-up" style={{ animationDelay: `${i * 300}ms` }}>
                <CheckCircle2 size={15} className="text-success" /> {t}
              </div>
            ))}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-bg">
      <header className="flex h-16 items-center justify-between border-b border-line px-5 sm:px-8">
        <Logo to="/" />
        <div className="flex items-center gap-2">
          <span className="hidden text-[13px] text-subtle sm:block">Step {step + 1} of {STEPS.length}</span>
          <ThemeToggle />
        </div>
      </header>

      <div className="mx-auto max-w-2xl px-5 py-10 sm:py-14">
        <Stepper steps={STEPS} current={step} />

        <div key={step} className="mt-10 animate-fade-up">
          {step === 0 && (
            <section>
              <h1 className="text-2xl font-bold tracking-tight sm:text-[28px]">Hi {user?.fullName?.split(' ')[0]}, what role are you aiming for?</h1>
              <p className="mt-2 text-sm text-muted">We'll tailor your resume, interviews, job matches and skill roadmap to this goal. You can change it anytime.</p>
              <div className="mt-6 grid grid-cols-2 gap-2.5 sm:grid-cols-4">
                {roles.map((r) => (
                  <OptionCard key={r.id} active={data.targetRole === r.id} onClick={() => set({ targetRole: r.id })}>
                    <r.icon size={18} className={data.targetRole === r.id ? 'text-brand' : 'text-muted'} />
                    <div className="mt-2.5 text-[13px] font-medium leading-snug">{r.id}</div>
                  </OptionCard>
                ))}
              </div>
              <h2 className="mt-8 text-sm font-semibold">Experience level</h2>
              <div className="mt-3 grid grid-cols-2 gap-2.5 sm:grid-cols-4">
                {levels.map((l) => (
                  <OptionCard key={l.id} active={data.experienceLevel === l.id} onClick={() => set({ experienceLevel: l.id })}>
                    <div className="text-[13px] font-medium">{l.label}</div>
                    <div className="text-xs text-subtle">{l.sub}</div>
                  </OptionCard>
                ))}
              </div>
              <h2 className="mt-8 text-sm font-semibold">Looking for</h2>
              <div className="mt-3 flex flex-wrap gap-2">
                {['Internship', 'Full-time', 'Part-time', 'Remote'].map((t) => {
                  const on = data.jobTypes.includes(t);
                  return (
                    <button
                      key={t}
                      onClick={() => set({ jobTypes: on ? data.jobTypes.filter((x) => x !== t) : [...data.jobTypes, t] })}
                      className={cn('h-9 rounded-full border px-4 text-[13px] font-medium transition-all', on ? 'border-brand bg-brand text-white' : 'border-line bg-surface text-muted hover:text-fg')}
                    >
                      {t}
                    </button>
                  );
                })}
              </div>
            </section>
          )}

          {step === 1 && (
            <section>
              <h1 className="text-2xl font-bold tracking-tight sm:text-[28px]">Tell us about your education</h1>
              <p className="mt-2 text-sm text-muted">Your most recent or current degree. Add more later in your profile.</p>
              <div className="mt-6 grid gap-4 sm:grid-cols-2">
                <Field label="College / University" className="sm:col-span-2">
                  {({ id }) => <Input id={id} placeholder="e.g. VIT Vellore" value={data.institution} onChange={(e) => set({ institution: e.target.value })} />}
                </Field>
                <Field label="Degree">
                  {({ id }) => (
                    <Select id={id} value={data.degree} onChange={(e) => set({ degree: e.target.value })}>
                      {['B.Tech', 'B.E.', 'B.Sc', 'BCA', 'M.Tech', 'MCA', 'M.Sc', 'MBA', 'Diploma', 'Other'].map((d) => (
                        <option key={d}>{d}</option>
                      ))}
                    </Select>
                  )}
                </Field>
                <Field label="Graduation year">
                  {({ id }) => (
                    <Select id={id} value={data.gradYear} onChange={(e) => set({ gradYear: e.target.value })}>
                      {['2024', '2025', '2026', '2027', '2028', '2029'].map((y) => (
                        <option key={y}>{y}</option>
                      ))}
                    </Select>
                  )}
                </Field>
                <Field label="Field of study" className="sm:col-span-2">
                  {({ id }) => <Input id={id} placeholder="Computer Science" value={data.field} onChange={(e) => set({ field: e.target.value })} />}
                </Field>
              </div>
            </section>
          )}

          {step === 2 && (
            <section>
              <h1 className="text-2xl font-bold tracking-tight sm:text-[28px]">What are your strongest skills?</h1>
              <p className="mt-2 text-sm text-muted">Add at least 3. Suggestions are based on {data.targetRole || 'your goal'}.</p>
              <TagInput className="mt-6" value={data.skills} onChange={(skills) => set({ skills })} placeholder="e.g. React, Python, SQL" suggestions={role?.skills || []} />
              <p className="mt-3 text-xs text-subtle">{data.skills.length} added · {Math.max(0, 3 - data.skills.length)} more needed</p>
            </section>
          )}

          {step === 3 && (
            <section>
              <div className="flex items-center gap-2">
                <h1 className="text-2xl font-bold tracking-tight sm:text-[28px]">Have an existing resume?</h1>
                <AiTag />
              </div>
              <p className="mt-2 text-sm text-muted">Paste it below and we'll extract your skills, projects and experience. Optional — you can skip this.</p>
              <Textarea className="mt-6 min-h-44" placeholder="Paste your resume text or describe your experience in your own words…" value={data.resumeText} onChange={(e) => set({ resumeText: e.target.value })} />
              <div className="mt-3 flex flex-wrap items-center gap-2">
                <Button variant="soft" icon={Wand2} loading={extracting} disabled={data.resumeText.trim().length < 20} onClick={extract}>
                  Extract with AI
                </Button>
                <span className="inline-flex items-center gap-1.5 text-xs text-subtle">
                  <FileUp size={13} /> PDF upload arrives with the Resume Studio import.
                </span>
              </div>
              <div className="mt-6 rounded-xl border border-line bg-surface p-4">
                <div className="text-[13px] font-medium">Profile summary</div>
                <dl className="mt-3 grid grid-cols-2 gap-x-4 gap-y-2 text-[13px]">
                  <dt className="text-subtle">Goal</dt>
                  <dd className="text-fg">{data.targetRole}</dd>
                  <dt className="text-subtle">Education</dt>
                  <dd className="text-fg">{data.degree}, {data.institution}</dd>
                  <dt className="text-subtle">Skills</dt>
                  <dd className="text-fg">{data.skills.length} skills</dd>
                </dl>
              </div>
            </section>
          )}
        </div>

        <div className="mt-10 flex items-center justify-between border-t border-line pt-6">
          <Button variant="ghost" icon={ArrowLeft} onClick={() => setStep((s) => s - 1)} disabled={step === 0}>
            Back
          </Button>
          {step < STEPS.length - 1 ? (
            <Button iconRight={ArrowRight} disabled={!canNext} onClick={() => setStep((s) => s + 1)}>
              Continue
            </Button>
          ) : (
            <Button variant="gradient" iconRight={ArrowRight} onClick={finish}>
              {data.resumeText ? 'Finish setup' : 'Skip & finish'}
            </Button>
          )}
        </div>
      </div>
    </div>
  );
}
