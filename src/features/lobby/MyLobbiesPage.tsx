import { useContext, useEffect, useMemo, useRef, useState } from 'react';
import { flushSync } from 'react-dom';
import { Link, useLocation } from 'react-router-dom';
import { HistoryMove } from '../../app/historyMove';
import { roomMorph } from '../../app/pages/profile/taskMorph';
import { LoadFailed } from '../../shared/components/LoadFailed';
import { TransitionLink } from '../../shared/components/TransitionLink';
import { useSession } from '../auth/session';
import { Icon } from '../../shared/components/Icon';
import { LoadingIndicator } from '../../shared/components/LoadingIndicator';
import {
  canAnimate,
  enterTiming,
  measureFlow,
  measureFrames,
  playFlow,
  unfoldKeyframes,
} from './flowMotion';
import { polish } from '../workspace/runTypes';
import { loadCreateLobbyPage } from './createLobbyModule';
import { GroupsMotion } from './GroupsMotion';
import { lobbyApi, type LobbyStatus, type LobbySummary } from './lobbyApi';
import {
  askedAnew,
  firstRows,
  isLive,
  knownLobbies,
  listPlace,
  rememberListPlace,
  overShown,
  rememberLobbies,
  takeLobbiesEarly,
} from './lobbyAhead';
import { factsInTime, useLobbyFacts, type LobbyFacts } from './lobbyFacts';
import { tonesOf, type SubjectTone } from './lobbySubjects';
import { peopleCount } from './resultsModel';
import { fetchRoomAhead } from './reviewAhead';
import { RowCode } from './RowCode';
import { SessionRing } from './SessionRing';
import { clockTime, useSessionTime } from './sessionTime';
import { focusOnRow } from './pageTurn';
import { lobbyPollMs, useLobbyEvents } from './useLobbyEvents';
import { unchangedAsBefore, useLobbyResource } from './useLobbyRequest';
import './lobby.css';

/**
 * The sessions by where they stand, the ones to go back to first: on now, then waiting for
 * their start, then over. Groups with headings instead of filters: everything stays in sight,
 * and what belongs together is found faster (categories over one long list).
 */
const groups: readonly {
  id: string;
  title: string;
  tone: 'active' | 'waiting' | 'over';
  statuses: readonly LobbyStatus[];
}[] = [
  { id: 'active', title: 'Trwają teraz', tone: 'active', statuses: ['ACTIVE'] },
  {
    id: 'waiting',
    title: 'Czekają na start',
    tone: 'waiting',
    statuses: ['WAITING'],
  },
  {
    id: 'over',
    title: 'Zakończone',
    tone: 'over',
    statuses: ['FINISHED', 'CLOSED'],
  },
];

/**
 * Reads the list with what its rows say of each session, so it comes up whole. Read again, it asks
 * anew of those that can still change: who came, who handed in, whether the tests were run.
 */
function listReader() {
  let first = true;
  let reading = 0;
  return async (signal: AbortSignal) => {
    // Asked for as the site opened: not asked for again.
    const ready = first ? takeLobbiesEarly() : undefined;
    const list = await (ready ?? lobbyApi.list(signal));
    await factsInTime(
      first ? firstRows(list) : askedAnew(list, reading++),
      !first,
    );
    if (!signal.aborted) first = false;
    return list;
  };
}

/** How often the list is read again: while a session waits or goes on, and otherwise. */
const livePollMs = 10_000;
const idlePollMs = 60_000;

/**
 * The session followed live (the list keeps one stream open at most): first the one whose start is
 * waited for, as it is the host who begins it.
 */
function followed(list: LobbySummary[] | undefined) {
  const live = list?.filter(isLive) ?? [];
  return (
    live.find(
      ({ status, role }) => status === 'WAITING' && role === 'PARTICIPANT',
    ) ??
    live.find(({ status }) => status === 'ACTIVE') ??
    live[0]
  )?.id;
}

/** What has just changed while one was looking: said aloud, and its row lights up. */
type News = Pick<LobbySummary, 'id' | 'status'> & { text: string };

