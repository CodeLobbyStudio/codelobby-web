import { render } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { bindShortWords, polishText } from '../src/shared/polishText';

describe('Polish typography', () => {
  it('keeps a one-letter word with the next one, one after another too', () => {
    expect(bindShortWords('na której stronie i w jakiej przeglądarce')).toBe(
      'na której stronie i\u00a0w\u00a0jakiej przeglądarce',
    );
    expect(bindShortWords('A potem z kontem')).toBe(
      'A\u00a0potem z\u00a0kontem',
    );
    // Only whole words: "ta" or "oraz" stay as they are.
    expect(bindShortWords('ta oraz')).toBe('ta oraz');
  });

  it('keeps an abbreviation with what it names, and the year with its "r."', () => {
    expect(
      bindShortWords('ul. Komuny Paryskiej, art. 8 ustawy z 2002 r.'),
    ).toBe('ul.\u00a0Komuny Paryskiej, art.\u00a08 ustawy z\u00a02002\u00a0r.');
  });

  it('works through links and keeps "e-mail" whole', () => {
    const { container } = render(
      <p>
        {polishText(
          <>
            Adres e-mail zmienisz w <a href="/profile">swoim profilu</a>.
          </>,
        )}
      </p>,
    );
    expect(container.textContent).toBe(
      'Adres e-mail zmienisz w\u00a0swoim profilu.',
    );
    expect(container.querySelector('span')).toHaveTextContent('e-mail');
    expect(container.querySelector('span')).toHaveStyle({
      whiteSpace: 'nowrap',
    });
    expect(container.querySelector('a')).toHaveAttribute('href', '/profile');
  });
});
