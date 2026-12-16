import { ArrowDown, ArrowUp, Check, Copy, Eye, EyeOff, Plus, Sparkles, Trash2, Wand2 } from 'lucide-react';
import { AiTag, Badge, Button, Card, CardBody, CardHeader, Field, Input, Select, Switch, TagInput, Textarea, useToast } from '@/components/ui';
import {
  ACCENT_PRESETS,
  AI_BULLET_IMPROVEMENTS,
  AI_SUMMARY_TEMPLATES,
  DEFAULT_SECTION_CONFIG,
  DEFAULT_SECTION_ORDER,
  DENSITY_OPTIONS,
  RESUME_TEMPLATES,
  ROLE_SKILL_SUGGESTIONS,
} from './resumeData';
import { cn } from '@/lib/utils';

function moveItem(list, index, dir) {
  const next = [...list];
  const target = index + dir;
  if (target < 0 || target >= next.length) return list;
  [next[index], next[target]] = [next[target], next[index]];
  return next;
}

function ItemControls({ index, total, onMove, onDuplicate, onDelete, label }) {
  return (
    <div className="flex items-center gap-1">
      <button
        type="button"
        disabled={index === 0}
        onClick={() => onMove(-1)}
        className="grid h-7 w-7 place-items-center rounded-md text-muted hover:bg-surface-2 hover:text-fg disabled:opacity-35"
        aria-label={`Move ${label} up`}
      >
        <ArrowUp size={14} />
      </button>
      <button
        type="button"
        disabled={index === total - 1}
        onClick={() => onMove(1)}
        className="grid h-7 w-7 place-items-center rounded-md text-muted hover:bg-surface-2 hover:text-fg disabled:opacity-35"
        aria-label={`Move ${label} down`}
      >
        <ArrowDown size={14} />
      </button>
      {onDuplicate && (
        <button
          type="button"
          onClick={onDuplicate}
          className="grid h-7 w-7 place-items-center rounded-md text-muted hover:bg-surface-2 hover:text-fg"
          aria-label={`Duplicate ${label}`}
        >
          <Copy size={13} />
        </button>
      )}
      <button
        type="button"
        onClick={onDelete}
        className="grid h-7 w-7 place-items-center rounded-md text-muted hover:bg-danger-soft hover:text-danger"
        aria-label={`Delete ${label}`}
      >
        <Trash2 size={14} />
      </button>
    </div>
  );
}

function BulletListEditor({ bullets = [], onChange, placeholder = 'Describe your impact with metrics (e.g. Reduced load time by 30%)' }) {
  const toast = useToast();

  const updateBullet = (idx, value) => {
    const next = [...bullets];
    next[idx] = value;
    onChange(next);
  };

  const addBullet = () => onChange([...bullets, '']);
  const removeBullet = (idx) => onChange(bullets.filter((_, i) => i !== idx));

  const enhanceBullet = (idx) => {
    const sample = AI_BULLET_IMPROVEMENTS[idx % AI_BULLET_IMPROVEMENTS.length];
    updateBullet(idx, sample);
    toast({ type: 'success', title: 'Bullet enhanced with AI', description: 'Added action verb and measurable impact.' });
  };

  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between">
        <span className="text-[13px] font-medium text-fg">Impact bullets</span>
        <Button size="xs" variant="ghost" icon={Plus} onClick={addBullet}>
          Add bullet
        </Button>
      </div>
      {bullets.length === 0 && (
        <p className="rounded-lg border border-dashed border-line px-3 py-2.5 text-xs text-subtle">
          No bullets yet. Add 2–3 quantified achievement bullets.
        </p>
      )}
      {bullets.map((b, idx) => (
        <div key={idx} className="flex items-start gap-1.5">
          <Textarea
            value={b}
            onChange={(e) => updateBullet(idx, e.target.value)}
            placeholder={placeholder}
            className="min-h-16 flex-1 py-2 text-[13px]"
          />
          <div className="flex flex-col gap-1 pt-1">
            <button
              type="button"
              onClick={() => enhanceBullet(idx)}
              title="AI rewrite with metrics"
              className="grid h-7 w-7 place-items-center rounded-md border border-line bg-brand-soft/60 text-brand-soft-fg hover:bg-brand-soft"
              aria-label="Enhance bullet with AI"
            >
              <Wand2 size={13} />
            </button>
            <button
              type="button"
              onClick={() => removeBullet(idx)}
              className="grid h-7 w-7 place-items-center rounded-md text-subtle hover:bg-danger-soft hover:text-danger"
              aria-label="Remove bullet"
            >
              <Trash2 size={13} />
            </button>
          </div>
        </div>
      ))}
    </div>
  );
}

