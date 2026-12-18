"""Job catalog loader providing live DB listings when configured or realistic mock samples otherwise."""

from __future__ import annotations

from datetime import datetime, timedelta, timezone
from typing import Optional

from app.config import Settings, get_settings
from app.models.jobs import CompanySummary, JobListing


def _days_ago_iso(days: int) -> str:
    dt = datetime.now(timezone.utc) - timedelta(days=days)
    return dt.isoformat()


def _build_sample_catalog() -> list[JobListing]:
    """
    Realistic sample catalog used ONLY when no live job data source is configured.
    Every entry is explicitly tagged `is_live_verified=False`, `listing_source_type="mock"`,
    and `application_url=None` so no fake live vacancies or application links are invented.
    """
    return [
        JobListing(
            id="j_1",
            title="Frontend Engineer Intern",
            company=CompanySummary(name="Razorpay (Sample)", color="#2563eb", industry="Fintech", size="3,000+"),
            location="Bengaluru",
            remote=False,
            job_type="Internship",
            experience_level="Student / Fresher",
            experience_years="0–1 yrs",
            qualifications=[
                "Pursuing or completed B.Tech / B.E. / MCA in Computer Science or related field",
                "Strong grasp of modern JavaScript (ES6+), DOM internals, and responsive UI",
            ],
            required_skills=["React", "JavaScript", "CSS", "Git", "TypeScript"],
            preferred_skills=["Tailwind CSS", "HTML", "REST APIs", "Accessibility"],
            career_interests=["Frontend Development", "Web Development", "Fintech", "UI Engineering"],
            description=(
                "Build accessible, high-conversion checkout experiences used across merchant dashboards. "
                "Collaborate with design and backend engineers to ship reusable React components, optimize "
                "bundle size, and write unit tests for critical payment flows."
            ),
            salary_min=50000,
            salary_max=70000,
            salary_currency="INR",
            salary_period="month",
            application_url=None,
            is_live_verified=False,
            listing_source_type="mock",
            source_label="Sample Catalog (Mock)",
            posted_at=_days_ago_iso(1),
        ),
        JobListing(
            id="j_2",
            title="Software Engineer I — Web",
            company=CompanySummary(name="Atlassian (Sample)", color="#2563eb", industry="Software", size="10,000+"),
            location="Bengaluru",
            remote=True,
            job_type="Full-time",
            experience_level="Student / Fresher",
            experience_years="0–2 yrs",
            qualifications=[
                "B.Tech / B.S. in Computer Science or equivalent practical software engineering experience",
                "Demonstrated projects using React and RESTful web services",
            ],
            required_skills=["React", "JavaScript", "REST APIs", "Testing", "Java"],
            preferred_skills=["TypeScript", "Git", "HTML", "CSS"],
            career_interests=["Web Development", "Full-Stack Development", "Developer Tools"],
            description=(
                "Join a collaborative web platform engineering team building real-time rich-text editors "
                "and workspace integrations. Focus on clean component architecture, automated testing, "
                "and frontend-backend API reliability."
            ),
            salary_min=1800000,
            salary_max=2600000,
            salary_currency="INR",
            salary_period="year",
            application_url=None,
            is_live_verified=False,
            listing_source_type="mock",
            source_label="Sample Catalog (Mock)",
            posted_at=_days_ago_iso(2),
        ),
        JobListing(
            id="j_3",
            title="React Developer",
            company=CompanySummary(name="Freshworks (Sample)", color="#16a34a", industry="SaaS", size="5,000+"),
            location="Chennai",
            remote=False,
            job_type="Full-time",
            experience_level="Student / Fresher",
            experience_years="0–2 yrs",
            qualifications=[
                "Bachelor's degree in CS/IT or equivalent portfolio of shipped React applications",
                "Understanding of state management and browser performance profiling",
            ],
            required_skills=["React", "Redux", "JavaScript", "HTML", "CSS"],
            preferred_skills=["Tailwind CSS", "REST APIs", "Git"],
            career_interests=["Frontend Development", "Web Development", "SaaS"],
            description=(
                "Craft responsive customer-support product interfaces with a focus on accessibility, "
                "predictable state management, and fast page transitions."
            ),
            salary_min=900000,
            salary_max=1400000,
            salary_currency="INR",
            salary_period="year",
            application_url=None,
            is_live_verified=False,
            listing_source_type="mock",
            source_label="Sample Catalog (Mock)",
            posted_at=_days_ago_iso(3),
        ),
        JobListing(
            id="j_4",
            title="Full Stack Developer Intern",
            company=CompanySummary(name="Postman (Sample)", color="#ea580c", industry="Developer tools", size="800+"),
            location="Remote",
            remote=True,
            job_type="Internship",
            experience_level="Student / Fresher",
            experience_years="0–1 yrs",
            qualifications=[
                "Currently enrolled student in Computer Science or Software Engineering",
                "Hands-on experience building full-stack web apps with Node.js and React",
            ],
            required_skills=["Node.js", "React", "MongoDB", "Docker", "REST APIs"],
            preferred_skills=["Express", "JavaScript", "Git", "SQL"],
            career_interests=["Full-Stack Development", "Web Development", "Developer Tools", "Backend Development"],
            description=(
                "Build internal developer productivity tooling and API testing workflows across React "
                "frontends and Node.js microservices."
            ),
            salary_min=40000,
            salary_max=60000,
            salary_currency="INR",
            salary_period="month",
            application_url=None,
            is_live_verified=False,
            listing_source_type="mock",
            source_label="Sample Catalog (Mock)",
            posted_at=_days_ago_iso(4),
        ),
        JobListing(
            id="j_5",
            title="UI Engineer",
            company=CompanySummary(name="CRED (Sample)", color="#111827", industry="Fintech", size="1,000+"),
            location="Bengaluru",
            remote=False,
            job_type="Full-time",
            experience_level="Junior (1-3 yrs)",
            experience_years="1–3 yrs",
            qualifications=[
                "1+ years building production React interfaces with strong attention to visual craft",
                "Experience optimizing Core Web Vitals and animation frame rates",
            ],
            required_skills=["React", "Animations", "TypeScript", "Performance", "Design systems"],
            preferred_skills=["JavaScript", "CSS", "Tailwind CSS", "HTML"],
            career_interests=["Frontend Development", "UI Engineering", "Fintech"],
            description=(
                "Partner closely with product designers to engineer fluid micro-interactions, "
                "accessible design-system primitives, and ultra-responsive web experiences."
            ),
            salary_min=2000000,
            salary_max=3000000,
            salary_currency="INR",
            salary_period="year",
            application_url=None,
            is_live_verified=False,
            listing_source_type="mock",
            source_label="Sample Catalog (Mock)",
            posted_at=_days_ago_iso(6),
        ),
        JobListing(
            id="j_6",
            title="Junior Python & FastAPI Backend Engineer",
            company=CompanySummary(name="Zoho (Sample)", color="#dc2626", industry="SaaS", size="15,000+"),
            location="Hyderabad",
            remote=False,
            job_type="Full-time",
            experience_level="Student / Fresher",
            experience_years="0–2 yrs",
            qualifications=[
                "B.E. / B.Tech in Computer Science or strong Python backend portfolio",
                "Solid understanding of relational database design and RESTful APIs",
            ],
            required_skills=["Python", "FastAPI", "PostgreSQL", "SQL", "REST APIs"],
            preferred_skills=["Docker", "Git", "Redis"],
            career_interests=["Backend Development", "Web Development", "SaaS"],
            description=(
                "Design and maintain scalable Python microservices, write clean SQL migrations, "
                "and collaborate with frontend teams to deliver low-latency APIs."
            ),
            salary_min=800000,
            salary_max=1300000,
            salary_currency="INR",
            salary_period="year",
            application_url=None,
            is_live_verified=False,
            listing_source_type="mock",
            source_label="Sample Catalog (Mock)",
            posted_at=_days_ago_iso(2),
        ),
        JobListing(
            id="j_7",
            title="AI / ML Engineer Intern",
            company=CompanySummary(name="PhonePe (Sample)", color="#7c3aed", industry="Fintech", size="5,000+"),
            location="Bengaluru",
            remote=False,
            job_type="Internship",
            experience_level="Student / Fresher",
            experience_years="0–1 yrs",
            qualifications=[
                "Pursuing B.Tech / M.Tech in CS, AI, or Data Science",
                "Coursework or projects in machine learning, embeddings, or NLP",
            ],
            required_skills=["Python", "scikit-learn", "PyTorch", "SQL", "NumPy"],
            preferred_skills=["FastAPI", "RAG", "Git", "Pandas"],
            career_interests=["AI/ML", "ML Engineer", "Data Science", "Fintech"],
            description=(
                "Prototype fraud-detection classifiers and RAG-assisted support pipelines. "
                "Evaluate model precision/recall and package inference endpoints with FastAPI."
            ),
            salary_min=55000,
            salary_max=75000,
            salary_currency="INR",
            salary_period="month",
            application_url=None,
            is_live_verified=False,
            listing_source_type="mock",
            source_label="Sample Catalog (Mock)",
            posted_at=_days_ago_iso(1),
        ),
        JobListing(
            id="j_8",
            title="Data Analyst — Part-Time Associate",
            company=CompanySummary(name="Swiggy (Sample)", color="#f97316", industry="Food delivery", size="5,000+"),
            location="Remote",
            remote=True,
            job_type="Part-time",
            experience_level="Student / Fresher",
            experience_years="0–1 yrs",
            qualifications=[
                "Final-year undergraduate or recent graduate with strong SQL & spreadsheet skills",
                "Ability to commit 20–25 hours/week during academic terms",
            ],
            required_skills=["SQL", "Python", "Excel", "Pandas", "Data Visualization"],
            preferred_skills=["Power BI", "Statistics", "Git"],
            career_interests=["Data Analyst", "AI/ML", "Analytics"],
            description=(
                "Analyze marketplace delivery funnel metrics, build weekly cohort dashboards, "
                "and surface actionable retention insights for operations teams."
            ),
            salary_min=28000,
            salary_max=38000,
            salary_currency="INR",
            salary_period="month",
            application_url=None,
            is_live_verified=False,
            listing_source_type="mock",
            source_label="Sample Catalog (Mock)",
            posted_at=_days_ago_iso(3),
        ),
        JobListing(
            id="j_9",
            title="Part-Time Frontend Teaching & UI Mentor",
            company=CompanySummary(name="CareerPilot Partner Lab (Sample)", color="#0891b2", industry="EdTech", size="200+"),
            location="Remote",
            remote=True,
            job_type="Part-time",
            experience_level="Student / Fresher",
            experience_years="0–2 yrs",
            qualifications=[
                "Strong portfolio in React, JavaScript, and CSS",
                "Clear written and verbal technical communication skills",
            ],
            required_skills=["React", "JavaScript", "HTML", "CSS", "Git"],
            preferred_skills=["Tailwind CSS", "Node.js", "TypeScript"],
            career_interests=["Frontend Development", "Web Development", "EdTech"],
            description=(
                "Review student frontend capstones, conduct 1:1 debugging sessions, and build "
                "accessible starter templates in React and Tailwind CSS."
            ),
            salary_min=25000,
            salary_max=35000,
            salary_currency="INR",
            salary_period="month",
            application_url=None,
            is_live_verified=False,
            listing_source_type="mock",
            source_label="Sample Catalog (Mock)",
            posted_at=_days_ago_iso(5),
        ),
        JobListing(
            id="j_10",
            title="Java Backend Engineer",
            company=CompanySummary(name="Meesho (Sample)", color="#c026d3", industry="E-commerce", size="2,000+"),
            location="Bengaluru",
            remote=False,
            job_type="Full-time",
            experience_level="Junior (1-3 yrs)",
            experience_years="1–3 yrs",
            qualifications=[
                "B.Tech / B.E. in Computer Science with 1+ years of backend Java/Spring Boot",
                "Experience with high-throughput SQL/NoSQL systems",
            ],
            required_skills=["Java", "Spring Boot", "SQL", "REST APIs", "Microservices"],
            preferred_skills=["Docker", "Kafka", "Redis", "Git"],
            career_interests=["Backend Development", "Java", "System Design"],
            description=(
                "Build resilient order-processing microservices in Java and Spring Boot, "
                "improving database query throughput and API fault tolerance."
            ),
            salary_min=1500000,
            salary_max=2300000,
            salary_currency="INR",
            salary_period="year",
            application_url=None,
            is_live_verified=False,
            listing_source_type="mock",
            source_label="Sample Catalog (Mock)",
            posted_at=_days_ago_iso(4),
        ),
        JobListing(
            id="j_11",
            title="Cloud & DevOps Junior Engineer",
            company=CompanySummary(name="BrowserStack (Sample)", color="#0891b2", industry="Developer tools", size="1,000+"),
            location="Mumbai",
            remote=True,
            job_type="Full-time",
            experience_level="Junior (1-3 yrs)",
            experience_years="1–3 yrs",
            qualifications=[
                "Hands-on experience with Linux administration, containers, and CI/CD pipelines",
                "Familiarity with AWS core compute/networking services",
            ],
            required_skills=["Docker", "Kubernetes", "AWS", "Linux", "CI/CD"],
            preferred_skills=["Terraform", "Python", "Git"],
            career_interests=["Cloud / DevOps", "Backend Development", "Infrastructure"],
            description=(
                "Automate container orchestration pipelines, improve observability dashboards, "
                "and harden deployment reliability across cloud clusters."
            ),
            salary_min=1400000,
            salary_max=2100000,
            salary_currency="INR",
            salary_period="year",
            application_url=None,
            is_live_verified=False,
            listing_source_type="mock",
            source_label="Sample Catalog (Mock)",
            posted_at=_days_ago_iso(7),
        ),
        JobListing(
            id="j_12",
            title="Senior Full-Stack Engineer (React + Node)",
            company=CompanySummary(name="Razorpay (Sample)", color="#2563eb", industry="Fintech", size="3,000+"),
            location="Hyderabad",
            remote=False,
            job_type="Full-time",
            experience_level="Mid-level (3+ yrs)",
            experience_years="3–5 yrs",
            qualifications=[
                "3+ years architecting end-to-end TypeScript, React, and Node.js applications",
                "Proven track record mentoring junior engineers and leading system design",
            ],
            required_skills=["React", "TypeScript", "Node.js", "PostgreSQL", "System Design"],
            preferred_skills=["Docker", "Redis", "GraphQL", "Testing"],
            career_interests=["Full-Stack Development", "Web Development", "System Design"],
            description=(
                "Lead architecture and delivery of merchant analytics dashboards and settlement APIs "
                "with end-to-end observability and strict SLA guarantees."
            ),
            salary_min=2600000,
            salary_max=3800000,
            salary_currency="INR",
            salary_period="year",
            application_url=None,
            is_live_verified=False,
            listing_source_type="mock",
            source_label="Sample Catalog (Mock)",
            posted_at=_days_ago_iso(5),
        ),
        JobListing(
            id="j_13",
            title="Generative AI & RAG Engineer",
            company=CompanySummary(name="Freshworks (Sample)", color="#16a34a", industry="SaaS", size="5,000+"),
            location="Chennai",
            remote=True,
            job_type="Full-time",
            experience_level="Junior (1-3 yrs)",
            experience_years="1–3 yrs",
            qualifications=[
                "Experience building LLM evaluation pipelines, vector search, and Python APIs",
                "Strong understanding of prompt engineering and retrieval grounding",
            ],
            required_skills=["Python", "FastAPI", "PostgreSQL", "RAG", "LLM Evaluation"],
            preferred_skills=["pgvector", "Docker", "PyTorch", "REST APIs"],
            career_interests=["AI/ML", "ML Engineer", "Backend Development"],
            description=(
                "Build production retrieval-augmented generation workflows, optimize embedding recall, "
                "and design automated quality benchmarks for enterprise support copilots."
            ),
            salary_min=None,
            salary_max=None,
            salary_currency="INR",
            salary_period=None,
            application_url=None,
            is_live_verified=False,
            listing_source_type="mock",
            source_label="Sample Catalog (Mock)",
            posted_at=_days_ago_iso(2),
        ),
        JobListing(
            id="j_14",
            title="Cybersecurity Analyst Intern",
            company=CompanySummary(name="PhonePe (Sample)", color="#7c3aed", industry="Fintech", size="5,000+"),
            location="Pune",
            remote=False,
            job_type="Internship",
            experience_level="Student / Fresher",
            experience_years="0–1 yrs",
            qualifications=[
                "Pursuing B.Tech / M.Tech with focus on network or application security",
                "Familiarity with OWASP Top 10 and Linux fundamentals",
            ],
            required_skills=["OWASP", "Linux", "Networking", "Python", "Security Auditing"],
            preferred_skills=["SIEM", "Git", "SQL"],
            career_interests=["Cybersecurity", "Backend Development", "Cloud / DevOps"],
            description=(
                "Assist the AppSec team with vulnerability triage, automated dependency checks, "
                "and security posture reviews for internal web services."
            ),
            salary_min=45000,
            salary_max=60000,
            salary_currency="INR",
            salary_period="month",
            application_url=None,
            is_live_verified=False,
            listing_source_type="mock",
            source_label="Sample Catalog (Mock)",
            posted_at=_days_ago_iso(8),
        ),
    ]


class JobCatalogService:
    """Provides verified live jobs when configured, or clearly labeled mock sample listings otherwise."""

    def __init__(self, settings: Optional[Settings] = None) -> None:
        self.settings = settings or get_settings()

    def has_live_integration(self) -> bool:
        """Return True only when a verified live job table or feed is configured."""
        return False

    def get_data_mode_notice(self) -> str:
        if self.has_live_integration():
            return "Connected to verified live job listings."
        return (
            "Sample / Mock Mode: Live job-board API integration is not configured, so realistic sample "
            "listings are shown for skill matching and practice without fabricated live vacancy links."
        )

    def list_jobs(self) -> list[JobListing]:
        return _build_sample_catalog()

    def get_job(self, job_id: str) -> Optional[JobListing]:
        for job in self.list_jobs():
            if job.id == job_id:
                return job
        return None
