import { useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { Mail, UserRound, AlertCircle, Crown } from 'lucide-react';
import { AuthLayout } from '@/features/auth/AuthLayout';
import { SocialAuth, PasswordInput, StrengthMeter } from '@/features/auth/AuthParts';
import { Button, Checkbox, Field, Input, useToast } from '@/components/ui';
import { useAuth } from '@/app/providers/AuthProvider';

export default function SignupPage() {
  const { signUp } = useAuth();
  const navigate = useNavigate();
  const toast = useToast();
  const [params] = useSearchParams();
  const plan = params.get('plan');
  const [form, setForm] = useState({ fullName: '', email: '', password: '', terms: false });
  const [errors, setErrors] = useState({});
  const [formError, setFormError] = useState('');
  const [loading, setLoading] = useState(false);

  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });

  const validate = () => {
    const e = {};
    if (form.fullName.trim().length < 2) e.fullName = 'Enter your full name.';
    if (!/^\S+@\S+\.\S+$/.test(form.email)) e.email = 'Enter a valid email address.';
    if (form.password.length < 8) e.password = 'Use at least 8 characters.';
    if (!form.terms) e.terms = 'Please accept the terms to continue.';
    setErrors(e);
    return !Object.keys(e).length;
  };

  const submit = async (ev) => {
    ev.preventDefault();
    setFormError('');
    if (!validate()) return;
    setLoading(true);
    try {
      await signUp(form);
      toast({ title: 'Account created', description: "Let's set up your career profile." });
      navigate('/onboarding', { replace: true });
    } catch (e) {
      setFormError(e.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthLayout
      title="Create your account"
      subtitle="Free forever. Your first ATS-ready resume is 2 minutes away."
      footer={
        <>
          Already have an account?{' '}
          <Link to="/login" className="font-medium text-brand hover:underline">
            Log in
          </Link>
        </>
      }
    >
      {plan === 'pro' && (
        <div className="mb-5 flex items-center gap-2.5 rounded-xl border border-brand/30 bg-brand-soft px-3.5 py-2.5 text-[13px] text-brand-soft-fg">
          <Crown size={16} /> You're starting a 7-day Pro trial. No card required.
        </div>
      )}
      <SocialAuth onSuccess={() => navigate('/dashboard', { replace: true })} />
      <form onSubmit={submit} className="space-y-4" noValidate>
        {formError && (
          <div className="flex items-start gap-2 rounded-lg border border-danger/30 bg-danger-soft px-3 py-2.5 text-[13px] text-danger">
            <AlertCircle size={15} className="mt-0.5 shrink-0" /> {formError}
          </div>
        )}
        <Field label="Full name" error={errors.fullName}>
          {({ id, invalid }) => <Input id={id} icon={UserRound} autoComplete="name" placeholder="Aarav Sharma" value={form.fullName} invalid={invalid} onChange={set('fullName')} />}
        </Field>
        <Field label="Email" error={errors.email}>
          {({ id, invalid }) => <Input id={id} type="email" icon={Mail} autoComplete="email" placeholder="you@college.edu" value={form.email} invalid={invalid} onChange={set('email')} />}
        </Field>
        <Field label="Password" error={errors.password}>
          {({ id, invalid }) => (
            <>
              <PasswordInput id={id} value={form.password} invalid={invalid} onChange={set('password')} autoComplete="new-password" placeholder="At least 8 characters" />
              <StrengthMeter password={form.password} />
            </>
          )}
        </Field>
        <div>
          <Checkbox
            checked={form.terms}
            onChange={(v) => setForm({ ...form, terms: v })}
            label={<span className="text-[13px] text-muted">I agree to the Terms of Service and Privacy Policy, and consent to AI processing of my career data.</span>}
          />
          {errors.terms && <p className="mt-1.5 text-xs text-danger">{errors.terms}</p>}
        </div>
        <Button type="submit" size="lg" className="w-full" loading={loading}>
          Create account
        </Button>
      </form>
    </AuthLayout>
  );
}
