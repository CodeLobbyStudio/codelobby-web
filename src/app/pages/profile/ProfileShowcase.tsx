import { useEffect, type ReactNode } from 'react';
import { Link, Outlet, useLocation } from 'react-router-dom';
import type { UserProfile } from '../../../features/auth/api/profileApi';
import { warmDevices } from '../../../features/auth/devicesAhead';
import { whenSettled } from '../../../features/workspace/whenIdle';
import { fetchTaskListAhead } from '../../../features/lobby/taskListAhead';
import { BoundWords } from '../../../shared/components/BoundWords';
import { polishText } from '../../../shared/polishText';
import { SegmentedSwitch } from '../../components/SegmentedSwitch';
import { usePanelSwitch } from '../../components/usePanelSwitch';
import { profilePaths } from './paths';
import { ProfileIdentity } from './ProfileParts';
import { useMorphEntrance } from './taskMorph';
import { RootMark } from '../../RootMark';
import '../showcase.css';
import './profile.css';

/** The profile's categories, side by side in the switch. */
const categories = [
  {
    path: profilePaths.personal,
    icon: 'user',
    label: 'Informacje osobiste',
    short: 'Osobiste',
  },
  {
    path: profilePaths.account,
    icon: 'lock',
    label: 'Konto i bezpieczeństwo',
    short: 'Konto',
  },
  {
    path: profilePaths.privacy,
    icon: 'shield',
    label: 'Dane i prywatność',
    short: 'Prywatność',
  },
  {
    path: profilePaths.tasks,
    icon: 'tasks',
    label: 'Moje zadania',
    short: 'Zadania',
  },
] as const;

const categoryPaths = categories.map((category) => category.path);

/** One line under each category's title, on what it holds. */
const leads: Record<string, ReactNode> = {
  [profilePaths.personal]: 'Zarządzaj danymi widocznymi w lobby.',
  [profilePaths.account]: 'Adres e-mail, hasło i zalogowane urządzenia.',
  [profilePaths.privacy]: (
    <>
      Twoje dane w CodeLobby. Szczegóły opisuje{' '}
      <Link className="profile-text-link" to="/polityka-prywatnosci">
        Polityka prywatności
      </Link>
      .
    </>
  ),
  [profilePaths.tasks]:
    'Zadania w Javie, które wykorzystasz w kolejnych lobby.',
};

/** On the way to „Moje zadania” in the switch: its list is asked for before the click. */
function towardsTasks(target: EventTarget) {
  if (
    target instanceof Element &&
    target.closest(`a[href="${profilePaths.tasks}"]:not([aria-current])`)
  )
    void fetchTaskListAhead().catch(() => undefined);
}

/**
 * The profile's categories, in the style of the documents (showcase.css), in one column on one
 * axis: the person (in the badge's place), the category's title and its line, the switch between
 * the four, and the category itself on a white panel as wide as its content. Coming to the profile
 * these come in one after another, rising a little (profile.css); moving between categories only
 * the switch's thumb, the panel's height and the new words move (usePanelSwitch), with plain
 * links: the address, the title and the content change at once.
 */
export function ProfileShowcase({ user }: { user: UserProfile | null }) {
  const { pathname, state } = useLocation();
  const path = pathname.replace(/\/+$/, '') || profilePaths.personal;
  const current =
    categories.find((category) => category.path === path) ?? categories[0];
  const { hero, panel, body } = usePanelSwitch(
    path,
    categoryPaths,
    state?.fromSwitch === true,
    true,
  );
  useMorphEntrance();
  // The list of „Zalogowane urządzenia” ready before its page is picked in the switch.
  const id = user?.id;
  const onAccount = path === profilePaths.account;
  useEffect(() => {
    if (id === undefined || onAccount) return;
    return whenSettled(() => void warmDevices(id), 500, 1500);
  }, [id, onAccount]);
  return (
    <div className="showcase profile-showcase">
      <RootMark has="profile-showcase" />
      <div
        className="profile-hero"
        onPointerOver={(event) => towardsTasks(event.target)}
        onFocus={(event) => towardsTasks(event.target)}
      >
        {user && <ProfileIdentity user={user} />}
        <div className="profile-hero-text" ref={hero}>
          {/*
            Every category's title and line lie in one place, only the open one seen and read:
            the block is as tall as the tallest, so the switch under it stays put when they wrap
            differently (a narrow phone).
          */}
          {categories.map((category) => {
            const open = category === current;
            const lead = leads[category.path];
            const Title = open ? 'h1' : 'p';
            return (
              <div
                key={category.path}
                className="profile-hero-layer"
                aria-hidden={open ? undefined : true}
                inert={!open}
              >
                <Title className="showcase-title">
                  <BoundWords text={category.label} />
                </Title>
                <p className="profile-hero-lead">
                  {typeof lead === 'string' ? polishText(lead) : lead}
                </p>
              </div>
            );
          })}
        </div>
        <SegmentedSwitch label="Profil" items={categories} pathname={path} />
      </div>
      <div className="showcase-panel profile-panel" ref={panel}>
        <div className="profile-panel-body" ref={body}>
          <Outlet />
        </div>
      </div>
    </div>
  );
}
