import {
  useEffect,
  useId,
  useLayoutEffect,
  useRef,
  useState,
  type KeyboardEvent as ReactKeyboardEvent,
  type ReactNode,
} from 'react';
import { TransitionLink } from '../../../shared/components/TransitionLink';
import { Icon } from '../../../shared/components/Icon';
import { polishText } from '../../../shared/polishText';
import { composeLink, mailApps, type MailApp } from './mailLinks';
import { legal } from './legalInfo';
import { ShowcaseReveal } from '../ShowcaseReveal';
import { RootMark } from '../../RootMark';
import '../showcase.css';
import './contact.css';

/** How long the tick shows before the button is itself again. */
const COPIED_FOR_MS = 1500;

/**
 * A small button right by the address that copies it. A tooltip names it („Skopiuj adres”); once it
 * has copied, its icon turns into a green tick for a moment, in the same place and size (a screen
 * reader hears „Adres skopiowany.”). After a click the tooltip keeps out of the way until the
 * pointer or the focus leaves; only a failed copy says so in it.
 */
function CopyAddress({ address }: { address: string }) {
  const [copied, setCopied] = useState<'yes' | 'failed'>();
  const [tipOff, setTipOff] = useState(false);

  useEffect(() => {
    if (!copied) return;
    const timer = setTimeout(() => setCopied(undefined), COPIED_FOR_MS);
    return () => clearTimeout(timer);
  }, [copied]);

  async function copy() {
    setTipOff(true);
    try {
      await navigator.clipboard.writeText(address);
      setCopied('yes');
    } catch {
      setCopied('failed');
    }
  }

  return (
    <span className="contact-copy">
      <button
        type="button"
        className="contact-copy-button"
        aria-label="Skopiuj adres"
        data-copied={copied}
        data-tip-off={tipOff ? '' : undefined}
        onClick={() => void copy()}
        onPointerLeave={() => setTipOff(false)}
        onBlur={() => setTipOff(false)}
      >
        <Icon name="copy" className="contact-copy-icon" />
        <Icon name="check" className="contact-copy-done" />
      </button>
      <span className="contact-tip" aria-hidden="true">
        {copied === 'failed' ? 'Nie udało się skopiować' : 'Skopiuj adres'}
      </span>
      <span className="sr-only" role="status">
        {copied === 'yes'
          ? 'Adres skopiowany.'
          : copied === 'failed'
            ? 'Nie udało się skopiować. Zaznacz adres i skopiuj go ręcznie.'
            : ''}
      </span>
    </span>
  );
}

/**
 * The mark of each place a message can be written, all three drawn to the same 4:3 box (CSS sets
 * its size): Gmail's own, Outlook's (its tile with the O over an envelope), and an envelope for the
 * device's mail app, in lines like the page's other icons.
 */
function MailLogo({ app }: { app: MailApp }) {
  if (app === 'gmail')
    return (
      <svg className="mail-logo" viewBox="52 42 88 66" aria-hidden="true">
        <path fill="#4285f4" d="M58 108h14V74L52 59v43c0 3.32 2.69 6 6 6" />
        <path fill="#34a853" d="M120 108h14c3.32 0 6-2.69 6-6V59l-20 15" />
        <path
          fill="#fbbc04"
          d="M120 48v26l20-15v-8c0-7.42-8.47-11.65-14.4-7.2"
        />
        <path fill="#ea4335" d="M72 74V48l24 18 24-18v26L96 92" />
        <path
          fill="#c5221f"
          d="M52 51v8l20 15V48l-5.6-4.2c-5.94-4.45-14.4-.22-14.4 7.2"
        />
      </svg>
    );
  if (app === 'outlook')
    return (
      <svg className="mail-logo" viewBox="0 0 24 18" aria-hidden="true">
        <rect x="7" y="0.5" width="16.5" height="17" rx="2" fill="#0a78d4" />
        <path
          d="m8 3.5 7.75 5.5L23 3.5"
          fill="none"
          stroke="#7fd3ff"
          strokeWidth="1.4"
        />
        <rect x="0.5" y="3" width="12.5" height="12.5" rx="2" fill="#0f5ea8" />
        <ellipse
          cx="6.75"
          cy="9.25"
          rx="2.9"
          ry="3.5"
          fill="none"
          stroke="#fff"
          strokeWidth="1.9"
        />
      </svg>
    );
  return (
    <svg
      className="mail-logo"
      viewBox="0 0 24 18"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <rect x="1" y="1" width="22" height="16" rx="2.75" />
      <path d="m2.75 3.5 9.25 6.5 9.25-6.5" />
    </svg>
  );
}