function newsIn(before: LobbySummary[], now: LobbySummary[]): News | undefined {
  for (const { id, name, status, role, resultsPublished } of now) {
    const was = before.find((item) => item.id === id);
    if (was?.status === 'WAITING' && status === 'ACTIVE')
      return { id, status, text: `Sesja „${name}” właśnie się zaczęła.` };
    if (
      was &&
      role === 'PARTICIPANT' &&
      resultsPublished &&
      !was.resultsPublished
    )
      return { id, status, text: `Są już wyniki sesji „${name}”.` };
  }
  return undefined;
}

export function MyLobbiesPage() {
  const signedIn = useSession();
  const user = signedIn.status === 'authenticated' ? signedIn.user.id : null;
  // By itself the list says what has changed: a session has begun, someone came, results are out.
  const [read] = useState(() => unchangedAsBefore(listReader()));
  const [known, setKnown] = useState<LobbySummary[]>();
  // The list remembered from before is followed too: its first reading may fail.
  const followable = known ?? knownLobbies(user);
  const live = useLobbyEvents(followed(followable));
  const going = followable?.filter(isLive).length ?? 0;
  const {
    data: fresh,
    error,
    refresh,
  } = useLobbyResource(
    read,
    going
      ? lobbyPollMs(livePollMs, going === 1 ? live : undefined)
      : idlePollMs,
    undefined,
    undefined,
    live.version,
  );
  const [news, setNews] = useState<News>();
  if (fresh && fresh !== known) {
    setKnown(fresh);
    const found = known && newsIn(known, fresh);
    if (found) setNews(found);
  }
  useEffect(() => {
    if (fresh && user !== null) rememberLobbies(user, fresh);
  }, [fresh, user]);
  const data = fresh ?? knownLobbies(user);
  const tones = useMemo(() => tonesOf(data ?? []), [data]);

  // Back from a lobby: the row it closes into (roomMorph), in view before the page is pictured.
  // (RouteEffects has put the new page at its top by then.)
  const { state } = useLocation();
  const opened =
    typeof state?.openedLobby === 'number'
      ? (state.openedLobby as number)
      : undefined;
  const page = useRef<HTMLElement>(null);
  // Not when this page is only gone back to in the browser's history: the lobby may have been open
  // long ago, and the page stays (or opens) where it does.
  const byHistory = useContext(HistoryMove);
  // As it was when this page came: „Wylogować się?” over it is a move of its own.
  const [revisited] = useState(byHistory);
  const listed = data !== undefined;
  useEffect(() => {
    if (!listed || opened === undefined || revisited) return;
    // Where it was left, so the lobby closes into its row where that row was opened. Only when the
    // lobby does close into it, or nothing moves at all (less motion): any other way here plays
    // the section's entrance, which uncovers the panel from its top.
    const place = listPlace(opened, true);
    const closing =
      document.documentElement.classList.contains(roomMorph) ||
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    const row = page.current?.querySelector<HTMLElement>(
      '.lobby-row[data-recent]',
    );
    focusOnRow(row);
    if (place && closing) {
      window.scrollTo({ top: place.top, behavior: 'instant' });
      // The row was in sight there: nothing more to bring into view (its scroll margin would
      // move the page once more). Unless it stands in another group now.
      const { top, bottom } = row?.getBoundingClientRect() ?? {
        top: 0,
        bottom: 0,
      };
      if (
        Math.abs(window.scrollY - place.top) < 2 &&
        bottom > 0 &&
        top < window.innerHeight
      )
        return;
    }
    row?.scrollIntoView({ block: 'nearest', behavior: 'instant' });
  }, [listed, opened, revisited]);

  return (
    <section
      ref={page}
      className="lobby-page lobby-index"
      aria-labelledby="lobby-title"
    >
      {error && !data && <LoadFailed message={error} onRetry={refresh} />}
      {!data && !error && <LobbiesPending />}
      {data &&
        (data.length === 0 ? (
          // As "Moje zadania" with none yet: what is missing, what to do, the two ways.
          <div className="profile-empty lobby-index-empty">
            <Icon name="lobby" className="profile-empty-icon" />
            <h2>Nie masz jeszcze żadnego lobby</h2>
            <p>
              Utwórz lobby dla swoich uczestników albo dołącz do istniejącego
              kodem zaproszenia.
            </p>
            <div className="lobby-index-empty-actions">
              <TransitionLink
                className="codelobby-button button--primary profile-button profile-primary"
                to="/lobbies/new"
                plain
                ahead={loadCreateLobbyPage}
              >
                <Icon name="plus" /> Utwórz pierwsze lobby
              </TransitionLink>
              <Link
                className="codelobby-button button--secondary profile-button"
                to="/lobbies/join"
              >
                Dołącz do lobby
              </Link>
            </div>
          </div>
        ) : (
          <GroupsMotion
            order={groups
              .map(({ statuses }) =>
                data
                  .filter(({ status }) => statuses.includes(status))
                  .map(({ id }) => id)
                  .join(),
              )
              .join('|')}
            roles={
              new Set(data.map(({ role }) => role)).size > 1 ? 'both' : 'one'
            }
          >
            {groups.map((group) => {
              const items = data.filter((item) =>
                group.statuses.includes(item.status),
              );
              return items.length ? (
                <LobbyGroup
                  key={group.id}
                  group={group}
                  items={items}
                  tones={tones}
                  opened={opened}
                  news={news}
                  onOver={refresh}
                />
              ) : null;
            })}
          </GroupsMotion>
        ))}
      <p className="sr-only" role="status">
        {news?.text}
      </p>
    </section>
  );
}

