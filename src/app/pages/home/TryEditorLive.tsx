import { useEffect, useEffectEvent, useRef, useState } from 'react';
import { editor } from 'monaco-editor/editor/editor.api.js';
import { RootMark } from '../../RootMark';
import { JavaEditor } from '../../../features/workspace/JavaEditor';
import '../../../features/workspace/workspace.css';
import { engineReport } from './engineReport';
import type { Engine } from './EngineView';
import { firstReport } from './firstReport';
import { StillCode } from './StillCode';
import { beatsOf } from './tryBeats';
import type { TryTake } from './TryEditor';
import {
  biteFor,
  closePopups,
  fadeLines,
  fadePopups,
  lightsOut,
  lightUp,
  nextHint,
  openHints,
  popupsOnPage,
  popupsOpen,
  put,
  putAtCaret,
  setShowing,
  sliding,
  takeBack,
} from './tryMoves';
import { ownAt, ownCode, startAt, startCode, tryScripts } from './tryScripts';

const file = { path: 'Solution.java', role: 'EDITABLE' } as const;

const viewIn = (frame: HTMLElement) =>
  editor.getEditors().find((one) => frame.contains(one.getContainerDomNode()));

/** „|” in these words, wherever they stand in the code. */
function placeOf(model: editor.ITextModel, words: string) {
  const at = model.getValue().indexOf(words.replace('|', ''));
  return model.getPositionAt(at + words.indexOf('|'));
}

/** Takes the hint chosen in the list. What it brought far from the caret (an import) lights up. */
function takeHint(view: editor.ICodeEditor, frame: HTMLElement) {
  const came = sliding(view, () => {
    view.trigger('try', 'acceptSelectedSuggestion', {});
    // The import it brought stands in the first lines, scrolled away by itself.
    view.setScrollTop(0);
  });
  const here = view.getPosition()!.lineNumber;
  for (const line of came)
    if (Math.abs(line - here) > 4) {
      // On a phone the writing has scrolled the code sideways: back to where that line begins.
      view.setScrollPosition({ scrollLeft: 0 }, editor.ScrollType.Smooth);
      lightUp(view, frame, line);
    }
}

/**
 * The editor of the lobby itself, on the home page. It is written in as if by hand, without taking
 * the focus; the visitor's own key or click takes over at once.
 */
