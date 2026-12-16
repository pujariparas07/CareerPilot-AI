import { useState } from 'react';
import { CheckCircle2, CircleAlert, Plus, Sparkles, Target } from 'lucide-react';
import { AiTag, Badge, Button, Card, CardBody, CardHeader, Field, Progress, Select, Textarea, useToast } from '@/components/ui';
import { ScoreRing } from '@/components/charts';
import { TARGET_JOBS_FOR_ATS } from './resumeData';
import { analyzeResumeAts } from './atsAnalyzer';
import { cn, scoreLabel, scoreTone } from '@/lib/utils';

export function ResumeAtsPanel({ resume, onAddSkill, onJumpToSection }) {
  const toast = useToast();
  const [targetJobId, setTargetJobId] = useState(TARGET_JOBS_FOR_ATS[0].id);
  const [customJd, setCustomJd] = useState('');

  const ats = analyzeResumeAts(resume, targetJobId, customJd);

  const handleAddMissingSkill = (kw) => {
    onAddSkill?.(kw);
    toast({ type: 'success', title: `Added "${kw}" to Technical Skills`, description: 'ATS keyword match updated.' });
  };

  return (
    <div className="space-y-4">
      <Card>
        <CardHeader
          title="ATS Score & Job Match"
          description="Live simulated parser check against recruiter benchmarks"
          icon={Target}
          action={<AiTag>Mock ATS</AiTag>}
        />
        <CardBody className="space-y-5">
          <Field label="Benchmark against target job">
            {({ id }) => (
              <Select id={id} value={targetJobId} onChange={(e) => setTargetJobId(e.target.value)}>
                {TARGET_JOBS_FOR_ATS.map((job) => (
                  <option key={job.id} value={job.id}>
                    {job.title}
                  </option>
                ))}
                <option value="custom">Paste custom job description…</option>
              </Select>
            )}
          </Field>

          {targetJobId === 'custom' && (
            <Field label="Job description snippet">
              {({ id }) => (
                <Textarea
                  id={id}
                  value={customJd}
                  onChange={(e) => setCustomJd(e.target.value)}
                  placeholder="Paste requirements (e.g. React, TypeScript, REST APIs, Docker, Vitest)..."
                  className="min-h-24 text-xs"
                />
              )}
            </Field>
          )}

          <div className="flex items-center gap-5 rounded-xl border border-line bg-surface-2/50 p-4">
            <ScoreRing value={ats.score} size={96} stroke={9} label="ATS" />
            <div className="min-w-0 flex-1 space-y-2">
              <div className="flex flex-wrap items-center gap-2">
                <Badge tone={scoreTone(ats.score)} size="md">
                  {scoreLabel(ats.score)}
                </Badge>
                <Badge tone="neutral">{ats.completion}% complete</Badge>
              </div>
              <p className="text-xs text-muted leading-relaxed">
                Matched <strong className="text-fg">{ats.matchedKeywords.length}</strong> of{' '}
                <strong className="text-fg">{ats.targetKeywords.length}</strong> target keywords and detected{' '}
                <strong className="text-fg">{ats.quantifiedCount}</strong> quantified bullets.
              </p>
            </div>
          </div>

          {/* Category breakdown */}
          <div className="space-y-3">
            <div className="text-xs font-semibold uppercase tracking-wider text-subtle">Score breakdown</div>
            {ats.categories.map((cat) => (
              <div key={cat.key} className="space-y-1">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-medium text-fg">{cat.label}</span>
                  <span className="font-mono text-muted tabular-nums">{cat.points}</span>
                </div>
                <Progress value={cat.score} tone={scoreTone(cat.score)} size="sm" />
              </div>
            ))}
          </div>
        </CardBody>
      </Card>

      {/* Keyword Gap */}
      <Card>
        <CardHeader
          title="Keyword alignment"
          description="Click a missing keyword to add it straight to your skills"
          icon={Sparkles}
        />
        <CardBody className="space-y-4">
          <div>
            <div className="mb-2 text-xs font-medium text-success">
              Matched ({ats.matchedKeywords.length})
            </div>
            <div className="flex flex-wrap gap-1.5">
              {ats.matchedKeywords.length ? (
                ats.matchedKeywords.map((kw) => (
                  <Badge key={kw} tone="success">
                    {kw}
                  </Badge>
                ))
              ) : (
                <span className="text-xs text-subtle">No target keywords matched yet.</span>
              )}
            </div>
          </div>

          <div>
            <div className="mb-2 text-xs font-medium text-warning">
              Missing ({ats.missingKeywords.length})
            </div>
            <div className="flex flex-wrap gap-1.5">
              {ats.missingKeywords.length ? (
                ats.missingKeywords.map((kw) => (
                  <button
                    key={kw}
                    type="button"
                    onClick={() => handleAddMissingSkill(kw)}
                    className="inline-flex h-6 items-center gap-1 rounded-full border border-dashed border-warning/60 bg-warning-soft/50 px-2.5 text-[11.5px] font-medium text-warning transition-colors hover:bg-warning-soft"
                  >
                    <Plus size={11} />
                    {kw}
                  </button>
                ))
              ) : (
                <span className="text-xs text-success">All benchmark keywords covered!</span>
              )}
            </div>
          </div>
        </CardBody>
      </Card>

      {/* Actionable Checklist */}
      <Card>
        <CardHeader title="ATS readiness checklist" />
        <CardBody className="space-y-2.5">
          {ats.checks.map((c) => (
            <div
              key={c.id}
              className="flex items-start justify-between gap-3 rounded-lg border border-line bg-surface-2/40 px-3 py-2.5"
            >
              <div className="flex items-start gap-2.5">
                {c.ok ? (
                  <CheckCircle2 size={15} className="mt-0.5 shrink-0 text-success" />
                ) : (
                  <CircleAlert size={15} className="mt-0.5 shrink-0 text-warning" />
                )}
                <div>
                  <div className={cn('text-xs font-medium', c.ok ? 'text-fg' : 'text-warning')}>{c.label}</div>
                  <div className="text-[11.5px] text-muted">{c.detail}</div>
                </div>
              </div>
              {!c.ok && onJumpToSection && (
                <Button
                  size="xs"
                  variant="ghost"
                  onClick={() =>
                    onJumpToSection(
                      c.id === 'c_certs'
                        ? 'certifications'
                        : c.id === 'c_metrics' || c.id === 'c_verbs'
                          ? 'experience'
                          : 'personal',
                    )
                  }
                >
                  Fix
                </Button>
              )}
            </div>
          ))}
        </CardBody>
      </Card>
    </div>
  );
}
