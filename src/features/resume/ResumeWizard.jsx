import { useState } from 'react';
import { ArrowLeft, ArrowRight, Check, CheckCircle2, Sparkles } from 'lucide-react';
import { Badge, Button, Card, CardBody, Field, Input, Select, Stepper, useToast } from '@/components/ui';
import { ScoreRing } from '@/components/charts';
import { RESUME_TEMPLATES, ROLE_SKILL_SUGGESTIONS, createBlankResume } from './resumeData';
import { analyzeResumeAts } from './atsAnalyzer';
import {
  CertificationsEditor,
  EducationEditor,
  ExperienceEditor,
  PersonalInfoEditor,
  ProjectsEditor,
  SkillsEditor,
} from './ResumeSectionEditors';
import { ResumeDocument } from './ResumeDocument';
import { cn, scoreLabel, scoreTone } from '@/lib/utils';

const WIZARD_STEPS = [
  'Goal & Template',
  'Personal Info',
  'Experience',
  'Projects',
  'Education',
  'Skills & Certs',
  'Review',
];

/**
 * ResumeWizard — guided 7-step creation flow with live summary and instant ATS score preview.
 */
export function ResumeWizard({ user, onComplete, onCancel }) {
  const toast = useToast();
  const [step, setStep] = useState(0);
  const [draft, setDraft] = useState(() => createBlankResume(user));

  const patchDraft = (patch) => setDraft((d) => ({ ...d, ...patch, updatedAt: new Date().toISOString() }));
  const ats = analyzeResumeAts(draft);

  const prefillSample = () => {
    const role = draft.targetRole || 'Frontend Developer';
    const roleSkills = ROLE_SKILL_SUGGESTIONS[role] || ROLE_SKILL_SUGGESTIONS['Frontend Developer'];
    patchDraft({
      personal: {
        ...draft.personal,
        fullName: draft.personal.fullName || user?.fullName || 'Aarav Sharma',
        email: draft.personal.email || user?.email || 'aarav.sharma@example.com',
        phone: draft.personal.phone || '+91 98765 43210',
        location: draft.personal.location || 'Bengaluru, India',
        headline: `${role} · B.Tech Computer Science`,
        summary:
          'Final-year Computer Science student focused on building fast, accessible web products. Shipped production applications serving 2,000+ users and collaborated across agile engineering teams.',
      },
      skills: {
        technical: roleSkills.slice(0, 7),
        tools: ['Git', 'VS Code', 'Figma', 'Postman'],
        soft: ['Technical Writing', 'Code Review'],
      },
    });
    toast({ type: 'success', title: 'Sample profile loaded', description: 'You can customize every field across the steps.' });
  };

  return (
    <div className="space-y-6 animate-fade-up">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <div className="text-[12px] font-semibold uppercase tracking-[0.08em] text-brand">Guided Wizard</div>
          <h1 className="text-2xl font-semibold tracking-tight text-fg">Create a new ATS-ready resume</h1>
        </div>
        <div className="flex items-center gap-2">
          <Button variant="soft" size="sm" icon={Sparkles} onClick={prefillSample}>
            Pre-fill from profile
          </Button>
          {onCancel && (
            <Button variant="ghost" size="sm" onClick={onCancel}>
              Cancel
            </Button>
          )}
        </div>
      </div>

      <Card>
        <CardBody className="space-y-6">
          <Stepper steps={WIZARD_STEPS} current={step} />

          <div key={step} className="animate-fade-in">
            {step === 0 && (
              <div className="space-y-5">
                <div className="grid gap-4 sm:grid-cols-2">
                  <Field label="Resume title">
                    {({ id }) => (
                      <Input
                        id={id}
                        value={draft.title}
                        onChange={(e) => patchDraft({ title: e.target.value })}
                        placeholder="e.g. Frontend Developer — Razorpay"
                      />
                    )}
                  </Field>
                  <Field label="Target role">
                    {({ id }) => (
                      <Select
                        id={id}
                        value={draft.targetRole}
                        onChange={(e) => patchDraft({ targetRole: e.target.value })}
                      >
                        {Object.keys(ROLE_SKILL_SUGGESTIONS).map((r) => (
                          <option key={r}>{r}</option>
                        ))}
                      </Select>
                    )}
                  </Field>
                </div>

                <div>
                  <label className="text-[13px] font-medium text-fg">Select an ATS-friendly template</label>
                  <div className="mt-2.5 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
                    {RESUME_TEMPLATES.map((tpl) => {
                      const active = draft.template === tpl.id;
                      return (
                        <button
                          key={tpl.id}
                          type="button"
                          onClick={() => patchDraft({ template: tpl.id })}
                          className={cn(
                            'rounded-xl border p-3.5 text-left transition-all',
                            active ? 'border-brand bg-brand-soft/60 ring-2 ring-[var(--ring)]' : 'border-line bg-surface hover:border-line-strong',
                          )}
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-sm font-semibold text-fg">{tpl.name}</span>
                            {active && (
                              <span className="grid h-5 w-5 place-items-center rounded-full bg-brand text-white">
                                <Check size={12} />
                              </span>
                            )}
                          </div>
                          <p className="mt-1 text-xs text-muted">{tpl.description}</p>
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>
            )}

            {step === 1 && <PersonalInfoEditor resume={draft} onChange={patchDraft} />}
            {step === 2 && <ExperienceEditor resume={draft} onChange={patchDraft} />}
            {step === 3 && <ProjectsEditor resume={draft} onChange={patchDraft} />}
            {step === 4 && <EducationEditor resume={draft} onChange={patchDraft} />}
            {step === 5 && (
              <div className="space-y-6">
                <SkillsEditor resume={draft} onChange={patchDraft} />
                <div className="h-px bg-line" />
                <CertificationsEditor resume={draft} onChange={patchDraft} />
              </div>
            )}

            {step === 6 && (
              <div className="grid gap-6 lg:grid-cols-12">
                <div className="space-y-4 lg:col-span-5">
                  <div className="rounded-xl border border-line bg-surface-2/50 p-4">
                    <div className="flex items-center gap-4">
                      <ScoreRing value={ats.score} size={86} stroke={8} label="ATS" />
                      <div>
                        <Badge tone={scoreTone(ats.score)}>{scoreLabel(ats.score)}</Badge>
                        <h3 className="mt-1.5 text-base font-semibold text-fg">Ready for Studio</h3>
                        <p className="text-xs text-muted">
                          {ats.completion}% sections completed · {draft.template} template
                        </p>
                      </div>
                    </div>
                  </div>
                  <div className="space-y-2 rounded-xl border border-line p-4">
                    <div className="text-xs font-semibold uppercase tracking-wider text-subtle">Quick checks</div>
                    {ats.checks.map((c) => (
                      <div key={c.id} className="flex items-start gap-2 text-xs">
                        <CheckCircle2 size={14} className={cn('mt-0.5 shrink-0', c.ok ? 'text-success' : 'text-subtle')} />
                        <span className={c.ok ? 'text-fg' : 'text-muted'}>{c.label}</span>
                      </div>
                    ))}
                  </div>
                </div>
                <div className="overflow-auto rounded-xl border border-line bg-surface-2/60 p-3 lg:col-span-7 max-h-[520px]">
                  <div className="mx-auto w-[460px] origin-top scale-[0.58] sm:scale-[0.62]" style={{ height: 660 }}>
                    <ResumeDocument resume={draft} />
                  </div>
                </div>
              </div>
            )}
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-line pt-4">
            <Button variant="ghost" icon={ArrowLeft} onClick={() => setStep((s) => Math.max(0, s - 1))} disabled={step === 0}>
              Previous
            </Button>
            <div className="flex items-center gap-2">
              {step < WIZARD_STEPS.length - 1 ? (
                <Button iconRight={ArrowRight} onClick={() => setStep((s) => s + 1)}>
                  Next: {WIZARD_STEPS[step + 1]}
                </Button>
              ) : (
                <Button variant="gradient" icon={Check} onClick={() => onComplete(draft)}>
                  Save & Open in Studio
                </Button>
              )}
            </div>
          </div>
        </CardBody>
      </Card>
    </div>
  );
}