export function PersonalInfoEditor({ resume, onChange }) {
  const toast = useToast();
  const p = resume.personal || {};
  const setPersonal = (patch) => onChange({ personal: { ...p, ...patch } });

  const polishSummary = () => {
    const tpl = AI_SUMMARY_TEMPLATES[resume.targetRole] || AI_SUMMARY_TEMPLATES['Frontend Developer'];
    setPersonal({ summary: tpl });
    toast({ type: 'success', title: 'Summary tailored', description: `Optimized for ${resume.targetRole || 'your target role'}.` });
  };

  return (
    <div className="space-y-4">
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Full name">
          {({ id }) => <Input id={id} value={p.fullName || ''} onChange={(e) => setPersonal({ fullName: e.target.value })} placeholder="Aarav Sharma" />}
        </Field>
        <Field label="Target headline">
          {({ id }) => <Input id={id} value={p.headline || ''} onChange={(e) => setPersonal({ headline: e.target.value })} placeholder="Frontend Developer · React & TypeScript" />}
        </Field>
        <Field label="Email">
          {({ id }) => <Input id={id} type="email" value={p.email || ''} onChange={(e) => setPersonal({ email: e.target.value })} placeholder="you@example.com" />}
        </Field>
        <Field label="Phone">
          {({ id }) => <Input id={id} value={p.phone || ''} onChange={(e) => setPersonal({ phone: e.target.value })} placeholder="+91 98765 43210" />}
        </Field>
        <Field label="Location">
          {({ id }) => <Input id={id} value={p.location || ''} onChange={(e) => setPersonal({ location: e.target.value })} placeholder="Bengaluru, India" />}
        </Field>
        <Field label="LinkedIn" optional>
          {({ id }) => <Input id={id} value={p.linkedin || ''} onChange={(e) => setPersonal({ linkedin: e.target.value })} placeholder="linkedin.com/in/username" />}
        </Field>
        <Field label="GitHub" optional>
          {({ id }) => <Input id={id} value={p.github || ''} onChange={(e) => setPersonal({ github: e.target.value })} placeholder="github.com/username" />}
        </Field>
        <Field label="Portfolio" optional>
          {({ id }) => <Input id={id} value={p.portfolio || ''} onChange={(e) => setPersonal({ portfolio: e.target.value })} placeholder="yoursite.dev" />}
        </Field>
      </div>

      <div className="space-y-1.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <span className="text-[13px] font-medium text-fg">Professional summary</span>
            <AiTag>ATS Tip</AiTag>
          </div>
          <Button size="xs" variant="soft" icon={Sparkles} onClick={polishSummary}>
            AI Polish Summary
          </Button>
        </div>
        <Textarea
          value={p.summary || ''}
          onChange={(e) => setPersonal({ summary: e.target.value })}
          placeholder="2–3 concise sentences highlighting your core stack, experience, and measurable impact..."
          className="min-h-28"
        />
        <p className="text-xs text-subtle">
          {(p.summary || '').trim().split(/\s+/).filter(Boolean).length} words · Recommended: 30–80 words.
        </p>
      </div>
    </div>
  );
}

