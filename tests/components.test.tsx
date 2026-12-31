import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { Button } from '../src/shared/components/Button';
import { FormField } from '../src/shared/components/FormField';
import { Alert } from '../src/shared/components/Alert';
import { LoadingIndicator } from '../src/shared/components/LoadingIndicator';
import { EmptyState } from '../src/shared/components/EmptyState';
import { ErrorState } from '../src/shared/components/ErrorState';
import { ErrorBoundary } from '../src/app/ErrorBoundary';
import { reloadOnce, reloadPage } from '../src/app/reloadPage';

describe('shared components', () => {
  it('does not submit a form unless explicitly requested', async () => {
    const submit = vi.fn((event: React.SubmitEvent<HTMLFormElement>) =>
      event.preventDefault(),
    );
    render(
      <form onSubmit={submit}>
        <Button>Zapisz</Button>
      </form>,
    );
    await userEvent
      .setup()
      .click(screen.getByRole('button', { name: 'Zapisz' }));
    expect(submit).not.toHaveBeenCalled();
  });

  it('supports explicit submit buttons', async () => {
    const submit = vi.fn((event: React.SubmitEvent<HTMLFormElement>) =>
      event.preventDefault(),
    );
    render(
      <form onSubmit={submit}>
        <Button type="submit">Wyślij</Button>
      </form>,
    );
    await userEvent
      .setup()
      .click(screen.getByRole('button', { name: 'Wyślij' }));
    expect(submit).toHaveBeenCalledOnce();
  });

  it.each([{ disabled: true }, { loading: true }])(
    'prevents interaction while %o',
    async (props) => {
      const action = vi.fn();
      render(
        <Button {...props} onClick={action}>
          Zapisz
        </Button>,
      );
      const button = screen.getByRole('button');
      expect(button).toBeDisabled();
      await userEvent.setup().click(button);
      expect(action).not.toHaveBeenCalled();
    },
  );

  it('provides a loading label and busy state', () => {
    render(
      <Button loading loadingLabel="Zapisywanie…">
        Zapisz
      </Button>,
    );
    expect(
      screen.getByRole('button', { name: 'Zapisywanie…' }),
    ).toHaveAttribute('aria-busy', 'true');
  });

  it('connects the field label, hint, error and external description', async () => {
    render(
      <>
        <span id="external">Wymagane pole.</span>
        <FormField
          label="Email"
          hint="Użyj adresu kontaktowego."
          error="Podaj poprawny email."
          aria-describedby="external"
          type="email"
          required
        />
      </>,
    );
    const input = screen.getByRole('textbox', { name: 'Email' });
    expect(input).toHaveAccessibleDescription(
      'Wymagane pole. Użyj adresu kontaktowego. Podaj poprawny email.',
    );
    expect(input).toHaveAttribute('aria-invalid', 'true');
    expect(input).toBeRequired();
    await userEvent.setup().type(input, 'test@example.com');
    expect(input).toHaveValue('test@example.com');
  });

  it('says an error aloud only when it comes while one is in the field', async () => {
    const user = userEvent.setup();
    const { rerender } = render(<FormField label="E-mail" />);
    const field = screen.getByLabelText('E-mail');
    await user.click(field);
    // There before the words, as a screen reader needs it.
    expect(screen.getByRole('alert')).toHaveTextContent('');
    rerender(<FormField label="E-mail" error="Wpisz adres." />);
    expect(screen.getByRole('alert')).toHaveTextContent('Wpisz adres.');
    // Come to with the error already there: it is read with the field, not twice.
    await user.tab();
    expect(screen.queryByRole('alert')).toBeNull();
    await user.click(field);
    expect(screen.queryByRole('alert')).toBeNull();
    expect(field).toHaveAccessibleDescription('Wpisz adres.');
  });

  it('assigns independent IDs to repeated fields', () => {
    render(
      <>
        <FormField label="Pierwszy" />
        <FormField label="Drugi" id="custom-id" />
      </>,
    );
    expect(screen.getByLabelText('Drugi')).toHaveAttribute('id', 'custom-id');
    expect(screen.getByLabelText('Pierwszy').id).not.toBe('custom-id');
  });

  it('removes validation feedback when the error is cleared', () => {
    const { rerender } = render(
      <FormField label="Email" error="Niepoprawny adres." />,
    );
    rerender(<FormField label="Email" />);
    expect(screen.getByLabelText('Email')).not.toHaveAttribute('aria-invalid');
    expect(screen.getByLabelText('Email')).not.toHaveAttribute(
      'aria-describedby',
    );
    expect(screen.queryByText('Niepoprawny adres.')).not.toBeInTheDocument();
  });

  it('announces dynamic error alerts and loading status', () => {
    render(
      <>
        <Alert title="Nie udało się zapisać" variant="error" announce>
          Spróbuj ponownie.
        </Alert>
        <LoadingIndicator label="Pobieranie profilu…" />
      </>,
    );
    expect(screen.getByRole('alert')).toHaveTextContent(
      'Nie udało się zapisać',
    );
    expect(screen.getByRole('status')).toHaveTextContent('Pobieranie profilu…');
  });

  it('does not make static information an unsolicited live announcement', () => {
    render(<Alert title="W przygotowaniu">Wróć później.</Alert>);
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
    expect(screen.queryByRole('status')).not.toBeInTheDocument();
  });

  it('allows the caller to provide an empty-state action', async () => {
    const action = vi.fn();
    render(
      <EmptyState
        title="Brak wyników"
        description="Zmień filtry."
        action={<Button onClick={action}>Wyczyść filtry</Button>}
      />,
    );
    expect(
      screen.getByRole('heading', { name: 'Brak wyników' }),
    ).toBeInTheDocument();
    await userEvent
      .setup()
      .click(screen.getByRole('button', { name: 'Wyczyść filtry' }));
    expect(action).toHaveBeenCalledOnce();
  });

  it('offers retry only when a recovery action is available', async () => {
    const retry = vi.fn();
    const { rerender } = render(<ErrorState onRetry={retry} />);
    await userEvent
      .setup()
      .click(screen.getByRole('button', { name: 'Spróbuj ponownie' }));
    expect(retry).toHaveBeenCalledOnce();
    rerender(<ErrorState />);
    expect(screen.queryByRole('button')).not.toBeInTheDocument();
  });
});