export default function TryEditorLive({
  take: { index, count, asked },
  runs,
  own,
  onReport,
  onBegin,
  onEnd,
  onTaken,
}: {
  take: TryTake;
  /** Whether it may write now; it goes on from where it was stopped. */
  runs: boolean;
  /** The visitor writes: a new number above 0 makes the code ready for it. */
  own?: number;
  onReport: (engine: Engine) => void;
  onBegin: () => void;
  onEnd: () => void;
  onTaken: () => void;
  /** Called by what stands here when this code could not be fetched (TryEditor). */
  onMissing?: () => void;
}) {
  const box = useRef<HTMLDivElement>(null);
  const player = useRef<{ go: () => void; hold: () => void }>(undefined);
  /** Until the editor has drawn its first lines a picture of them lies over it. */
  const [cover, setCover] = useState<'lies' | 'leaves' | undefined>('lies');
  const tellReport = useEffectEvent(onReport);
  const tellBegin = useEffectEvent(onBegin);
  const tellEnd = useEffectEvent(onEnd);
  const tellTaken = useEffectEvent(() => {
    if (own === undefined) onTaken();
  });

  useEffect(() => {
    const frame = box.current;
    if (!frame) return;
    const script = tryScripts[index]!;
    const beats = beatsOf(script, asked);
    const code = script.code.replace('|', '');
    let next = 0;
    let timer = 0;
    let left = 0;
    let began: number | undefined;
    /** Opens again the list or the explanation that stands now, should it have been closed. */
    let popup: (() => void) | undefined;
    /** How many letters of the script before are taken back at once. */
    let bite = 0;

    const play = () => {
      const view = viewIn(frame);
      const model = view?.getModel();
      if (!view || !model) {
        wait(60);
        return;
      }
      const beat = beats[next++];
      popupsOnPage(view);
      // Far away the caret glides; under the letters it keeps up with them.
      frame.toggleAttribute(
        'data-glides',
        beat?.does !== 'type' && beat?.does !== 'wipe',
      );
      if (!beat) {
        began = undefined;
        tellEnd();
        return;
      }
      if (beat.does !== 'down') popup = undefined;
      switch (beat.does) {
        case 'clear':
          tellBegin();
          lightsOut(frame);
          bite = biteFor(view, code);
          frame.toggleAttribute('data-writes', !script.mends);
          if (![fadePopups(view), fadeLines(view, code)].includes(true)) {
            play();
            return;
          }
          break;
        case 'wipe':
          if (!takeBack(view, code, bite)) {
            play();
            return;
          }
          // Once more, until nothing is left of it.
          next--;
          break;
        case 'ready':
          put(view, code, script.code.indexOf('|'));
          break;
        case 'type':
          // The editor closes brackets by itself: its own „)” or „>” is stepped over.
          if (beat.key === ';') putAtCaret(view, beat.key);
          else view.trigger('keyboard', 'type', { text: beat.key });
          break;
        case 'list':
          popup = () => openHints(view);
          popup();
          break;
        case 'down':
          nextHint(view);
          break;
        case 'take':
          takeHint(view, frame);
          break;
        case 'next':
          view.trigger('try', 'jumpToNextSnippetPlaceholder', {});
          break;
        case 'go':
          frame.toggleAttribute('data-writes', true);
          view.setPosition(placeOf(model, script.goes!));
          view.setScrollPosition({ scrollLeft: 0 }, editor.ScrollType.Smooth);
          break;
        case 'erase':
          view.trigger('keyboard', 'deleteLeft', {});
          break;
        case 'rest':
          frame.toggleAttribute('data-writes', false);
          break;
        case 'explain':
          popup = () => {
            view.setPosition(placeOf(model, script.explain!));
            view.setScrollLeft(0);
            view.trigger('try', 'editor.action.showHover', {
              focus: 'noAutoFocus',
            });
          };
          popup();
      }
      wait(beat.ms);
    };
    const wait = (ms: number) => {
      rests(ms > 200);
      left = ms;
      began = performance.now();
      timer = window.setTimeout(play, ms);
    };
    /** The caret blinks while nothing is written, as it does under one's own hands. */
    const rests = (now: boolean) => {
      frame.toggleAttribute('data-rests', now);
      // From the start each time: never gone just when something happens.
      const caret = frame.querySelector('.cursors-layer > .cursor');
      for (const blink of caret?.getAnimations?.() ?? [])
        if (blink instanceof CSSAnimation) blink.currentTime = 0;
    };
    const hold = () => {
      rests(true);
      window.clearTimeout(timer);
      if (began !== undefined) left -= performance.now() - began;
      began = undefined;
    };
    player.current = {
      hold,
      go: () => {
        if (began !== undefined) return;
        if (!popup || popupsOpen()) {
          wait(Math.max(left, 0));
          return;
        }
        popup();
        // What has just been opened again must be there before it is used, from its first line.
        if (beats[next - 1]?.does === 'down') next--;
        wait(Math.max(left, 600));
      },
    };
    return hold;
  }, [index, count, asked]);

  useEffect(() => {
    if (runs) player.current?.go();
    else player.current?.hold();
  }, [runs, index, count, asked]);

  // Capturing: the visitor's key reaches the editor after the show has let go.
  useEffect(() => {
    const frame = box.current;
    if (!frame) return;
    const taken = (event: Event) => {
      // A finger may only be scrolling the page past; one that taps the code brings it the focus.
      if (
        event.type === 'pointerdown' &&
        (event as PointerEvent).pointerType === 'touch'
      )
        return;
      player.current?.hold();
      tellTaken();
    };
    const ways = ['keydown', 'pointerdown', 'focusin'] as const;
    for (const way of ways) frame.addEventListener(way, taken, true);
    return () => {
      for (const way of ways) frame.removeEventListener(way, taken, true);
    };
  }, []);

  const shows = own === undefined;
  useEffect(() => {
    const frame = box.current;
    if (!frame) return;
    let timer = 0;
    let view: editor.ICodeEditor | undefined;
    const set = () => {
      view = viewIn(frame);
      if (!view) timer = window.setTimeout(set, 60);
      else setShowing(view, shows);
    };
    set();
    if (!shows) {
      lightsOut(frame);
      if (view) popupsOnPage(view, false);
    }
    return () => {
      window.clearTimeout(timer);
      // The editor's options outlive it: the next one, in the lobby, would start with them.
      if (view) setShowing(view, false);
    };
  }, [shows]);

  useEffect(() => {
    if (!own) return;
    let timer = 0;
    const start = () => {
      const view = box.current && viewIn(box.current);
      if (!view?.getModel()) {
        timer = window.setTimeout(start, 60);
        return;
      }
      closePopups(view);
      put(view, ownCode, ownAt);
      view.focus();
    };
    start();
    return () => window.clearTimeout(timer);
  }, [own]);

  // After every key and move of the caret the engine is asked what it knows there.
  useEffect(() => {
    const frame = box.current;
    if (!frame) return;
    let timer = 0;
    let next = 0;
    let first = 0;
    let quiet = 0;
    let timed = 0;
    let written = false;
    let shown = firstReport;
    const tell = (report: typeof firstReport) => {
      shown = report;
      tellReport({ report });
    };
    const kept: { dispose(): void }[] = [];
    const watch = () => {
      const view = viewIn(frame);
      const model = view?.getModel();
      if (!view || !model) {
        timer = window.setTimeout(watch, 60);
        return;
      }
      const ask = () => {
        window.cancelAnimationFrame(next);
        next = window.requestAnimationFrame(() => {
          const at = view.getPosition();
          if (!at || model.isDisposed()) return;
          const now = engineReport(model.getValue(), model.getOffsetAt(at));
          // Half a word is always an error: how many there are is said once the writing stops.
          const timeToo = performance.now() - timed > 420;
          if (timeToo) timed = performance.now();
          // The error being mended stays in sight: nothing is said about the writing then.
          const byItself = frame.hasAttribute('data-shows');
          const writing =
            written && (!byItself || frame.hasAttribute('data-writes'))
              ? byItself
                ? ('show' as const)
                : ('visitor' as const)
              : undefined;
          tell({
            ...now,
            writing,
            errors: shown.errors,
            ms: timeToo ? now.ms : shown.ms,
          });
          window.clearTimeout(quiet);
          // While it writes by itself the errors are not marked in the code either.
          const settle = () => {
            if (frame.hasAttribute('data-writes'))
              quiet = window.setTimeout(settle, 120);
            else {
              written = false;
              tell(now);
            }
          };
          // Between one's own letters the word stays, so it does not blink with each of them.
          quiet = window.setTimeout(settle, writing === 'visitor' ? 600 : 170);
        });
      };
      if (view.getPosition()?.lineNumber === 1)
        view.setPosition(model.getPositionAt(startAt));
      kept.push(
        view.onDidChangeModelContent(() => {
          // The code put ready for the visitor is not their writing yet.
          written =
            frame.hasAttribute('data-shows') || model.getValue() !== ownCode;
          ask();
        }),
      );
      kept.push(view.onDidChangeCursorPosition(ask));
      // The code it starts with, seen from its last lines, like in the picture before.
      tell(engineReport(startCode, startAt));
      const drawn = () => {
        if (frame.querySelector('.view-line')) setCover('leaves');
        else first = window.requestAnimationFrame(drawn);
      };
      drawn();
    };
    watch();
    return () => {
      window.clearTimeout(timer);
      window.clearTimeout(quiet);
      window.cancelAnimationFrame(first);
      window.cancelAnimationFrame(next);
      for (const one of kept) one.dispose();
    };
  }, []);

  // During the show the popups go with the page; under one's own hands they stay on the screen where
  // they opened, so a moved page closes them.
  useEffect(() => {
    let from = window.scrollY;
    let next = 0;
    const moved = () => {
      const view = box.current && viewIn(box.current);
      if (!view) return;
      if (shows) {
        if (popupsOpen()) popupsOnPage(view);
        return;
      }
      if (Math.abs(window.scrollY - from) < 8) return;
      from = window.scrollY;
      closePopups(view);
    };
    // In the same frame, but after the window, which glides a little by itself, has its new place.
    const scrolled = () => {
      window.cancelAnimationFrame(next);
      next = window.requestAnimationFrame(moved);
    };
    window.addEventListener('scroll', scrolled, { passive: true });
    return () => {
      window.cancelAnimationFrame(next);
      window.removeEventListener('scroll', scrolled);
    };
  }, [shows]);

  return (
    <>
      {shows && <RootMark has="home-show" />}
      <div
        className="home-try-live"
        ref={box}
        data-shows={shows || undefined}
        // Here Tab goes on through the page (it still takes a hint while the list is open).
        onFocus={() => {
          const view = box.current && viewIn(box.current);
          view?.updateOptions({ tabFocusMode: true });
        }}
      >
        {/* The text lives in the editor alone: sent back late, it would undo the last keys. */}
        {/* Made in a moment of its own, not in the one that puts this here. */}
        <JavaEditor file={file} content={startCode} onChange={() => {}} lazy />
        {cover && (
          <StillCode
            leaves={cover === 'leaves'}
            onGone={() => setCover(undefined)}
          />
        )}
      </div>
    </>
  );
}
