import { useId, useLayoutEffect, useRef, useState } from 'react';
import type { FormEvent, PointerEvent } from 'react';
import { flushSync } from 'react-dom';
import { useSearchParams } from 'react-router-dom';
import { useOpenWhenReady } from '../../app/pageTransition';
import { roomMorph } from '../../app/pages/profile/taskMorph';
import { avatarTone, displayName } from '../../app/pages/profile/identity';
import { useSession } from '../auth/session';
import { Avatar } from '../../shared/components/Avatar';
import { Button } from '../../shared/components/Button';
import { Icon } from '../../shared/components/Icon';
import { polish } from '../workspace/runTypes';
import { playCodeChange } from './codeMotion';
import { hasMouse, useFirstField } from './firstField';
import { canAnimate } from './flowMotion';
import {
  codeInText,
  codeLength,
  isLink,
  joinCode,
  neverInCode,
} from './inviteCode';
import { lobbyApi } from './lobbyApi';
import { keepLobbyAhead } from './reviewAhead';
import { useLobbyAction } from './useLobbyRequest';
import './lobby.css';

/** What the tiles show: the letters and digits typed so far (a link typed by hand: its code). */
function shownCode(input: string) {
  const value = input.trim();
  if (isLink(value)) return joinCode(value) ?? '';
  return value.replace(/[^a-z\d]/gi, '').slice(0, codeLength);
}

type Selection = { start: number; end: number };

/** The tile under the point x (the input lies over the tiles, so clicks land on it). */
function tileAt(tiles: Element | null, x: number) {
  const centers = [...(tiles?.querySelectorAll('.lobby-code-tile') ?? [])].map(
    (tile) => {
      const box = tile.getBoundingClientRect();
      return box.left + box.width / 2;
    },
  );
  if (!centers.length || centers.every((center) => center === 0)) return -1;
  let nearest = 0;
  centers.forEach((center, index) => {
    if (Math.abs(center - x) < Math.abs(centers[nearest]! - x)) nearest = index;
  });
  return nearest;
}

/**
 * The one tile being typed into: the selected character, or the first empty tile while the caret
 * is after the last character. None when a few are selected, or the caret is between two characters.
 */
function currentTile(length: number, selection: Selection | null) {
  if (!selection) return undefined;
  const { start, end } = selection;
  if (end - start === 1) return start;
  return start === end && start >= length && length < codeLength
    ? length
    : undefined;
}

/**
 * The code as one field with eight places in two fours: a dot where a character is missing, and
 * once it is there a tile in the color of its place. The host sees the code in the same colors
 * (LobbyPage), so the two can be checked against each other. Only a picture of the field: the real
 * input lies over it, so typing, pasting and screen readers work as with any text field. How the
 * characters come and go is in codeMotion.ts.
 */
function CodeTiles({
  code,
  selection,
  hovered,
  pressed,
}: {
  code: string;
  selection: Selection | null;
  /** The tile under the mouse, which a click would select. */
  hovered?: number;
  /** The tile held down. */
  pressed?: number;
}) {
  const shown = shownCode(code);
  // A link has no characters to point at until it becomes the code itself.
  const editing = isLink(code) ? null : selection;
  const current = currentTile(shown.length, editing);
  return (
    <span className="lobby-code-tiles" aria-hidden="true">
      {Array.from({ length: codeLength }, (_, index) => {
        const character = shown[index];
        const marked =
          !!editing &&
          editing.end - editing.start > 1 &&
          index >= editing.start &&
          index < editing.end;
        const caret =
          !!editing &&
          editing.start === editing.end &&
          editing.start === index &&
          !!character;
        return (
          <span
            key={index}
            className="lobby-code-tile"
            data-filled={character ? '' : undefined}
            data-selected={marked || current === index ? '' : undefined}
            data-marked={marked ? '' : undefined}
            data-caret={caret ? '' : undefined}
            data-hovered={hovered === index ? '' : undefined}
            data-pressed={pressed === index ? '' : undefined}
          >
            {character && (
              // A new face for a new character: what the old one was doing goes with it.
              <span key={character} className="join-code-face">
                <span>{character}</span>
              </span>
            )}
          </span>
        );
      })}
    </span>
  );
}

export function JoinLobbyPage() {
  const [params] = useSearchParams();
  const code = params.get('code') ?? '';
  return <JoinForm key={code} initialCode={code} />;
}