/**
 * While the list is on its way: an empty place marked busy (the panel keeps its height when
 * switching to it, usePanelSwitch) and the spinner only when the wait gets long, so a quick
 * answer shows no flash of it.
 */
function LobbiesPending() {
  const [late, setLate] = useState(false);
  useEffect(() => {
    const timer = window.setTimeout(() => setLate(true), 400);
    return () => window.clearTimeout(timer);
  }, []);
  return (
    <div className="lobby-index-pending" aria-busy="true">
      {late && <LoadingIndicator label="Ładowanie lobby…" />}
    </div>
  );
}

function LobbyGroup({
  group,
  items,
  tones,
  opened,
  news,
  onOver,
}: {
  group: (typeof groups)[number];
  items: LobbySummary[];
  tones: Map<number, SubjectTone>;
  /** The lobby something has just happened in. */
  news?: News;
  /** The lobby just come back from. */
  opened?: number;
  /** A running session's time has passed. */
  onOver: () => void;
}) {
  const list = useRef<HTMLUListElement>(null);
  // Back from one of the rest: the rest is shown, as it was when that one was opened.
  const [all, setAll] = useState(
    () =>
      items.findIndex(({ id }) => id === opened) >= overShown ||
      (group.tone === 'over' && listPlace(opened)?.all === true),
  );
  const limited = group.tone === 'over' && !all && items.length > overShown + 1;
  const shown = limited ? items.slice(0, overShown) : items;
  const titleId = `lobby-group-${group.id}`;

  /** The rest unfolds in place, the panel's edge and the page below going down with it. */
  function showAll() {
    const box = list.current;
    if (!box || !canAnimate(box)) {
      setAll(true);
      return;
    }
    const tops = measureFlow(box);
    const frames = measureFrames(box);
    flushSync(() => setAll(true));
    if (tops) playFlow(box, tops, undefined, frames);
    for (const row of Array.from(box.children).slice(overShown))
      row.animate(unfoldKeyframes, enterTiming);
    box
      .querySelector<HTMLElement>(`:scope > li:nth-child(${overShown + 1}) a`)
      ?.focus({ preventScroll: true });
  }

  return (
    <section
      className="lobby-group"
      data-tone={group.tone}
      aria-labelledby={titleId}
    >
      <h2
        className="lobby-group-title"
        id={titleId}
        data-flow={`title-${group.id}`}
      >
        {group.title}
        <span className="lobby-group-count">{items.length}</span>
      </h2>
      <ul
        className="lobby-rows"
        ref={list}
        data-all={(group.tone === 'over' && all) || undefined}
      >
        {shown.map((item) => (
          <LobbyRow
            key={item.id}
            item={item}
            tone={tones.get(item.id)!}
            recent={item.id === opened}
            // Until the lobby goes on to what comes after it.
            news={item.id === news?.id && item.status === news.status}
            onOver={onOver}
          />
        ))}
      </ul>
      {limited && (
        <button
          type="button"
          className="lobby-more"
          data-flow="more"
          onClick={showAll}
        >
          Pokaż wszystkie zakończone ({items.length})
          <Icon name="chevron" />
        </button>
      )}
    </section>
  );
}

