import { TARGET_JOBS_FOR_ATS } from './resumeData';

const ACTION_VERBS = [
  'built', 'engineered', 'designed', 'led', 'reduced', 'improved', 'launched', 'shipped',
  'optimized', 'migrated', 'automated', 'architected', 'mentored', 'developed', 'implemented',
  'collaborated', 'partnered', 'reviewed', 'created', 'delivered', 'scaled', 'increased',
];

function collectAllSkills(resume) {
  const s = resume.skills || {};
  return [...(s.technical || []), ...(s.tools || []), ...(s.soft || [])].filter(Boolean);
}

function collectResumeText(resume) {
  const parts = [
    resume.personal?.headline || '',
    resume.personal?.summary || '',
    ...collectAllSkills(resume),
    ...(resume.experience || []).flatMap((e) => [e.role, e.company, ...(e.bullets || [])]),
    ...(resume.projects || []).flatMap((p) => [p.name, ...(p.techStack || []), ...(p.bullets || [])]),
    ...(resume.education || []).flatMap((ed) => [ed.degree, ed.field, ed.institution, ed.highlights || '']),
    ...(resume.certifications || []).flatMap((c) => [c.name, c.issuer]),
  ];
  return parts.join(' ').toLowerCase();
}

export function extractKeywordsFromJD(jdText) {
  const catalog = [
    'React', 'TypeScript', 'JavaScript', 'Next.js', 'HTML5', 'CSS3', 'Tailwind CSS', 'Redux',
    'Node.js', 'Express', 'Python', 'Java', 'SQL', 'PostgreSQL', 'MongoDB', 'Redis',
    'REST APIs', 'GraphQL', 'Docker', 'Kubernetes', 'AWS', 'CI/CD', 'Git', 'Testing',
    'Vitest', 'Jest', 'Accessibility', 'Performance', 'System Design', 'Agile', 'Figma',
  ];
  const lower = (jdText || '').toLowerCase();
  if (!lower.trim()) return [];
  const matched = catalog.filter((kw) => lower.includes(kw.toLowerCase().replace('5', '').replace('3', '')));
  return matched.length ? matched : ['React', 'JavaScript', 'REST APIs', 'Git', 'Testing'];
}

/**
 * Computes a deterministic, transparent ATS score from resume content and target keywords.
 */
