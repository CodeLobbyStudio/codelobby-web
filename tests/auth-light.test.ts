import { afterEach, expect, it, vi } from 'vitest';
import { lightPainter } from '../src/app/components/authLight';
import { breath } from '../src/features/workspace/breath';

afterEach(() => {
  vi.useRealTimers();
});

const pixel = (
  data: Uint8ClampedArray,
  width: number,
  x: number,
  y: number,
) => [...data.subarray((y * width + x) * 4, (y * width + x) * 4 + 4)];

it('paints the sign-in light: the page colour at the edges, a little lighter at its centre', () => {
  const [width, height] = [1440, 900];
  const light = lightPainter(width, height, width);
  expect(light.more(() => false)).toBe(true);
  expect(light.data).toHaveLength(width * height * 4);
  // Out of the light's reach: the page's own colour, opaque.
  for (const [x, y] of [
    [0, 0],
    [width - 1, 0],
    [0, height - 1],
    [width - 1, height - 1],
  ])
    expect(pixel(light.data, width, x!, y!)).toEqual([8, 9, 10, 255]);
  // The centre stands 36 % down: lighter by a few levels only, and never coloured.
  const [r, g, b, a] = pixel(light.data, width, width / 2, 324);
  expect(a).toBe(255);
  expect(r).toBeGreaterThanOrEqual(12);
  expect(r).toBeLessThanOrEqual(16);
  expect(g! - r!).toBe(1);
  expect(b! - r!).toBe(2);
});

it('paints the same picture in slices as in one go', () => {
  const whole = lightPainter(320, 240, 1440);
  whole.more(() => false);
  const sliced = lightPainter(320, 240, 1440);
  let slices = 0;
  while (!sliced.more(() => true)) slices++;
  expect(slices).toBeGreaterThan(10);
  expect(sliced.data).toEqual(whole.data);
});

it('gives the page a breath that no timer holds back', async () => {
  vi.useFakeTimers();
  let came = false;
  void breath().then(() => {
    came = true;
  });
  expect(came).toBe(false);
  await vi.waitFor(() => expect(came).toBe(true));
});
