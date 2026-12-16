import { DEFAULT_SECTION_CONFIG, DEFAULT_SECTION_ORDER } from './resumeData';

const DENSITY_STYLES = {
  compact: {
    pagePad: 'px-9 py-7',
    sectionGap: 'space-y-3',
    itemGap: 'space-y-2',
    bodyText: 'text-[10.5px] leading-[1.42]',
    subText: 'text-[10px]',
    headingText: 'text-[11px]',
    nameText: 'text-[21px]',
  },
  balanced: {
    pagePad: 'px-10 py-9',
    sectionGap: 'space-y-4',
    itemGap: 'space-y-2.5',
    bodyText: 'text-[11.25px] leading-[1.5]',
    subText: 'text-[10.5px]',
    headingText: 'text-[11.5px]',
    nameText: 'text-[23px]',
  },
  spacious: {
    pagePad: 'px-11 py-10',
    sectionGap: 'space-y-5',
    itemGap: 'space-y-3.5',
    bodyText: 'text-[11.75px] leading-[1.58]',
    subText: 'text-[11px]',
    headingText: 'text-[12px]',
    nameText: 'text-[25px]',
  },
};

function hasSectionData(resume, key) {
  switch (key) {
    case 'summary':
      return !!resume.personal?.summary?.trim();
    case 'experience':
      return (resume.experience || []).length > 0;
    case 'projects':
      return (resume.projects || []).length > 0;
    case 'education':
      return (resume.education || []).length > 0;
    case 'skills': {
      const s = resume.skills || {};
      return (s.technical?.length || 0) + (s.tools?.length || 0) + (s.soft?.length || 0) > 0;
    }
    case 'certifications':
      return (resume.certifications || []).length > 0;
    default:
      return false;
  }
}

function SectionHeading({ label, template, accentColor, d }) {
  if (template === 'classic') {
    return (
      <h2
        className={`mb-1.5 border-b border-slate-800 pb-0.5 font-bold uppercase tracking-[0.09em] text-slate-900 ${d.headingText}`}
      >
        {label}
      </h2>
    );
  }
  if (template === 'executive') {
    return (
      <h2
        className={`mb-2 flex items-center gap-2 font-bold uppercase tracking-[0.08em] ${d.headingText}`}
        style={{ color: accentColor }}
      >
        <span className="h-3.5 w-1 rounded-full" style={{ backgroundColor: accentColor }} />
        <span>{label}</span>
        <span className="h-px flex-1 bg-slate-200" />
      </h2>
    );
  }
  if (template === 'compact') {
    return (
      <h2
        className={`mb-1 border-b pb-0.5 font-bold uppercase tracking-[0.08em] ${d.headingText}`}
        style={{ borderColor: accentColor, color: accentColor }}
      >
        {label}
      </h2>
    );
  }
  // modern
  return (
    <h2
      className={`mb-2 border-b border-slate-200 pb-1 font-bold uppercase tracking-[0.08em] ${d.headingText}`}
      style={{ color: accentColor }}
    >
      {label}
    </h2>
  );
}

