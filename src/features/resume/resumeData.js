import { daysFromNow } from '@/lib/utils';

export const RESUME_TEMPLATES = [
  {
    id: 'classic',
    name: 'Classic ATS',
    tag: 'Highest parser compatibility',
    description: 'Traditional single-column layout with crisp horizontal rules and centered header.',
  },
  {
    id: 'modern',
    name: 'Modern Minimal',
    tag: 'Recommended',
    description: 'Clean typographic hierarchy with subtle accent highlights and balanced whitespace.',
  },
  {
    id: 'executive',
    name: 'Executive Clean',
    tag: 'Editorial style',
    description: 'Refined header band with structured skill categories and strong visual anchors.',
  },
  {
    id: 'compact',
    name: 'Tech Compact',
    tag: '1-page dense',
    description: 'High-signal engineering format optimized to fit rich project and experience history.',
  },
];

export const ACCENT_PRESETS = [
  { id: 'indigo', label: 'Indigo', value: '#4f46e5' },
  { id: 'slate', label: 'Charcoal', value: '#0f172a' },
  { id: 'teal', label: 'Teal', value: '#0d9488' },
  { id: 'blue', label: 'Cobalt', value: '#2563eb' },
];

export const DENSITY_OPTIONS = [
  { id: 'compact', label: 'Compact' },
  { id: 'balanced', label: 'Balanced' },
  { id: 'spacious', label: 'Spacious' },
];

export const DEFAULT_SECTION_ORDER = ['summary', 'experience', 'projects', 'education', 'skills', 'certifications'];

export const DEFAULT_SECTION_CONFIG = {
  summary: { label: 'Professional Summary', visible: true },
  experience: { label: 'Work Experience', visible: true },
  projects: { label: 'Projects', visible: true },
  education: { label: 'Education', visible: true },
  skills: { label: 'Technical Skills', visible: true },
  certifications: { label: 'Certifications', visible: true },
};

export const ROLE_SKILL_SUGGESTIONS = {
  'Frontend Developer': ['JavaScript', 'TypeScript', 'React', 'Next.js', 'HTML5', 'CSS3', 'Tailwind CSS', 'Redux', 'Vitest', 'REST APIs', 'Accessibility', 'Git'],
  'Full-Stack Developer': ['JavaScript', 'TypeScript', 'React', 'Node.js', 'Express', 'PostgreSQL', 'MongoDB', 'REST APIs', 'Docker', 'Redis', 'Git', 'CI/CD'],
  'Backend Developer': ['Node.js', 'Python', 'Java', 'PostgreSQL', 'MongoDB', 'Redis', 'REST APIs', 'GraphQL', 'Docker', 'Kubernetes', 'AWS', 'System Design'],
  'Data Analyst': ['SQL', 'Python', 'Pandas', 'Excel', 'Power BI', 'Tableau', 'Statistics', 'A/B Testing', 'Data Visualization', 'ETL'],
  'ML Engineer': ['Python', 'PyTorch', 'scikit-learn', 'NumPy', 'Pandas', 'SQL', 'Docker', 'MLOps', 'Transformers', 'FastAPI'],
};

export const TARGET_JOBS_FOR_ATS = [
  {
    id: 'ats_razorpay',
    title: 'Frontend Engineer Intern — Razorpay',
    role: 'Frontend Developer',
    keywords: ['React', 'JavaScript', 'TypeScript', 'CSS', 'Accessibility', 'Performance', 'REST APIs', 'Git', 'Tailwind CSS', 'Testing'],
  },
  {
    id: 'ats_atlassian',
    title: 'Software Engineer I (Web) — Atlassian',
    role: 'Full-Stack Developer',
    keywords: ['React', 'JavaScript', 'TypeScript', 'REST APIs', 'Node.js', 'Testing', 'Vitest', 'System Design', 'Git', 'CI/CD'],
  },
  {
    id: 'ats_freshworks',
    title: 'React Developer — Freshworks',
    role: 'Frontend Developer',
    keywords: ['React', 'Redux', 'JavaScript', 'HTML5', 'CSS3', 'REST APIs', 'Git', 'Performance', 'Agile'],
  },
  {
    id: 'ats_postman',
    title: 'Full Stack Developer Intern — Postman',
    role: 'Full-Stack Developer',
    keywords: ['Node.js', 'React', 'MongoDB', 'Docker', 'REST APIs', 'JavaScript', 'Git', 'SQL', 'Testing'],
  },
];

