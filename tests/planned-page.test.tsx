import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { describe, expect, it } from 'vitest';
import { PlannedPage } from '../src/app/pages/PlannedPage';

describe('the page that will explain the method', () => {
  it('has the part the ranking links to', () => {
    render(
      <MemoryRouter
        initialEntries={['/dlaczego-codelobby#jak-mierzymy-wydajnosc']}
      >
        <PlannedPage
          title="Dlaczego CodeLobby?"
          sections={[
            { id: 'jak-mierzymy-wydajnosc', title: 'Jak mierzymy wydajność' },
          ]}
        />
      </MemoryRouter>,
    );
    expect(
      screen.getByRole('heading', { name: 'Jak mierzymy wydajność' })
        .parentElement,
    ).toHaveAttribute('id', 'jak-mierzymy-wydajnosc');
  });
});