/**
 * One session, as a card of its own: first when it is (RowMark) in the color of its subject, then its
 * name with who you are in it, and at the end how it stands, in a word (RowState). A running one is
 * larger, with the only filled button of the page. The whole row is the link; only the code of one
 * waiting for its start lies over it, to be copied. The lobby is fetched as the pointer comes onto
 * its row, and the row opens into it (roomMorph); on the way back it closes into the row, lit for a
 * moment (`recent`).
 */
function LobbyRow({
  item,
  tone,
  recent,
  news,
  onOver,
}: {
  item: LobbySummary;
  tone: SubjectTone;
  recent: boolean;
  news: boolean;
  onOver: () => void;
}) {
  const { id, name, status, role } = item;
  const facts = useLobbyFacts(item);
  const [late] = useState(!facts);
  const words = facts ? factWords(item, facts) : [];
  if (status === 'CLOSED') words.push('lobby zamknięte');
  const held = facts && isOver(status) ? heldOn(facts) : undefined;
  const state = rowState(item, facts);
  const code = status === 'WAITING' && role === 'HOST' ? facts?.joinCode : '';
  return (
    <li data-flow={id}>
      <TransitionLink
        className="lobby-row"
        to={`/lobbies/${id}`}
        transition={roomMorph}
        ahead={() => fetchRoomAhead(item)}
        onClick={() =>
          rememberListPlace(
            id,
            document.querySelector('.lobby-rows[data-all]') !== null,
          )
        }
        data-status={status}
        data-recent={recent || undefined}
        data-news={news || undefined}
      >
        <span
          className="lobby-row-mark"
          data-tone={tone}
          data-late={late || undefined}
          aria-hidden="true"
        >
          {status === 'ACTIVE' ? (
            facts && <RunningMark facts={facts} onOver={onOver} />
          ) : (
            <DayMark status={status} facts={facts} />
          )}
        </span>
        <span className="lobby-row-main">
          <strong>{name}</strong>
          <small>
            <span className="lobby-row-facts">
              <span className="lobby-row-role">
                {role === 'HOST' ? 'Prowadzisz' : 'Uczestniczysz'}
              </span>
              {words.map((word, index) => (
                <span key={index} data-late={late || undefined}>
                  <span className="sr-only">, </span>
                  {word}
                </span>
              ))}
            </span>
            {held && (
              <span className="sr-only">
                {', '}
                {held.toLocaleDateString('pl-PL', {
                  day: 'numeric',
                  month: 'long',
                  year: 'numeric',
                })}
              </span>
            )}
          </small>
        </span>
        <span
          key={state.text}
          className="lobby-row-state"
          data-kind={code ? 'code' : state.kind}
        >
          {state.kind === 'done' && <Icon name="check" />}
          <span className={code ? 'sr-only' : undefined}>
            {state.text}
            {state.more && <small> {state.more}</small>}
          </span>
          {state.kind === 'enter' && <Icon name="arrowRight" />}
        </span>
        {state.kind !== 'enter' && (
          <Icon name="arrowRight" className="lobby-row-arrow" />
        )}
      </TransitionLink>
      {code && <RowCode code={code} />}
    </li>
  );
}

type RowState = {
  /** The way in (enter), something for the host to do, all done, one's own result, a plain word. */
  kind: 'enter' | 'todo' | 'done' | 'own' | 'open' | 'quiet';
  text: string;
  more?: string;
};

/** How a session stands, as what matters to the one who looks: what to do, or how it went. */
function rowState(
  { status, role, resultsPublished }: LobbySummary,
  facts?: LobbyFacts,
): RowState {
  if (status === 'ACTIVE') return { kind: 'enter', text: 'Przejdź do sesji' };
  if (status === 'WAITING') return { kind: 'open', text: 'Otwórz lobby' };
  if (role === 'HOST') {
    if (resultsPublished) return { kind: 'done', text: 'Wyniki udostępnione' };
    if (status === 'CLOSED' || !facts)
      return { kind: 'open', text: 'Podsumowanie' };
    if (!facts.handedIn) return { kind: 'quiet', text: 'Nikt nic nie oddał' };
    if (facts.testing) return { kind: 'quiet', text: 'Testy trwają' };
    return {
      kind: 'todo',
      text: facts.evaluationRequested ? 'Udostępnij wyniki' : 'Uruchom testy',
    };
  }
  if (!resultsPublished)
    return status === 'CLOSED'
      ? { kind: 'open', text: 'Podsumowanie' }
      : { kind: 'quiet', text: 'Czeka na wyniki' };
  const result = facts?.result;
  if (!result) return { kind: 'open', text: 'Zobacz wyniki' };
  const tests = `${result.passed} z ${result.total} ${result.total === 1 ? 'testu' : 'testów'}`;
  return result.place === undefined
    ? { kind: 'own', text: tests }
    : { kind: 'own', text: `${result.place}. miejsce`, more: tests };
}