export const AI_SUMMARY_TEMPLATES = {
  'Frontend Developer':
    'Final-year Computer Science undergraduate specializing in high-performance React and TypeScript interfaces. Shipped 3 production web applications serving 2,000+ users, improving checkout conversion by 18% and Lighthouse accessibility scores to 97.',
  'Full-Stack Developer':
    'Full-stack engineering student experienced in React, Node.js, and relational/NoSQL databases. Built and deployed scalable web services with sub-120ms API latency serving 2,000+ active campus users.',
  'Backend Developer':
    'Computer Science student focused on resilient backend APIs, database optimization, and containerized deployments using Node.js, Python, PostgreSQL, and Docker.',
  'Data Analyst':
    'Analytical Computer Science undergraduate skilled in SQL, Python, and BI dashboards. Transformed multi-source operational datasets into automated reporting pipelines that cut manual analysis time by 40%.',
  'ML Engineer':
    'Machine Learning focused CS undergraduate experienced in PyTorch, scikit-learn, and FastAPI model serving. Built NLP and classification pipelines with reproducible evaluation workflows.',
};

export const AI_BULLET_IMPROVEMENTS = [
  'Engineered modular React components with lazy code-splitting, reducing initial bundle load time by 28% across 40k+ monthly sessions.',
  'Automated end-to-end API integration and error telemetry, cutting production UI regressions by 35% during weekly releases.',
  'Collaborated with product designers to ship WCAG 2.1 AA compliant workflows, raising Lighthouse accessibility from 79 to 97.',
];

export function createBlankResume(user = null, overrides = {}) {
  const targetRole = overrides.targetRole || user?.targetRole || 'Frontend Developer';
  return {
    id: `r_${Date.now()}`,
    title: overrides.title || `${targetRole} — Custom`,
    targetRole,
    template: overrides.template || 'modern',
    accentColor: overrides.accentColor || '#4f46e5',
    density: overrides.density || 'balanced',
    updatedAt: new Date().toISOString(),
    personal: {
      fullName: user?.fullName || '',
      headline: user?.headline || `${targetRole} · B.Tech Computer Science`,
      email: user?.email || '',
      phone: user?.phone || '',
      location: user?.location || '',
      linkedin: user?.links?.linkedin || '',
      github: user?.links?.github || '',
      portfolio: user?.links?.portfolio || '',
      summary: user?.summary || '',
    },
    experience: [],
    projects: [],
    education: user?.education?.length
      ? user.education.map((e, i) => ({
          id: `edu_${Date.now()}_${i}`,
          institution: e.institution || '',
          degree: e.degree || 'B.Tech',
          field: e.field || 'Computer Science',
          location: e.location || '',
          startYear: e.startYear || '2023',
          endYear: e.endYear || '2027',
          grade: e.grade || '',
          highlights: '',
        }))
      : [],
    skills: {
      technical: user?.skills?.length ? [...user.skills] : [],
      tools: [],
      soft: [],
    },
    certifications: [],
    sectionOrder: [...DEFAULT_SECTION_ORDER],
    sectionConfig: structuredClone(DEFAULT_SECTION_CONFIG),
    ...overrides,
  };
}

