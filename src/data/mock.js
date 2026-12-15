import { daysFromNow } from '@/lib/utils';

/**
 * Shared mock data. Shapes mirror the planned Supabase tables so the
 * services layer can later swap these for real queries without UI changes.
 */

export const demoUser = {
  id: 'u_demo',
  email: 'aarav.sharma@example.com',
  fullName: 'Aarav Sharma',
  headline: 'Final-year B.Tech CSE · Aspiring Full-Stack Engineer',
  location: 'Bengaluru, India',
  phone: '+91 98765 43210',
  targetRole: 'Frontend Developer',
  targetDomain: 'Web Development',
  experienceLevel: 'fresher',
  jobTypes: ['Internship', 'Full-time'],
  preferredLocations: ['Bengaluru', 'Hyderabad', 'Remote'],
  links: { linkedin: 'linkedin.com/in/aaravsharma', github: 'github.com/aarav-dev', portfolio: 'aarav.dev' },
  plan: 'free',
  onboardingCompleted: true,
  createdAt: daysFromNow(-24),
  summary:
    'Computer Science student who builds fast, accessible web apps with React and Node.js. Shipped 3 production side projects used by 2,000+ students and interned as a frontend developer at a fintech startup.',
  skills: ['JavaScript', 'React', 'HTML', 'CSS', 'Tailwind CSS', 'Node.js', 'Express', 'MongoDB', 'Git', 'Python', 'SQL'],
};

export const readiness = {
  score: 72,
  delta: 6,
  components: [
    { key: 'resume', label: 'Resume', value: 86 },
    { key: 'skills', label: 'Skills match', value: 68 },
    { key: 'interview', label: 'Interview', value: 71 },
    { key: 'applications', label: 'Applications', value: 58 },
  ],
  history: [
    { label: 'Week 1', readiness: 48, interview: 52 },
    { label: 'Week 2', readiness: 55, interview: 58 },
    { label: 'Week 3', readiness: 61, interview: 63 },
    { label: 'Week 4', readiness: 64, interview: 66 },
    { label: 'Week 5', readiness: 69, interview: 70 },
    { label: 'Week 6', readiness: 72, interview: 74 },
  ],
};

export const resumeSummary = {
  id: 'r_1',
  title: 'Frontend Developer — Primary',
  template: 'Modern',
  completion: 86,
  atsScore: 82,
  atsDelta: 9,
  updatedAt: daysFromNow(-1),
  missingSections: ['Certifications', 'Quantified impact in 2 bullets'],
  checks: [
    { label: 'Contact details', ok: true },
    { label: 'Professional summary', ok: true },
    { label: 'Skills section', ok: true },
    { label: 'Projects with impact', ok: true },
    { label: 'Certifications', ok: false },
  ],
};

export const interviewStats = {
  average: 74,
  sessions: 12,
  delta: 8,
  byType: [
    { type: 'Technical', score: 71 },
    { type: 'HR', score: 82 },
    { type: 'Coding', score: 64 },
    { type: 'Resume-based', score: 79 },
  ],
  recent: [
    { id: 'i_12', title: 'React fundamentals', type: 'Technical', score: 78, date: daysFromNow(-1), duration: 18 },
    { id: 'i_11', title: 'Tell me about yourself', type: 'HR', score: 84, date: daysFromNow(-3), duration: 12 },
    { id: 'i_10', title: 'Arrays & hashing', type: 'Coding', score: 61, date: daysFromNow(-4), duration: 32 },
  ],
};

export const companies = {
  razorpay: { name: 'Razorpay', color: '#2563eb', industry: 'Fintech', size: '3,000+' },
  swiggy: { name: 'Swiggy', color: '#f97316', industry: 'Food delivery', size: '5,000+' },
  zoho: { name: 'Zoho', color: '#dc2626', industry: 'SaaS', size: '15,000+' },
  freshworks: { name: 'Freshworks', color: '#16a34a', industry: 'SaaS', size: '5,000+' },
  cred: { name: 'CRED', color: '#111827', industry: 'Fintech', size: '1,000+' },
  postman: { name: 'Postman', color: '#ea580c', industry: 'Developer tools', size: '800+' },
  atlassian: { name: 'Atlassian', color: '#2563eb', industry: 'Software', size: '10,000+' },
  meesho: { name: 'Meesho', color: '#c026d3', industry: 'E-commerce', size: '2,000+' },
  phonepe: { name: 'PhonePe', color: '#7c3aed', industry: 'Fintech', size: '5,000+' },
  browserstack: { name: 'BrowserStack', color: '#0891b2', industry: 'Developer tools', size: '1,000+' },
};

