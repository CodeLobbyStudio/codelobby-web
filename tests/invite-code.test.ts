import { expect, it } from 'vitest';
import {
  codeInText,
  joinCode,
  neverInCode,
} from '../src/features/lobby/inviteCode';

it('reads the code itself and a link to the join page', () => {
  expect(joinCode(' k7q2m4pz ')).toBe('k7q2m4pz');
  expect(joinCode('https://codelobby.pl/lobbies/join?code=K7Q2M4PZ')).toBe(
    'K7Q2M4PZ',
  );
  expect(joinCode('https://codelobby.pl/lobbies/17?code=K7Q2M4PZ')).toBeNull();
  expect(joinCode('K7Q2')).toBeNull();
});

it.each([
  ['K7Q2 M4PZ', 'K7Q2M4PZ'],
  ['k7q2-m4pz\n', 'k7q2m4pz'],
  ['Wejdź: https://codelobby.pl/lobbies/join?code=K7Q2M4PZ.', 'K7Q2M4PZ'],
  ['Wejdź: codelobby.pl/lobbies/join?x=1&code=k7q2m4pz o 10', 'k7q2m4pz'],
  ['Kod do lobby: K7Q2-M4PZ, zaczynamy o 10', 'K7Q2M4PZ'],
  ['kod: k7q2m4pz', 'k7q2m4pz'],
  ['k7q2m4pz, robimy zadanie1', 'k7q2m4pz'],
])('finds the code in a pasted text: %s', (text, code) => {
  expect(codeInText(text)).toBe(code);
});

it.each([
  'K7Q2',
  'https://example.com/zaproszenie',
  'https://example.com/k7q2m4pz',
  'Wejdź do lobby, robimy zadanie1',
  // The field itself makes the code of it: what it takes first are its two fours.
  'k7q2 m4pz, zadanie1',
  // An ordinary word of eight letters, and two codes to choose from.
  'Dzisiaj zadanie z algorytmów',
  'K7Q2M4PZ albo ABCD2345',
  // A part of something longer.
  'K7Q2M4PZX9',
])('leaves alone what is not clearly one code: %s', (text) => {
  expect(codeInText(text)).toBeUndefined();
});

it('knows the characters no code has', () => {
  expect(neverInCode.test('K7o')).toBe(true);
  expect(neverInCode.test('ABCDEFGHJKMNPQRSTUVWXYZ23456789')).toBe(false);
});
