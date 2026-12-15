import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Menu, X } from 'lucide-react';
import { Logo, ThemeToggle } from '@/components/layout';
import { Button } from '@/components/ui';
import { useAuth } from '@/app/providers/AuthProvider';
import { cn } from '@/lib/utils';

export const landingLinks = [
  { href: '#features', label: 'Features' },
  { href: '#how', label: 'How it works' },
  { href: '#stories', label: 'Stories' },
  { href: '#pricing', label: 'Pricing' },
  { href: '#faq', label: 'FAQ' },
];

export function LandingNav() {
  const { user } = useAuth();
  const [scrolled, setScrolled] = useState(false);
  const [open, setOpen] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 8);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  return (
    <header className={cn('fixed inset-x-0 top-0 z-40 transition-all duration-300', scrolled ? 'border-b border-line bg-bg/75 backdrop-blur-xl' : 'border-b border-transparent')}>
      <div className="mx-auto flex h-16 max-w-6xl items-center gap-8 px-5 sm:px-6">
        <Logo />
        <nav className="hidden items-center gap-1 md:flex" aria-label="Landing">
          {landingLinks.map((l) => (
            <a key={l.href} href={l.href} className="rounded-lg px-3 py-2 text-sm text-muted transition-colors hover:text-fg">
              {l.label}
            </a>
          ))}
        </nav>
        <div className="ml-auto flex items-center gap-2">
          <ThemeToggle />
          {user ? (
            <Button to="/dashboard" size="sm">Open dashboard</Button>
          ) : (
            <>
              <Link to="/login" className="hidden rounded-lg px-3 py-2 text-sm font-medium text-muted hover:text-fg sm:block">
                Log in
              </Link>
              <Button to="/signup" size="sm" className="hidden sm:inline-flex">Get started free</Button>
            </>
          )}
          <button onClick={() => setOpen((o) => !o)} className="grid h-9 w-9 place-items-center rounded-lg text-muted hover:bg-surface-2 md:hidden" aria-label="Toggle menu" aria-expanded={open}>
            {open ? <X size={19} /> : <Menu size={19} />}
          </button>
        </div>
      </div>
      {open && (
        <div className="border-t border-line bg-bg px-5 pb-5 pt-2 md:hidden animate-fade-in">
          {landingLinks.map((l) => (
            <a key={l.href} href={l.href} onClick={() => setOpen(false)} className="block rounded-lg px-2 py-2.5 text-[15px] text-fg hover:bg-surface-2">
              {l.label}
            </a>
          ))}
          {!user && (
            <div className="mt-3 grid grid-cols-2 gap-2">
              <Button to="/login" variant="secondary">Log in</Button>
              <Button to="/signup">Get started</Button>
            </div>
          )}
        </div>
      )}
    </header>
  );
}
