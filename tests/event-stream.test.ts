import { expect, it, vi } from 'vitest';
import {
  eventStreamParser,
  type StreamEvent,
} from '../src/shared/api/eventStream';

function parse(chunks: string[]) {
  const events: StreamEvent[] = [];
  const retries: number[] = [];
  const comments: string[] = [];
  const parser = eventStreamParser({
    onEvent: (event) => events.push(event),
    onRetry: (ms) => retries.push(ms),
    onComment: (text) => comments.push(text),
  });
  for (const chunk of chunks) parser.push(chunk);
  return { events, retries, comments };
}

const lobbyEvent = 'event: lobby\nid: 7\ndata: {"lobbyId":17,"version":7}\n\n';

it('puts together an event split across chunks in the middle of lines', () => {
  const text = lobbyEvent;
  const whole = parse([text]).events;
  expect(whole).toEqual([
    { type: 'lobby', id: '7', data: '{"lobbyId":17,"version":7}' },
  ]);
  // Every split point, including inside "data:" and between the two final newlines.
  for (let cut = 1; cut < text.length; cut++) {
    expect(parse([text.slice(0, cut), text.slice(cut)]).events).toEqual(whole);
  }
  expect(parse([...text]).events).toEqual(whole);
});

it('reads several events from one chunk and keeps the last id for later events', () => {
  const { events } = parse([
    'event: lobby\nid: 3\ndata: {"version":3}\n\ndata: a\ndata: b\n\nevent: lobby\ndata: {"version":4}\n\n',
  ]);
  expect(events).toEqual([
    { type: 'lobby', id: '3', data: '{"version":3}' },
    { type: 'message', id: '3', data: 'a\nb' },
    { type: 'lobby', id: '3', data: '{"version":4}' },
  ]);
});

it('accepts CRLF and CR line endings, also when CR and LF arrive apart', () => {
  const crlf = lobbyEvent.replaceAll('\n', '\r\n');
  const expected = parse([lobbyEvent]).events;
  expect(parse([crlf]).events).toEqual(expected);
  const cut = crlf.indexOf('\r') + 1;
  expect(parse([crlf.slice(0, cut), crlf.slice(cut)]).events).toEqual(expected);
  expect(parse([lobbyEvent.replaceAll('\n', '\r')]).events).toEqual(expected);
});

it('ignores comments, unknown fields and events without data, and reports retry', () => {
  const { events, retries, comments } = parse([
    '\uFEFF: ping\n\nretry: 3000\nretry: soon\nfoo: bar\nevent: lobby\n\n',
    ':\n',
    'data\n\n',
  ]);
  expect(comments).toEqual(['ping', '']);
  expect(retries).toEqual([3000]);
  // "event: lobby" alone is no event; a bare "data" line is one with empty data.
  expect(events).toEqual([{ type: 'message', id: '', data: '' }]);
});

it('drops an event the stream ended in the middle of', () => {
  const onEvent = vi.fn();
  const parser = eventStreamParser({ onEvent });
  parser.push('event: lobby\ndata: {"version":9}\n');
  expect(onEvent).not.toHaveBeenCalled();
});