vi.mock('../src/app/reloadPage', async (original) => {
  const real = await original<typeof import('../src/app/reloadPage')>();
  return { ...real, reloadOnce: vi.fn(() => false), reloadPage: vi.fn() };
});

describe('render error recovery', () => {
  it('loads the page anew by itself, without a word, when a new version has taken its code away', () => {
    const consoleError = vi
      .spyOn(console, 'error')
      .mockImplementation(() => {});
    vi.mocked(reloadOnce).mockReturnValueOnce(true);
    function Content(): never {
      throw new TypeError(
        'Failed to fetch dynamically imported module: /assets/a.js',
      );
    }
    try {
      render(
        <ErrorBoundary>
          <Content />
        </ErrorBoundary>,
      );
      expect(reloadOnce).toHaveBeenCalledTimes(1);
      expect(screen.queryByText('Coś poszło nie tak')).toBeNull();
    } finally {
      consoleError.mockRestore();
    }
  });

  it('asks before another time, and always has a way out', async () => {
    const consoleError = vi
      .spyOn(console, 'error')
      .mockImplementation(() => {});
    let shouldThrow = true;
    function Content() {
      if (shouldThrow)
        throw new TypeError(
          'Failed to fetch dynamically imported module: /assets/a.js',
        );
      return <p>Widok działa.</p>;
    }
    try {
      render(
        <ErrorBoundary>
          <Content />
        </ErrorBoundary>,
      );
      expect(
        screen.getByRole('link', { name: 'Strona główna' }),
      ).toHaveAttribute('href', '/');
      shouldThrow = false;
      await userEvent
        .setup()
        .click(screen.getByRole('button', { name: 'Spróbuj ponownie' }));
      // The page is asked for anew, not only drawn again: that would show the content here, but in a
      // browser it would fail for good.
      expect(reloadPage).toHaveBeenCalledTimes(1);
      expect(
        screen.getByRole('heading', { name: 'Coś poszło nie tak' }),
      ).toBeInTheDocument();
      expect(screen.queryByText('Widok działa.')).toBeNull();
    } finally {
      consoleError.mockRestore();
    }
  });

  it('hides technical errors and can recover after a transient failure', async () => {
    const consoleError = vi
      .spyOn(console, 'error')
      .mockImplementation(() => {});
    let shouldThrow = true;
    function Content() {
      if (shouldThrow) throw new Error('PRIVATE_INTERNAL_DETAILS');
      return <p>Widok działa.</p>;
    }
    try {
      render(
        <ErrorBoundary>
          <Content />
        </ErrorBoundary>,
      );
      expect(
        screen.getByRole('heading', { name: 'Coś poszło nie tak' }),
      ).toBeInTheDocument();
      expect(
        screen.queryByText(/PRIVATE_INTERNAL_DETAILS/),
      ).not.toBeInTheDocument();
      shouldThrow = false;
      await userEvent
        .setup()
        .click(screen.getByRole('button', { name: 'Spróbuj ponownie' }));
      expect(screen.getByText('Widok działa.')).toBeInTheDocument();
    } finally {
      consoleError.mockRestore();
    }
  });
});
