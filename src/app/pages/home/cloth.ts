/**
 * The mist of the home page's opening: an aurora in the colours of the lobby code, which drifts
 * all the time and gives way to the pointer. It is put together from a few small pictures a frame:
 *
 * 1. the trail: where the pointer has been. What was left a frame ago moves on the way it was
 *    going, sways and thins out; the pointer's newest stretch is laid over it as a soft line;
 * 2. the scene: a plain painting (blue and pink at the top, white below) read through a
 *    slow swell and through folded clouds of noise, lit where the trail is;
 * 3. the threads: the scene drawn out upwards and downwards, twice, longest in the middle;
 * 4. the picture shown, twice the size of those, with a grain too fine to see.
 *
 * All but the last are a quarter of the place's size each way: after the drawing out it looks the
 * same as at full size and costs a sixteenth. The noise is not worked out in every point of every
 * frame but read from a block made once (`noiseShader`): eight readings where there were eight
 * sums of eight corners each, and a shader the graphics card builds in no time.
 */
const vertex = `#version 300 es
in vec2 corner;
out vec2 at;
void main() {
  at = corner * 0.5 + 0.5;
  gl_Position = vec4(corner, 0.0, 1.0);
}`;

const shared = `#version 300 es
precision highp float;
in vec2 at;
out vec4 result;
const float circle = 6.28318530718;
vec2 turned(vec2 v, float by) {
  float c = cos(by), s = sin(by);
  return vec2(v.x * c - v.y * s, v.x * s + v.y * c);
}
`;

/** Kept in a point: the way the trail is going there (x, y) and the root of its strength (z). */
const trailShader = `${shared}
uniform sampler2D before;
uniform vec2 pointer, pointerBefore, place;
uniform float time;

float left(vec2 where) {
  float root = texture(before, where).z;
  return root * root;
}

// A soft line from a point, of some span, towards "along": a little over 1 on it, falling off around.
float stroke(vec2 from, vec2 along, float span, float wide, float soft) {
  vec2 off = (at - from) * vec2(wide, 1.0);
  float reach = clamp(dot(off, along), 0.0, span);
  float away = distance(at * vec2(wide, 1.0), from * vec2(wide, 1.0) + along * reach);
  return (1.0 + soft) * soft / (away + soft);
}

void main() {
  float wide = place.x / place.y;
  vec4 was = texture(before, at);
  float kept = was.z * was.z;
  vec2 heading = was.xy * 2.0 - 1.0;

  vec2 from = at - heading * 0.03 * kept;
  if (kept > 0.0) {
    vec2 sway = from - heading * 0.005;
    sway.x *= wide;
    for (float i = 1.0; i <= 3.0; i++) {
      sway = turned(sway, i / 3.0 * circle);
      sway += 0.004 * vec2(
        cos(i * 6.0 * sway.y + time * 0.02 * heading.x),
        sin(i * 6.0 * sway.x + time * 0.02 * heading.y)
      );
    }
    sway.x /= wide;
    from = mix(from, sway, (1.0 - kept) * 0.25);
  }
  const float next = 0.005;
  float old = (left(from) + left(from + vec2(next, 0.0)) + left(from - vec2(next, 0.0))
    + left(from + vec2(0.0, next)) + left(from - vec2(0.0, next))) / 5.0;
  vec2 way = texture(before, from).xy * 2.0 - 1.0;

  vec2 gone = pointer - pointerBefore;
  float far = length(gone * vec2(wide, 1.0));
  float fresh = 0.0, share = 0.0;
  if (far > 0.001) {
    vec2 along = normalize(gone) * vec2(wide, 1.0);
    float parts = max(6.0, floor(far * 24.0));
    float soft = mix(0.1, 0.7, 0.46 * clamp(far, 0.7, 1.3));
    float each = length(gone) * wide / parts;
    float sum = stroke(pointerBefore, along, 0.0, wide, soft);
    for (float i = 1.0; i <= 16.0; i++) {
      if (i > parts) break;
      sum += stroke(mix(pointerBefore, pointer, (i - 1.0) / parts), along, each, wide, soft);
    }
    fresh = pow(sum / (min(parts, 50.0) + 1.0), 3.7);
    share = clamp(fresh * 1.2 * far, 0.0, 1.0);
    way = normalize(mix(way, normalize(gone * vec2(wide, 1.0)), share) + 1e-5);
  }
  float root = max(sqrt(mix(old, fresh, share)) - 0.01, 0.0);
  result = vec4(way * 0.5 + 0.5, root, 1.0);
}`;