/** The line under the tiles: an error of the server, what is missing, or help with this very code. */
type Notice = { tone: 'error' | 'ask'; text: string };

function missing(code: string): Notice {
  if (isLink(code))
    return {
      tone: 'error',
      text: /\/lobbies\/\d+/.test(code)
        ? 'To adres samego lobby, a nie zaproszenie. Poproś prowadzącego o kod albo o link z zaproszeniem.'
        : code.includes('/')
          ? 'Ten link nie prowadzi do lobby. Wklej go jeszcze raz albo wpisz sam kod.'
          : 'Nie widać tu kodu. Wklej sam kod albo go wpisz.',
    };
  const left = codeLength - shownCode(code).length;
  return {
    tone: 'ask',
    text:
      left === codeLength
        ? 'Najpierw wpisz kod, który podał prowadzący.'
        : `Brakuje jeszcze ${left} ${polish(left, 'znaku', 'znaków', 'znaków')}.`,
  };
}

const fixOne = 'Kliknij znak, żeby go poprawić.';

function helpWith(code: string) {
  const shown = shownCode(code);
  if (neverInCode.test(shown)) return 'W kodach nie ma O, 0, I, 1 ani L.';
  if (shown.length === codeLength) return fixOne;
  return 'Osiem znaków. Wielkość liter nie ma znaczenia.';
}

