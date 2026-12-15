import { useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, Mail, MailCheck } from 'lucide-react';
import { AuthLayout } from '@/features/auth/AuthLayout';
import { Button, Field, Input, useToast } from '@/components/ui';
import { useAuth } from '@/app/providers/AuthProvider';

export default function ForgotPasswordPage() {
  const { resetPassword } = useAuth();
  const toast = useToast();
  const [email, setEmail] = useState('');
  const [error, setError] = useState('');
  const [sent, setSent] = useState(false);
  const [loading, setLoading] = useState(false);

  const submit = async (e) => {
    e?.preventDefault();
    setError('');
    setLoading(true);
    try {
      await resetPassword(email);
      setSent(true);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  if (sent) {
    return (
      <AuthLayout title="Check your inbox" subtitle={`We sent a password reset link to ${email}. It expires in 30 minutes.`}>
        <div className="flex flex-col items-center rounded-2xl border border-line bg-surface p-8 text-center">
          <span className="grid h-14 w-14 place-items-center rounded-2xl bg-success-soft text-success">
            <MailCheck size={26} />
          </span>
          <p className="mt-4 text-sm text-muted">Didn't get it? Check spam, or resend the link.</p>
          <Button
            variant="secondary"
            className="mt-5"
            loading={loading}
            onClick={async () => {
              await submit();
              toast({ title: 'Reset link sent again' });
            }}
          >
            Resend link
          </Button>
        </div>
        <Button to="/login" variant="ghost" icon={ArrowLeft} className="mt-6 w-full">
          Back to log in
        </Button>
      </AuthLayout>
    );
  }

  return (
    <AuthLayout title="Reset your password" subtitle="Enter the email you signed up with and we'll send you a reset link.">
      <form onSubmit={submit} className="space-y-4" noValidate>
        <Field label="Email" error={error}>
          {({ id, invalid }) => <Input id={id} type="email" icon={Mail} placeholder="you@college.edu" value={email} invalid={invalid} onChange={(e) => setEmail(e.target.value)} />}
        </Field>
        <Button type="submit" size="lg" className="w-full" loading={loading}>
          Send reset link
        </Button>
      </form>
      <Link to="/login" className="mt-6 flex items-center justify-center gap-1.5 text-sm font-medium text-muted hover:text-fg">
        <ArrowLeft size={15} /> Back to log in
      </Link>
    </AuthLayout>
  );
}
