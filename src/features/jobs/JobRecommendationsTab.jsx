import { useState } from 'react';
import {
  Briefcase,
  GraduationCap,
  MapPin,
  RefreshCw,
  SlidersHorizontal,
  Sparkles,
} from 'lucide-react';
import {
  AiTag,
  Badge,
  Button,
  Card,
  CardBody,
  CardHeader,
  EmptyState,
  Field,
  Select,
  TagInput,
} from '@/components/ui';
import { JobCard } from './JobCard';
import { scoreTone } from '@/lib/utils';

const SKILL_SUGGESTIONS = ['React', 'JavaScript', 'TypeScript', 'Python', 'SQL', 'Node.js', 'FastAPI', 'Docker', 'AWS', 'Java'];
const LOCATION_SUGGESTIONS = ['Bengaluru', 'Hyderabad', 'Chennai', 'Pune', 'Mumbai', 'Remote'];
const INTEREST_SUGGESTIONS = ['Frontend Development', 'Full-Stack Development', 'Backend Development', 'AI/ML', 'Data Analyst', 'Cloud / DevOps', 'Cybersecurity'];

export function JobRecommendationsTab({
  profile,
  onUpdateProfile,
  recommendations = [],
  loading = false,
  selectedJobId,
  savedMap,
  onSelectJob,
  onToggleSave,
  onRefresh,
}) {
  const [editing, setEditing] = useState(false);

  const eduText =
    profile.education?.length > 0
      ? profile.education
          .map((e) => `${e.degree || ''} ${e.field || ''} ${e.institution ? `(${e.institution})` : ''}`.trim())
          .filter(Boolean)
          .join(' · ')
      : 'Not specified';

  return (
    <div className="space-y-5 animate-fade-up">
      {/* Recommendation Profile Signals Card */}
      <Card>
        <CardHeader
          title="AI Recommendation Profile"
          description="Recommendations adapt to your skills, education, experience, preferred locations, and career interests"
          icon={Sparkles}
          action={
            <div className="flex items-center gap-2">
              <Button
                size="xs"
                variant={editing ? 'soft' : 'secondary'}
                icon={SlidersHorizontal}
                onClick={() => setEditing((v) => !v)}
              >
                {editing ? 'Done editing' : 'Customize preferences'}
              </Button>
              <Button size="xs" variant="ghost" icon={RefreshCw} loading={loading} onClick={onRefresh}>
                Refresh
              </Button>
            </div>
          }
        />
        <CardBody className="space-y-4">
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4 text-xs">
            <div className="rounded-xl border border-line bg-surface-2/40 p-3">
              <div className="flex items-center gap-1.5 text-subtle">
                <Sparkles size={12} className="text-brand" />
                Skills ({profile.skills?.length || 0})
              </div>
              <div className="mt-1.5 flex flex-wrap gap-1">
                {(profile.skills || []).slice(0, 5).map((s) => (
                  <Badge key={s} tone="brand">
                    {s}
                  </Badge>
                ))}
                {(profile.skills || []).length > 5 && (
                  <span className="text-[11px] text-subtle">+{profile.skills.length - 5}</span>
                )}
              </div>
            </div>

            <div className="rounded-xl border border-line bg-surface-2/40 p-3">
              <div className="flex items-center gap-1.5 text-subtle">
                <GraduationCap size={12} className="text-brand" />
                Education &amp; Level
              </div>
              <div className="mt-1 font-medium text-fg">{eduText}</div>
              <div className="mt-0.5 text-[11px] text-muted capitalize">
                Experience tier: {profile.experience_level || 'fresher'}
              </div>
            </div>

            <div className="rounded-xl border border-line bg-surface-2/40 p-3">
              <div className="flex items-center gap-1.5 text-subtle">
                <MapPin size={12} className="text-brand" />
                Preferred Locations
              </div>
              <div className="mt-1.5 flex flex-wrap gap-1">
                {(profile.preferred_locations || []).length ? (
                  profile.preferred_locations.map((loc) => (
                    <Badge key={loc} tone="teal">
                      {loc}
                    </Badge>
                  ))
                ) : (
                  <span className="text-muted">Any / Remote</span>
                )}
              </div>
            </div>

            <div className="rounded-xl border border-line bg-surface-2/40 p-3">
              <div className="flex items-center gap-1.5 text-subtle">
                <Briefcase size={12} className="text-brand" />
                Career Interests
              </div>
              <div className="mt-1.5 flex flex-wrap gap-1">
                {(profile.career_interests || []).length ? (
                  profile.career_interests.map((interest) => (
                    <Badge key={interest} tone="neutral">
                      {interest}
                    </Badge>
                  ))
                ) : (
                  <span className="text-muted">{profile.target_role || 'Open to matching roles'}</span>
                )}
              </div>
            </div>
          </div>

          {editing && (
            <div className="grid gap-4 rounded-xl border border-brand/25 bg-brand-soft/15 p-4 md:grid-cols-2 animate-fade-in">
              <Field label="Your Skills">
                <TagInput
                  value={profile.skills || []}
                  onChange={(skills) => onUpdateProfile({ skills })}
                  suggestions={SKILL_SUGGESTIONS}
                  placeholder="Add a skill..."
                />
              </Field>
              <Field label="Preferred Locations">
                <TagInput
                  value={profile.preferred_locations || []}
                  onChange={(preferred_locations) => onUpdateProfile({ preferred_locations })}
                  suggestions={LOCATION_SUGGESTIONS}
                  placeholder="Add city or Remote..."
                />
              </Field>
              <Field label="Career Interests">
                <TagInput
                  value={profile.career_interests || []}
                  onChange={(career_interests) => onUpdateProfile({ career_interests })}
                  suggestions={INTEREST_SUGGESTIONS}
                  placeholder="Add domain or interest..."
                />
              </Field>
              <Field label="Experience Level">
                <Select
                  value={profile.experience_level || 'fresher'}
                  onChange={(e) => onUpdateProfile({ experience_level: e.target.value })}
                >
                  <option value="student">Student (0 yrs)</option>
                  <option value="fresher">Fresher (0–1 yrs)</option>
                  <option value="junior">Junior (1–3 yrs)</option>
                  <option value="mid-level">Mid-level (3+ yrs)</option>
                </Select>
              </Field>
            </div>
          )}
        </CardBody>
      </Card>

      {/* Recommended Jobs List */}
      {recommendations.length === 0 ? (
        <EmptyState
          icon={Sparkles}
          title="No recommendations available yet"
          description="Add a few skills or career interests above and click Refresh to generate tailored recommendations."
        />
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {recommendations.map((item, idx) => (
            <div key={item.job.id} className="space-y-2">
              <div className="flex items-center justify-between px-1 text-xs">
                <div className="flex items-center gap-2">
                  <AiTag>#{idx + 1} Pick</AiTag>
                  <Badge tone={scoreTone(item.match.recommendation_score)}>
                    {item.match.recommendation_score}/100 Recommendation
                  </Badge>
                </div>
              </div>
              <JobCard
                enriched={item}
                selected={selectedJobId === item.job.id}
                savedRecord={savedMap.get(item.job.id) || null}
                onSelect={onSelectJob}
                onToggleSave={onToggleSave}
              />
              {item.match.recommendation_reasons?.length > 0 && (
                <div className="flex flex-wrap gap-1.5 px-1">
                  {item.match.recommendation_reasons.map((reason, rIdx) => (
                    <span
                      key={rIdx}
                      className="rounded-md border border-line bg-surface-2/60 px-2 py-0.5 text-[11px] text-muted"
                    >
                      {reason}
                    </span>
                  ))}
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