const sceneShader = `${shared}
uniform sampler2D trail;
uniform highp sampler3D noises;
uniform vec2 place, lean;
uniform float time;

// The painting, white where nothing is laid on it. Blue along the top, more of it on the right,
// gone half way down; and pink, which starts in the middle of the top and moves to the right as
// it goes down. Where both lie it is the lavender of the site. Past an edge the painting goes on
// as in a mirror.
vec3 painting(vec2 p) {
  p = 1.0 - abs(mod(p, 2.0) - 1.0);
  float down = 1.0 - p.y;
  float blue = mix(0.18, 0.26, smoothstep(0.5, 1.0, p.x))
    * (1.0 - smoothstep(0.0, mix(0.45, 0.6, p.x), down));
  float off = (p.x - 0.5 - 0.9 * down) / 0.45;
  float pink = 0.125 * exp(-off * off) * (1.0 - smoothstep(0.25, 0.6, down));
  return vec3(0.992, 0.988, 1.0)
    - blue * vec3(1.0, mix(0.48, 0.6, p.x), 0.0)
    - pink * vec3(0.03, 1.0, 0.4);
}

// Eight sizes of noise, each two and a half times finer and turned a little. The finest are finer
// than a point of the picture: they are what gives the mist its grain and its threads.
float cloud(vec2 p, float depth) {
  float sum = 0.0, weight = 0.25;
  for (int size = 0; size < 8; size++) {
    sum += weight * (texture(noises, vec3(p / CELLS_ACROSS, depth / CELLS_DEEP)).r - 0.5) / 0.4;
    p = vec2(p.x * 0.87758 + p.y * 0.47943, p.y * 0.87758 - p.x * 0.47943) * 2.5 + 100.0;
    weight *= 0.75;
  }
  return sum;
}

void main() {
  float whole = place.x / place.y;
  // On a wide screen the painting keeps its proportions and goes on past both its sides.
  float wide = min(whole, WIDEST_SHAPE);
  vec2 at = vec2((at.x - 0.5) * whole / wide + 0.5, at.y);

  // The swell: five turns of a slow wave, half of it taken. Its middle leans after the pointer.
  vec2 middle = vec2(0.5) + (lean - 0.5) * 0.02;
  const float tilt = -0.0837 * circle;
  vec2 wave = turned((at - middle) * vec2(wide, 1.0), tilt);
  for (float i = 1.0; i <= 5.0; i++) {
    wave = turned(wave, i / 5.0 * circle);
    wave.x += 0.17266 * cos(i * 1.53 * wave.y + time * 0.025);
    wave.y += 0.17266 * sin(i * 1.53 * wave.x + time * 0.025);
  }
  wave = turned(wave, -tilt);
  wave.x /= wide;
  vec2 here = mix(at, wave + middle, 0.5);

  // The folds: clouds bent by two other clouds, drifting and changing slowly.
  vec2 q = (here - vec2(0.505459, 0.783358)) * vec2(wide, 1.0) * (4.92 / (wide + 1.0)) * wide;
  q = turned(q, 0.5778 * circle) - vec2(0.0, time * 0.005);
  float depth = 2.5 + time * 0.025;
  vec2 bend = vec2(cloud(q + vec2(1.7, 9.2), depth), cloud(q + vec2(8.2, 1.3), depth));
  float fold = cloud(q + bend, depth) * 0.72;

  float touched = texture(trail, vec2((here.x - 0.5) * wide / whole + 0.5, here.y)).z;
  result = vec4(
    painting(here + fold + bend * 0.36) + 2.5 * touched * touched * vec3(0.6, 0.44, 0.98),
    1.0
  );
}`;

const streakShader = `${shared}
uniform sampler2D picture;
uniform vec2 place;
uniform float reach;

void main() {
  float wide = min(place.x / place.y, WIDEST_SHAPE);
  float far = reach * max(0.0, 1.0 - distance(at, vec2(0.5))) * 0.001 * wide;
  vec3 sum = vec3(0.0);
  float weights = 0.0;
  for (int i = 0; i < 36; i++) {
    float x = float(i) - 17.5;
    float weight = exp(-x * x / 72.0);
    sum += texture(picture, at + vec2(0.0, float(i - 18) * far)).rgb * weight;
    weights += weight;
  }
  result = vec4(sum / weights, 1.0);
}`;