function ResumeHeader({ personal, template, accentColor, d }) {
  const contactItems = [
    personal.email,
    personal.phone,
    personal.location,
    personal.linkedin,
    personal.github,
    personal.portfolio,
  ].filter((x) => x && x.trim());

  if (template === 'classic') {
    return (
      <header className="mb-4 border-b-2 border-slate-900 pb-3 text-center">
        <h1 className={`font-serif font-bold tracking-tight text-slate-950 ${d.nameText}`}>
          {personal.fullName || 'Your Full Name'}
        </h1>
        {personal.headline && <p className="mt-0.5 text-[11.5px] font-medium text-slate-700">{personal.headline}</p>}
        {contactItems.length > 0 && (
          <p className={`mt-1.5 flex flex-wrap justify-center gap-x-2 gap-y-0.5 text-slate-700 ${d.subText}`}>
            {contactItems.map((item, idx) => (
              <span key={idx}>
                {idx > 0 && <span className="mr-2 text-slate-400">|</span>}
                {item}
              </span>
            ))}
          </p>
        )}
      </header>
    );
  }

  if (template === 'executive') {
    return (
      <header
        className="mb-5 rounded-lg border-l-4 bg-slate-50 px-5 py-4"
        style={{ borderLeftColor: accentColor }}
      >
        <h1 className={`font-display font-bold tracking-tight text-slate-950 ${d.nameText}`}>
          {personal.fullName || 'Your Full Name'}
        </h1>
        {personal.headline && (
          <p className="mt-0.5 text-[12px] font-medium" style={{ color: accentColor }}>
            {personal.headline}
          </p>
        )}
        {contactItems.length > 0 && (
          <div className={`mt-2 flex flex-wrap gap-x-3 gap-y-1 text-slate-600 ${d.subText}`}>
            {contactItems.map((item, idx) => (
              <span key={idx}>{item}</span>
            ))}
          </div>
        )}
      </header>
    );
  }

  if (template === 'compact') {
    return (
      <header className="mb-3 flex flex-col gap-1 border-b border-slate-300 pb-2.5 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className={`font-display font-bold tracking-tight text-slate-950 ${d.nameText}`}>
            {personal.fullName || 'Your Full Name'}
          </h1>
          {personal.headline && <p className="text-[11px] font-medium text-slate-600">{personal.headline}</p>}
        </div>
        {contactItems.length > 0 && (
          <div className={`flex max-w-[340px] flex-wrap justify-start gap-x-2.5 gap-y-0.5 text-slate-600 sm:justify-end ${d.subText}`}>
            {contactItems.map((item, idx) => (
              <span key={idx}>{item}</span>
            ))}
          </div>
        )}
      </header>
    );
  }

  // modern
  return (
    <header className="mb-4 pb-3 border-b-2" style={{ borderColor: accentColor }}>
      <h1 className={`font-display font-bold tracking-tight text-slate-950 ${d.nameText}`}>
        {personal.fullName || 'Your Full Name'}
      </h1>
      {personal.headline && (
        <p className="mt-0.5 text-[12px] font-semibold" style={{ color: accentColor }}>
          {personal.headline}
        </p>
      )}
      {contactItems.length > 0 && (
        <div className={`mt-2 flex flex-wrap items-center gap-x-2.5 gap-y-1 text-slate-600 ${d.subText}`}>
          {contactItems.map((item, idx) => (
            <span key={idx} className="inline-flex items-center">
              {idx > 0 && <span className="mr-2.5 text-slate-300">•</span>}
              {item}
            </span>
          ))}
        </div>
      )}
    </header>
  );
}

/**
 * ResumeDocument — clean, single-column ATS-friendly A4 paper component.
 * Always renders light paper styling for accurate print & recruiter preview.
 */