export function ExperienceEditor({ resume, onChange }) {
  const list = resume.experience || [];
  const update = (idx, patch) => {
    const next = list.map((item, i) => (i === idx ? { ...item, ...patch } : item));
    onChange({ experience: next });
  };
  const add = () => {
    onChange({
      experience: [
        ...list,
        {
          id: `exp_${Date.now()}`,
          role: '',
          company: '',
          location: '',
          startDate: '',
          endDate: '',
          current: false,
          bullets: [''],
        },
      ],
    });
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-3">
        <p className="text-xs text-muted">List internships, full-time roles, or campus leadership in reverse chronological order.</p>
        <Button size="sm" variant="soft" icon={Plus} onClick={add}>
          Add experience
        </Button>
      </div>

      {list.length === 0 && (
        <div className="rounded-xl border border-dashed border-line bg-surface-2/40 p-6 text-center">
          <p className="text-sm font-medium text-fg">No work experience added yet</p>
          <p className="mt-1 text-xs text-muted">Add an internship, part-time role, or teaching assistantship.</p>
          <Button size="sm" className="mt-3" icon={Plus} onClick={add}>
            Add first role
          </Button>
        </div>
      )}

      {list.map((exp, idx) => (
        <Card key={exp.id} className="overflow-hidden">
          <CardHeader
            title={exp.role || `Experience #${idx + 1}`}
            description={exp.company ? `${exp.company}${exp.startDate ? ` · ${exp.startDate}` : ''}` : 'Fill in role and organization'}
            action={
              <ItemControls
                index={idx}
                total={list.length}
                label="experience"
                onMove={(dir) => onChange({ experience: moveItem(list, idx, dir) })}
                onDuplicate={() => onChange({ experience: [...list, { ...structuredClone(exp), id: `exp_${Date.now()}` }] })}
                onDelete={() => onChange({ experience: list.filter((_, i) => i !== idx) })}
              />
            }
          />
          <CardBody className="space-y-4">
            <div className="grid gap-3 sm:grid-cols-2">
              <Field label="Role / Title">
                {({ id }) => <Input id={id} value={exp.role || ''} onChange={(e) => update(idx, { role: e.target.value })} placeholder="Frontend Developer Intern" />}
              </Field>
              <Field label="Company / Organization">
                {({ id }) => <Input id={id} value={exp.company || ''} onChange={(e) => update(idx, { company: e.target.value })} placeholder="FinStack Technologies" />}
              </Field>
              <Field label="Location" optional>
                {({ id }) => <Input id={id} value={exp.location || ''} onChange={(e) => update(idx, { location: e.target.value })} placeholder="Bengaluru / Remote" />}
              </Field>
              <div className="grid grid-cols-2 gap-2">
                <Field label="Start">
                  {({ id }) => <Input id={id} value={exp.startDate || ''} onChange={(e) => update(idx, { startDate: e.target.value })} placeholder="May 2026" />}
                </Field>
                <Field label="End">
                  {({ id }) => (
                    <Input
                      id={id}
                      disabled={exp.current}
                      value={exp.current ? 'Present' : exp.endDate || ''}
                      onChange={(e) => update(idx, { endDate: e.target.value })}
                      placeholder="Aug 2026"
                    />
                  )}
                </Field>
              </div>
            </div>
            <Switch
              checked={!!exp.current}
              onChange={(checked) => update(idx, { current: checked })}
              label="I currently work here"
            />
            <BulletListEditor bullets={exp.bullets || []} onChange={(bullets) => update(idx, { bullets })} />
          </CardBody>
        </Card>
      ))}
    </div>
  );
}

