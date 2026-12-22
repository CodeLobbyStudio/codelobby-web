import { firstReport, type EngineReport } from './firstReport';
import { library } from './library';
import { onceNeeded } from '../../../shared/onceNeeded';

const errorsText = onceNeeded(() => new Intl.PluralRules('pl-PL'));
const errorWord = { one: 'błąd', few: 'błędy', many: 'błędów' } as const;
const writingWord = { show: 'piszę…', visitor: 'piszesz…' } as const;
/** Without asking for grouping: in Polish four digits stand together (8075, but 12 075). */
const number = onceNeeded(() => new Intl.NumberFormat('pl-PL'));
const time = onceNeeded(
  () =>
    new Intl.NumberFormat('pl-PL', {
      minimumFractionDigits: 1,
      maximumFractionDigits: 1,
    }),
);

/** As many names as the panel has room for (home.css). The show never has more; a visitor's own code may. */
const room = 6;

const atFirst = new Set(firstReport.names.map(({ name }) => name));

/** What the engine says of the code. */
export type Engine = {
  report: EngineReport;
};

/** „Co widzi silnik”: the engine's knowledge beside the code, changing with every key. */
export function EngineView({ report }: Engine) {
  const { names, method, errors, writing, ms } = report;
  // The latest stand nearest to the cursor, so those are kept.
  const shown = names.length > room ? names.slice(1 - room) : names;
  const earlier = names.length - shown.length;
  const code = writing
    ? writingWord[writing]
    : errors
      ? `${errors} ${errorWord[errorsText().select(errors) as keyof typeof errorWord] ?? 'błędów'}`
      : 'bez błędów';
  return (
    <aside className="home-engine" aria-label="Co widzi silnik edytora">
      <p className="home-engine-title">Co widzi silnik</p>
      <p>Zmienne w miejscu kursora i ich typy</p>
      <dl
        className="home-engine-names"
        data-empty={names.length ? undefined : ''}
      >
        {earlier > 0 && (
          <div key="earlier" data-earlier="">
            <dt>wcześniejsze</dt>
            <dd>{earlier}</dd>
          </div>
        )}
        {shown.map(({ name, type }, index) => (
          // A new one keeps its row while its name is still being typed.
          <div
            key={atFirst.has(name) ? name : earlier + index}
            data-new={atFirst.has(name) ? undefined : ''}
          >
            <dt>{name}</dt>
            <dd key={type}>{type ?? '…'}</dd>
          </div>
        ))}
      </dl>
      <dl className="home-engine-facts">
        <div>
          <dt>Metoda</dt>
          <dd>{method ? `${method.name} → ${method.returns}` : 'poza nią'}</dd>
        </div>
        <div data-wrong={errors && !writing ? '' : undefined}>
          <dt>Kod</dt>
          <dd key={code}>{code}</dd>
        </div>
      </dl>
      <p className="home-engine-time">
        <strong>
          {ms === undefined ? '…' : time().format(Math.max(0.1, ms))}
          <small>ms</small>
        </strong>
        tyle zajęło policzenie tego od nowa w Twojej przeglądarce
        {`, ze znajomością ${number().format(library.classes)} klas i ${number().format(library.methods)} metod Javy`}
      </p>
    </aside>
  );
}
