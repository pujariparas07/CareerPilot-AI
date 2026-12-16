import { useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  ArrowLeft,
  ArrowRight,
  Award,
  Briefcase,
  ChevronDown,
  Copy,
  Download,
  Eye,
  FilePlus2,
  FolderGit2,
  GraduationCap,
  Layers,
  Pencil,
  Sparkles,
  Target,
  Trash2,
  UserRound,
  Wrench,
} from 'lucide-react';
import { useAuth } from '@/app/providers/AuthProvider';
import { PageHeader } from '@/components/layout';
import { Badge, Button, Card, CardBody, Dropdown, Field, Input, Modal, Tabs, useToast } from '@/components/ui';
import { resumeService } from '@/services/resumeService';
import { analyzeResumeAts } from '@/features/resume/atsAnalyzer';
import { ResumePreviewPane } from '@/features/resume/ResumePreviewPane';
import { ResumeAtsPanel } from '@/features/resume/ResumeAtsPanel';
import { ResumeWizard } from '@/features/resume/ResumeWizard';
import {
  CertificationsEditor,
  EducationEditor,
  ExperienceEditor,
  PersonalInfoEditor,
  ProjectsEditor,
  SectionManagerEditor,
  SkillsEditor,
} from '@/features/resume/ResumeSectionEditors';
import { cn, scoreTone, timeAgo } from '@/lib/utils';

const EDITOR_SECTIONS = [
  { id: 'personal', label: 'Personal', icon: UserRound },
  { id: 'experience', label: 'Experience', icon: Briefcase },
  { id: 'projects', label: 'Projects', icon: FolderGit2 },
  { id: 'education', label: 'Education', icon: GraduationCap },
  { id: 'skills', label: 'Skills', icon: Wrench },
  { id: 'certifications', label: 'Certifications', icon: Award },
  { id: 'manage', label: 'Sections & Style', icon: Layers },
];