export function ProjectsEditor({ resume, onChange }) {
  const list = resume.projects || [];
  const update = (idx, patch) => {
    onChange({ projects: list.map((item, i) => (i === idx ? { ...item, ...patch } : item)) });
  };
  const add = () => {
    onChange({
      projects: [
        ...list,
        {
          id: `proj_${Date.now()}`,
          name: '',
          role: '',
          techStack: [],
          link: '',
          date: '2026',
          bullets: [''],
        },
      ],
    });
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-3">
        <p className="text-xs text-muted">Highlight 2–3 technical projects with stack tags and measurable outcomes.</p>
        <Button size="sm" variant="soft" icon={Plus} onClick={add}>
          Add project
        </Button>
      </div>

      {list.length === 0 && (
        <div className="rounded-xl border border-dashed border-line bg-surface-2/40 p-6 text-center">
          <p className="text-sm font-medium text-fg">No projects added yet</p>
          <p className="mt-1 text-xs text-muted">Projects demonstrate hands-on engineering skill even before full-time work.</p>
          <Button size="sm" className="mt-3" icon={Plus} onClick={add}>
            Add project
          </Button>
        </div>
      )}

      {list.map((proj, idx) => (
        <Card key={proj.id}>
          <CardHeader
            title={proj.name || `Project #${idx + 1}`}
            description={proj.techStack?.length ? proj.techStack.join(' · ') : 'Add project details & tech stack'}
            action={
              <ItemControls
                index={idx}
                total={list.length}
                label="project"
                onMove={(dir) => onChange({ projects: moveItem(list, idx, dir) })}
                onDuplicate={() => onChange({ projects: [...list, { ...structuredClone(proj), id: `proj_${Date.now()}` }] })}
                onDelete={() => onChange({ projects: list.filter((_, i) => i !== idx) })}
              />
            }
          />
          <CardBody className="space-y-4">
            <div className="grid gap-3 sm:grid-cols-2">
              <Field label="Project name">
                {({ id }) => <Input id={id} value={proj.name || ''} onChange={(e) => update(idx, { name: e.target.value })} placeholder="CampusPulse — Placement Hub" />}
              </Field>
              <Field label="Your role" optional>
                {({ id }) => <Input id={id} value={proj.role || ''} onChange={(e) => update(idx, { role: e.target.value })} placeholder="Lead Developer" />}
              </Field>
              <Field label="Repo / Live link" optional>
                {({ id }) => <Input id={id} value={proj.link || ''} onChange={(e) => update(idx, { link: e.target.value })} placeholder="github.com/user/project" />}
              </Field>
              <Field label="Year / Date" optional>
                {({ id }) => <Input id={id} value={proj.date || ''} onChange={(e) => update(idx, { date: e.target.value })} placeholder="2026" />}
              </Field>
            </div>
            <Field label="Tech stack">
              <TagInput
                value={proj.techStack || []}
                onChange={(techStack) => update(idx, { techStack })}
                placeholder="Type technology and press Enter"
                suggestions={['React', 'Node.js', 'TypeScript', 'MongoDB', 'Tailwind CSS', 'Python']}
              />
            </Field>
            <BulletListEditor bullets={proj.bullets || []} onChange={(bullets) => update(idx, { bullets })} />
          </CardBody>
        </Card>
      ))}
    </div>
  );
}