/** Opening one list of where to write closes any other (one open on the page at a time). */
const MENU_OPENED = 'codelobby:mail-menu-opened';

/**
 * „Napisz”, the page's violet button (contact.css): a short list under it of where to write
 * the message (Gmail or Outlook on the web, or the device's mail app), each opening a new message
 * to this address with its subject filled in, Gmail and Outlook in a new tab (this page stays). The
 * list opens and closes with a short fade; a choice closes it at once, the button at rest again
 * (lit only under the pointer or the keyboard's focus), so that coming back from the new tab
 * nothing is still on its way out. Keys: the arrows open it and move along it (Home and End to its
 * ends), Escape closes it back onto the button, and so do a click elsewhere and Tab out of it.
 */
function WriteMenu({ address, subject }: { address: string; subject: string }) {
  const [open, setOpen] = useState(false);
  /**
   * The choices are made the first time the list opens, then kept (for its closing fade): six
   * lists of three, each with its logo, were over half of the page's elements, made on entering
   * it though hardly ever opened, and they slowed the page's opening on a slower phone.
   */
  const [used, setUsed] = useState(false);
  const menuId = useId();
  const box = useRef<HTMLDivElement>(null);
  const button = useRef<HTMLButtonElement>(null);
  /** Which choice to put the focus on once the list is open (opened with an arrow key). */
  const focusOnOpen = useRef<'first' | 'last' | null>(null);
  const menu = useRef<HTMLUListElement>(null);

  // Under the button, or above it where the window ends too soon (a tile low on the screen) and
  // there is more room above. Decided as it opens, before it is painted.
  useLayoutEffect(() => {
    if (!open || !box.current || !menu.current) return;
    const { top, bottom } = box.current.getBoundingClientRect();
    const needed = menu.current.offsetHeight + 12;
    const header = document.querySelector('.site-header')?.clientHeight ?? 0;
    const above = window.innerHeight - bottom < needed && top - header > needed;
    menu.current.toggleAttribute('data-above', above);
  }, [open]);

  const choices = () => [
    ...(box.current?.querySelectorAll<HTMLAnchorElement>('.mail-menu a') ?? []),
  ];

  useEffect(() => {
    if (!open) return;
    window.dispatchEvent(new CustomEvent(MENU_OPENED, { detail: menuId }));
    if (focusOnOpen.current) {
      const list = choices();
      (focusOnOpen.current === 'first' ? list[0] : list.at(-1))?.focus();
      focusOnOpen.current = null;
    }
    const away = (event: PointerEvent) => {
      if (!box.current?.contains(event.target as Node)) setOpen(false);
    };
    const escape = (event: KeyboardEvent) => {
      if (event.key !== 'Escape') return;
      setOpen(false);
      button.current?.focus();
    };
    const another = (event: Event) => {
      if ((event as CustomEvent<string>).detail !== menuId) setOpen(false);
    };
    document.addEventListener('pointerdown', away);
    document.addEventListener('keydown', escape);
    window.addEventListener(MENU_OPENED, another);
    return () => {
      document.removeEventListener('pointerdown', away);
      document.removeEventListener('keydown', escape);
      window.removeEventListener(MENU_OPENED, another);
    };
  }, [open, menuId]);

  function show(focus: 'first' | 'last' | null = null) {
    box.current?.removeAttribute('data-instant');
    focusOnOpen.current = focus;
    setUsed(true);
    setOpen(true);
  }

  /** A choice made: the list goes at once, and the focus back to the button. */
  function chosen() {
    box.current?.setAttribute('data-instant', '');
    setOpen(false);
    button.current?.focus({ preventScroll: true });
  }

  function openWithKey(event: ReactKeyboardEvent<HTMLButtonElement>) {
    if (event.key !== 'ArrowDown' && event.key !== 'ArrowUp') return;
    event.preventDefault();
    const which = event.key === 'ArrowDown' ? 'first' : 'last';
    if (open) {
      const list = choices();
      (which === 'first' ? list[0] : list.at(-1))?.focus();
      return;
    }
    show(which);
  }

  function moveWithKey(event: ReactKeyboardEvent<HTMLUListElement>) {
    const list = choices();
    const at = list.indexOf(document.activeElement as HTMLAnchorElement);
    const next =
      event.key === 'ArrowDown'
        ? (at + 1) % list.length
        : event.key === 'ArrowUp'
          ? (at - 1 + list.length) % list.length
          : event.key === 'Home'
            ? 0
            : event.key === 'End'
              ? list.length - 1
              : undefined;
    if (next === undefined) return;
    event.preventDefault();
    list[next]?.focus();
  }

  return (
    <div
      className="contact-write"
      ref={box}
      onBlur={(event) => {
        // Tab out of it (focus gone to the page, not to another window).
        const to = event.relatedTarget as Node | null;
        if (to && !event.currentTarget.contains(to)) setOpen(false);
      }}
    >
      <button
        ref={button}
        type="button"
        className="contact-cta"
        aria-expanded={open}
        aria-controls={menuId}
        onKeyDown={openWithKey}
        onClick={() => (open ? setOpen(false) : show())}
      >
        Napisz
        <Icon name="chevron" className="contact-write-chevron" />
      </button>
      <ul
        ref={menu}
        className="mail-menu"
        id={menuId}
        hidden={!open}
        onKeyDown={moveWithKey}
      >
        {used &&
          mailApps.map(({ key, label, note }) => (
            <li key={key}>
              <a
                href={composeLink(key, address, subject)}
                {...(key === 'app'
                  ? {}
                  : { target: '_blank', rel: 'noopener noreferrer' })}
                onClick={chosen}
              >
                <MailLogo app={key} />
                <span>{label}</span>
                <small>{note}</small>
              </a>
            </li>
          ))}
      </ul>
    </div>
  );
}