export default function ResumeStudioPage() {
  const { user } = useAuth();
  const toast = useToast();
  const [searchParams, setSearchParams] = useSearchParams();

  const [resumes, setResumes] = useState(() => resumeService.loadAll(user));
  const [activeId, setActiveId] = useState(() => resumes[0]?.id);
  const [activeSection, setActiveSection] = useState('personal');
  const [rightTab, setRightTab] = useState('preview'); // 'preview' | 'ats'
  const [mobilePane, setMobilePane] = useState('edit'); // 'edit' | 'preview' | 'ats'
  const [wizardOpen, setWizardOpen] = useState(() => searchParams.get('new') === '1');
  const [renameOpen, setRenameOpen] = useState(false);
  const [renameDraft, setRenameDraft] = useState('');

  useEffect(() => {
    if (searchParams.get('new') === '1') {
      setWizardOpen(true);
    }
  }, [searchParams]);

  const activeResume = useMemo(
    () => resumes.find((r) => r.id === activeId) || resumes[0],
    [resumes, activeId],
  );

  const persistResumes = (nextList) => {
    setResumes(nextList);
    resumeService.saveAll(nextList);
  };

  const patchActiveResume = (patch) => {
    if (!activeResume) return;
    const next = resumes.map((r) =>
      r.id === activeResume.id ? { ...r, ...patch, updatedAt: new Date().toISOString() } : r,
    );
    persistResumes(next);
  };

  const ats = useMemo(() => analyzeResumeAts(activeResume), [activeResume]);

  const handleWizardComplete = (draft) => {
    const created = resumeService.createFromWizard(user, draft);
    const next = [created, ...resumes];
    persistResumes(next);
    setActiveId(created.id);
    setWizardOpen(false);
    if (searchParams.has('new')) {
      searchParams.delete('new');
      setSearchParams(searchParams, { replace: true });
    }
    toast({ type: 'success', title: 'Resume created', description: `"${created.title}" is ready in Studio.` });
  };

  const handleWizardCancel = () => {
    setWizardOpen(false);
    if (searchParams.has('new')) {
      searchParams.delete('new');
      setSearchParams(searchParams, { replace: true });
    }
  };

  const handleDownloadPdf = () => {
    if (!activeResume) return;
    const prevTitle = document.title;
    const safeName = (activeResume.personal?.fullName || activeResume.title || 'Resume')
      .replace(/[^a-z0-9]+/gi, '_')
      .replace(/^_|_$/g, '');
    document.title = `${safeName}_Resume`;
    window.print();
    setTimeout(() => {
      document.title = prevTitle;
    }, 300);
    toast({
      type: 'info',
      title: 'Print / Save PDF opened',
      description: 'Choose "Save as PDF" in the destination picker for a clean ATS-parseable PDF.',
    });
  };

  const handleDuplicateResume = () => {
    if (!activeResume) return;
    const copy = {
      ...structuredClone(activeResume),
      id: `r_${Date.now()}`,
      title: `${activeResume.title} (Copy)`,
      updatedAt: new Date().toISOString(),
    };
    persistResumes([copy, ...resumes]);
    setActiveId(copy.id);
    toast({ type: 'success', title: 'Resume duplicated', description: copy.title });
  };

  const handleDeleteResume = () => {
    if (resumes.length <= 1) {
      toast({ type: 'warning', title: 'Cannot delete', description: 'Keep at least one resume in your workspace.' });
      return;
    }
    const remaining = resumes.filter((r) => r.id !== activeResume.id);
    persistResumes(remaining);
    setActiveId(remaining[0].id);
    toast({ title: 'Resume deleted' });
  };

  const handleExportJson = () => {
    const blob = new Blob([JSON.stringify(activeResume, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${(activeResume.title || 'resume').toLowerCase().replace(/[^a-z0-9]+/g, '-')}.json`;
    a.click();
    URL.revokeObjectURL(url);
    toast({ type: 'success', title: 'JSON backup exported' });
  };

  const handleAddSkillFromAts = (skill) => {
    const current = activeResume.skills?.technical || [];
    if (current.some((s) => s.toLowerCase() === skill.toLowerCase())) return;
    patchActiveResume({
      skills: {
        ...activeResume.skills,
        technical: [...current, skill],
      },
    });
  };

  const sectionIndex = EDITOR_SECTIONS.findIndex((s) => s.id === activeSection);

  if (wizardOpen) {
    return <ResumeWizard user={user} onComplete={handleWizardComplete} onCancel={handleWizardCancel} />;
  }

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Resume Studio"
        title={activeResume?.title || 'AI Resume Builder'}
        description={`ATS-safe ${activeResume?.template || 'modern'} template · Updated ${timeAgo(activeResume?.updatedAt || new Date())}`}
        actions={
          <>
            <Dropdown
              align="end"
              width="w-64"
              trigger={({ toggle }) => (
                <Button variant="secondary" iconRight={ChevronDown} onClick={toggle}>
                  Resumes ({resumes.length})
                </Button>
              )}
              items={[
                { heading: 'Switch resume' },
                ...resumes.map((r) => ({
                  label: r.title,
                  hint: r.id === activeResume?.id ? 'Active' : r.template,
                  onClick: () => setActiveId(r.id),
                })),
                { divider: true },
                {
                  label: 'Rename current',
                  icon: Pencil,
                  onClick: () => {
                    setRenameDraft(activeResume?.title || '');
                    setRenameOpen(true);
                  },
                },
                { label: 'Duplicate current', icon: Copy, onClick: handleDuplicateResume },
                { label: 'Export JSON backup', icon: Download, onClick: handleExportJson },
                { label: 'Delete current', icon: Trash2, danger: true, onClick: handleDeleteResume },
              ]}
            />

            <Button variant="soft" icon={FilePlus2} onClick={() => setWizardOpen(true)}>
              New wizard
            </Button>

            <Button variant="gradient" icon={Download} onClick={handleDownloadPdf}>
              Download PDF
            </Button>
          </>
        }
      >
        <div className="mt-3 flex flex-wrap items-center gap-2">
          <Badge tone={scoreTone(ats.score)} dot>
            ATS Score: {ats.score}/100
          </Badge>
          <Badge tone="neutral">{ats.completion}% complete</Badge>
          <Badge tone="brand">{activeResume?.targetRole || 'Frontend Developer'}</Badge>
        </div>
      </PageHeader>

      {/* Mobile / Tablet Pane Switcher */}
      <div className="flex items-center justify-between gap-2 lg:hidden">
        <Tabs
          variant="pill"
          value={mobilePane}
          onChange={setMobilePane}
          items={[
            { value: 'edit', label: 'Edit', icon: Pencil },
            { value: 'preview', label: 'Preview', icon: Eye },
            { value: 'ats', label: 'ATS', icon: Target, count: ats.score },
          ]}
        />
      </div>

      {/* Main Split-Pane Workspace */}
      <div className="grid gap-6 lg:grid-cols-12 lg:items-start">
        {/* Left: Multi-section Editor */}
        <div className={cn('space-y-4 lg:col-span-7', mobilePane !== 'edit' && 'hidden lg:block')}>
          {/* Section step pills */}
          <div className="flex items-center gap-1.5 overflow-x-auto rounded-xl border border-line bg-surface p-1.5 shadow-[var(--shadow-xs)] no-scrollbar">
            {EDITOR_SECTIONS.map((sec) => {
              const Icon = sec.icon;
              const active = activeSection === sec.id;
              return (
                <button
                  key={sec.id}
                  type="button"
                  onClick={() => setActiveSection(sec.id)}
                  className={cn(
                    'inline-flex h-8 shrink-0 items-center gap-1.5 rounded-lg px-3 text-xs font-medium transition-all',
                    active
                      ? 'bg-brand text-white shadow-[var(--shadow-xs)]'
                      : 'text-muted hover:bg-surface-2 hover:text-fg',
                  )}
                >
                  <Icon size={14} />
                  {sec.label}
                </button>
              );
            })}
          </div>

          <Card>
            <CardBody className="space-y-6">
              <div className="flex items-center justify-between border-b border-line pb-3">
                <div>
                  <h2 className="text-base font-semibold text-fg">
                    {EDITOR_SECTIONS[sectionIndex]?.label}
                  </h2>
                  <p className="text-xs text-muted">
                    Step {sectionIndex + 1} of {EDITOR_SECTIONS.length} · Changes save automatically and update the live preview.
                  </p>
                </div>
                <Button
                  size="xs"
                  variant="ghost"
                  icon={Sparkles}
                  className="hidden sm:inline-flex"
                  onClick={() => {
                    setRightTab('ats');
                    setMobilePane('ats');
                  }}
                >
                  Check ATS ({ats.score})
                </Button>
              </div>

              <div key={activeSection} className="animate-fade-in">
                {activeSection === 'personal' && (
                  <PersonalInfoEditor resume={activeResume} onChange={patchActiveResume} />
                )}
                {activeSection === 'experience' && (
                  <ExperienceEditor resume={activeResume} onChange={patchActiveResume} />
                )}
                {activeSection === 'projects' && (
                  <ProjectsEditor resume={activeResume} onChange={patchActiveResume} />
                )}
                {activeSection === 'education' && (
                  <EducationEditor resume={activeResume} onChange={patchActiveResume} />
                )}
                {activeSection === 'skills' && (
                  <SkillsEditor resume={activeResume} onChange={patchActiveResume} />
                )}
                {activeSection === 'certifications' && (
                  <CertificationsEditor resume={activeResume} onChange={patchActiveResume} />
                )}
                {activeSection === 'manage' && (
                  <SectionManagerEditor resume={activeResume} onChange={patchActiveResume} />
                )}
              </div>

              <div className="flex items-center justify-between border-t border-line pt-4">
                <Button
                  variant="ghost"
                  size="sm"
                  icon={ArrowLeft}
                  disabled={sectionIndex <= 0}
                  onClick={() => setActiveSection(EDITOR_SECTIONS[sectionIndex - 1].id)}
                >
                  Previous
                </Button>
                <div className="flex items-center gap-2">
                  {sectionIndex < EDITOR_SECTIONS.length - 1 ? (
                    <Button
                      size="sm"
                      iconRight={ArrowRight}
                      onClick={() => setActiveSection(EDITOR_SECTIONS[sectionIndex + 1].id)}
                    >
                      Next: {EDITOR_SECTIONS[sectionIndex + 1].label}
                    </Button>
                  ) : (
                    <Button size="sm" variant="gradient" icon={Download} onClick={handleDownloadPdf}>
                      Download PDF
                    </Button>
                  )}
                </div>
              </div>
            </CardBody>
          </Card>
        </div>

        {/* Right: Sticky Live Preview + ATS Score Panel */}
        <div
          className={cn(
            'space-y-3 lg:sticky lg:top-20 lg:col-span-5',
            mobilePane === 'edit' && 'hidden lg:block',
          )}
        >
          <div className="hidden items-center justify-between lg:flex">
            <Tabs
              variant="pill"
              value={rightTab}
              onChange={setRightTab}
              items={[
                { value: 'preview', label: 'Live Preview', icon: Eye },
                { value: 'ats', label: 'ATS Score', icon: Target, count: ats.score },
              ]}
            />
            <span className="text-xs text-subtle">A4 · ATS-friendly</span>
          </div>

          {/* Preview Pane (always mounted so print portal stays active) */}
          <div
            className={cn(
              mobilePane === 'preview' ? 'block' : 'hidden',
              rightTab === 'preview' ? 'lg:block' : 'lg:hidden',
            )}
          >
            <ResumePreviewPane
              resume={activeResume}
              onTemplateChange={(template) => patchActiveResume({ template })}
              onDownloadPdf={handleDownloadPdf}
            />
          </div>

          {/* ATS Score Panel */}
          <div
            className={cn(
              mobilePane === 'ats' ? 'block' : 'hidden',
              rightTab === 'ats' ? 'lg:block' : 'lg:hidden',
            )}
          >
            <ResumeAtsPanel
              resume={activeResume}
              onAddSkill={handleAddSkillFromAts}
              onJumpToSection={(secId) => {
                setActiveSection(secId);
                setMobilePane('edit');
              }}
            />
          </div>
        </div>
      </div>

      {/* Rename Modal */}
      <Modal
        open={renameOpen}
        onClose={() => setRenameOpen(false)}
        title="Rename resume"
        size="sm"
        footer={
          <>
            <Button variant="secondary" onClick={() => setRenameOpen(false)}>
              Cancel
            </Button>
            <Button
              onClick={() => {
                if (renameDraft.trim()) {
                  patchActiveResume({ title: renameDraft.trim() });
                  setRenameOpen(false);
                  toast({ type: 'success', title: 'Resume renamed' });
                }
              }}
            >
              Save
            </Button>
          </>
        }
      >
        <Field label="Resume title">
          {({ id }) => (
            <Input
              id={id}
              value={renameDraft}
              onChange={(e) => setRenameDraft(e.target.value)}
              placeholder="Frontend Developer — Primary"
            />
          )}
        </Field>
      </Modal>
    </div>
  );
}