export function EducationEditor({ resume, onChange }) {
  const list = resume.education || [];
  const update = (idx, patch) => {
    onChange({ education: list.map((item, i) => (i === idx ? { ...item, ...patch } : item)) });
  };
  const add = () => {
    onChange({
      education: [
        ...list,
        {
          id: `edu_${Date.now()}`,
          institution: '',
          degree: 'B.Tech',
          field: 'Computer Science',
          location: '',
          startYear: '2023',
          endYear: '2027',
          grade: '',
          highlights: '',
        },
      ],
    });
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-3">
        <p className="text-xs text-muted">Include your degree, institution, graduation year, and GPA or relevant coursework.</p>
        <Button size="sm" variant="soft" icon={Plus} onClick={add}>
          Add education
        </Button>
      </div>

      {list.length === 0 && (
        <div className="rounded-xl border border-dashed border-line bg-surface-2/40 p-6 text-center">
          <p className="text-sm font-medium text-fg">No education entries yet</p>
          <Button size="sm" className="mt-3" icon={Plus} onClick={add}>
            Add education
          </Button>
        </div>
      )}

      {list.map((edu, idx) => (
        <Card key={edu.id}>
          <CardHeader
            title={edu.institution || `Education #${idx + 1}`}
            description={[edu.degree, edu.field].filter(Boolean).join(' in ') || 'Degree details'}
            action={
              <ItemControls
                index={idx}
                total={list.length}
                label="education"
                onMove={(dir) => onChange({ education: moveItem(list, idx, dir) })}
                onDelete={() => onChange({ education: list.filter((_, i) => i !== idx) })}
              />
            }
          />
          <CardBody className="space-y-3">
            <div className="grid gap-3 sm:grid-cols-2">
              <Field label="Institution / University" className="sm:col-span-2">
                {({ id }) => <Input id={id} value={edu.institution || ''} onChange={(e) => update(idx, { institution: e.target.value })} placeholder="VIT Vellore" />}
              </Field>
              <Field label="Degree">
                {({ id }) => (
                  <Select id={id} value={edu.degree || 'B.Tech'} onChange={(e) => update(idx, { degree: e.target.value })}>
                    {['B.Tech', 'B.E.', 'B.Sc', 'BCA', 'M.Tech', 'MCA', 'M.Sc', 'MBA', 'High School', 'Other'].map((d) => (
                      <option key={d}>{d}</option>
                    ))}
                  </Select>
                )}
              </Field>
              <Field label="Field of study">
                {({ id }) => <Input id={id} value={edu.field || ''} onChange={(e) => update(idx, { field: e.target.value })} placeholder="Computer Science" />}
              </Field>
              <Field label="Start year">
                {({ id }) => <Input id={id} value={edu.startYear || ''} onChange={(e) => update(idx, { startYear: e.target.value })} placeholder="2023" />}
              </Field>
              <Field label="End / Expected year">
                {({ id }) => <Input id={id} value={edu.endYear || ''} onChange={(e) => update(idx, { endYear: e.target.value })} placeholder="2027" />}
              </Field>
              <Field label="CGPA / Percentage" optional>
                {({ id }) => <Input id={id} value={edu.grade || ''} onChange={(e) => update(idx, { grade: e.target.value })} placeholder="8.92 CGPA" />}
              </Field>
              <Field label="Location" optional>
                {({ id }) => <Input id={id} value={edu.location || ''} onChange={(e) => update(idx, { location: e.target.value })} placeholder="Vellore, India" />}
              </Field>
              <Field label="Coursework / Honors" optional className="sm:col-span-2">
                {({ id }) => <Input id={id} value={edu.highlights || ''} onChange={(e) => update(idx, { highlights: e.target.value })} placeholder="Coursework: Data Structures, Algorithms, DBMS" />}
              </Field>
            </div>
          </CardBody>
        </Card>
      ))}
    </div>
  );
}

export function SkillsEditor({ resume, onChange }) {
  const skills = resume.skills || { technical: [], tools: [], soft: [] };
  const setSkills = (patch) => onChange({ skills: { ...skills, ...patch } });
  const suggestions = ROLE_SKILL_SUGGESTIONS[resume.targetRole] || ROLE_SKILL_SUGGESTIONS['Frontend Developer'];

  return (
    <div className="space-y-5">
      <Field
        label="Languages & Frameworks"
        hint="Suggestions update based on your target role. Press Enter or comma to add."
      >
        <TagInput
          value={skills.technical || []}
          onChange={(technical) => setSkills({ technical })}
          placeholder="e.g. JavaScript, React, TypeScript"
          suggestions={suggestions}
        />
      </Field>

      <Field label="Tools & Platforms">
        <TagInput
          value={skills.tools || []}
          onChange={(tools) => setSkills({ tools })}
          placeholder="e.g. Git, Docker, Figma, Postman"
          suggestions={['Git', 'Docker', 'Figma', 'Postman', 'VS Code', 'Vercel', 'AWS', 'GitHub Actions']}
        />
      </Field>

      <Field label="Core Strengths" optional>
        <TagInput
          value={skills.soft || []}
          onChange={(soft) => setSkills({ soft })}
          placeholder="e.g. Technical Writing, Code Review"
          suggestions={['Technical Documentation', 'Agile Collaboration', 'Peer Code Review', 'System Thinking']}
        />
      </Field>
    </div>
  );
}