export const INITIAL_RESUMES = [
  {
    id: 'r_1',
    title: 'Frontend Developer — Primary',
    targetRole: 'Frontend Developer',
    template: 'modern',
    accentColor: '#4f46e5',
    density: 'balanced',
    updatedAt: daysFromNow(-1),
    personal: {
      fullName: 'Aarav Sharma',
      headline: 'Final-year B.Tech CSE · Frontend & Full-Stack Engineer',
      email: 'aarav.sharma@example.com',
      phone: '+91 98765 43210',
      location: 'Bengaluru, India',
      linkedin: 'linkedin.com/in/aaravsharma',
      github: 'github.com/aarav-dev',
      portfolio: 'aarav.dev',
      summary:
        'Final-year Computer Science student who builds fast, accessible web applications with React, JavaScript, and Node.js. Shipped 3 production side projects used by 2,000+ students and interned at a fintech startup improving checkout conversion by 18%.',
    },
    experience: [
      {
        id: 'exp_1',
        role: 'Frontend Developer Intern',
        company: 'FinStack Technologies',
        location: 'Bengaluru (Hybrid)',
        startDate: 'May 2026',
        endDate: 'Aug 2026',
        current: false,
        bullets: [
          'Built reusable React checkout components that reduced form drop-off by 18% across 40,000+ monthly user sessions.',
          'Migrated legacy CSS modules to Tailwind CSS and improved Lighthouse accessibility score from 79 to 97.',
          'Partnered with backend engineers to integrate REST APIs with optimistic UI updates, cutting perceived latency by 30%.',
        ],
      },
      {
        id: 'exp_2',
        role: 'Web Engineering Teaching Assistant',
        company: 'VIT Coding Club',
        location: 'Vellore',
        startDate: 'Sep 2025',
        endDate: 'Apr 2026',
        current: false,
        bullets: [
          'Mentored 120+ sophomores in JavaScript, React state management, and Git workflows during weekly lab sessions.',
          'Reviewed 85+ student pull requests and authored starter templates adopted across 4 campus hackathons.',
        ],
      },
    ],
    projects: [
      {
        id: 'proj_1',
        name: 'CampusPulse — Placement & Event Hub',
        role: 'Creator & Lead Developer',
        techStack: ['React', 'Tailwind CSS', 'Node.js', 'MongoDB'],
        link: 'github.com/aarav-dev/campuspulse',
        date: '2026',
        bullets: [
          'Launched a full-stack student portal serving 2,100+ active users with real-time placement alerts and interview prep sheets.',
          'Optimized MongoDB aggregation pipelines and client caching, lowering p95 API latency by 42%.',
        ],
      },
      {
        id: 'proj_2',
        name: 'DevMetrics — GitHub Analytics Dashboard',
        role: 'Frontend Developer',
        techStack: ['React', 'JavaScript', 'Recharts', 'REST APIs'],
        link: 'github.com/aarav-dev/devmetrics',
        date: '2025',
        bullets: [
          'Designed an interactive repository health visualizer tracking PR cycle time and commit velocity across 15+ OSS repos.',
          'Implemented keyboard-accessible charts and dark/light theming with zero runtime layout shifts.',
        ],
      },
    ],
    education: [
      {
        id: 'edu_1',
        institution: 'Vellore Institute of Technology (VIT)',
        degree: 'B.Tech',
        field: 'Computer Science and Engineering',
        location: 'Vellore, India',
        startYear: '2023',
        endYear: '2027',
        grade: '8.92 CGPA',
        highlights: 'Coursework: Data Structures & Algorithms, Operating Systems, DBMS, Computer Networks, Web Technologies',
      },
    ],
    skills: {
      technical: ['JavaScript', 'React', 'HTML5', 'CSS3', 'Tailwind CSS', 'Node.js', 'Express', 'MongoDB', 'SQL', 'Python', 'Git'],
      tools: ['VS Code', 'Figma', 'Postman', 'REST APIs', 'Vercel'],
      soft: ['Technical Documentation', 'Agile Collaboration', 'Peer Code Review'],
    },
    certifications: [
      {
        id: 'cert_1',
        name: 'Meta Front-End Developer Professional Certificate',
        issuer: 'Coursera · Meta',
        date: 'Mar 2026',
        credentialId: 'META-FE-9821',
        url: 'coursera.org/verify/META-FE-9821',
      },
    ],
    sectionOrder: [...DEFAULT_SECTION_ORDER],
    sectionConfig: structuredClone(DEFAULT_SECTION_CONFIG),
  },
  {
    id: 'r_2',
    title: 'Full-Stack Intern — Tailored',
    targetRole: 'Full-Stack Developer',
    template: 'compact',
    accentColor: '#0f172a',
    density: 'compact',
    updatedAt: daysFromNow(-4),
    personal: {
      fullName: 'Aarav Sharma',
      headline: 'Full-Stack Engineering Intern · React, Node.js & MongoDB',
      email: 'aarav.sharma@example.com',
      phone: '+91 98765 43210',
      location: 'Bengaluru, India',
      linkedin: 'linkedin.com/in/aaravsharma',
      github: 'github.com/aarav-dev',
      portfolio: 'aarav.dev',
      summary:
        'Full-stack developer with production React and Node.js internship experience. Experienced in designing RESTful APIs, optimizing database queries, and shipping accessible frontend interfaces.',
    },
    experience: [
      {
        id: 'exp_2_1',
        role: 'Frontend Developer Intern',
        company: 'FinStack Technologies',
        location: 'Bengaluru',
        startDate: 'May 2026',
        endDate: 'Aug 2026',
        current: false,
        bullets: [
          'Shipped payment checkout flows in React and integrated 8 REST endpoints with automated retry handling.',
          'Reduced form abandonment by 18% through inline validation and responsive mobile layouts.',
        ],
      },
    ],
    projects: [
      {
        id: 'proj_2_1',
        name: 'CampusPulse — Placement & Event Hub',
        role: 'Full-Stack Builder',
        techStack: ['React', 'Node.js', 'Express', 'MongoDB', 'Docker'],
        link: 'github.com/aarav-dev/campuspulse',
        date: '2026',
        bullets: [
          'Architected Express REST API and MongoDB schema supporting 2,100+ students with role-based auth.',
          'Containerized backend services with Docker and cut p95 response times by 42%.',
        ],
      },
    ],
    education: [
      {
        id: 'edu_2_1',
        institution: 'Vellore Institute of Technology (VIT)',
        degree: 'B.Tech',
        field: 'Computer Science and Engineering',
        location: 'Vellore, India',
        startYear: '2023',
        endYear: '2027',
        grade: '8.92 CGPA',
        highlights: 'Dean’s Merit List · Hackathon Finalist (2025)',
      },
    ],
    skills: {
      technical: ['JavaScript', 'React', 'Node.js', 'Express', 'MongoDB', 'SQL', 'Python', 'REST APIs', 'Git'],
      tools: ['Docker', 'Postman', 'Linux', 'GitHub Actions'],
      soft: ['System Thinking', 'Cross-functional Communication'],
    },
    certifications: [],
    sectionOrder: [...DEFAULT_SECTION_ORDER],
    sectionConfig: {
      ...structuredClone(DEFAULT_SECTION_CONFIG),
      certifications: { label: 'Certifications', visible: false },
    },
  },
];