function isOver(status: LobbyStatus) {
  return status === 'FINISHED' || status === 'CLOSED';
}

/** When a session that is over was held (or ended, if its start is not known). */
function heldOn({ startedAt, endsAt }: LobbyFacts) {
  const moment = startedAt ?? endsAt;
  return moment ? new Date(moment) : undefined;
}

/** „dziś”, „wczoraj” or the day of the week: classes are remembered by it, the date is on the mark. */
function dayWord(moment: Date) {
  const day = (time: Date) =>
    new Date(time.getFullYear(), time.getMonth(), time.getDate()).getTime();
  const ago = Math.round((day(new Date()) - day(moment)) / 86_400_000);
  if (ago === 0) return 'dziś';
  if (ago === 1) return 'wczoraj';
  return moment.toLocaleDateString('pl-PL', { weekday: 'long' });
}

/** What the row says next to who you are in it. */
function factWords({ status, role }: LobbySummary, facts: LobbyFacts) {
  const host = role === 'HOST';
  // The host is one of the members.
  const people = facts.memberCount - 1;
  if (status === 'WAITING')
    return [
      people > 0 ? `${peopleCount(people)} w lobby` : 'jeszcze nikogo',
      `${facts.durationMinutes} min`,
    ];
  const crowd = people > 0 ? peopleCount(people) : 'bez uczestników';
  if (status === 'ACTIVE') {
    const { complete, own, tasks } = facts;
    const progress = !people
      ? crowd
      : host
        ? complete
          ? `${polish(complete, 'oddała', 'oddały', 'oddało')} ${complete} z ${people} ${people === 1 ? 'osoby' : 'osób'}`
          : facts.handedIn
            ? `${crowd}, jeszcze nikt nie oddał wszystkich zadań`
            : `${crowd}, jeszcze nikt nie oddał`
        : own && tasks > 1
          ? `oddane ${own} z ${tasks} zadań`
          : own
            ? 'rozwiązanie oddane'
            : crowd;
    return facts.endsAt
      ? [`koniec o ${clockTime(new Date(facts.endsAt).getTime())}`, progress]
      : [progress];
  }
  const held = heldOn(facts);
  return [
    ...(held ? [`${dayWord(held)}, ${clockTime(held.getTime())}`] : []),
    ...(host ? [crowd] : []),
    // The tests said beside it are only of what was handed in.
    ...(!host && facts.own && facts.own < facts.tasks
      ? [`oddane ${facts.own} z ${facts.tasks} zadań`]
      : []),
  ];
}

/** A running session: the ring of the time it has left, as on its own page. */
function RunningMark({
  facts,
  onOver,
}: {
  facts: LobbyFacts;
  onOver: () => void;
}) {
  const { left, minutes, share } = useSessionTime(
    facts.endsAt,
    facts.durationMinutes,
  );
  const passed = left === 0;
  useEffect(() => {
    if (passed) onOver();
  }, [passed, onOver]);
  return <SessionRing minutes={minutes} share={share} />;
}

/** A session that is over: its day, as a leaf of a calendar. One not started yet has none. */
function DayMark({
  status,
  facts,
}: {
  status: LobbyStatus;
  facts?: LobbyFacts;
}) {
  const held = facts && status !== 'WAITING' ? heldOn(facts) : undefined;
  if (!held) return <Icon name={status === 'WAITING' ? 'clock' : 'lobby'} />;
  const month = held
    .toLocaleDateString('pl-PL', { month: 'short' })
    .replace('.', '');
  const thisYear = held.getFullYear() === new Date().getFullYear();
  return (
    <span className="lobby-row-day">
      <strong>{held.getDate()}</strong>
      <small>
        {month}
        {!thisYear && ` ${held.getFullYear() % 100}`}
      </small>
    </span>
  );
}
