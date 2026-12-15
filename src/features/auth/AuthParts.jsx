import { useState } from 'react';
import { Eye, EyeOff } from 'lucide-react';
import { Button, Divider, Input, useToast } from '@/components/ui';
import { useAuth } from '@/app/providers/AuthProvider';
import { cn } from '@/lib/utils';

function GoogleIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 48 48" aria-hidden="true">
      <path fill="#FFC107" d="M43.6 20.5H42V20H24v8h11.3C33.7 32.7 29.2 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3 0 5.8 1.1 7.9 3l5.7-5.7C34 6.1 29.3 4 24 4 12.9 4 4 12.9 4 24s8.9 20 20 20 20-8.9 20-20c0-1.3-.1-2.4-.4-3.5z" />
      <path fill="#FF3D00" d="m6.3 14.7 6.6 4.8C14.7 15.1 19 12 24 12c3 0 5.8 1.1 7.9 3l5.7-5.7C34 6.1 29.3 4 24 4 16.3 4 9.7 8.3 6.3 14.7z" />
      <path fill="#4CAF50" d="M24 44c5.2 0 9.9-2 13.4-5.2l-6.2-5.2C29.2 35.1 26.7 36 24 36c-5.2 0-9.6-3.3-11.3-8l-6.5 5C9.5 39.6 16.2 44 24 44z" />
      <path fill="#1976D2" d="M43.6 20.5H42V20H24v8h11.3c-.8 2.2-2.2 4.2-4.1 5.6l6.2 5.2C37 39.2 44 34 44 24c0-1.3-.1-2.4-.4-3.5z" />
    </svg>
  );
}

function GithubIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
      <path d="M12 .5C5.7.5.5 5.7.5 12c0 5.1 3.3 9.4 7.9 10.9.6.1.8-.3.8-.6v-2c-3.2.7-3.9-1.5-3.9-1.5-.5-1.3-1.3-1.7-1.3-1.7-1-.7.1-.7.1-.7 1.2.1 1.8 1.2 1.8 1.2 1 1.8 2.7 1.3 3.4 1 .1-.8.4-1.3.7-1.6-2.6-.3-5.3-1.3-5.3-5.7 0-1.3.5-2.3 1.2-3.1-.1-.3-.5-1.5.1-3.1 0 0 1-.3 3.2 1.2a11 11 0 0 1 5.8 0c2.2-1.5 3.2-1.2 3.2-1.2.6 1.6.2 2.8.1 3.1.8.8 1.2 1.9 1.2 3.1 0 4.4-2.7 5.4-5.3 5.7.4.4.8 1.1.8 2.2v3.3c0 .3.2.7.8.6A11.5 11.5 0 0 0 23.5 12C23.5 5.7 18.3.5 12 .5z" />
    </svg>
  );
}

/** OAuth buttons — wired to the auth service (Supabase signInWithOAuth later). */
export function SocialAuth({ onSuccess }) {
  const { signInWithProvider } = useAuth();
  const toast = useToast();
  const [loading, setLoading] = useState(null);

  const go = async (provider) => {
    setLoading(provider);
    try {
      await signInWithProvider(provider);
      toast({ title: `Signed in with ${provider === 'google' ? 'Google' : 'GitHub'}` });
      onSuccess?.();
    } catch (e) {
      toast({ type: 'error', title: 'Sign-in failed', description: e.message });
    } finally {
      setLoading(null);
    }
  };

  return (
    <>
      <div className="grid grid-cols-2 gap-2.5">
        <Button variant="secondary" size="lg" className="text-sm" loading={loading === 'google'} onClick={() => go('google')}>
          {loading !== 'google' && <GoogleIcon />} Google
        </Button>
        <Button variant="secondary" size="lg" className="text-sm" loading={loading === 'github'} onClick={() => go('github')}>
          {loading !== 'github' && <GithubIcon />} GitHub
        </Button>
      </div>
      <Divider label="or continue with email" className="my-6" />
    </>
  );
}

export function PasswordInput({ value, onChange, invalid, id, placeholder = '••••••••', autoComplete = 'current-password' }) {
  const [show, setShow] = useState(false);
  return (
    <Input
      id={id}
      type={show ? 'text' : 'password'}
      value={value}
      onChange={onChange}
      invalid={invalid}
      placeholder={placeholder}
      autoComplete={autoComplete}
      rightSlot={
        <button type="button" onClick={() => setShow((s) => !s)} className="grid h-7 w-7 place-items-center rounded-md text-subtle hover:bg-surface-2 hover:text-fg" aria-label={show ? 'Hide password' : 'Show password'}>
          {show ? <EyeOff size={15} /> : <Eye size={15} />}
        </button>
      }
    />
  );
}

/** Password strength: 0–4 based on length and character variety. */
export function passwordStrength(pw = '') {
  let s = 0;
  if (pw.length >= 8) s++;
  if (/[A-Z]/.test(pw) && /[a-z]/.test(pw)) s++;
  if (/\d/.test(pw)) s++;
  if (/[^A-Za-z0-9]/.test(pw) || pw.length >= 12) s++;
  return s;
}

export function StrengthMeter({ password }) {
  const s = passwordStrength(password);
  const labels = ['Too weak', 'Weak', 'Fair', 'Good', 'Strong'];
  const colors = ['bg-danger', 'bg-danger', 'bg-warning', 'bg-teal', 'bg-success'];
  if (!password) return null;
  return (
    <div className="mt-2">
      <div className="grid grid-cols-4 gap-1">
        {[0, 1, 2, 3].map((i) => (
          <span key={i} className={cn('h-1 rounded-full transition-colors', i < s ? colors[s] : 'bg-surface-3')} />
        ))}
      </div>
      <p className="mt-1.5 text-xs text-subtle">
        Password strength: <span className="font-medium text-fg">{labels[s]}</span>
      </p>
    </div>
  );
}
