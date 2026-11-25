import { useLayoutEffect, useRef, useState } from 'react';
import { Navigate, NavLink, Outlet, useLocation } from 'react-router-dom';
import { AccountSidebarSlot } from './accountSidebarSlot';
import { useSession } from '../../features/auth/session';
import { isProfileCategory, profilePaths } from '../pages/profile/paths';
import { ProfileIdentity } from '../pages/profile/ProfileParts';
import { ProfileShowcase } from '../pages/profile/ProfileShowcase';
import { TaskWizardShowcase } from '../pages/profile/TaskWizardShowcase';
import { isLobbyCategory } from '../../features/lobby/lobbyPaths';
import { LobbyShowcase } from '../../features/lobby/LobbyShowcase';
import { SessionRecovery } from '../../features/auth/SessionRecovery';
import { SessionPending } from '../../features/auth/SessionPending';
import { Icon } from '../../shared/components/Icon';
import { RootMark } from '../RootMark';

export function RequireSession() {
  const { status } = useSession();
  const { pathname, search } = useLocation();
  if (status === 'anonymous') {
    return (
      <>
        {/* A page change waits for the sign-in screen itself (pageTransition.ts). */}
        <span hidden data-redirecting />
        <Navigate to="/login" replace state={{ returnTo: pathname + search }} />
      </>
    );
  }
  if (status === 'unavailable') return <SessionRecovery />;
  if (status === 'initializing') return <SessionPending layout="account" />;
  return <Outlet />;
}

type SidebarLink = {
  to: string;
  icon: string;
  label: string;
  end?: boolean;
  sectionActive?: boolean;
};

function sidebarSection(pathname: string): {
  title: string;
  links: SidebarLink[];
} {
  if (pathname === '/profile' || pathname.startsWith('/profile/')) {
    return {
      title: 'Profil',
      links: [
        {
          to: profilePaths.personal,
          icon: 'user',
          label: 'Informacje osobiste',
          end: true,
        },
        {
          to: profilePaths.account,
          icon: 'lock',
          label: 'Konto i bezpieczeństwo',
        },
        {
          to: profilePaths.privacy,
          icon: 'shield',
          label: 'Dane i prywatność',
        },
        { to: profilePaths.tasks, icon: 'tasks', label: 'Moje zadania' },
      ],
    };
  }
  if (pathname.startsWith('/dev/')) {
    return {
      title: 'Podglądy lokalne',
      links: [
        { to: '/dev/tasks', icon: 'tasks', label: 'Katalog zadań' },
        { to: '/dev/workspace', icon: 'code', label: 'Edytor Java' },
      ],
    };
  }
  return {
    title: 'Lobby',
    links: [
      {
        to: '/lobbies',
        icon: 'lobby',
        label: 'Moje lobby',
        end: true,
        sectionActive: /^\/lobbies\/\d+$/.test(pathname),
      },
      { to: '/lobbies/new', icon: 'file', label: 'Utwórz lobby' },
      { to: '/lobbies/join', icon: 'arrowRight', label: 'Dołącz kodem' },
    ],
  };
}

const sidebarResize: KeyframeAnimationOptions = {
  duration: 450,
  easing: 'cubic-bezier(0.23, 1, 0.32, 1)',
};

// Keeps the sidebar panel in place between sections and eases its height
// instead of letting it jump when Lobby (3 links) and Profil (2) swap.
function useSidebarResize(title: string) {
  const nav = useRef<HTMLElement>(null);
  const previous = useRef<{ title: string; height: number } | null>(null);
  useLayoutEffect(() => {
    const element = nav.current;
    if (!element) return;
    const height = element.getBoundingClientRect().height;
    const before = previous.current;
    previous.current = { title, height };
    if (
      !before ||
      before.title === title ||
      Math.abs(before.height - height) < 1 ||
      typeof element.animate !== 'function' ||
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
    ) {
      return;
    }
    element.animate(
      [
        { height: `${before.height}px`, overflow: 'hidden' },
        { height: `${height}px`, overflow: 'hidden' },
      ],
      sidebarResize,
    );
  });
  return nav;
}

/**
 * Back on the profile from an operation's screen (a page change that fades, as from "Wylogować
 * się?"): the change already brings the page in, so the panel's own entrance (rising) is skipped,
 * and the side navigation stands where it stood.
 */
function useSettledEntrance(profile: boolean) {
  const layout = useRef<HTMLDivElement>(null);
  const [arrivedInTransition] = useState(
    () =>
      typeof document !== 'undefined' &&
      document.documentElement.classList.contains('page-transition'),
  );
  useLayoutEffect(() => {
    if (!arrivedInTransition || !profile) return;
    layout.current
      ?.querySelectorAll<HTMLElement>('.account-sidebar nav, .account-content')
      .forEach((element) =>
        element.getAnimations?.().forEach((animation) => animation.finish()),
      );
    // Only on the way in.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  return layout;
}

export function AccountLayout() {
  const { pathname } = useLocation();
  const session = useSession();
  const { title, links } = sidebarSection(pathname);
  const nav = useSidebarResize(title);
  const [slot, setSlot] = useState<HTMLElement | null>(null);
  const profile = title === 'Profil';
  const user = session.status === 'authenticated' ? session.user : null;
  const layout = useSettledEntrance(profile);
  // The profile's four categories have a page of their own, in the documents' style (the task
  // editor keeps the side navigation, with the person first in place of the section's title).
  if (isProfileCategory(pathname)) return <ProfileShowcase user={user} />;
  // The same for the lobby section's three pages (a lobby itself keeps the side navigation).
  if (isLobbyCategory(pathname)) return <LobbyShowcase />;
  // A lobby itself: its page draws the lobby section's frame (it needs the lobby for its title).
  // (Any other end of the address too, a full stop copied with a link: the page says it is wrong.)
  if (/^\/lobbies\/[^/]+\/?$/.test(pathname)) return <Outlet />;
  // A task's wizard (a new one, a saved one changed): the lobby's wizard in the profile's frame.
  const taskWizard = /^\/profile\/tasks\/([^/]+)\/?$/.exec(pathname);
  if (taskWizard)
    return <TaskWizardShowcase user={user} editing={taskWizard[1] !== 'new'} />;
  return (
    <div ref={layout} className="account-layout content-width">
      <aside className="account-sidebar">
        <div className="account-sidebar-stack">
          {/*
          Links are keyed by position, so the panel and its rows stay mounted
          between sections; only the keyed labels remount and fade in.
        */}
          <nav ref={nav} aria-label={title}>
            {profile && user ? (
              <div key="identity" className="account-sidebar-label">
                <RootMark has="sidebar-person" />
                <ProfileIdentity user={user} />
              </div>
            ) : (
              <p key="title" className="account-sidebar-title">
                <span key={title} className="account-sidebar-label">
                  {title}
                </span>
              </p>
            )}
            {links.map((link, index) => (
              <NavLink
                key={index}
                to={link.to}
                end={link.end}
                data-section-active={link.sectionActive || undefined}
              >
                <span key={link.label} className="account-sidebar-label">
                  <Icon name={link.icon} /> {link.label}
                </span>
              </NavLink>
            ))}
          </nav>
          <div className="account-sidebar-slot" ref={setSlot} />
        </div>
      </aside>
      <div className="account-content">
        <div className="account-route" key={pathname}>
          <AccountSidebarSlot.Provider value={slot}>
            <Outlet />
          </AccountSidebarSlot.Provider>
        </div>
      </div>
    </div>
  );
}
