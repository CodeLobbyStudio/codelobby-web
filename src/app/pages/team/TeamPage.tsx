import { useId, useState, type MouseEvent } from 'react';
import { bindShortWords } from '../../../shared/polishText';
import danyloPhoto from './photos/danylo-rohoza.jpg';
import karolPhoto from './photos/karol-matyszczak.jpg';
import szymonPhoto from './photos/szymon-wojtasik.jpg';
import { ShowcaseReveal } from '../ShowcaseReveal';
import { RootMark } from '../../RootMark';
import '../showcase.css';
import './team.css';

/**
 * "Zespół" (only while developing, see sitePages.ts): the opening, then a white panel with the
 * people, laid out like Positive Group's management page. A card shows a photo, the name and the
 * role on black; pointed at (or opened with its arrow on a touch screen) it rises over the whole
 * card in violet, with a round avatar beside the name and a few sentences about the person. The
 * opening's words and most photos are still to come (initials stand in the avatar until then); a
 * person without a LinkedIn address has no button until one is added here.
 */
type Person = {
  name: string;
  /** "Połącz się z …": the name as Polish puts it after "z". */
  withName: string;
  role: string;
  bio: string;
  linkedin?: string;
  /**
   * The photo (photos/, 23 : 20, at least about 740 px wide): on the card whole, in the avatar its
   * middle. People share one scale: pupils about a tenth of the width apart, at about 38% of the
   * height from the top, the face in the middle.
   */
  photo?: string;
};

/** The first row holds the two who came up with CodeLobby, the rows after it three. */
const firstRow: Person[] = [
  {
    name: 'Jędrzej Stefanowski',
    withName: 'Jędrzejem',
    role: 'Współzałożyciel, Full-stack Developer',
    bio: 'Razem z Piotrem wymyślił CodeLobby i rozwija je od pierwszego dnia. Odpowiada za backend platformy, od lobby i sesji po ocenianie rozwiązań i ranking szybkości, a także za dużą część frontendu.',
    linkedin: 'https://www.linkedin.com/in/jedrzej-stefanowski/',
  },
  {
    name: 'Piotr Korpus',
    withName: 'Piotrem',
    role: 'Współzałożyciel, Runtime Engineer',
    bio: 'Współtwórca pomysłu na CodeLobby. Zbudował runner, czyli silnik, który kompiluje, uruchamia i testuje kod uczestników oraz mierzy czas jego działania na potrzeby rankingu.',
    linkedin: 'https://www.linkedin.com/in/piotr-korpus-60a718457/',
  },
];
const nextRows: Person[] = [
  {
    name: 'Danylo Rohoza',
    withName: 'Danylem',
    role: 'Frontend Developer, Data Analyst',
    bio: 'Współtworzy frontend CodeLobby, czyli wszystko, z czym na co dzień pracują prowadzący i uczestnicy. Zajmuje się też analityką: sprawdza, jak platforma jest używana, i wskazuje, co warto w niej usprawnić.',
    linkedin: 'https://www.linkedin.com/in/danylo-rohoza/',
    photo: danyloPhoto,
  },
  {
    name: 'Karol Matyszczak',
    withName: 'Karolem',
    role: 'Data Engineer',
    bio: 'Buduje scraper danych dla nowej sekcji zadań, która jest w przygotowaniu. Zebrane dane posłużą AI do wyszukiwania zadań oraz przygotowywania do nich testów i opisów.',
    linkedin: 'https://www.linkedin.com/in/karol-matyszczak-231810457/',
    photo: karolPhoto,
  },
  {
    name: 'Szymon Wojtasik',
    withName: 'Szymonem',
    role: 'Verification Engineer',
    bio: 'Odpowiada za wykazanie poprawności systemu oceniania. Dba o to, by każde rozwiązanie było oceniane rzetelnie, a wyniki i ranking odpowiadały temu, jak kod naprawdę działa.',
    linkedin: 'https://www.linkedin.com/in/szymon-wojtasik/',
    photo: szymonPhoto,
  },
];

/**
 * The photos fetched with the page's code (it comes before the click, see App.tsx): the cards
 * below the fold have theirs when scrolled to, instead of a grey box filling in.
 */
if (typeof Image !== 'undefined')
  for (const photo of [danyloPhoto, karolPhoto, szymonPhoto]) {
    const preload = new Image();
    preload.decoding = 'async';
    preload.src = photo;
  }

function initials(name: string) {
  return name
    .split(' ')
    .map((part) => part[0])
    .join('');
}

