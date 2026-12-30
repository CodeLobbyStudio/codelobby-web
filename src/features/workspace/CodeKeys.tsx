import { Icon } from '../../shared/components/Icon';

/** What a program is full of and a phone's keyboard hides behind two more taps, the most used first. */
const signs = [...'{}();[]=".,<>+-*/!&|:?%'] as const;

const names: Record<string, string> = {
  '{': 'klamra otwierająca',
  '}': 'klamra zamykająca',
  '(': 'nawias otwierający',
  ')': 'nawias zamykający',
  ';': 'średnik',
  '[': 'nawias kwadratowy otwierający',
  ']': 'nawias kwadratowy zamykający',
  '=': 'znak równości',
  '"': 'cudzysłów',
  '.': 'kropka',
  ',': 'przecinek',
  '<': 'mniejsze niż',
  '>': 'większe niż',
  '+': 'plus',
  '-': 'minus',
  '*': 'gwiazdka',
  '/': 'ukośnik',
  '!': 'wykrzyknik',
  '&': 'ampersand',
  '|': 'kreska pionowa',
  ':': 'dwukropek',
  '?': 'znak zapytania',
  '%': 'procent',
};

/**
 * A row of keys over the phone's keyboard, there while the code is being typed into (phone-workspace.css): the signs of
 * Java, a tab and the arrows, which a phone's keyboard does not have. What a key does goes through the editor just as
 * if it had been typed, so brackets close themselves and the suggestions follow.
 */
export function CodeKeys({
  type,
  command,
}: {
  type: (text: string) => void;
  command: (id: string) => void;
}) {
  return (
    <div
      className="workspace-keys"
      role="toolbar"
      aria-label="Znaki"
      // The code keeps the caret, and the keyboard stays up.
      onMouseDown={(event) => event.preventDefault()}
    >
      <button type="button" onClick={() => command('tab')}>
        Tab
      </button>
      <button
        type="button"
        aria-label="Kursor w lewo"
        onClick={() => command('cursorLeft')}
      >
        <Icon name="arrowLeft" />
      </button>
      <button
        type="button"
        aria-label="Kursor w prawo"
        onClick={() => command('cursorRight')}
      >
        <Icon name="arrowRight" />
      </button>
      {signs.map((sign) => (
        <button
          key={sign}
          type="button"
          aria-label={names[sign]}
          onClick={() => type(sign)}
        >
          {sign}
        </button>
      ))}
      <button type="button" onClick={() => command('undo')}>
        Cofnij
      </button>
    </div>
  );
}
