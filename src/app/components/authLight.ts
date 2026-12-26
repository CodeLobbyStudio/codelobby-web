/*
 * The soft light behind the sign-in screens, pixel by pixel (see AuthBackdrop.tsx for why it is not a
 * CSS gradient). Only numbers here: it is counted on another thread where the browser can
 * (authBackdrop.worker.ts), and on the page's own where it cannot.
 */

/** The page colour (--page). */
const PAGE = [8, 9, 10] as const;
/** At the centre: white at 6/255 over the page (auth-light.png has the same). */
const PEAK_ALPHA = 6 / 255;
/** The Gaussian's width, in radii. */
const SIGMA = 0.4;
/** Where the light ends, in radii: there it is below 0.1 % of one level. */
const REACH = 1.6;
/** The centre: halfway across, 36 % down. */
const CENTRE_Y = 0.36;
const STEPS = 2048;

/** The radii in CSS pixels, as --auth-glow-rx and --auth-glow-ry. */
function glowRadii(viewportWidth: number, height: number) {
  const clamp = (min: number, value: number, max: number) =>
    Math.min(Math.max(min, value), max);
  return {
    rx: clamp(512, 0.15 * viewportWidth + 250, 1000),
    ry: clamp(400, 0.25 * height + 130, 520),
  };
}

function toLinear(channel: number) {
  const c = channel / 255;
  return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
}
function fromLinear(value: number) {
  const c =
    value <= 0.0031308 ? value * 12.92 : 1.055 * value ** (1 / 2.4) - 0.055;
  return c * 255;
}
function toOklab([r, g, b]: readonly number[]) {
  const [lr, lg, lb] = [toLinear(r), toLinear(g), toLinear(b)];
  const l = Math.cbrt(
    0.4122214708 * lr + 0.5363325363 * lg + 0.0514459929 * lb,
  );
  const m = Math.cbrt(
    0.2119034982 * lr + 0.6806995451 * lg + 0.1073969566 * lb,
  );
  const s = Math.cbrt(
    0.0883024619 * lr + 0.2817188376 * lg + 0.6299787005 * lb,
  );
  return [
    0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s,
    1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s,
    0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s,
  ];
}
function fromOklab([L, a, b]: readonly number[]) {
  const l = (L + 0.3963377774 * a + 0.2158037573 * b) ** 3;
  const m = (L - 0.1055613458 * a - 0.0638541728 * b) ** 3;
  const s = (L - 0.0894841775 * a - 1.291485548 * b) ** 3;
  return [
    fromLinear(4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s),
    fromLinear(-1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s),
    fromLinear(-0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s),
  ];
}

/**
 * For each squared distance, from the centre to REACH: the colour (0–255, not rounded), and how
 * much of the second noise to add (1 in the light; fading to 0 where it is barely above the page,
 * so that the grain has no edge there). Made when first needed, not as the site's code is read.
 */
let rampMade: Float32Array | undefined;
function rampOfLight() {
  if (rampMade) return rampMade;
  const page = toOklab(PAGE);
  const peak = toOklab(PAGE.map((c) => c + (255 - c) * PEAK_ALPHA));
  const table = new Float32Array(STEPS * 4);
  for (let i = 0; i < STEPS; i++) {
    const distanceSquared = (i / STEPS) * REACH * REACH;
    const w = Math.exp(-distanceSquared / (2 * SIGMA * SIGMA));
    const rgb = fromOklab(page.map((p, k) => p + (peak[k] - p) * w));
    table.set([...rgb, Math.min(1, w * 6)], i * 4);
  }
  return (rampMade = table);
}

/**
 * The light for a canvas of this size, one canvas pixel per CSS pixel: `data` is its picture (RGBA),
 * filled by `more`, which paints rows until all are done (it then says true) or until `stop` says
 * so, asked every 8 rows.
 *
 * One CSS pixel, not one device pixel: on a 2× or 3× screen the page's slight blur (filter:
 * blur(0.28px) on :root) would average finer noise away and the bands would come back; and the
 * picture needs DPR² times less memory. The canvas is enlarged without smoothing (pixelated).
 */
export function lightPainter(
  width: number,
  height: number,
  viewportWidth: number,
) {
  const ramp = rampOfLight();
  const data = new Uint8ClampedArray(width * height * 4);
  // Everything the light does not reach: the page colour itself.
  new Uint32Array(data.buffer).fill(
    (255 << 24) | (PAGE[2] << 16) | (PAGE[1] << 8) | PAGE[0],
  );
  const { rx, ry } = glowRadii(viewportWidth, height);
  const reachX = rx * REACH;
  const reachY = ry * REACH;
  const cx = width / 2;
  const cy = height * CENTRE_Y;
  // Each column's share of the (squared, scaled) distance, and its noise key, computed once.
  const across = new Float32Array(width);
  const columnKey = new Int32Array(width);
  for (let x = 0; x < width; x++) {
    const dx = (x + 0.5 - cx) / reachX;
    across[x] = dx * dx * STEPS;
    columnKey[x] = Math.imul(x, 0x8da6b343);
  }
  let y = Math.max(0, Math.floor(cy - reachY));
  const bottom = Math.min(height, Math.ceil(cy + reachY));
  const row = () => {
    const dy = (y + 0.5 - cy) / reachY;
    const rest = 1 - dy * dy;
    if (rest <= 0) return;
    const down = dy * dy * STEPS;
    const rowKey = Math.imul(y, 0xd8163841);
    const half = reachX * Math.sqrt(rest);
    const left = Math.max(0, Math.floor(cx - half));
    const right = Math.min(width, Math.ceil(cx + half));
    let index = (y * width + left) * 4;
    for (let x = left; x < right; x++, index += 4) {
      const step = (across[x] + down) | 0;
      if (step >= STEPS) continue;
      // Rounded with triangular noise (two uniform ones): its strength does not depend on the
      // level, so the old bands do not show even in the grain. The same for R, G and B: no
      // coloured grain.
      let hash = columnKey[x] ^ rowKey;
      hash = Math.imul(hash ^ (hash >>> 16), 0x85ebca6b);
      hash = Math.imul(hash ^ (hash >>> 13), 0xc2b2ae35);
      hash ^= hash >>> 16;
      const at = step * 4;
      const noise =
        (hash & 0xffff) / 65536 -
        0.5 +
        ((hash >>> 16) / 65536 - 0.5) * ramp[at + 3];
      data[index] = ramp[at] + noise;
      data[index + 1] = ramp[at + 1] + noise;
      data[index + 2] = ramp[at + 2] + noise;
    }
  };
  return {
    data,
    more(stop: () => boolean) {
      while (y < bottom) {
        for (let n = 0; n < 8 && y < bottom; n++, y++) row();
        if (stop()) break;
      }
      return y >= bottom;
    },
  };
}