/** LinkedIn's mark (Simple Icons, CC0): the square in the text's colour, "in" cut out of it. */
function LinkedInMark() {
  return (
    <svg className="team-card-mark" viewBox="0 0 24 24" aria-hidden="true">
      <path
        fill="currentColor"
        d="M20.45 20.45h-3.56v-5.57c0-1.33-.03-3.04-1.85-3.04-1.85 0-2.14 1.45-2.14 2.94v5.67H9.34V9h3.42v1.56h.05c.48-.9 1.64-1.85 3.37-1.85 3.6 0 4.27 2.37 4.27 5.46v6.28ZM5.34 7.43a2.06 2.06 0 1 1 0-4.13 2.06 2.06 0 0 1 0 4.13ZM7.12 20.45H3.56V9h3.56v11.45ZM22.22 0H1.77C.79 0 0 .77 0 1.73v20.54C0 23.23.79 24 1.77 24h20.45c.98 0 1.78-.77 1.78-1.73V1.73C24 .77 23.2 0 22.22 0Z"
      />
    </svg>
  );
}

function PersonCard({ person }: { person: Person }) {
  const [open, setOpen] = useState(false);
  const bioId = useId();
  return (
    <article
      className="team-card"
      aria-label={person.name}
      data-open={open || undefined}
    >
      <div className="team-card-photo">
        {person.photo && <img src={person.photo} alt="" decoding="async" />}
      </div>
      <div className="team-card-content">
        {/* The arrow on a touch screen (the whole black part answers); with a mouse the card
            opens when pointed at, and the arrow shows only to the keyboard. */}
        <button
          type="button"
          className="team-card-toggle"
          aria-expanded={open}
          aria-controls={bioId}
          aria-label={`Opis: ${person.name}`}
          onClick={() => setOpen((value) => !value)}
        >
          <svg viewBox="0 0 15 12" aria-hidden="true">
            <path
              d="M1.5 3.75 7.5 9l6-5.25"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.6"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
        </button>
        {/* Laid out as the open card (the avatar, the name beside it, the description), so that
            opening it moves and fades parts and never lays the card out again (team.css). */}
        <div className="team-card-info">
          <div className="team-card-avatar" aria-hidden="true">
            {person.photo ? (
              <img src={person.photo} alt="" decoding="async" />
            ) : (
              <span>{initials(person.name)}</span>
            )}
          </div>
          <div className="team-card-details">
            <h3>{person.name}</h3>
            <p>{bindShortWords(person.role)}</p>
          </div>
          {/* The name and the role as the closed card shows them, across its whole width. */}
          <div className="team-card-label" aria-hidden="true">
            <p className="team-card-label-name">{person.name}</p>
            <p>{bindShortWords(person.role)}</p>
          </div>
        </div>
        <div className="team-card-bio" id={bioId}>
          <p>{bindShortWords(person.bio)}</p>
        </div>
      </div>
      {/* At the foot of the card whether open or not: it stays put while the card opens. */}
      {person.linkedin && (
        <a
          className="team-card-connect"
          href={person.linkedin}
          target="_blank"
          rel="noopener noreferrer"
        >
          <LinkedInMark />
          Połącz się z {person.withName}
        </a>
      )}
    </article>
  );
}

export default function TeamPage() {
  // "Poznaj zespół" glides to the panel (instantly with less motion: CSS scroll-behavior).
  function toTeam(event: MouseEvent<HTMLAnchorElement>) {
    const list = document.getElementById('zespol-lista');
    if (!list) return;
    event.preventDefault();
    list.scrollIntoView({ block: 'start' });
  }
  return (
    <div className="showcase team-page">
      <RootMark has="team-page" />
      <section className="team-hero" aria-labelledby="team-title">
        <div className="team-hero-main">
          <p className="showcase-badge">
            <span>Nasz zespół</span>
          </p>
          <h1 id="team-title" className="showcase-title">
            Kod piszemy razem. Tak samo budujemy CodeLobby.
          </h1>
        </div>
        <div className="team-hero-aside">
          <p>
            Tu pojawi się krótki opis zespołu: kim jesteśmy, skąd się wzięło
            CodeLobby i co razem budujemy.
          </p>
          <a
            className="codelobby-button button--primary team-hero-button"
            href="#zespol-lista"
            onClick={toTeam}
          >
            Poznaj zespół
          </a>
        </div>
      </section>

      <section
        className="team-section"
        id="zespol-lista"
        aria-labelledby="team-list-title"
      >
        {/* The frame the panel unfolds in on entering the page (showcase.css). */}
        <ShowcaseReveal>
          <div className="showcase-panel">
            <p className="showcase-eyebrow">Ludzie stojący za CodeLobby</p>
            <h2 id="team-list-title">
              <span className="showcase-muted">Nasz</span> zespół
            </h2>
            <div className="team-grid">
              <div className="team-row">
                {firstRow.map((person) => (
                  <PersonCard key={person.name} person={person} />
                ))}
              </div>
              <div className="team-row">
                {nextRows.map((person) => (
                  <PersonCard key={person.name} person={person} />
                ))}
              </div>
            </div>
          </div>
        </ShowcaseReveal>
      </section>
    </div>
  );
}