/** A matter one may write about: which address it goes to, and the subject the message gets. */
type Topic = {
  title: string;
  about: ReactNode;
  address: string;
  subject: string;
};

const topics: readonly Topic[] = [
  {
    title: 'Konto i logowanie',
    about: (
      <>
        Nie możesz się zalogować albo coś jest nie tak z kontem? Adres e-mail,
        hasło i sesje zmienisz też samodzielnie w{' '}
        <TransitionLink to="/profile" plain>
          profilu
        </TransitionLink>
        .
      </>
    ),
    address: legal.email,
    subject: 'CodeLobby – konto',
  },
  {
    title: 'Błąd w aplikacji',
    about:
      'Napisz, co się stało, na której stronie i w jakiej przeglądarce. Zrzut ekranu bardzo pomaga.',
    address: legal.email,
    subject: 'CodeLobby – błąd',
  },
  {
    title: 'Dane osobowe',
    about: (
      <>
        Dostęp do danych, ich poprawienie lub usunięcie. Twoje prawa opisuje{' '}
        <TransitionLink to="/polityka-prywatnosci#prawa">
          Polityka prywatności
        </TransitionLink>
        .
      </>
    ),
    address: legal.email,
    subject: 'CodeLobby – dane osobowe',
  },
  {
    title: 'Zajęcia i rekrutacja',
    about:
      'Chcesz prowadzić w CodeLobby zajęcia, kolokwia albo rekrutację, na uczelni lub w firmie? Napisz, czego potrzebujesz.',
    address: legal.businessEmail,
    subject: 'CodeLobby – wdrożenie',
  },
  {
    title: 'Współpraca i media',
    about: 'Partnerstwa, integracje, wywiady i inne propozycje współpracy.',
    address: legal.businessEmail,
    subject: 'CodeLobby – współpraca',
  },
  {
    title: 'Reklamacje i zgłoszenia',
    about: (
      <>
        Na{' '}
        <TransitionLink to="/regulamin#reklamacje">reklamacje</TransitionLink>{' '}
        odpowiadamy w ciągu 14 dni. Co podać, gdy zgłaszasz treść niezgodną z
        prawem, opisuje{' '}
        <TransitionLink to="/regulamin#zgloszenia">Regulamin</TransitionLink>.
      </>
    ),
    address: legal.email,
    subject: 'CodeLobby – reklamacja lub zgłoszenie',
  },
];