function JoinForm({ initialCode }: { initialCode: string }) {
  const open = useOpenWhenReady();
  // What the tiles show is what is sent, also when something has stuck to the code in the address.
  const [code, setCode] = useState(
    () => codeInText(initialCode) ?? shownCode(initialCode),
  );
  const [selection, setSelection] = useState<Selection | null>(null);
  const [asked, setAsked] = useState<Notice>();
  /**
   * The place the mouse is over, empty or not: a character typed under a mouse at rest is a
   * button from the start, not only once the mouse moves.
   */
  const [pointed, setPointed] = useState<number>();
  const [pressed, setPressed] = useState<number>();
  /** The last press was the mouse's (a tap comes with mouse events of its own). */
  const withMouse = useRef(false);
  const action = useLobbyAction();
  const id = useId();
  const field = useRef<HTMLInputElement>(null);
  const tiles = useRef<HTMLDivElement>(null);
  /**
   * The last selection seen, so onChange knows what was selected before the edit (the input
   * has changed by then). Kept on every change of the selection, as text typed by a phone
   * keyboard or pasted comes without a key press.
   */
  const known = useRef<Selection | null>(null);
  const invite = joinCode(code);
  const under =
    pointed !== undefined &&
    !isLink(code) &&
    !action.pending &&
    pointed < code.length
      ? pointed
      : undefined;
  const notice: Notice | undefined = action.error
    ? {
        tone: 'error',
        text:
          action.errorCode === 'LOBBY_NOT_FOUND'
            ? `Nie znaleziono lobby o tym kodzie. ${fixOne}`
            : action.errorCode === 'LOBBY_NOT_WAITING'
              ? 'Ta sesja już się skończyła. Zapytaj prowadzącego o nowy kod.'
              : action.error,
      }
    : asked;

  // The page is this one field.
  useFirstField(field);

  // A code the server refused shakes its head. A wrong one is selected whole: typing starts it
  // anew, a click or an arrow corrects one character. Anything else can be tried again as it is,
  // so the button gets back the focus it lost while it waited.
  const { error, errorCode } = action;
  useLayoutEffect(() => {
    const row = tiles.current;
    const input = field.current;
    if (!error || !row || !input) return;
    if (errorCode?.startsWith('LOBBY_') && canAnimate(row))
      row.animate(
        [0, -7, 6, -4, 2, 0].map((x) => ({
          transform: `translateX(${x}px)`,
        })),
        { duration: 380, easing: 'ease-out' },
      );
    const typing = document.activeElement === input;
    if (errorCode === 'LOBBY_NOT_FOUND' && (typing || hasMouse())) {
      input.focus({ preventScroll: true });
      const whole = { start: 0, end: input.value.length };
      input.setSelectionRange(whole.start, whole.end);
      known.current = whole;
      setSelection(whole);
    } else if (!typing) {
      row.closest('form')?.querySelector('button')?.focus();
    }
  }, [error, errorCode]);

  function remember(input: HTMLInputElement) {
    const current = {
      start: input.selectionStart ?? input.value.length,
      end: input.selectionEnd ?? input.value.length,
    };
    known.current = current;
    return current;
  }

  function select(input: HTMLInputElement, start: number, end = start) {
    input.setSelectionRange(start, end);
    known.current = { start, end };
    setSelection({ start, end });
  }

  /** The tile with a character under the pointer: a button, to click and change it. */
  function tileUnder(input: HTMLInputElement, x: number) {
    if (isLink(input.value) || input.readOnly) return undefined;
    const index = tileAt(tiles.current, x);
    return index >= 0 && index < input.value.length ? index : undefined;
  }

  /** Selects the character of tile index, or puts the caret after the last character. */
  function selectTile(input: HTMLInputElement, index: number) {
    const length = input.value.length;
    if (index >= 0 && index < length) select(input, index, index + 1);
    else select(input, length);
  }

  /** Sets the code now (not at the next render), so `settle` can place the selection on it. */
  function replaceCode(value: string, settle: () => void) {
    const before = shownCode(code);
    flushSync(() => {
      setCode(value);
      setAsked(undefined);
      action.clear();
    });
    flushSync(settle);
    if (tiles.current) playCodeChange(tiles.current, before, shownCode(value));
  }

  function point(event: PointerEvent<HTMLInputElement>) {
    if (event.pointerType !== 'mouse') return;
    const index = tileAt(tiles.current, event.clientX);
    setPointed(index < 0 ? undefined : index);
  }

  async function join(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!invite) {
      setAsked(missing(code));
      const input = field.current;
      input?.focus();
      // A text that is no code is not seen in the tiles: the next character takes its place.
      if (input) select(input, isLink(code) ? 0 : code.length, code.length);
      return;
    }
    const lobby = await action.submit((signal) =>
      lobbyApi.join(invite, signal),
    );
    // The answer is the lobby itself: this panel turns into its room, already filled.
    if (lobby && tiles.current)
      void open(
        tiles.current,
        () => keepLobbyAhead(lobby),
        '/lobbies/' + lobby.id,
        { replace: true },
        roomMorph,
      );
  }

  return (
    <section className="lobby-page join-page" aria-labelledby="lobby-title">
      <form
        className="join-form"
        noValidate
        onSubmit={(event) => void join(event)}
      >
        <label className="lobby-stage-label" htmlFor={id}>
          Kod zaproszenia
        </label>
        <div className="join-code" ref={tiles}>
          <input
            ref={field}
            id={id}
            className="join-code-input"
            required
            maxLength={2048}
            aria-invalid={notice?.tone === 'error' || undefined}
            aria-describedby={`${id}-help`}
            autoComplete="off"
            autoCapitalize="characters"
            autoCorrect="off"
            spellCheck={false}
            enterKeyHint="go"
            readOnly={action.pending}
            value={code}
            onFocus={(event) => setSelection(remember(event.currentTarget))}
            onBlur={() => setSelection(null)}
            onSelect={(event) => setSelection(remember(event.currentTarget))}
            style={under === undefined ? undefined : { cursor: 'pointer' }}
            onPointerEnter={point}
            onPointerMove={point}
            onPointerLeave={() => {
              setPointed(undefined);
              setPressed(undefined);
            }}
            onPointerDown={(event) => {
              withMouse.current = event.pointerType === 'mouse';
              if (event.button === 0)
                setPressed(tileUnder(event.currentTarget, event.clientX));
            }}
            onPointerUp={() => setPressed(undefined)}
            onPointerCancel={() => setPressed(undefined)}
            // A tile answers as soon as it is pressed. Without this the browser would first put the
            // caret somewhere in the text that nobody sees.
            onMouseDown={(event) => {
              const input = event.currentTarget;
              if (!withMouse.current || event.button !== 0) return;
              const index = tileUnder(input, event.clientX);
              if (index === undefined) return;
              event.preventDefault();
              input.focus({ preventScroll: true });
              selectTile(input, index);
            }}
            // A click picks the tile under the pointer: its character gets selected.
            onClick={(event) => {
              const input = event.currentTarget;
              if (isLink(input.value)) {
                select(input, 0, input.value.length);
                return;
              }
              selectTile(input, tileAt(tiles.current, event.clientX));
            }}
            // Arrows walk the tiles one by one, selecting each character.
            onKeyDown={(event) => {
              const input = event.currentTarget;
              remember(input);
              const { key, altKey, ctrlKey, metaKey, shiftKey } = event;
              if (
                (key !== 'ArrowLeft' && key !== 'ArrowRight') ||
                altKey ||
                ctrlKey ||
                metaKey ||
                shiftKey ||
                isLink(input.value)
              )
                return;
              event.preventDefault();
              const start = input.selectionStart ?? input.value.length;
              const end = input.selectionEnd ?? start;
              // From a few selected ones: to the first of them, or past the last.
              if (key === 'ArrowRight')
                selectTile(input, start === end ? start : end);
              else
                selectTile(
                  input,
                  end - start > 1 ? start : Math.max(start - 1, 0),
                );
            }}
            // A link, or a message with the code in it, becomes the code at once.
            onPaste={(event) => {
              const input = event.currentTarget;
              remember(input);
              const text = event.clipboardData.getData('text');
              const found = codeInText(text);
              if (!found) {
                if (!isLink(text)) return;
                // Not taken: it would lie in the field unseen, under whatever is typed next.
                event.preventDefault();
                action.clear();
                setAsked(missing(text));
                return;
              }
              event.preventDefault();
              replaceCode(found, () => select(input, codeLength));
            }}
            onChange={(event) => {
              const input = event.currentTarget;
              const previous = code;
              const edit = known.current;
              let value = input.value;
              // A phone's keyboard puts what was copied in as typed text, with no paste event (and so
              // does text dropped here): a whole message is read as when it is pasted.
              if (value.length - previous.length > 1) {
                const found = codeInText(value);
                if (found) {
                  replaceCode(found, () => select(input, codeLength));
                  return;
                }
                if (isLink(value) && !joinCode(value)) {
                  action.clear();
                  setAsked(missing(value));
                  return;
                }
              }
              if (isLink(value)) {
                const linked = joinCode(value);
                replaceCode(linked ?? value, () => {
                  if (linked) select(input, codeLength);
                });
                return;
              }
              value = value.replace(/[^a-z\d]/gi, '');
              // Typing into a full code overwrites the character at the caret.
              const overwrite =
                value.length > codeLength &&
                !!edit &&
                edit.start === edit.end &&
                edit.start < codeLength;
              if (overwrite) {
                const added = value.length - previous.length;
                value =
                  previous.slice(0, edit.start) +
                  value.slice(edit.start, edit.start + added) +
                  previous.slice(edit.start + added);
              }
              value = value.slice(0, codeLength);
              // A character typed over a selected one moves on to the next tile.
              const replaced =
                !!edit &&
                edit.end - edit.start === 1 &&
                value.length === previous.length &&
                value !== previous;
              replaceCode(value, () => {
                if (edit && (overwrite || replaced))
                  // In a code still being typed, one goes back to where one was: its end.
                  selectTile(
                    input,
                    value.length < codeLength ? value.length : edit.start + 1,
                  );
                else setSelection(remember(input));
              });
            }}
          />
          <CodeTiles
            code={code}
            selection={selection}
            hovered={under}
            pressed={pressed}
          />
        </div>
        <div className="join-note" id={`${id}-help`}>
          {notice ? (
            <p key={notice.text} role="alert" data-tone={notice.tone}>
              {notice.text}
            </p>
          ) : (
            <p key={helpWith(code)}>{helpWith(code)}</p>
          )}
        </div>
        <Button
          type="submit"
          className="join-submit"
          data-ready={!!invite || undefined}
          loading={action.pending}
          loadingLabel="Dołączanie…"
        >
          Dołącz <Icon name="arrowRight" />
        </Button>
        <JoinAs />
      </form>
    </section>
  );
}

/** Who one comes in as: the very chip the host will see in the lobby. */
function JoinAs() {
  const session = useSession();
  if (session.status !== 'authenticated') return null;
  const { user } = session;
  const name = displayName(user);
  if (!name) return null;
  return (
    <p className="join-as">
      <span>Prowadzący zobaczy Cię tak:</span>
      <span className="lobby-person-chip">
        <Avatar className="lobby-avatar" name={name} tone={avatarTone(user)} />
        <span className="lobby-person-chip-name">{name}</span>
        {user.studentNumber && (
          <small className="lobby-person-chip-number">
            {user.studentNumber}
          </small>
        )}
      </span>
    </p>
  );
}