const shownShader = `${shared}
uniform sampler2D picture;

float speck(vec2 p) {
  p = fract(p * vec2(123.34, 456.21));
  p += dot(p, p + 45.32);
  return fract(p.x * p.y);
}

void main() {
  // The grain: without it the soft colours would show steps.
  vec3 mist = texture(picture, at).rgb + (speck(gl_FragCoord.xy) - 0.5) / 255.0;
  // From the middle down it goes out into the page's own colour, before it ends. In a layer of its own over
  // the mist that cost the graphics card one more picture as wide as the screen, every frame.
  float gone = clamp((1.0 - at.y - 0.555) / 0.375, 0.0, 1.0);
  result = vec4(mix(mist, vec3(253.0, 252.0, 255.0) / 255.0, gone), 1.0);
}`;

/**
 * The block of noise, one sheet at a time: smooth noise with a random slope in every corner of
 * every cell, which goes round after so many cells each way, so the block has no seam.
 */
const noiseShader = `${shared}
uniform float sheet;

vec3 slope(vec3 cell) {
  cell = mod(cell, vec3(CELLS_ACROSS, CELLS_ACROSS, CELLS_DEEP));
  cell = fract(cell * vec3(0.1031, 0.1030, 0.0973));
  cell += dot(cell, cell.yxz + 33.33);
  return fract((cell.xxy + cell.yxx) * cell.zyx) * 2.0 - 1.0;
}

void main() {
  vec3 p = vec3(gl_FragCoord.xy / POINTS_ACROSS, (sheet + 0.5) / POINTS_DEEP);
  vec3 cell = floor(p), f = p - cell, s = f * f * (3.0 - 2.0 * f);
  float noise = mix(
    mix(mix(dot(slope(cell), f), dot(slope(cell + vec3(1, 0, 0)), f - vec3(1, 0, 0)), s.x),
      mix(dot(slope(cell + vec3(0, 1, 0)), f - vec3(0, 1, 0)), dot(slope(cell + vec3(1, 1, 0)), f - vec3(1, 1, 0)), s.x), s.y),
    mix(mix(dot(slope(cell + vec3(0, 0, 1)), f - vec3(0, 0, 1)), dot(slope(cell + vec3(1, 0, 1)), f - vec3(1, 0, 1)), s.x),
      mix(dot(slope(cell + vec3(0, 1, 1)), f - vec3(0, 1, 1)), dot(slope(cell + vec3(1, 1, 1)), f - vec3(1, 1, 1)), s.x), s.y),
    s.z);
  result = vec4(noise * 0.4 + 0.5, 0.0, 0.0, 1.0);
}`;

/** The block of noise: cells before it goes round, and points to a cell (across, and deep). */
const cellsAcross = 32;
const cellsDeep = 16;
const pointsAcross = 8;
const pointsDeep = 4;
/** This many times wider than high the mist is drawn as it was made; beyond that it goes on sideways. */
const widestShape = 1.66;
const sized = (shader: string) =>
  shader
    .replaceAll('WIDEST_SHAPE', widestShape.toFixed(1))
    .replaceAll('CELLS_ACROSS', cellsAcross.toFixed(1))
    .replaceAll('CELLS_DEEP', cellsDeep.toFixed(1))
    .replaceAll('POINTS_ACROSS', pointsAcross.toFixed(1))
    .replaceAll('POINTS_DEEP', pointsDeep.toFixed(1));

/** The scene is this many times smaller than the place each way, the picture shown half of that. */
const smaller = 4;
/** On a very wide screen the scene is no wider than this (points). */
const widest = 1000;

/** Frames coming slower than this on average are late (a phone saving its battery has 33 ms, and may)… */
const lateMs = 36;
/** …and slower than this, with all already eased, too late to go on. */
const tooLateMs = 70;
/** The first moment is not judged: the whole page is starting then. */
const settlesMs = 1500;
/** By how much smaller the pictures are then. */
const easierBy = 1.6;
/** The place still for so long, its pictures are made to its very size (ms). */
const restMs = 180;
/** With less motion wanted, the one moment of the drift that is shown (in its own time). */
const stillAt = 240;
/** How often the shaders are asked about before they are simply waited for (a few seconds' worth). */
const maxAsks = 5000;