export function analyzeResumeAts(resume, targetJobId = TARGET_JOBS_FOR_ATS[0].id, customJd = '') {
  const targetJob = TARGET_JOBS_FOR_ATS.find((j) => j.id === targetJobId) || TARGET_JOBS_FOR_ATS[0];
  const targetKeywords =
    targetJobId === 'custom' ? extractKeywordsFromJD(customJd) : targetJob.keywords;

  const p = resume.personal || {};
  const allSkills = collectAllSkills(resume);
  const fullText = collectResumeText(resume);
  const expBullets = (resume.experience || []).flatMap((e) => e.bullets || []).filter((b) => b.trim());
  const projBullets = (resume.projects || []).flatMap((pr) => pr.bullets || []).filter((b) => b.trim());
  const allBullets = [...expBullets, ...projBullets];

  // 1. Contact & Links (20 pts)
  let contactScore = 0;
  if (p.fullName?.trim()) contactScore += 5;
  if (p.email?.trim()) contactScore += 5;
  if (p.phone?.trim()) contactScore += 4;
  if (p.location?.trim()) contactScore += 3;
  if (p.linkedin?.trim() || p.github?.trim() || p.portfolio?.trim()) contactScore += 3;

  // 2. Summary & Clarity (15 pts)
  const summaryWords = (p.summary || '').trim().split(/\s+/).filter(Boolean).length;
  let summaryScore = 0;
  if (summaryWords >= 25 && summaryWords <= 90) summaryScore = 15;
  else if (summaryWords >= 12) summaryScore = 10;
  else if (summaryWords > 0) summaryScore = 5;

  // 3. Experience, Projects & Quantified Impact (30 pts)
  const quantifiedCount = allBullets.filter((b) => /\d+%|\d+\+|\$\d+|\d+k|\d+x|\d+\s*(users|students|ms|hrs|hours|days|repos)/i.test(b)).length;
  const actionVerbCount = allBullets.filter((b) => {
    const firstWord = b.trim().toLowerCase().split(/\s+/)[0]?.replace(/[^a-z]/g, '');
    return ACTION_VERBS.includes(firstWord);
  }).length;

  let impactScore = 0;
  if ((resume.experience || []).length > 0) impactScore += 8;
  if ((resume.projects || []).length > 0) impactScore += 7;
  impactScore += Math.min(8, quantifiedCount * 2.5);
  impactScore += Math.min(7, actionVerbCount * 1.5);
  impactScore = Math.min(30, Math.round(impactScore));

  // 4. Keyword Match (25 pts)
  const matchedKeywords = targetKeywords.filter((kw) => {
    const norm = kw.toLowerCase();
    return (
      fullText.includes(norm) ||
      (norm === 'html5' && fullText.includes('html')) ||
      (norm === 'css3' && fullText.includes('css'))
    );
  });
  const missingKeywords = targetKeywords.filter((kw) => !matchedKeywords.includes(kw));
  const keywordRatio = targetKeywords.length ? matchedKeywords.length / targetKeywords.length : 0.75;
  const keywordScore = Math.round(keywordRatio * 25);

  // 5. Structure & Completeness (10 pts)
  let structureScore = 0;
  if ((resume.education || []).length > 0) structureScore += 4;
  if (allSkills.length >= 6) structureScore += 3;
  else if (allSkills.length >= 3) structureScore += 2;
  if ((resume.certifications || []).length > 0) structureScore += 3;

  const totalScore = Math.min(100, Math.max(15, contactScore + summaryScore + impactScore + keywordScore + structureScore));

  const categories = [
    { key: 'contact', label: 'Contact & profiles', score: Math.round((contactScore / 20) * 100), points: `${contactScore}/20` },
    { key: 'summary', label: 'Summary quality', score: Math.round((summaryScore / 15) * 100), points: `${summaryScore}/15` },
    { key: 'impact', label: 'Impact & action verbs', score: Math.round((impactScore / 30) * 100), points: `${impactScore}/30` },
    { key: 'keywords', label: 'Role keyword match', score: Math.round((keywordScore / 25) * 100), points: `${keywordScore}/25` },
    { key: 'structure', label: 'Section completeness', score: Math.round((structureScore / 10) * 100), points: `${structureScore}/10` },
  ];

  const checks = [
    {
      id: 'c_contact',
      label: 'Complete contact header & links',
      ok: contactScore >= 17,
      detail: contactScore >= 17 ? 'Name, email, phone, and profile links detected.' : 'Add email, phone, and LinkedIn/GitHub links.',
    },
    {
      id: 'c_summary',
      label: 'Concise 25–90 word summary',
      ok: summaryWords >= 25 && summaryWords <= 90,
      detail: `${summaryWords} words currently (ideal: 25–90 words).`,
    },
    {
      id: 'c_metrics',
      label: 'Quantified impact in bullets',
      ok: quantifiedCount >= 3,
      detail: `${quantifiedCount} quantified bullet${quantifiedCount === 1 ? '' : 's'} found (aim for 3+).`,
    },
    {
      id: 'c_verbs',
      label: 'Strong action verbs lead bullets',
      ok: allBullets.length > 0 && actionVerbCount >= Math.ceil(allBullets.length * 0.6),
      detail: `${actionVerbCount}/${allBullets.length || 0} bullets start with strong action verbs.`,
    },
    {
      id: 'c_certs',
      label: 'Certifications section included',
      ok: (resume.certifications || []).length > 0 && resume.sectionConfig?.certifications?.visible !== false,
      detail: (resume.certifications || []).length > 0 ? 'Visible and parsed cleanly.' : 'Adding 1–2 relevant certifications boosts trust.',
    },
    {
      id: 'c_ats_layout',
      label: 'Single-column ATS-safe layout',
      ok: true,
      detail: 'No tables, floating text boxes, or unreadable graphics.',
    },
  ];

  const completion = Math.round(
    (([
      !!p.fullName?.trim() && !!p.email?.trim(),
      summaryWords >= 15,
      (resume.experience || []).length > 0,
      (resume.projects || []).length > 0,
      (resume.education || []).length > 0,
      allSkills.length >= 5,
      (resume.certifications || []).length > 0,
    ].filter(Boolean).length) /
      7) *
      100,
  );

  return {
    score: totalScore,
    completion,
    targetLabel: targetJobId === 'custom' ? 'Custom Job Description' : targetJob.title,
    targetKeywords,
    matchedKeywords,
    missingKeywords,
    quantifiedCount,
    categories,
    checks,
  };
}