export function CertificationsEditor({ resume, onChange }) {
  const list = resume.certifications || [];
  const update = (idx, patch) => {
    onChange({ certifications: list.map((item, i) => (i === idx ? { ...item, ...patch } : item)) });
  };
  const add = () => {
    onChange({
      certifications: [
        ...list,
        { id: `cert_${Date.now()}`, name: '', issuer: '', date: '', credentialId: '', url: '' },
      ],
    });
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-3">
        <p className="text-xs text-muted">Verified courses, cloud badges, or hackathon credentials.</p>
        <Button size="sm" variant="soft" icon={Plus} onClick={add}>
          Add certification
        </Button>
      </div>

      {list.length === 0 && (
        <div className="rounded-xl border border-dashed border-line bg-surface-2/40 p-6 text-center">
          <p className="text-sm font-medium text-fg">No certifications added</p>
          <p className="mt-1 text-xs text-muted">Adding 1–2 recognized certifications can improve recruiter trust and ATS completeness.</p>
          <Button size="sm" className="mt-3" icon={Plus} onClick={add}>
            Add certification
          </Button>
        </div>
      )}

      {list.map((cert, idx) => (
        <Card key={cert.id}>
          <CardHeader
            title={cert.name || `Certification #${idx + 1}`}
            description={cert.issuer || 'Issuing organization'}
            action={
              <ItemControls
                index={idx}
                total={list.length}
                label="certification"
                onMove={(dir) => onChange({ certifications: moveItem(list, idx, dir) })}
                onDelete={() => onChange({ certifications: list.filter((_, i) => i !== idx) })}
              />
            }
          />
          <CardBody className="grid gap-3 sm:grid-cols-2">
            <Field label="Certificate title" className="sm:col-span-2">
              {({ id }) => <Input id={id} value={cert.name || ''} onChange={(e) => update(idx, { name: e.target.value })} placeholder="AWS Certified Cloud Practitioner" />}
            </Field>
            <Field label="Issuer">
              {({ id }) => <Input id={id} value={cert.issuer || ''} onChange={(e) => update(idx, { issuer: e.target.value })} placeholder="Amazon Web Services" />}
            </Field>
            <Field label="Issue date">
              {({ id }) => <Input id={id} value={cert.date || ''} onChange={(e) => update(idx, { date: e.target.value })} placeholder="Mar 2026" />}
            </Field>
            <Field label="Credential ID" optional>
              {({ id }) => <Input id={id} value={cert.credentialId || ''} onChange={(e) => update(idx, { credentialId: e.target.value })} placeholder="CERT-2026-104" />}
            </Field>
            <Field label="Verify URL" optional>
              {({ id }) => <Input id={id} value={cert.url || ''} onChange={(e) => update(idx, { url: e.target.value })} placeholder="coursera.org/verify/..." />}
            </Field>
          </CardBody>
        </Card>
      ))}
    </div>
  );
}

