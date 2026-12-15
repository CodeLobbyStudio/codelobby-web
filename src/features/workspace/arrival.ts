/**
 * When an answer of the server came, by the page's own clock. What says "the server's time is now"
 * (a task with the end of its session) is true at that moment, not when the page that shows it is
 * made: fetched ahead of its page, it would otherwise give the session a few seconds too many.
 */
const arrivals = new WeakMap<object, number>();

export function noteArrival<T extends object>(answer: T) {
  arrivals.set(answer, performance.now());
  return answer;
}

export const arrivalOf = (answer: object) => arrivals.get(answer);