function programs(gl: WebGL2RenderingContext, fragments: string[]) {
  const corner = gl.createShader(gl.VERTEX_SHADER);
  if (!corner) return null;
  gl.shaderSource(corner, vertex);
  gl.compileShader(corner);
  const made = fragments.map((source) => {
    const program = gl.createProgram();
    const shader = gl.createShader(gl.FRAGMENT_SHADER);
    if (!shader) return program;
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    gl.attachShader(program, corner);
    gl.attachShader(program, shader);
    gl.bindAttribLocation(program, 0, 'corner');
    gl.linkProgram(program);
    return program;
  });
  // A browser that meets these shaders for the first time has to build them. Waited for in one
  // go, that stops the graphics process as well: nothing on screen moves meanwhile, not even the
  // dawn. Asked again and again whether it is done, it goes on drawing.
  // (The extension is turned on only after the link: turned on before it, Chrome does not keep
  // the built program for the next visit. Counted, not timed: a test's clock may stand still.)
  // With fewer than four processors the asking takes the processor the build needs: the wait
  // grows and nothing more is drawn, so there it is waited for as before.
  const built =
    navigator.hardwareConcurrency >= 4 &&
    gl.getExtension('KHR_parallel_shader_compile')?.COMPLETION_STATUS_KHR;
  for (let asked = 0; built && asked < maxAsks; asked++)
    if (made.every((program) => gl.getProgramParameter(program, built))) break;
  return made.every((program) =>
    gl.getProgramParameter(program, gl.LINK_STATUS),
  )
    ? made
    : null;
}

export type Cloth = {
  /** The place the mist fills has this size now. */
  fit: (width: number, height: number) => void;
  /** The pointer: across the place and up from its bottom, each from 0 to 1 (or outside it). */
  move: (x: number, y: number) => void;
  /** The pointer is gone: where it comes back, it does not draw a line from here. */
  leave: () => void;
  /** Whether it is on screen: off it, nothing is drawn. */
  show: (shown: boolean) => void;
  stop: () => void;
};

type Layer = {
  texture: WebGLTexture;
  frame: WebGLFramebuffer;
  width: number;
  height: number;
};

/**
 * Draws the mist on a canvas: on the page's own thread or on another (cloth.worker.ts). Undefined
 * where there is no WebGL 2. `drawn` is told once, with the first picture.
 */
