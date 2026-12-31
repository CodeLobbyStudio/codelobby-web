/** One dispatched server-sent event. */
export type StreamEvent = {
  /** The `event:` field, "message" when the server sent none. */
  type: string;
  /** The `data:` lines joined with "\n". */
  data: string;
  /** The last `id:` seen on the stream so far (it carries over to later events). */
  id: string;
};

/**
 * An incremental text/event-stream parser following the HTML standard: give it decoded text
 * in chunks of any size (a chunk may end in the middle of a line or between CR and LF) and it
 * calls back once per complete event. Comments (`: ping`) reach onComment, `retry:` with a
 * whole number of milliseconds reaches onRetry, and unknown fields are ignored. An event
 * still unfinished when the stream ends is dropped, as browsers do.
 */
export function eventStreamParser(handlers: {
  onEvent: (event: StreamEvent) => void;
  onRetry?: (ms: number) => void;
  onComment?: (text: string) => void;
}) {
  let line = '';
  let start = true;
  let afterCarriageReturn = false;
  let type = '';
  let data: string[] = [];
  let id = '';

  function dispatch() {
    if (data.length) {
      handlers.onEvent({ type: type || 'message', data: data.join('\n'), id });
    }
    type = '';
    data = [];
  }

  function field(text: string) {
    if (text === '') return dispatch();
    if (text.startsWith(':')) return handlers.onComment?.(text.slice(1).trim());
    const colon = text.indexOf(':');
    const name = colon < 0 ? text : text.slice(0, colon);
    let value = colon < 0 ? '' : text.slice(colon + 1);
    if (value.startsWith(' ')) value = value.slice(1);
    if (name === 'event') type = value;
    else if (name === 'data') data.push(value);
    else if (name === 'id' && !value.includes('\0')) id = value;
    else if (name === 'retry' && /^\d+$/.test(value))
      handlers.onRetry?.(Number(value));
  }

  return {
    push(chunk: string) {
      let text = chunk;
      if (start && text) {
        start = false;
        if (text.startsWith('\uFEFF')) text = text.slice(1);
      }
      let from = 0;
      for (let index = 0; index < text.length; index++) {
        const char = text[index];
        if (afterCarriageReturn) {
          afterCarriageReturn = false;
          if (char === '\n') {
            from = index + 1;
            continue;
          }
        }
        if (char === '\n' || char === '\r') {
          field(line + text.slice(from, index));
          line = '';
          afterCarriageReturn = char === '\r';
          from = index + 1;
        }
      }
      line += text.slice(from);
    },
  };
}
