import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { Mail, Sparkles, AlertCircle } from 'lucide-react';
import { AuthLayout } from '@/features/auth/AuthLayout';
import { SocialAuth, PasswordInput } from '@/features/auth/AuthParts';
import { Button, Checkbox, Field, Input, useToast } from '@/components/ui';
import { useAuth } from '@/app/providers/AuthProvider';
import { demoUser } from '@/data/mock';

export default function LoginPage() {
  const { signIn } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const toast = useToast();
  const [form, setForm] = useState({ email: '', password: '', remember: true });
  const [errors, setErrors] = useState({});
  const [formError, setFormError] = useState('');
  const [loading, setLoading] = useState(false);

  const redirect = location.state?.from || '/dashboard';

  const validate = () => {
    const e = {};
    if (!/^\S+@\S+\.\S+$/.test(form.email)) e.email = 'Enter a valid email address.';
    if (!form.password) e.password = 'Enter your password.';
    setErrors(e);
    return !Object.keys(e).length;
  };

  const submit = async (ev, creds = form) => {
    ev?.preventDefault();
    setFormError('');
    if (creds === form && !validate()) return;
    setLoading(true);
    try {
      await signIn(creds);
      toast({ title: 'Welcome back!', description: 'Picking up where you left off.' });
      navigate(redirect, { replace: true });
    } catch (e) {
      setFormError(e.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthLayout
      title="Welcome back"
      subtitle="Log in to continue your journey to the shortlist."
      footer={
        <>
          New to CareerPilot?{' '}
          <Link to="/signup" className="font-medium text-brand hover:underline">
            Create an account
          </Link>
        </>
      }
    >
      <SocialAuth onSuccess={() => navigate(redirect, { replace: true })} />
      <form onSubmit={submit} className="space-y-4" noValidate>
        {formError && (
          <div className="flex items-start gap-2 rounded-lg border border-danger/30 bg-danger-soft px-3 py-2.5 text-[13px] text-danger animate-fade-in">
            <AlertCircle size={15} className="mt-0.5 shrink-0" /> {formError}
          </div>
        )}
        <Field label="Email" error={errors.email}>
          {({ id, invalid }) => (
            <Input id={id} type="email" icon={Mail} autoComplete="email" placeholder="you@college.edu" value={form.email} invalid={invalid} onChange={(e) => setForm({ ...form, email: e.target.value })} />
          )}
        </Field>
        <Field
          label={
            <span className="flex w-full items-center justify-between">
              Password
              <Link to="/forgot-password" className="text-xs font-medium text-brand hover:underline">
                Forgot password?
              </Link>
            </span>
          }
          error={errors.password}
        >
          {({ id, invalid }) => <PasswordInput id={id} value={form.password} invalid={invalid} onChange={(e) => setForm({ ...form, password: e.target.value })} />}
        </Field>
        <Checkbox checked={form.remember} onChange={(v) => setForm({ ...form, remember: v })} label="Keep me signed in" />
        <Button type="submit" size="lg" className="w-full" loading={loading}>
          Log in
        </Button>
        <Button variant="soft" size="lg" className="w-full" icon={Sparkles} disabled={loading} onClick={() => submit(null, { email: demoUser.email, password: 'demo-password' })}>
          Explore with demo account
        </Button>
      </form>
    </AuthLayout>
  );
}