export function makeCloth(
  canvas: HTMLCanvasElement | OffscreenCanvas,
  still: boolean,
  drawn: () => void,
): Cloth | undefined {
  const gl = canvas.getContext('webgl2', {
    alpha: false,
    antialias: false,
    depth: false,
    stencil: false,
    powerPreference: 'low-power',
  }) as WebGL2RenderingContext | null;
  const made =
    gl &&
    programs(gl, [
      trailShader,
      sized(sceneShader),
      sized(streakShader),
      shownShader,
      sized(noiseShader),
    ]);
  if (!gl || !made) return undefined;
  const [
    trailProgram,
    sceneProgram,
    streakProgram,
    shownProgram,
    noiseProgram,
  ] = made as [
    WebGLProgram,
    WebGLProgram,
    WebGLProgram,
    WebGLProgram,
    WebGLProgram,
  ];
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(
    gl.ARRAY_BUFFER,
    new Float32Array([-1, -1, 3, -1, -1, 3]),
    gl.STATIC_DRAW,
  );
  gl.enableVertexAttribArray(0);
  gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
  const places = (program: WebGLProgram, names: string[]) =>
    Object.fromEntries(
      names.map((name) => [name, gl.getUniformLocation(program, name)]),
    );
  const inTrail = places(trailProgram, [
    'pointer',
    'pointerBefore',
    'place',
    'time',
  ]);
  const inScene = places(sceneProgram, ['place', 'lean', 'time']);
  const inStreak = places(streakProgram, ['place', 'reach']);

  // The block of noise, made once, and kept in a place of its own beside the pictures.
  const noises = gl.createTexture();
  gl.activeTexture(gl.TEXTURE1);
  gl.bindTexture(gl.TEXTURE_3D, noises);
  const across = cellsAcross * pointsAcross;
  const deep = cellsDeep * pointsDeep;
  gl.texImage3D(
    gl.TEXTURE_3D,
    0,
    gl.R8,
    across,
    across,
    deep,
    0,
    gl.RED,
    gl.UNSIGNED_BYTE,
    null,
  );
  gl.texParameteri(gl.TEXTURE_3D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_3D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
  const sheets = gl.createFramebuffer();
  gl.bindFramebuffer(gl.FRAMEBUFFER, sheets);
  gl.viewport(0, 0, across, across);
  gl.useProgram(noiseProgram);
  const sheet = gl.getUniformLocation(noiseProgram, 'sheet');
  for (let at = 0; at < deep; at++) {
    gl.framebufferTextureLayer(
      gl.FRAMEBUFFER,
      gl.COLOR_ATTACHMENT0,
      noises,
      0,
      at,
    );
    gl.uniform1f(sheet, at);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  }
  gl.deleteFramebuffer(sheets);
  gl.deleteProgram(noiseProgram);
  gl.activeTexture(gl.TEXTURE0);
  gl.useProgram(sceneProgram);
  gl.uniform1i(gl.getUniformLocation(sceneProgram, 'noises'), 1);
  // The trail keeps more than a byte can hold where it is strong; without such pictures it is cut.
  const exact =
    !!gl.getExtension('EXT_color_buffer_float') ||
    !!gl.getExtension('EXT_color_buffer_half_float');

  const layer = (width: number, height: number, fine = false): Layer => {
    const texture = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, texture);
    gl.texImage2D(
      gl.TEXTURE_2D,
      0,
      fine ? gl.RGBA16F : gl.RGBA8,
      width,
      height,
      0,
      gl.RGBA,
      fine ? gl.HALF_FLOAT : gl.UNSIGNED_BYTE,
      null,
    );
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.MIRRORED_REPEAT);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.MIRRORED_REPEAT);
    const frame = gl.createFramebuffer();
    gl.bindFramebuffer(gl.FRAMEBUFFER, frame);
    gl.framebufferTexture2D(
      gl.FRAMEBUFFER,
      gl.COLOR_ATTACHMENT0,
      gl.TEXTURE_2D,
      texture,
      0,
    );
    // No trail anywhere, going nowhere.
    gl.clearColor(0.5, 0.5, 0, 1);
    gl.clear(gl.COLOR_BUFFER_BIT);
    return { texture, frame, width, height };
  };
  const gone = (old?: Layer) => {
    if (!old) return;
    gl.deleteTexture(old.texture);
    gl.deleteFramebuffer(old.frame);
  };

  let wide = 0;
  let tall = 0;
  /** How many times smaller than the place the scene is now. */
  let by = smaller;
  /** How much is asked of the graphics card: 0 all, 1 smaller pictures, 2 also every other frame, 3 none. */
  let ease = 0;
  let trailNow: Layer | undefined;
  let trailNext: Layer | undefined;
  let scene: Layer | undefined;
  let threads: Layer | undefined;
  let longer: Layer | undefined;
  const layers = () => {
    const width = Math.max(2, Math.round(wide / by));
    const height = Math.max(2, Math.round(tall / by));
    if (scene?.width === width && scene.height === height) return;
    const trail = trailNow;
    for (const old of [trailNext, scene, threads, longer]) gone(old);
    trailNow = layer(width, height, exact);
    trailNext = layer(width, height, exact);
    if (trail) {
      gl.bindFramebuffer(gl.READ_FRAMEBUFFER, trail.frame);
      gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, trailNow.frame);
      gl.blitFramebuffer(
        0,
        0,
        trail.width,
        trail.height,
        0,
        0,
        width,
        height,
        gl.COLOR_BUFFER_BIT,
        gl.LINEAR,
      );
      gone(trail);
    }
    scene = layer(width, height);
    threads = layer(width, height);
    longer = layer(width, height);
    canvas.width = Math.max(2, Math.round((wide / by) * 2));
    canvas.height = Math.max(2, Math.round((tall / by) * 2));
  };

  /** Where the pointer is, where the trail's end follows it to, and the swell's slower lean. */
  const aim = { x: 0.5, y: 0.5 };
  const end = { x: 0.5, y: 0.5 };
  const endBefore = { x: 0.5, y: 0.5 };
  const lean = { x: 0.5, y: 0.5 };
  let away = true;
  let clock = still ? stillAt : 0;
  let frame = 0;
  let before = 0;
  let shown = true;
  let told = false;

  const pass = (program: WebGLProgram, from: Layer, to: Layer | null) => {
    gl.useProgram(program);
    gl.bindTexture(gl.TEXTURE_2D, from.texture);
    gl.bindFramebuffer(gl.FRAMEBUFFER, to?.frame ?? null);
    gl.viewport(0, 0, to?.width ?? canvas.width, to?.height ?? canvas.height);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  };
  const draw = () => {
    if (!scene) return;
    gl.useProgram(trailProgram);
    gl.uniform2f(inTrail.pointer!, end.x, end.y);
    gl.uniform2f(inTrail.pointerBefore!, endBefore.x, endBefore.y);
    gl.uniform2f(inTrail.place!, wide, tall);
    gl.uniform1f(inTrail.time!, clock);
    pass(trailProgram, trailNow!, trailNext!);
    [trailNow, trailNext] = [trailNext, trailNow];
    gl.useProgram(sceneProgram);
    gl.uniform2f(inScene.place!, wide, tall);
    gl.uniform2f(inScene.lean!, lean.x, lean.y);
    gl.uniform1f(inScene.time!, clock);
    pass(sceneProgram, trailNow!, scene);
    gl.useProgram(streakProgram);
    gl.uniform2f(inStreak.place!, wide, tall);
    gl.uniform1f(inStreak.reach!, 3);
    pass(streakProgram, scene, threads!);
    gl.uniform1f(inStreak.reach!, 5.5);
    pass(streakProgram, threads!, longer!);
    pass(shownProgram, longer!, null);
    if (!told) drawn();
    told = true;
  };
  /** Frames seen since the pace was last judged, and how long they took. */
  const pace = { frames: 0, ms: 0, last: 0, from: 0, late: 0 };
  /**
   * On a computer without a proper graphics card (old ones, Linux without its drivers) the mist takes
   * what the page needs to scroll. Late twice in a row, it asks for less, step by step, and at last
   * stands still. Never back again: it would only go to and fro.
   */
  const judge = (now: number) => {
    const ms = now - pace.last;
    pace.last = now;
    pace.from ||= now;
    // The page is still coming in, or the tab was not looked at.
    if (now - pace.from < settlesMs || ms > 1000) return;
    pace.frames += 1;
    pace.ms += ms;
    if (pace.frames < 45) return;
    const mean = pace.ms / pace.frames;
    pace.frames = pace.ms = 0;
    pace.late = mean > (ease < 2 ? lateMs : tooLateMs) ? pace.late + 1 : 0;
    if (pace.late < 2 || ease === 3) return;
    pace.late = 0;
    ease += 1;
    if (ease !== 1) return;
    by *= easierBy;
    layers();
  };
  let odd = false;
  // Each frame is one step, as long as it lasted: the drift goes by the clock, the trail by frames.
  const tick = (now: number) => {
    judge(now);
    if (ease === 3) {
      frame = 0;
      return;
    }
    frame = requestAnimationFrame(tick);
    odd = !odd;
    if (ease === 2 && odd) return;
    const frames = before ? Math.min(0.1, (now - before) / 1000) * 60 : 1;
    before = now;
    clock += 0.25 * frames;
    endBefore.x = end.x;
    endBefore.y = end.y;
    end.x += (aim.x - end.x) * (1 - 0.75 ** frames);
    end.y += (aim.y - end.y) * (1 - 0.75 ** frames);
    lean.x += (aim.x - lean.x) * (1 - 0.875 ** frames);
    lean.y += (aim.y - lean.y) * (1 - 0.875 ** frames);
    draw();
  };
  const wake = () => {
    if (frame || !shown || still || !scene || ease === 3) return;
    before = 0;
    pace.last = pace.from = 0;
    frame = requestAnimationFrame(tick);
  };
  /** Waits until the place has kept its size for a moment. */
  let resting: ReturnType<typeof setTimeout> | undefined;
  /** So much larger or smaller than its pictures were made for, they still serve. */
  const near = (now: number, made: number) =>
    now / made > 0.8 && now / made < 1.25;
  return {
    fit(width, height) {
      if (!width || !height) return;
      wide = width;
      tall = height;
      by = Math.max(smaller, wide / widest) * (ease ? easierBy : 1);
      clearTimeout(resting);
      if (
        scene &&
        near(wide / by, scene.width) &&
        near(tall / by, scene.height)
      )
        resting = setTimeout(() => {
          layers();
          draw();
        }, restMs);
      else layers();
      draw();
      wake();
    },
    move(x, y) {
      aim.x = x;
      aim.y = y;
      if (!away) return;
      away = false;
      end.x = endBefore.x = x;
      end.y = endBefore.y = y;
    },
    leave() {
      away = true;
    },
    show(now) {
      shown = now;
      if (shown) return wake();
      cancelAnimationFrame(frame);
      frame = 0;
      // Back on screen, the trail does not run from where the pointer was when it went off.
      away = true;
    },
    stop() {
      clearTimeout(resting);
      cancelAnimationFrame(frame);
      shown = false;
    },
  };
}
