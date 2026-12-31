import { act, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { Devices } from '../src/app/pages/profile/Devices';
import type { Device } from '../src/features/auth/api/devicesApi';
import {
  knownDevices,
  rememberDevices,
} from '../src/features/auth/devicesAhead';

const { list, signOut } = vi.hoisted(() => ({
  list: vi.fn<() => Promise<unknown>>(),
  signOut: vi.fn<(id: number, signal: AbortSignal) => Promise<unknown>>(),
}));
vi.mock('../src/features/auth/api/devicesApi', () => ({
  devicesApi: { list, signOut },
}));
vi.mock('../src/features/auth/session', () => ({
  session: { getCurrentUser: () => ({ id: 7 }) },
}));

const devices = (count: number): Device[] =>
  Array.from({ length: count }, (_, index) => ({
    id: index + 1,
    device: `Przeglądarka ${index + 1}`,
    lastUsedAt: '2026-12-30T10:00:00Z',
    current: index === 0,
  }));
const open = () =>
  render(
    <MemoryRouter>
      <Devices />
    </MemoryRouter>,
  );
const names = () =>
  screen.queryAllByText(/^Przeglądarka \d+$/).map((row) => row.textContent);

beforeEach(() => {
  rememberDevices(-1, []);
  list.mockReset();
  signOut.mockReset().mockResolvedValue(true);
});

describe('„Zalogowane urządzenia”', () => {
  it('keeps the place of the first row until the list comes', async () => {
    let come: (list: Device[]) => void = () => undefined;
    list.mockReturnValue(new Promise((go) => (come = go)));
    const { container } = open();
    expect(
      container.querySelector('.profile-device-coming .profile-row'),
    ).not.toBeNull();
    await act(async () => come(devices(2)));
    expect(container.querySelector('.profile-device-coming')).toBeNull();
    expect(names()).toHaveLength(2);
  });

  it('opens with the list read before, and only for the same person', () => {
    list.mockReturnValue(new Promise(() => {}));
    rememberDevices(7, devices(3));
    open();
    expect(names()).toHaveLength(3);
    expect(knownDevices(8)).toBeUndefined();
  });

  it('shows five of many, the rest when asked', async () => {
    list.mockResolvedValue(devices(9));
    open();
    const more = await screen.findByRole('button', {
      name: 'Pokaż pozostałe (4)',
    });
    expect(names()).toHaveLength(5);
    await userEvent.click(more);
    expect(names()).toHaveLength(9);
    expect(screen.queryByRole('button', { name: /pozostałe/ })).toBeNull();
  });

  it('asks before a device is signed out, and „Anuluj” leaves it be', async () => {
    list.mockResolvedValue(devices(3));
    open();
    await userEvent.click(
      await screen.findByRole('button', { name: 'Wyloguj: Przeglądarka 2' }),
    );
    const question = screen.getByRole('dialog', {
      name: 'Wylogować to urządzenie?',
    });
    expect(question).toHaveTextContent('Przeglądarka 2');
    expect(signOut).not.toHaveBeenCalled();
    await userEvent.click(
      within(question).getByRole('button', { name: 'Anuluj' }),
    );
    expect(screen.queryByRole('dialog')).toBeNull();
    expect(signOut).not.toHaveBeenCalled();
    expect(names()).toHaveLength(3);
  });

  it('signs it out once confirmed, and says so in the question when that fails', async () => {
    list.mockResolvedValue(devices(3));
    signOut.mockRejectedValueOnce(new Error('bez sieci'));
    open();
    await userEvent.click(
      await screen.findByRole('button', { name: 'Wyloguj: Przeglądarka 2' }),
    );
    const question = screen.getByRole('dialog');
    const yes = () => within(question).getByRole('button', { name: 'Wyloguj' });
    await userEvent.click(yes());
    expect(await within(question).findByRole('alert')).toHaveTextContent(
      'Nie udało się wylogować tego urządzenia.',
    );
    expect(names()).toHaveLength(3);
    await userEvent.click(yes());
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
    expect(signOut).toHaveBeenLastCalledWith(2, expect.anything());
    expect(names()).toEqual(['Przeglądarka 1', 'Przeglądarka 3']);
    expect(screen.getByRole('status')).toHaveTextContent(
      'Wylogowano: Przeglądarka 2.',
    );
  });

  it('does not hide a single one behind a button', async () => {
    list.mockResolvedValue(devices(6));
    open();
    await screen.findByText('Przeglądarka 6');
    expect(screen.queryByRole('button', { name: /pozostałe/ })).toBeNull();
  });
});
