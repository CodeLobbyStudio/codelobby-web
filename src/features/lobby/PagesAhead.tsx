import { useEffect, useState, type ReactNode } from 'react';
import { whenSettled } from '../workspace/whenIdle';
import { sparing } from '../../app/homeAhead';
import { createLobbyModule } from './createLobbyModule';
import { Drawn } from './DrawnAhead';
import { JoinLobbyPage } from './JoinLobbyPage';
import { knownLobbies } from './lobbyAhead';
import type { LobbySummary } from './lobbyApi';
import { LiveLobby } from './LobbyPage';
import { fetchRoomAhead } from './reviewAhead';

/** What is got ready: another page of the section, or a lobby like one on the list. */
type Next = { name: string; page: ReactNode; first?: () => Promise<unknown> };

/** What is ready already: once for the whole visit. */
const ready = new Set<string>();

/** A lobby looks one way to its host and another to a participant, and waits, runs or is over. */
const kindOf = ({ role, status }: LobbySummary) => `${role} ${status}`;

/** At most so many kinds of a lobby: the ones that stand first on the list. */
const kindsAtMost = 4;

/**
 * From the list first one lobby of each kind on it: a row is what is clicked there most. Fetched as when the
 * pointer rests on its row, it is not marked as opened for anyone. Then the other pages, the light one first.
 */
function nextOf(path: string, user: number | null): Next | undefined {
  if (path === '/lobbies' && !sparing()) {
    const kinds = new Map<string, LobbySummary>();
    for (const row of knownLobbies(user) ?? [])
      if (!kinds.has(kindOf(row))) kinds.set(kindOf(row), row);
    for (const [name, row] of [...kinds].slice(0, kindsAtMost))
      if (!ready.has(name))
        return {
          name,
          page: <LiveLobby id={row.id} />,
          first: () => fetchRoomAhead(row),
        };
  }
  if (path !== '/lobbies/join' && !ready.has('/lobbies/join'))
    return { name: '/lobbies/join', page: <JoinLobbyPage /> };
  const Create = createLobbyModule?.default;
  if (Create && path !== '/lobbies/new' && !ready.has('/lobbies/new'))
    return { name: '/lobbies/new', page: <Create /> };
  return undefined;
}

/**
 * Gets the other pages of the lobby section, and the lobbies its rows open into, ready while the person is still,
 * so the first way to them is as quick as any later one: each is drawn once by React out of sight (an Activity
 * that is hidden runs none of its effects: nothing is asked of the server, kept or focused), laid out once, and
 * taken away. `form`: the code of „Utwórz lobby” is here.
 */
export function PagesAhead({
  path,
  form,
  user,
}: {
  path: string;
  form: boolean;
  user: number | null;
}) {
  const [now, setNow] = useState<Next>();
  /** How many did not come: the next one is taken up all the same. */
  const [missed, setMissed] = useState(0);
  useEffect(() => {
    // Without it (Safari, the tests) there is no telling a free moment.
    if (typeof window.requestIdleCallback !== 'function') return;
    if (now || !nextOf(path, user)) return;
    let left = false;
    const cancel = whenSettled(
      () => {
        const next = nextOf(path, user);
        if (!next) return;
        // What did not come is not tried again: this is only a head start.
        const go = () => {
          if (!left) setNow(next);
        };
        if (!next.first) go();
        else
          next.first().then(go, () => {
            ready.add(next.name);
            if (!left) setMissed((count) => count + 1);
          });
      },
      300,
      3000,
    );
    return () => {
      left = true;
      cancel();
    };
  }, [now, path, form, user, missed]);
  // Picked meanwhile, it is on screen itself.
  if (!now || now.name === path) return null;
  return (
    <Drawn
      key={now.name}
      page={now.page}
      onDone={() => {
        ready.add(now.name);
        setNow(undefined);
      }}
    />
  );
}