export function SectionManagerEditor({ resume, onChange }) {
  const order = resume.sectionOrder?.length ? resume.sectionOrder : DEFAULT_SECTION_ORDER;
  const config = resume.sectionConfig || DEFAULT_SECTION_CONFIG;

  const updateSection = (key, patch) => {
    onChange({
      sectionConfig: {
        ...config,
        [key]: { ...(config[key] || DEFAULT_SECTION_CONFIG[key]), ...patch },
      },
    });
  };

  return (
    <div className="space-y-6">
      {/* Template selector */}
      <div>
        <h3 className="text-sm font-semibold text-fg">ATS-friendly templates</h3>
        <p className="mt-0.5 text-xs text-muted">All templates use single-column text flow for maximum ATS parser accuracy.</p>
        <div className="mt-3 grid gap-2.5 sm:grid-cols-2">
          {RESUME_TEMPLATES.map((tpl) => {
            const active = resume.template === tpl.id;
            return (
              <button
                key={tpl.id}
                type="button"
                onClick={() => onChange({ template: tpl.id })}
                className={cn(
                  'rounded-xl border p-3.5 text-left transition-all',
                  active ? 'border-brand bg-brand-soft/60 ring-2 ring-[var(--ring)]' : 'border-line bg-surface hover:border-line-strong',
                )}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-sm font-semibold text-fg">{tpl.name}</span>
                  {active ? (
                    <span className="grid h-5 w-5 place-items-center rounded-full bg-brand text-white">
                      <Check size={12} />
                    </span>
                  ) : (
                    <Badge tone="neutral">{tpl.tag}</Badge>
                  )}
                </div>
                <p className="mt-1.5 text-xs text-muted leading-relaxed">{tpl.description}</p>
              </button>
            );
          })}
        </div>
      </div>

      {/* Accent & spacing */}
      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label className="text-[13px] font-medium text-fg">Accent color</label>
          <div className="mt-2 flex flex-wrap gap-2">
            {ACCENT_PRESETS.map((c) => {
              const active = (resume.accentColor || '#4f46e5') === c.value;
              return (
                <button
                  key={c.id}
                  type="button"
                  onClick={() => onChange({ accentColor: c.value })}
                  className={cn(
                    'inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs font-medium transition-all',
                    active ? 'border-brand bg-brand-soft text-brand-soft-fg' : 'border-line bg-surface text-muted hover:text-fg',
                  )}
                >
                  <span className="h-3 w-3 rounded-full" style={{ backgroundColor: c.value }} />
                  {c.label}
                </button>
              );
            })}
          </div>
        </div>
        <div>
          <label className="text-[13px] font-medium text-fg">Page density</label>
          <div className="mt-2 flex flex-wrap gap-1.5">
            {DENSITY_OPTIONS.map((opt) => {
              const active = (resume.density || 'balanced') === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => onChange({ density: opt.id })}
                  className={cn(
                    'rounded-lg border px-3 py-1.5 text-xs font-medium transition-all',
                    active ? 'border-brand bg-brand-soft text-brand-soft-fg' : 'border-line bg-surface text-muted hover:text-fg',
                  )}
                >
                  {opt.label}
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Section ordering & visibility */}
      <div>
        <h3 className="text-sm font-semibold text-fg">Section order & visibility</h3>
        <p className="mt-0.5 text-xs text-muted">Reorder sections, toggle visibility, or customize section titles.</p>
        <div className="mt-3 space-y-2">
          {order.map((key, idx) => {
            const cfg = config[key] || DEFAULT_SECTION_CONFIG[key] || { label: key, visible: true };
            return (
              <div
                key={key}
                className={cn(
                  'flex flex-wrap items-center gap-2 rounded-xl border border-line bg-surface px-3 py-2.5 transition-opacity',
                  !cfg.visible && 'opacity-60',
                )}
              >
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    disabled={idx === 0}
                    onClick={() => onChange({ sectionOrder: moveItem(order, idx, -1) })}
                    className="grid h-7 w-7 place-items-center rounded-md text-muted hover:bg-surface-2 hover:text-fg disabled:opacity-30"
                    aria-label={`Move ${cfg.label} up`}
                  >
                    <ArrowUp size={14} />
                  </button>
                  <button
                    type="button"
                    disabled={idx === order.length - 1}
                    onClick={() => onChange({ sectionOrder: moveItem(order, idx, 1) })}
                    className="grid h-7 w-7 place-items-center rounded-md text-muted hover:bg-surface-2 hover:text-fg disabled:opacity-30"
                    aria-label={`Move ${cfg.label} down`}
                  >
                    <ArrowDown size={14} />
                  </button>
                </div>

                <input
                  value={cfg.label}
                  onChange={(e) => updateSection(key, { label: e.target.value })}
                  aria-label={`${key} heading label`}
                  className="h-8 min-w-[160px] flex-1 rounded-md border border-transparent bg-surface-2/60 px-2.5 text-sm font-medium text-fg focus:border-brand focus:bg-surface focus:outline-none"
                />

                <button
                  type="button"
                  onClick={() => updateSection(key, { visible: !cfg.visible })}
                  className={cn(
                    'inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1 text-xs font-medium transition-colors',
                    cfg.visible ? 'bg-success-soft text-success' : 'bg-surface-2 text-muted',
                  )}
                >
                  {cfg.visible ? <Eye size={13} /> : <EyeOff size={13} />}
                  {cfg.visible ? 'Visible' : 'Hidden'}
                </button>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