export const jobs = [
  {
    id: 'j_1',
    title: 'Frontend Engineer Intern',
    company: companies.razorpay,
    location: 'Bengaluru',
    remote: false,
    type: 'Internship',
    experience: '0–1 yrs',
    salaryMin: 50000,
    salaryMax: 70000,
    salaryPeriod: 'month',
    postedAt: daysFromNow(-1),
    match: 92,
    skills: ['React', 'JavaScript', 'CSS', 'Git', 'TypeScript'],
    missing: ['TypeScript'],
    source: 'Adzuna',
    applyUrl: 'https://razorpay.com/jobs/',
    description:
      'Build delightful payment experiences used by millions of businesses. You will work with the Checkout team on React components, performance and accessibility.',
  },
  {
    id: 'j_2',
    title: 'Software Engineer I — Web',
    company: companies.atlassian,
    location: 'Bengaluru',
    remote: true,
    type: 'Full-time',
    experience: '0–2 yrs',
    salaryMin: 1800000,
    salaryMax: 2600000,
    salaryPeriod: 'year',
    postedAt: daysFromNow(-2),
    match: 86,
    skills: ['React', 'JavaScript', 'REST APIs', 'Testing', 'Java'],
    missing: ['Testing', 'Java'],
    source: 'JSearch',
    applyUrl: 'https://www.atlassian.com/company/careers',
    description: 'Join the Confluence web platform team to build collaborative editing features at scale.',
  },
  {
    id: 'j_3',
    title: 'React Developer',
    company: companies.freshworks,
    location: 'Chennai',
    remote: false,
    type: 'Full-time',
    experience: '0–2 yrs',
    salaryMin: 900000,
    salaryMax: 1400000,
    salaryPeriod: 'year',
    postedAt: daysFromNow(-3),
    match: 81,
    skills: ['React', 'Redux', 'JavaScript', 'HTML', 'CSS'],
    missing: ['Redux'],
    source: 'Adzuna',
    applyUrl: 'https://www.freshworks.com/company/careers/',
    description: 'Craft customer-facing product surfaces for Freshdesk with a strong focus on UX quality.',
  },
  {
    id: 'j_4',
    title: 'Full Stack Developer Intern',
    company: companies.postman,
    location: 'Remote',
    remote: true,
    type: 'Internship',
    experience: '0–1 yrs',
    salaryMin: 40000,
    salaryMax: 60000,
    salaryPeriod: 'month',
    postedAt: daysFromNow(-4),
    match: 77,
    skills: ['Node.js', 'React', 'MongoDB', 'Docker', 'REST APIs'],
    missing: ['Docker'],
    source: 'Remotive',
    applyUrl: 'https://www.postman.com/company/careers/',
    description: 'Work across the stack on internal developer tooling and API workflows.',
  },
  {
    id: 'j_5',
    title: 'UI Engineer',
    company: companies.cred,
    location: 'Bengaluru',
    remote: false,
    type: 'Full-time',
    experience: '1–3 yrs',
    salaryMin: 2000000,
    salaryMax: 3000000,
    salaryPeriod: 'year',
    postedAt: daysFromNow(-6),
    match: 68,
    skills: ['React', 'Animations', 'TypeScript', 'Performance', 'Design systems'],
    missing: ['TypeScript', 'Design systems'],
    source: 'JSearch',
    applyUrl: 'https://careers.cred.club/',
    description: 'Build pixel-perfect, high-performance interfaces for a design-led product.',
  },
];

export const applications = [
  { id: 'a_1', jobId: 'j_1', role: 'Frontend Engineer Intern', company: companies.razorpay, status: 'interview', match: 92, updatedAt: daysFromNow(-1), appliedAt: daysFromNow(-9), channel: 'Email' },
  { id: 'a_2', jobId: 'j_3', role: 'React Developer', company: companies.freshworks, status: 'submitted', match: 81, updatedAt: daysFromNow(-2), appliedAt: daysFromNow(-2), channel: 'Company site' },
  { id: 'a_3', jobId: null, role: 'SDE Intern', company: companies.swiggy, status: 'viewed', match: 74, updatedAt: daysFromNow(-3), appliedAt: daysFromNow(-6), channel: 'Company site' },
  { id: 'a_4', jobId: null, role: 'Member Technical Staff', company: companies.zoho, status: 'awaiting_approval', match: 79, updatedAt: daysFromNow(0), appliedAt: null, channel: 'Email' },
  { id: 'a_5', jobId: null, role: 'Frontend Intern', company: companies.meesho, status: 'rejected', match: 63, updatedAt: daysFromNow(-8), appliedAt: daysFromNow(-15), channel: 'Company site' },
  { id: 'a_6', jobId: null, role: 'Web Developer Intern', company: companies.browserstack, status: 'offer', match: 88, updatedAt: daysFromNow(-5), appliedAt: daysFromNow(-20), channel: 'Email' },
];

/** Application status metadata used across the app. */
export const applicationStatus = {
  draft: { label: 'Draft', tone: 'neutral' },
  awaiting_approval: { label: 'Needs approval', tone: 'warning' },
  submitted: { label: 'Submitted', tone: 'info' },
  viewed: { label: 'Viewed', tone: 'brand' },
  interview: { label: 'Interview', tone: 'teal' },
  offer: { label: 'Offer', tone: 'success' },
  rejected: { label: 'Rejected', tone: 'danger' },
};

export const learning = {
  weeklyMinutes: [
    { label: 'Mon', value: 45 },
    { label: 'Tue', value: 30 },
    { label: 'Wed', value: 60 },
    { label: 'Thu', value: 20 },
    { label: 'Fri', value: 75 },
    { label: 'Sat', value: 90 },
    { label: 'Sun', value: 40 },
  ],
  streak: 9,
  roadmap: [
    { id: 'l1', title: 'TypeScript fundamentals', progress: 65, eta: '3 days left', tone: 'brand' },
    { id: 'l2', title: 'Testing React with Vitest', progress: 30, eta: '1 week left', tone: 'teal' },
    { id: 'l3', title: 'System design basics', progress: 10, eta: '2 weeks left', tone: 'violet' },
  ],
};

export const notifications = [
  { id: 'n1', title: 'Razorpay moved you to Interview', body: 'Prepare with a tailored prep sheet.', time: daysFromNow(0), unread: true, to: '/applications' },
  { id: 'n2', title: '3 new jobs match 85%+', body: 'Frontend roles in Bengaluru & Remote.', time: daysFromNow(-1), unread: true, to: '/jobs' },
  { id: 'n3', title: 'Zoho application needs approval', body: 'Review the tailored resume and email.', time: daysFromNow(-1), unread: true, to: '/applications' },
  { id: 'n4', title: 'Weekly readiness report', body: 'Your readiness rose 6 points.', time: daysFromNow(-3), unread: false, to: '/gap-analyzer' },
];
