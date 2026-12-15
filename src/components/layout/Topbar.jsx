import { useNavigate } from 'react-router-dom';
import { Bell, LogOut, Menu, Moon, Search, Settings, Sun, UserRound, Monitor, CheckCheck, LifeBuoy } from 'lucide-react';
import { useState } from 'react';
import { useAuth } from '@/app/providers/AuthProvider';
import { useTheme } from '@/app/providers/ThemeProvider';
import { notifications as initialNotifications } from '@/data/mock';
import { Avatar, Dropdown, Kbd, Tooltip, useToast } from '@/components/ui';
import { cn, timeAgo } from '@/lib/utils';

export function ThemeToggle({ className }) {
  const { resolved, toggle } = useTheme();
  return (
    <Tooltip content={resolved === 'dark' ? 'Light mode' : 'Dark mode'} side="bottom">
      <button
        onClick={toggle}
        className={cn('grid h-9 w-9 place-items-center rounded-lg text-muted transition-colors hover:bg-surface-2 hover:text-fg', className)}
        aria-label="Toggle theme"
      >
        {resolved === 'dark' ? <Sun size={17} /> : <Moon size={17} />}
      </button>
    </Tooltip>
  );
}

function NotificationsMenu() {
  const navigate = useNavigate();
  const [items, setItems] = useState(initialNotifications);
  const unread = items.filter((n) => n.unread).length;

  return (
    <Dropdown
      width="w-[340px]"
      trigger={({ toggle }) => (
        <button onClick={toggle} className="relative grid h-9 w-9 place-items-center rounded-lg text-muted hover:bg-surface-2 hover:text-fg" aria-label={`Notifications, ${unread} unread`}>
          <Bell size={17} />
          {unread > 0 && <span className="absolute right-2 top-2 h-2 w-2 rounded-full bg-danger ring-2 ring-bg" />}
        </button>
      )}
    >
      {({ close }) => (
        <div>
          <div className="flex items-center justify-between px-3 py-2">
            <span className="text-sm font-semibold">Notifications</span>
            <button
              onClick={() => setItems((l) => l.map((n) => ({ ...n, unread: false })))}
              disabled={!unread}
              className="inline-flex items-center gap-1 text-xs font-medium text-brand disabled:text-subtle"
            >
              <CheckCheck size={13} /> Mark all read
            </button>
          </div>
          <div className="max-h-80 overflow-y-auto scrollbar-thin">
            {items.map((n) => (
              <button
                key={n.id}
                onClick={() => {
                  setItems((l) => l.map((x) => (x.id === n.id ? { ...x, unread: false } : x)));
                  close();
                  navigate(n.to);
                }}
                className="flex w-full gap-3 rounded-lg px-3 py-2.5 text-left hover:bg-surface-2"
              >
                <span className={cn('mt-1.5 h-2 w-2 shrink-0 rounded-full', n.unread ? 'bg-brand' : 'bg-transparent')} />
                <span className="min-w-0">
                  <span className="block text-[13px] font-medium text-fg">{n.title}</span>
                  <span className="block text-xs text-muted">{n.body}</span>
                  <span className="mt-0.5 block text-[11px] text-subtle">{timeAgo(n.time)}</span>
                </span>
              </button>
            ))}
          </div>
        </div>
      )}
    </Dropdown>
  );
}

function UserMenu() {
  const { user, signOut } = useAuth();
  const { preference, setPreference } = useTheme();
  const navigate = useNavigate();
  const toast = useToast();

  return (
    <Dropdown
      width="w-64"
      trigger={({ toggle }) => (
        <button onClick={toggle} className="flex items-center gap-2 rounded-full p-0.5 hover:ring-4 hover:ring-surface-2" aria-label="Account menu">
          <Avatar name={user?.fullName} size="sm" />
        </button>
      )}
    >
      {({ close }) => (
        <div>
          <div className="flex items-center gap-3 px-2.5 py-2.5">
            <Avatar name={user?.fullName} size="md" />
            <div className="min-w-0">
              <div className="truncate text-sm font-semibold">{user?.fullName}</div>
              <div className="truncate text-xs text-muted">{user?.email}</div>
            </div>
          </div>
          <div className="my-1 h-px bg-line" />
          {[
            { label: 'Profile', icon: UserRound, to: '/profile' },
            { label: 'Settings', icon: Settings, to: '/settings' },
          ].map((it) => (
            <button
              key={it.to}
              onClick={() => {
                close();
                navigate(it.to);
              }}
              className="flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-[13px] hover:bg-surface-2"
            >
              <it.icon size={15} className="text-muted" /> {it.label}
            </button>
          ))}
          <button
            onClick={() => {
              close();
              toast({ type: 'info', title: 'Help center', description: 'Docs and support will open here once launched. Email support@careerpilot.ai meanwhile.' });
            }}
            className="flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-[13px] hover:bg-surface-2"
          >
            <LifeBuoy size={15} className="text-muted" /> Help & support
          </button>
          <div className="my-1 h-px bg-line" />
          <div className="px-2.5 py-1.5">
            <div className="mb-1.5 text-[11px] font-semibold uppercase tracking-wider text-subtle">Theme</div>
            <div className="grid grid-cols-3 gap-1 rounded-lg bg-surface-2 p-0.5">
              {[
                { v: 'light', icon: Sun },
                { v: 'dark', icon: Moon },
                { v: 'system', icon: Monitor },
              ].map(({ v, icon: Icon }) => (
                <button
                  key={v}
                  onClick={() => setPreference(v)}
                  className={cn('flex h-7 items-center justify-center gap-1 rounded-md text-xs capitalize', preference === v ? 'bg-surface text-fg shadow-sm' : 'text-muted hover:text-fg')}
                >
                  <Icon size={13} /> {v}
                </button>
              ))}
            </div>
          </div>
          <div className="my-1 h-px bg-line" />
          <button
            onClick={async () => {
              close();
              await signOut();
              navigate('/');
            }}
            className="flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-[13px] text-danger hover:bg-danger-soft"
          >
            <LogOut size={15} /> Sign out
          </button>
        </div>
      )}
    </Dropdown>
  );
}

export function Topbar({ onOpenMobile, onOpenSearch }) {
  return (
    <header className="sticky top-0 z-20 flex h-14 items-center gap-2 border-b border-line bg-bg/80 px-4 backdrop-blur-xl sm:px-6">
      <button onClick={onOpenMobile} className="-ml-1.5 grid h-9 w-9 place-items-center rounded-lg text-muted hover:bg-surface-2 hover:text-fg lg:hidden" aria-label="Open menu">
        <Menu size={19} />
      </button>

      <button
        onClick={onOpenSearch}
        className="flex h-9 w-full max-w-md items-center gap-2.5 rounded-lg border border-line bg-surface px-3 text-[13px] text-subtle shadow-[var(--shadow-xs)] transition-colors hover:border-line-strong"
      >
        <Search size={15} />
        <span className="flex-1 truncate text-left">Search pages, jobs, actions…</span>
        <span className="hidden items-center gap-0.5 sm:flex">
          <Kbd>Ctrl</Kbd>
          <Kbd>K</Kbd>
        </span>
      </button>

      <div className="ml-auto flex items-center gap-1">
        <ThemeToggle />
        <NotificationsMenu />
        <div className="mx-1.5 h-5 w-px bg-line" />
        <UserMenu />
      </div>
    </header>
  );
}