export function ResumeDocument({ resume, forPrint = false }) {
  if (!resume) return null;
  const template = resume.template || 'modern';
  const accentColor = resume.accentColor || '#4f46e5';
  const d = DENSITY_STYLES[resume.density || 'balanced'] || DENSITY_STYLES.balanced;
  const sectionOrder = resume.sectionOrder?.length ? resume.sectionOrder : DEFAULT_SECTION_ORDER;
  const sectionConfig = resume.sectionConfig || DEFAULT_SECTION_CONFIG;
  const personal = resume.personal || {};

  const renderSection = (key) => {
    const cfg = sectionConfig[key] || DEFAULT_SECTION_CONFIG[key] || { label: key, visible: true };
    if (!cfg.visible || !hasSectionData(resume, key)) return null;

    if (key === 'summary') {
      return (
        <section key={key} className="break-inside-avoid">
          <SectionHeading label={cfg.label} template={template} accentColor={accentColor} d={d} />
          <p className={`text-slate-700 ${d.bodyText}`}>{personal.summary}</p>
        </section>
      );
    }

    if (key === 'experience') {
      return (
        <section key={key}>
          <SectionHeading label={cfg.label} template={template} accentColor={accentColor} d={d} />
          <div className={d.itemGap}>
            {(resume.experience || []).map((exp) => (
              <div key={exp.id} className="break-inside-avoid">
                <div className="flex items-baseline justify-between gap-3">
                  <div className="font-semibold text-slate-900 text-[12px]">
                    {exp.role || 'Role Title'}
                    {exp.company && <span className="font-normal text-slate-700"> · {exp.company}</span>}
                  </div>
                  <div className={`shrink-0 font-medium text-slate-600 tabular-nums ${d.subText}`}>
                    {[exp.startDate, exp.current ? 'Present' : exp.endDate].filter(Boolean).join(' – ')}
                  </div>
                </div>
                {exp.location && <div className={`text-slate-500 ${d.subText}`}>{exp.location}</div>}
                {exp.bullets?.filter((b) => b.trim()).length > 0 && (
                  <ul className={`mt-1 list-disc space-y-0.5 pl-4 text-slate-700 ${d.bodyText}`}>
                    {exp.bullets.filter((b) => b.trim()).map((b, idx) => (
                      <li key={idx}>{b}</li>
                    ))}
                  </ul>
                )}
              </div>
            ))}
          </div>
        </section>
      );
    }

    if (key === 'projects') {
      return (
        <section key={key}>
          <SectionHeading label={cfg.label} template={template} accentColor={accentColor} d={d} />
          <div className={d.itemGap}>
            {(resume.projects || []).map((proj) => (
              <div key={proj.id} className="break-inside-avoid">
                <div className="flex items-baseline justify-between gap-3">
                  <div className="font-semibold text-slate-900 text-[12px]">
                    {proj.name || 'Project Name'}
                    {proj.techStack?.length > 0 && (
                      <span className="font-normal text-slate-600"> · {proj.techStack.join(', ')}</span>
                    )}
                  </div>
                  <div className={`shrink-0 text-slate-600 tabular-nums ${d.subText}`}>
                    {[proj.link, proj.date].filter(Boolean).join(' · ')}
                  </div>
                </div>
                {proj.role && <div className={`text-slate-500 ${d.subText}`}>{proj.role}</div>}
                {proj.bullets?.filter((b) => b.trim()).length > 0 && (
                  <ul className={`mt-1 list-disc space-y-0.5 pl-4 text-slate-700 ${d.bodyText}`}>
                    {proj.bullets.filter((b) => b.trim()).map((b, idx) => (
                      <li key={idx}>{b}</li>
                    ))}
                  </ul>
                )}
              </div>
            ))}
          </div>
        </section>
      );
    }

    if (key === 'education') {
      return (
        <section key={key}>
          <SectionHeading label={cfg.label} template={template} accentColor={accentColor} d={d} />
          <div className={d.itemGap}>
            {(resume.education || []).map((edu) => (
              <div key={edu.id} className="break-inside-avoid">
                <div className="flex items-baseline justify-between gap-3">
                  <div className="font-semibold text-slate-900 text-[12px]">
                    {edu.institution || 'University / College'}
                    {edu.location && <span className="font-normal text-slate-600">, {edu.location}</span>}
                  </div>
                  <div className={`shrink-0 font-medium text-slate-600 tabular-nums ${d.subText}`}>
                    {[edu.startYear, edu.endYear].filter(Boolean).join(' – ')}
                  </div>
                </div>
                <div className={`flex flex-wrap items-baseline justify-between gap-2 text-slate-700 ${d.bodyText}`}>
                  <span>{[edu.degree, edu.field].filter(Boolean).join(' in ')}</span>
                  {edu.grade && <span className="font-semibold text-slate-800">{edu.grade}</span>}
                </div>
                {edu.highlights && <p className={`mt-0.5 text-slate-600 ${d.subText}`}>{edu.highlights}</p>}
              </div>
            ))}
          </div>
        </section>
      );
    }

    if (key === 'skills') {
      const s = resume.skills || {};
      const rows = [
        { label: 'Languages & Frameworks', list: s.technical || [] },
        { label: 'Tools & Platforms', list: s.tools || [] },
        { label: 'Core Strengths', list: s.soft || [] },
      ].filter((r) => r.list.length > 0);

      return (
        <section key={key} className="break-inside-avoid">
          <SectionHeading label={cfg.label} template={template} accentColor={accentColor} d={d} />
          <div className={`space-y-1 text-slate-700 ${d.bodyText}`}>
            {rows.map((r) => (
              <div key={r.label}>
                <span className="font-semibold text-slate-900">{r.label}: </span>
                <span>{r.list.join(', ')}</span>
              </div>
            ))}
          </div>
        </section>
      );
    }

    if (key === 'certifications') {
      return (
        <section key={key} className="break-inside-avoid">
          <SectionHeading label={cfg.label} template={template} accentColor={accentColor} d={d} />
          <div className="space-y-1">
            {(resume.certifications || []).map((cert) => (
              <div key={cert.id} className={`flex items-baseline justify-between gap-3 ${d.bodyText}`}>
                <div>
                  <span className="font-semibold text-slate-900">{cert.name}</span>
                  {cert.issuer && <span className="text-slate-600"> — {cert.issuer}</span>}
                  {cert.credentialId && <span className="text-slate-500"> (ID: {cert.credentialId})</span>}
                </div>
                {cert.date && <span className={`shrink-0 text-slate-600 tabular-nums ${d.subText}`}>{cert.date}</span>}
              </div>
            ))}
          </div>
        </section>
      );
    }

    return null;
  };

  return (
    <article
      className={
        forPrint
          ? `w-full bg-white text-slate-900 ${template === 'classic' ? 'font-serif' : 'font-sans'}`
          : `w-[794px] min-h-[1123px] bg-white text-slate-900 shadow-[0_12px_36px_-10px_rgba(15,23,42,0.22)] ring-1 ring-slate-200 ${d.pagePad} ${
              template === 'classic' ? 'font-serif' : 'font-sans'
            }`
      }
    >
      <ResumeHeader personal={personal} template={template} accentColor={accentColor} d={d} />
      <div className={d.sectionGap}>{sectionOrder.map((key) => renderSection(key))}</div>
    </article>
  );
}
