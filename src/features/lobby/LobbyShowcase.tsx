import { useContext, useEffect, useState } from 'react';
import { Outlet, useLocation } from 'react-router-dom';
import { SegmentedSwitch } from '../../app/components/SegmentedSwitch';
import { usePanelSwitch } from '../../app/components/usePanelSwitch';
import { useMorphEntrance } from '../../app/pages/profile/taskMorph';
import { polishText } from '../../shared/polishText';
import { useSession } from '../auth/session';
import { loadJavaEditorWarm } from '../workspace/javaEditorAhead';
import { whenSettled } from '../workspace/whenIdle';
import { createLobbyModule, loadCreateLobbyPage } from './createLobbyModule';
import { warmLobbies } from './lobbyAhead';
import { lobbyCategories } from './lobbyPaths';
import { PagesAhead } from './PagesAhead';
import { HistoryMove } from '../../app/historyMove';
import { RootMark } from '../../app/RootMark';
import '../../app/pages/showcase.css';
import '../../app/pages/profile/profile.css';
import './lobby-showcase.css';

const categoryPaths = lobbyCategories.map((category) => category.path);

/**
 * The lobby section in the style of the profile (showcase.css): the badge, the page's title and
 * its line, the switch between "Moje lobby", "Utwórz lobby" and "Dołącz kodem", and the page on a
 * white panel. Moving between them the page stays where it was scrolled, also when the page picked
 * is much shorter, and only the panel changes (usePanelSwitch); coming here everything comes in one
 * after another (lobby-showcase.css).
 */
export function LobbyShowcase() {
  const { pathname, state } = useLocation();
  const path = pathname.replace(/\/+$/, '') || '/lobbies';
  const current =
    lobbyCategories.find((category) => category.path === path) ??
    lobbyCategories[0];
  // The browser's back and forward between its pages keep the place as the switch does.
  const byHistory = useContext(HistoryMove);
  const { hero, panel, body } = usePanelSwitch(
    path,
    categoryPaths,
    state?.fromSwitch === true || byHistory,
    true,
  );
  const signedIn = useSession();
  const user = signedIn.status === 'authenticated' ? signedIn.user.id : null;
  // „Utwórz lobby” ready before it is picked: the switch to it is then as in the profile. Got in
  // a free moment after the section's entrance (it would hold the panel's unfolding for a moment),
  // or at once as the pointer or the focus comes onto it. The code editor of its files step is
  // far bigger: that comes in a later free moment, in pieces, so the page can answer in between.
  const [form, setForm] = useState(createLobbyModule !== undefined);
  useEffect(() => {
    let cancel = whenSettled(
      () =>
        void loadCreateLobbyPage().then(
          () => {
            setForm(true);
            cancel = whenSettled(
              () => void loadJavaEditorWarm().catch(() => undefined),
              300,
              3000,
            );
          },
          () => undefined,
        ),
      1200,
      3000,
    );
    return () => cancel();
  }, []);
  // So is the list of „Moje lobby” when the section was opened on another of its pages.
  const onList = path === '/lobbies';
  useEffect(() => {
    if (onList || user === null) return;
    return whenSettled(() => void warmLobbies(user), 600, 2000);
  }, [onList, user]);
  // Back from a lobby: its panel turns into the list's, no entrance of the section's own.
  useMorphEntrance();
  const towardsCreate = (target: EventTarget) => {
    if (!(target instanceof Element)) return;
    if (target.closest('a[href="/lobbies/new"]') !== null)
      void loadCreateLobbyPage();
    else if (
      !onList &&
      user !== null &&
      target.closest('a[href="/lobbies"]') !== null
    )
      void warmLobbies(user);
  };
  return (
    <div className="showcase lobby-showcase">
      <RootMark has="lobby-showcase" />
      <div
        className="lobby-hero"
        onPointerOver={(event) => towardsCreate(event.target)}
        onFocus={(event) => towardsCreate(event.target)}
      >
        <div className="lobby-hero-text" ref={hero}>
          {/*
            Every page's title and line lie in one place, only the open one seen and read: the
            block is as tall as the tallest, so the switch under it stays put.
          */}
          {lobbyCategories.map((category) => {
            const open = category === current;
            const Title = open ? 'h1' : 'p';
            return (
              <div
                key={category.path}
                className="lobby-hero-layer"
                aria-hidden={open ? undefined : true}
                inert={!open}
              >
                <Title
                  id={open ? 'lobby-title' : undefined}
                  className="showcase-title"
                >
                  {category.title}
                </Title>
                <p className="lobby-hero-lead">{polishText(category.lead)}</p>
              </div>
            );
          })}
        </div>
        <SegmentedSwitch
          label="Lobby"
          items={lobbyCategories.map(({ path: to, icon, label }) => ({
            path: to,
            icon,
            label,
          }))}
          pathname={path}
        />
      </div>
      <div
        className="showcase-panel profile-panel lobby-showcase-panel"
        ref={panel}
      >
        <div className="profile-panel-body" ref={body}>
          <Outlet />
        </div>
      </div>
      <PagesAhead path={path} form={form} user={user} />
    </div>
  );
}