/** One matter: its name, a word on it, and „Napisz” at the end of its line. */
function TopicRow({ topic }: { topic: Topic }) {
  const titleId = useId();
  return (
    <article className="contact-topic" aria-labelledby={titleId}>
      <h3 id={titleId}>{topic.title}</h3>
      <p>{polishText(topic.about)}</p>
      <WriteMenu address={topic.address} subject={topic.subject} />
    </article>
  );
}

/** An address in the table below: the link, with its copy button right by it. */
function Address({ address, subject }: { address: string; subject: string }) {
  return (
    <span className="contact-address-row">
      <a
        className="contact-address"
        href={composeLink('app', address, subject)}
      >
        {address}
      </a>
      <CopyAddress address={address} />
    </span>
  );
}

/**
 * "Kontakt": on the white panel a list of the matters one may write about, each with „Napisz” to the
 * right address with its subject filled in. The panel ends with a strip for writing straight from
 * one's own mailbox: both addresses (each with its copy button) and who runs the service. The
 * documents and the team are in the footer and the header already, so the page ends with the panel.
 */
export function ContactPage() {
  return (
    <div className="showcase contact-page">
      <RootMark has="contact-page" />
      <section className="contact-hero" aria-labelledby="contact-title">
        <h1 id="contact-title" className="showcase-title">
          Napisz do nas
        </h1>
        <p className="contact-lead">
          {polishText(
            'Odpowiadamy zwykle w ciągu kilku dni roboczych, po polsku lub angielsku.',
          )}
        </p>
      </section>

      <section
        className="contact-topics"
        aria-labelledby="contact-topics-title"
      >
        {/* The frame the panel unfolds in on entering the page (showcase.css). */}
        <ShowcaseReveal>
          <div className="showcase-panel">
            <h2 id="contact-topics-title" className="sr-only">
              W jakiej sprawie piszesz?
            </h2>
            <ul className="contact-list">
              {topics.map((topic) => (
                <li key={topic.title}>
                  <TopicRow topic={topic} />
                </li>
              ))}
            </ul>
            <section
              className="contact-direct"
              aria-labelledby="contact-direct-title"
            >
              <div className="contact-direct-intro">
                <h3 id="contact-direct-title">Wolisz napisać bezpośrednio?</h3>
                <p>{polishText('Skopiuj adres do swojej poczty.')}</p>
              </div>
              <div className="contact-direct-item">
                <p className="contact-direct-label">Pomoc i inne sprawy</p>
                <Address address={legal.email} subject="CodeLobby – pomoc" />
              </div>
              <div className="contact-direct-item">
                <p className="contact-direct-label">Współpraca i biznes</p>
                <Address
                  address={legal.businessEmail}
                  subject="CodeLobby – współpraca"
                />
              </div>
              <div className="contact-direct-item">
                <p className="contact-direct-label">Usługodawca</p>
                <p className="contact-direct-text">
                  <strong>{legal.operator}</strong>
                  {/* Street, then post code and town: each on its own line, never broken. */}
                  {legal.address.split(', ').map((line) => (
                    <span key={line}>{line}</span>
                  ))}
                </p>
              </div>
            </section>
          </div>
        </ShowcaseReveal>
      </section>
    </div>
  );
}
