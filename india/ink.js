// ---------- RSW coming soon, India: the movie teaser ----------
// The same teaser as the main page, made Indian for a protein brand, in Hindi and English: a cold open,
// then three brush-painted shots and the end ("soon" and the waiting list, finale.js), round and round:
// the RSW logo (the Core Block Monogram), big, in red,
// whose dot lights in saffron on the drop and throws out a burst of petals; Warli
// figures training together (the community); and a saffron sun, Surya. Every painting gets a fresh
// seed, so the brushwork never quite repeats. The logo and the Warli figures are drawn into a mask and
// painted in by broad brush passes; the sun is brush strokes. Marigold and rose petals drift through it
// all; music.js scores it: each picture changes on a bar line, and a whole round is 16 bars.
// With reduced motion the end shows at once, and stays.

// ---------- Blur by hand, where the browser won't ----------
// Safari, so every iPhone, ignores a canvas's `filter`: there the ink's glow and the soft petals came out sharp. So
// when a test blur doesn't spread, ink.js blurs by hand: three box blurs make the filter's Gaussian, on premultiplied
// colour so soft edges don't darken. check.py compares it with Chrome's own blur.
window.rswBlur = (() => {
  const test = document.createElement('canvas');
  test.width = test.height = 20;
  const t = test.getContext('2d');
  t.filter = 'blur(3px)';
  t.fillRect(8, 8, 4, 4);
  // A blur thins a small square's middle to about a quarter; safe from Safari's few-step noise on reads
  const native = t.getImageData(10, 10, 1, 1).data[3] < 200;

  // The widths of three box blurs that add up to a Gaussian of this sigma
  function boxes(sigma) {
    let lo = Math.floor(Math.sqrt(4 * sigma * sigma + 1));
    if (lo % 2 === 0) lo--;
    const m = Math.round((12 * sigma * sigma - 3 * lo * lo - 12 * lo - 9) / (-4 * lo - 4));
    return [0, 1, 2].map((i) => (i < m ? lo : lo + 2));
  }

  // One box blur along the rows (step 4) or the columns (step w * 4); outside the canvas counts as clear
  function pass(src, dst, count, lines, r, step, lineStep) {
    const scale = 1 / (2 * r + 1);
    for (let line = 0; line < lines; line++) {
      for (let ch = 0; ch < 4; ch++) {
        const o = line * lineStep + ch;
        let sum = 0;
        for (let k = 0; k <= r && k < count; k++) sum += src[o + k * step];
        for (let i = 0; i < count; i++) {
          dst[o + i * step] = sum * scale;
          if (i + r + 1 < count) sum += src[o + (i + r + 1) * step];
          if (i >= r) sum -= src[o + (i - r) * step];
        }
      }
    }
  }

  // Blurs a canvas in place, as `filter: blur(sigma px)` would have
  function blur(canvas, sigma) {
    const { width: w, height: h } = canvas;
    const g = canvas.getContext('2d');
    const image = g.getImageData(0, 0, w, h);
    const px = image.data;
    const a = new Float32Array(px.length);
    const b = new Float32Array(px.length);
    for (let i = 0; i < px.length; i += 4) {
      const k = px[i + 3] / 255;
      a[i] = px[i] * k;
      a[i + 1] = px[i + 1] * k;
      a[i + 2] = px[i + 2] * k;
      a[i + 3] = px[i + 3];
    }
    for (const size of boxes(sigma)) {
      const r = (size - 1) / 2;
      pass(a, b, w, h, r, 4, w * 4);
      pass(b, a, h, w, r, w * 4, 4);
    }
    for (let i = 0; i < px.length; i += 4) {
      const k = a[i + 3] > 0 ? 255 / a[i + 3] : 0;
      px[i] = a[i] * k;
      px[i + 1] = a[i + 1] * k;
      px[i + 2] = a[i + 2] * k;
      px[i + 3] = a[i + 3];
    }
    g.putImageData(image, 0, 0);
  }

  return { native, blur };
})();

(() => {
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (still) document.getElementById('rsw-shine')?.ownerSVGElement?.pauseAnimations(); // the gate's logo: no glint
  const root = document.documentElement;
  const $ = (selector) => document.querySelector(selector);
  const push = $('.push');
  const view = $('.ink');
  const art = $('.art'); // the painting and its eye: the RSW logo breathes with the beat
  const glowOnBeat = $('.beat');
  const eye = $('.eye');
  const end = $('.finale');
  const backCanvas = $('.petals-back');
  const frontCanvas = $('.petals-front');
  const words = { label: $('.label'), line: $('.line'), small: $('.soon') };
  const ink = document.createElement('canvas'); // the painted shot, before its glow and sheen
  const mask = document.createElement('canvas'); // a text shot's word in solid colour
  const reveal = document.createElement('canvas'); // where a text shot's brush has passed
  const lerp = (a, b, t) => a + (b - a) * t;

  // Seeded random numbers, so a repaint after resizing looks like the first painting
  function random(seed) {
    return () => {
      seed = (seed + 0x6d2b79f5) | 0;
      let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  // ---------- The shots ----------
  // Strokes are [x, y, pressure] in the shot's own units, ms is how long the brush takes, flick
  // throws ink off the end and load gives a long stroke more ink. size() is a unit in px, brush
  // the brush's width in units, gap the space above the words in brush widths. hold is the least a shot
  // stays once it's painted, ms: it ends mid-bar, and the shot leaves on the next bar line.
  // The RSW logo, the Core Block Monogram: its own vector shapes, from the <symbol> in index.html. One unit is
  // the logo's height. It's drawn into the mask in solid white, then painted in by five broad passes
  // of the brush, top to bottom, turning back at each end.
  const LOGO = { w: 480.43 / 629.73, paths: [...document.querySelectorAll('#rsw-logo path')].map((p) => new Path2D(p.getAttribute('d'))) };
  function drawLogo(g) {
    const s = layout.H / 629.73; // the symbol's units to px
    g.save();
    g.translate(layout.x(0), layout.y(0));
    g.scale(s, s);
    g.fillStyle = '#fff';
    for (const path of LOGO.paths) g.fill(path);
    g.restore();
  }
  const LOGO_PASSES = [0.08, 0.29, 0.5, 0.71, 0.92].map((v, i) => {
    const [a, b] = i % 2 ? [LOGO.w + 0.14, -0.14] : [-0.14, LOGO.w + 0.14];
    return { ms: 270, gap: 25, pts: [[a, v - 0.02, 0.8], [lerp(a, b, 0.5), v + (i % 2 ? -0.025 : 0.025), 1], [b, v + 0.01, 0.85]] };
  });

  // The sun: a circle swept once round, then its twelve rays flicked out one by one
  const SUN = (() => {
    const ring = [100, 70, 40, 10, -20, -50, -80, -110, -140, -170, -200, -230, -262];
    const strokes = [
      {
        ms: 900,
        gap: 80,
        load: 1.4,
        pts: ring.map((a, i) => {
          const t = (a * Math.PI) / 180;
          const r = 0.3 * (1 + 0.015 * Math.sin(i * 1.7));
          return [0.5 + r * Math.cos(t), 0.5 - r * Math.sin(t), i === 0 ? 0.6 : i === ring.length - 1 ? 0.5 : 0.95];
        }),
      },
    ];
    for (let k = 0; k < 12; k++) {
      const t = ((90 - k * 30) * Math.PI) / 180;
      const ray = (r, p) => [0.5 + r * Math.cos(t), 0.5 - r * Math.sin(t), p];
      strokes.push({ ms: 95, gap: 30, flick: k % 3 === 0, pts: [ray(0.37, 0.7), ray(0.42, 0.9), ray(0.47, 0.5), ray(0.5, 0.08)] });
    }
    return strokes;
  })();

  // Warli, the tribal painting of the Gujarat and Maharashtra hills: figures of two triangles, a round
  // head and stick limbs. Three of them train here: an overhead press, a sprint and a flex. They're
  // drawn into the mask in solid white, then painted in by two broad brush passes each.
  const WARLI = [
    {
      x: -1.05,
      limbs: [
        [[-0.13, 0.21], [-0.27, 0.08], [-0.25, -0.12]], // arms up, pressing
        [[0.13, 0.21], [0.27, 0.08], [0.25, -0.12]],
        [[-0.42, -0.13], [0.42, -0.13]], // the bar
        [[-0.07, 0.65], [-0.18, 0.82], [-0.2, 1], [-0.27, 1]], // legs braced
        [[0.07, 0.65], [0.18, 0.82], [0.2, 1], [0.27, 1]],
      ],
      dots: [[-0.37, -0.13, 0.07], [0.37, -0.13, 0.07]], // the plates
    },
    {
      x: 0,
      limbs: [
        [[-0.13, 0.21], [-0.26, 0.33], [-0.35, 0.22]], // the back arm swinging
        [[0.13, 0.21], [0.28, 0.15], [0.33, 0.01]], // the front arm driving up
        [[0.07, 0.65], [0.25, 0.74], [0.23, 0.95], [0.3, 0.97]], // the front knee up
        [[-0.07, 0.65], [-0.2, 0.82], [-0.38, 0.88]], // the back leg pushing off
      ],
    },
    {
      x: 1.05,
      limbs: [
        [[-0.13, 0.21], [-0.33, 0.2], [-0.33, 0.01]], // a double-biceps flex
        [[0.13, 0.21], [0.33, 0.2], [0.33, 0.01]],
        [[-0.07, 0.65], [-0.16, 1], [-0.23, 1]],
        [[0.07, 0.65], [0.16, 1], [0.23, 1]],
      ],
      dots: [[-0.33, -0.01, 0.04], [0.33, -0.01, 0.04]], // the fists
    },
  ];
  function drawWarli(g) {
    const { H } = layout;
    g.fillStyle = g.strokeStyle = '#fff';
    g.lineCap = 'round';
    g.lineJoin = 'round';
    g.lineWidth = 0.05 * H;
    for (const figure of WARLI) {
      const at = (u, v) => [layout.x(figure.x + u), layout.y(v)];
      const path = (points, close) => {
        g.beginPath();
        g.moveTo(...at(...points[0]));
        for (const q of points.slice(1)) g.lineTo(...at(...q));
        if (close) g.closePath();
      };
      const dot = (u, v, r) => {
        g.beginPath();
        g.arc(...at(u, v), r * H, 0, Math.PI * 2);
        g.fill();
      };
      dot(0, 0.09, 0.075); // the head
      path([[-0.14, 0.2], [0.14, 0.2], [0, 0.43]], true); // the chest: a triangle pointing down
      g.fill();
      path([[0, 0.43], [-0.13, 0.66], [0.13, 0.66]], true); // the hips: one pointing up
      g.fill();
      for (const limb of figure.limbs) {
        path(limb);
        g.stroke();
      }
      for (const [u, v, r] of figure.dots ?? []) dot(u, v, r);
    }
  }
  // Two broad passes down each figure, its left half then its right
  const WARLI_PASSES = WARLI.flatMap(({ x }) => [-0.21, 0.21].map((dx) => ({ ms: 280, gap: 40, pts: [[x + dx, -0.26, 0.7], [x + dx * 1.04, 0.4, 1], [x + dx, 1.08, 0.8]] })));

  const SHOTS = {
    rsw: {
      strokes: LOGO_PASSES,
      mask: drawLogo,
      box: { left: 0, right: LOGO.w, top: 0, bottom: 1 },
      size: (w, h) => Math.min(h * 0.52, w * 0.84), // big: the monogram is tall, and nothing sits beside it
      middle: (w, h) => (w < h ? 0.4 : 0.42),
      brush: 0.32,
      gap: 1,
      build: 0, // the riser starts with the brush and peaks on the drop
      eye: { cx: 0.2821, cy: 0.4786, w: 0.1567, h: 0.1523 }, // the monogram's dot, in units
      ink: 'red',
      hold: 5100,
      label: '',
      line: 'The awakening begins soon.',
      small: 'Coming soon',
    },
    warli: {
      strokes: WARLI_PASSES,
      mask: drawWarli,
      box: { left: -1.5, right: 1.5, top: -0.22, bottom: 1.02 },
      size: (w, h) => Math.min(h * 0.4, w * 0.28), // a margin either side on a phone
      middle: () => 0.42,
      brush: 0.48,
      gap: 0.3,
      ink: 'rice',
      hold: 3200,
      label: '<span class="k" lang="hi">वारली</span>Warli',
      line: 'Find your tribe.',
      small: 'Warriors · Community',
    },
    surya: {
      strokes: SUN,
      box: { left: 0, right: 1, top: 0, bottom: 1 },
      size: (w, h) => Math.min(h * 0.7, w * 0.78), // the rays and their spray stay on a phone's screen
      middle: () => 0.47,
      brush: 0.075,
      center: true, // the words sit inside the sun…
      centerMinHeight: 520, // …unless the screen is too short or they don't fit, then under it
      copyWidth: 0.48,
      inner: 0.245, // the ring's inside, less a margin: the words keep within this radius
      spray: 0.14, // how far past their tips the rays fling ink, for when the words sit under the sun
      gap: 0.7,
      ink: 'saffron',
      hold: 2600,
      label: '<span class="k" lang="hi">सूर्य</span>Surya',
      line: 'Rise before the sun.',
      small: '<span>Discipline · <span lang="hi">अनुशासन</span></span>', // one piece, so both words share a baseline
    },
  };
  // When each stroke starts: the brush lifts for a moment between strokes
  function timeStrokes(shot) {
    let t = 0;
    for (const stroke of shot.strokes) {
      stroke.start = t;
      t += stroke.ms + (stroke.gap ?? 110);
    }
  }
  for (const shot of Object.values(SHOTS)) timeStrokes(shot);
  if (window.RSW_ONLY) SHOTS.rsw.hold = Infinity; // painted once, then it stays

  // Hair colours: red, rice-paste white (what Warli is painted in), saffron
  const INKS = {
    red: (shade) => `rgb(${Math.round(lerp(150, 225, shade))} ${Math.round(lerp(10, 30, shade))} ${Math.round(lerp(22, 40, shade))})`,
    rice: (shade) => `rgb(${Math.round(lerp(214, 250, shade))} ${Math.round(lerp(204, 244, shade))} ${Math.round(lerp(186, 230, shade))})`,
    saffron: (shade) => `rgb(${Math.round(lerp(214, 255, shade))} ${Math.round(lerp(78, 136, shade))} ${Math.round(lerp(10, 36, shade))})`,
  };

  // Fast: people decide in about 3 s whether to keep watching, so the logo lands and the beat drops by then
  const OPEN = 100; // ms until "presents" fades in
  const PAINT = 1150; // ms until the brush first touches down: the logo's done in time for the beat at 2.8 s
  const LEAVE = 1300; // ms a shot takes to lift away
  const END = 3200; // the end's hold

  // ---------- Layout ----------
  let layout, viewCtx, inkCtx, backCtx, frontCtx, maskCtx, revealCtx;
  let fittedDpr = 0; // the canvases' pixel density when last made (setup)

  // ---------- Smooth on a weak phone ----------
  // How strong a phone's graphics chip is can't be read ahead of time, so the page watches its own frames: when the
  // middle one of the last 120 takes longer than 40 ms (under 25 a second), the next shot is painted with fewer
  // pixels, up to twice. 30 a second is smooth enough for slow ink, and fewer pixels blur its brush lines. A 60 Hz
  // screen (an iPhone 11) that misses refreshes shows frames 33 ms apart, often with a 50 ms one between; Low Power
  // Mode caps an iPhone at 30; a 120 Hz Nord 5 runs at 40. The old limits (22, then 30 ms) blurred the sun on these.
  // A phone that reports 2 GB of memory or less (Chrome tells) starts a step down.
  let density = (navigator.deviceMemory || 4) <= 2 ? 0.7 : 1;
  const frameGaps = [];
  let lastFrame = 0;
  root.dataset.density = density.toFixed(2);
  function watch(now) {
    const gap = now - lastFrame;
    lastFrame = now;
    if (gap > 0 && gap < 250) frameGaps.push(gap); // a pause (a hidden tab) isn't a slow frame
    if (frameGaps.length < 120) return;
    const middle = frameGaps.sort((a, b) => a - b)[60];
    frameGaps.length = 0;
    if (middle > 40 && density > 0.5) {
      density *= 0.7;
      root.dataset.density = density.toFixed(2); // beginShot() remakes the canvases
    }
  }
  const set = (name, value) => root.style.setProperty(name, value);

  // Lays a shot out on this screen. On a short screen (a phone on its side) the art shrinks and
  // moves up until it and its words fit between the small print at the top and bottom.
  const EDGE = 56; // px kept clear for the small print, top and bottom
  // Whether every row of the words, centred on the art as they are, keeps inside a circle of radius R
  function inRing(R) {
    const copy = $('.copy');
    const box = copy.getBoundingClientRect();
    const scale = box.width / copy.offsetWidth; // the slow camera push
    const cx = box.left + box.width / 2;
    const cy = box.top + box.height / 2;
    return [words.label, words.line, words.small].every((el) => {
      const range = document.createRange();
      range.selectNodeContents(el);
      return [...range.getClientRects()].every((r) => Math.hypot(Math.max(cx - r.left, r.right - cx), Math.max(cy - r.top, r.bottom - cy)) <= R * scale);
    });
  }
  function measure(shot, center = Boolean(shot.center) && innerHeight >= (shot.centerMinHeight ?? 0)) {
    const w = innerWidth;
    const h = innerHeight;
    const { box } = shot;
    if (!center) root.style.removeProperty('--copy-w'); // measured at full width
    const words = center ? 0 : $('.copy').offsetHeight + 12; // the words' height under the art: it grows with the screen
    const spray = center ? 0 : shot.spray ?? 0; // ink flung past the art, kept off the words and the small print
    const tall = (unit) => (box.bottom - box.top + (shot.mask ? 0 : shot.brush) + 2 * spray) * unit; // the art's height, brush included (a mask cuts it)
    const below = (unit) => shot.brush * unit * (shot.gap ?? 1) + words;
    let H = shot.size(w, h); // one unit, CSS px
    while (H > 40 && 2 * EDGE + tall(H) + below(H) > h) H *= 0.95;
    let cy = h * shot.middle(w, h);
    if (!center) cy = Math.max(EDGE + tall(H) / 2, Math.min(cy, h - EDGE - below(H) - tall(H) / 2));
    const x = (u) => w / 2 + (u - (box.left + box.right) / 2) * H;
    const y = (v) => cy + (v - (box.top + box.bottom) / 2) * H;
    const brush = shot.brush * H;

    set('--cy', `${cy}px`);
    set('--spot-y', `${((cy / h) * 100).toFixed(1)}%`);
    const copyY = y(box.bottom) + brush * (shot.gap ?? 1) + spray * H;
    if (shot.eye) {
      set('--eye-x', `${x(shot.eye.cx).toFixed(1)}px`);
      set('--eye-y', `${y(shot.eye.cy).toFixed(1)}px`);
      set('--eye-w', `${(shot.eye.w * H).toFixed(1)}px`);
      set('--eye-h', `${(shot.eye.h * H).toFixed(1)}px`);
    }
    set('--copy-y', `${(center ? cy : copyY).toFixed(1)}px`);
    if (center) set('--copy-w', `${(H * (shot.copyWidth ?? (h < 520 ? 0.64 : 0.74))).toFixed(1)}px`); // narrower in a small circle, clear of the ink
    else root.style.removeProperty('--copy-w');
    root.classList.toggle('copy-center', center);
    // Words inside the art only where they fit there: on a phone or a short laptop the sun's ring is too small
    if (center && !inRing(shot.inner * H)) return measure(shot, false);
    return { w, h, H, x, y, brush, center, dpr: Math.max(1, Math.min(devicePixelRatio || 1, 2) * density) };
  }

  function fit(canvas) {
    canvas.width = Math.round(layout.w * layout.dpr);
    canvas.height = Math.round(layout.h * layout.dpr);
    const g = canvas.getContext('2d');
    g.setTransform(layout.dpr, 0, 0, layout.dpr, 0, 0);
    return g;
  }

  // ---------- The brush ----------
  // A centripetal Catmull-Rom curve through the points, sampled about every pixel, with arc
  // length, direction and pressure at each sample
  function catmull(p0, p1, p2, p3, t) {
    const gap = (a, b) => Math.max(1e-4, Math.sqrt(Math.hypot(b.x - a.x, b.y - a.y)));
    const t1 = gap(p0, p1);
    const t2 = t1 + gap(p1, p2);
    const t3 = t2 + gap(p2, p3);
    const u = lerp(t1, t2, t);
    const mix = (a, b, ta, tb) => ({ x: ((tb - u) * a.x + (u - ta) * b.x) / (tb - ta), y: ((tb - u) * a.y + (u - ta) * b.y) / (tb - ta) });
    const a1 = mix(p0, p1, 0, t1);
    const a2 = mix(p1, p2, t1, t2);
    const a3 = mix(p2, p3, t2, t3);
    return mix(mix(a1, a2, 0, t2), mix(a2, a3, t1, t3), t1, t2);
  }

  function sample(points) {
    const P = points.map(([u, v, p]) => ({ x: layout.x(u), y: layout.y(v), p }));
    const mirror = (a, b) => ({ x: 2 * a.x - b.x, y: 2 * a.y - b.y, p: a.p });
    const ends = [mirror(P[0], P[1]), ...P, mirror(P[P.length - 1], P[P.length - 2])];
    const out = [];
    for (let i = 1; i < ends.length - 2; i++) {
      const [a, b] = [ends[i], ends[i + 1]];
      const n = Math.max(2, Math.ceil(Math.hypot(b.x - a.x, b.y - a.y) / 1.2));
      for (let k = 0; k < n; k++) out.push({ ...catmull(ends[i - 1], a, b, ends[i + 2], k / n), p: lerp(a.p, b.p, k / n) });
    }
    const tip = P[P.length - 1];
    out.push({ x: tip.x, y: tip.y, p: tip.p });
    let s = 0;
    out.forEach((q, i) => {
      if (i) s += Math.hypot(q.x - out[i - 1].x, q.y - out[i - 1].y);
      q.s = s;
    });
    out.forEach((q, i) => {
      const a = out[Math.max(0, i - 3)];
      const b = out[Math.min(out.length - 1, i + 3)];
      const d = Math.hypot(b.x - a.x, b.y - a.y) || 1;
      q.tx = (b.x - a.x) / d;
      q.ty = (b.y - a.y) / d;
    });
    return { pts: out, length: s };
  }

  // One stroke of a brush made of hairs. Each hair has its own shade, its own ink that runs out
  // (the edges first) and its own streakiness: as it dries, or when the brush moves fast, it
  // skips, which leaves the dry-brush streaks of real calligraphy.
  function painter(stroke, seed, colour, target = inkCtx) {
    const rand = random(seed);
    const width = layout.brush;
    const { pts, length } = sample(stroke.pts);
    const count = Math.round(Math.min(150, Math.max(36, width / 1.1)));
    const hurry = length / stroke.ms / (width / 52); // about 1 for a steady stroke, more when it's quick
    const reservoir = width * 15 * (stroke.load ?? 1); // px a hair can paint before it's dry
    const streakLength = width * 1.7;
    const hairs = Array.from({ length: count }, (_, i) => {
      const o = (i / (count - 1)) * 2 - 1 + (rand() - 0.5) * (2 / count); // across the brush, -1 to 1
      const edge = Math.abs(o);
      // The middle of the brush is a solid wet core; the texture lives at the edges
      const shade = lerp(0.5, rand(), 0.35 + 0.65 * edge);
      return {
        o,
        width: (width / count) * (2.3 + rand() * 1.1) * (1 - 0.45 * edge),
        alpha: lerp(0.96, 0.5, edge ** 1.5) * (0.9 + 0.1 * rand()),
        drain: (0.4 + rand() * 0.7) * (1 + 2.2 * edge * edge),
        lag: rand() * 0.4 * edge ** 1.5 * width, // the edge hairs touch down a moment late: a rounded start
        color: colour(shade),
        streak: Array.from({ length: 97 }, rand),
        ink: 0.82 + rand() * 0.18,
        x: 0,
        y: 0,
        placed: false,
      };
    });
    let next = 0; // the next sample to paint

    // Paints up to arc length toS and says how far the brush travelled
    function advance(toS) {
      const from = next;
      while (next < pts.length && pts[next].s <= toS) next++;
      if (next === from) return 0;
      const g = target;
      g.lineCap = 'round';
      g.lineJoin = 'round';
      for (const hair of hairs) {
        if (hair.ink <= 0) continue;
        g.beginPath();
        let down = false;
        for (let k = from; k < next; k++) {
          const q = pts[k];
          if (q.s < hair.lag) continue;
          const half = (width * q.p) / 2;
          const x = q.x - q.ty * hair.o * half;
          const y = q.y + q.tx * hair.o * half;
          const f = (q.s / streakLength) % 96;
          const i0 = Math.floor(f);
          const wet = lerp(hair.streak[i0], hair.streak[i0 + 1], f - i0) > (1 - hair.ink) * 1.15 + (hurry - 1) * 0.12 - 0.28;
          if (wet && hair.placed) {
            if (!down) g.moveTo(hair.x, hair.y);
            g.lineTo(x, y);
            down = true;
          } else {
            down = false;
          }
          if (hair.placed) hair.ink -= (Math.hypot(x - hair.x, y - hair.y) / reservoir) * hair.drain;
          hair.x = x;
          hair.y = y;
          hair.placed = true;
          if (hair.ink <= 0) break;
        }
        g.globalAlpha = hair.alpha * Math.min(1, 0.35 + Math.max(0, hair.ink));
        g.strokeStyle = hair.color;
        g.lineWidth = hair.width;
        g.stroke();
      }
      g.globalAlpha = 1;
      return pts[next - 1].s - (from ? pts[from - 1].s : 0);
    }

    return { length, advance, first: pts[0], last: pts[pts.length - 1], rand };
  }

  // Ink flung off the brush: drops thrown along a direction, stretched the way they fly
  function splatter(at, angle, spread, count, reach, rand, colour) {
    const g = inkCtx;
    const unit = layout.brush * 5;
    for (let k = 0; k < count; k++) {
      const a = angle + (rand() - 0.5) * spread;
      const d = unit * reach * (0.15 + rand() * 0.85);
      const r = unit * (0.003 + rand() ** 2.2 * 0.015);
      g.globalAlpha = 0.55 + rand() * 0.45;
      g.fillStyle = colour(0.3 + rand() * 0.7);
      g.beginPath();
      g.ellipse(at.x + Math.cos(a) * d, at.y + Math.sin(a) * d, r * (1 + rand() * 1.6), r, a, 0, Math.PI * 2);
      g.fill();
    }
    g.globalAlpha = 1;
  }

  // ---------- The running shot ----------
  let shot = null; // { key, def, seed, strokes, startAt, phase, writtenAt, leaveAt, sheenAt }
  let queue = [];
  let glow = null;
  let glowLevel = 0;
  const GLOW = 0.42; // faint, so it reads as light on wet ink, not neon

  // RSW, then the community, then the sun, and round again
  function nextKey() {
    if (!queue.length) queue = Object.keys(SHOTS);
    return queue.shift();
  }

  // Paint every stroke of the shot that's due by `time` (ms since its brush first touched down);
  // returns how far the brush moved, for the sound
  const ease = (t, flick) => (flick ? t ** 1.5 : t < 0.5 ? 2 * t * t : 1 - (-2 * t + 2) ** 2 / 2);
  function paintTo(time) {
    const colour = INKS[shot.def.ink];
    const masked = Boolean(shot.def.mask);
    let moved = 0;
    shot.strokes.forEach((stroke, i) => {
      if (stroke.done || time < stroke.start) return;
      if (!stroke.painter) {
        stroke.painter = painter(stroke, shot.seed + i * 101, colour, masked ? revealCtx : inkCtx);
        if (i === 0 && !masked) splatter(stroke.painter.first, 0, Math.PI * 2, 9, 0.12, stroke.painter.rand, colour); // the brush lands
        if (i === shot.def.build) rswSound.cue('build'); // the music rises from here to the drop
      }
      const t = Math.min(1, (time - stroke.start) / stroke.ms);
      moved += stroke.painter.advance(ease(t, stroke.flick) * stroke.painter.length + 0.01);
      if (t === 1) {
        stroke.done = true;
        const tip = stroke.painter.last;
        if (stroke.flick && !masked) splatter(tip, Math.atan2(tip.ty, tip.tx), 0.7, 16, 0.32, stroke.painter.rand, colour);
      }
    });
    // A masked shot's ink is the brush's passes, cut to its shapes
    if (masked && moved) {
      inkCtx.clearRect(0, 0, layout.w, layout.h);
      inkCtx.drawImage(reveal, 0, 0, layout.w, layout.h);
      inkCtx.globalCompositeOperation = 'destination-in';
      inkCtx.drawImage(mask, 0, 0, layout.w, layout.h);
      inkCtx.globalCompositeOperation = 'source-over';
    }
    // The last pass flings a little ink off the end of the brush, outside the stencil
    if (masked && shot.def.eye && !shot.flung && shot.strokes.every((stroke) => stroke.done)) {
      shot.flung = true;
      const { last, rand } = shot.strokes[shot.strokes.length - 1].painter;
      splatter(last, Math.atan2(last.ty, last.tx), 0.8, 18, 0.3, rand, colour);
    }
    return moved;
  }

  // Once the ink is down it glows a little: a blurred copy drawn underneath. Blurred by hand (rswBlur, on an iPhone),
  // the copy is made small first, so the blur spans ~6 of its pixels: a glow has no fine detail, and compose() draws
  // it back at full size.
  function makeGlow() {
    const blur = Math.round(layout.brush * 0.45 * layout.dpr);
    const shrink = rswBlur.native ? 1 : Math.max(1, blur / 6);
    const c = document.createElement('canvas');
    c.width = Math.ceil(ink.width / shrink);
    c.height = Math.ceil(ink.height / shrink);
    const g = c.getContext('2d');
    if (rswBlur.native) g.filter = `blur(${blur}px)`;
    g.imageSmoothingQuality = 'high';
    g.drawImage(ink, 0, 0, c.width, c.height);
    if (!rswBlur.native) rswBlur.blur(c, blur / shrink);
    return c;
  }

  function beginShot(key, seed = Math.floor(Math.random() * 1e9), repaint = false) {
    const def = SHOTS[key];
    shot = { key, def, seed, strokes: def.strokes.map((s) => ({ ...s, painter: null, done: false })), startAt: clock, phase: 'paint', writtenAt: 0, leaveAt: 0, sheenAt: Infinity };
    // The words first: measure() checks whether they fit inside the art
    words.label.innerHTML = def.label;
    words.line.textContent = def.line;
    words.small.innerHTML = def.small;
    layout = measure(def);
    if (layout.dpr !== fittedDpr) setup(); // a weak phone's step down (watch) lands on a fresh canvas
    inkCtx.clearRect(0, 0, layout.w, layout.h);
    if (def.mask) {
      revealCtx.clearRect(0, 0, layout.w, layout.h);
      maskCtx.clearRect(0, 0, layout.w, layout.h);
      def.mask(maskCtx);
    }
    glow = null;
    glowLevel = 0;
    // A clean canvas comes back sharp at once, not fading in from the last shot's smoke
    view.style.transition = 'none';
    root.classList.remove('is-written', 'is-leaving', 'is-lit');
    void view.offsetWidth;
    view.style.transition = '';
    if (!repaint) rswSound.cue('paint', key);
  }

  function written() {
    shot.phase = 'written';
    shot.writtenAt = clock;
    shot.sheenAt = clock + 1200;
    glow = makeGlow();
    root.classList.add('is-written');
    rswSound.cue('written', shot.key);
  }

  // The logo's eye opens: on the drop, or a moment after the paint when there's no sound
  function light() {
    if (!shot?.def.eye || shot.phase !== 'written' || shot.lit) return;
    shot.lit = true;
    root.classList.add('is-lit');
    if (!still) burst(layout.x(shot.def.eye.cx), layout.y(shot.def.eye.cy));
  }

  // The end: "soon" and the waiting list come up after the three shots
  let endAt = 0; // when it came up
  let turnAt = 0; // when it leaves
  function finale() {
    shot = null;
    endAt = clock;
    turnAt = 0;
    inkCtx.clearRect(0, 0, layout.w, layout.h);
    glow = null;
    root.classList.remove('is-written', 'is-leaving', 'is-lit');
    end.hidden = false;
    void end.offsetWidth; // so its entrance plays
    root.classList.add('is-finale');
    rswSound.cue('paint', 'end'); // the music opens up again…
    rswSound.cue('written', 'end'); // …with a taiko hit as it lands
  }

  // The visible shot: the ink, a wet sheen sliding across it once, and its glow behind
  function compose() {
    const g = viewCtx;
    const { w, h, H } = layout;
    g.clearRect(0, 0, w, h);
    g.drawImage(ink, 0, 0, w, h);
    const sheen = shot ? (clock - shot.sheenAt) / 1700 : -1;
    if (sheen >= 0 && sheen <= 1) {
      const { box } = shot.def;
      const x = lerp(layout.x(box.left) - H * 0.4, layout.x(box.right) + H * 0.4, sheen);
      const y = layout.y((box.top + box.bottom) / 2);
      // a glint a third of the logo wide: sized by the broad mask brushes, it washed the whole logo pale
      const band = Math.max(Math.min(layout.brush * 3.5, H * 0.14), 36);
      const light = g.createLinearGradient(x - band * 0.94, y - band * 0.34, x + band * 0.94, y + band * 0.34);
      const peak = shot.key === 'rsw' ? 0.85 : 0.42; // the RSW logo shines: a bright glint with a hot middle, like the gate's
      light.addColorStop(0, 'rgb(255 214 196 / 0)');
      light.addColorStop(0.32, `rgb(255 214 196 / ${(peak * 0.2).toFixed(2)})`);
      light.addColorStop(0.5, `rgb(255 226 212 / ${peak})`);
      light.addColorStop(0.68, `rgb(255 214 196 / ${(peak * 0.2).toFixed(2)})`);
      light.addColorStop(1, 'rgb(255 214 196 / 0)');
      g.globalCompositeOperation = 'source-atop'; // only where there's ink
      g.fillStyle = light;
      g.fillRect(0, 0, w, h);
    }
    if (glow && glowLevel > 0) {
      g.globalCompositeOperation = 'destination-over'; // behind the ink
      g.globalAlpha = glowLevel;
      g.drawImage(glow, 0, 0, w, h);
      g.globalAlpha = 1;
    }
    g.globalCompositeOperation = 'source-over';
  }

  // ---------- Marigolds ----------
  // Marigold petals, orange and yellow, and a few rose petals: each drawn once at four focus depths,
  // so drawing many is cheap
  const PETALS = [
    { share: 0.55, light: '#ffd27a', mid: '#ff9f1c', dark: '#e06400', marigold: true },
    { share: 0.3, light: '#fff1a8', mid: '#ffc93c', dark: '#e89a00', marigold: true },
    { share: 0.15, light: '#ff9a9a', mid: '#c8102e', dark: '#6e0012', marigold: false },
  ];
  const sprites = PETALS.map((kind) =>
    [0, 1.2, 3.5, 9].map((blur) => {
      const pad = Math.ceil(blur * 2.5) + 2;
      const c = document.createElement('canvas');
      c.width = c.height = 64 + pad * 2;
      const g = c.getContext('2d');
      if (blur) g.filter = `blur(${blur}px)`;
      g.translate(pad, pad);
      g.beginPath();
      g.moveTo(32, 62);
      if (kind.marigold) {
        // a fan of a petal with a ruffled top edge
        g.bezierCurveTo(14, 52, 6, 30, 8, 16);
        g.quadraticCurveTo(13, 6, 19, 13);
        g.quadraticCurveTo(25, 4, 32, 11);
        g.quadraticCurveTo(39, 4, 45, 13);
        g.quadraticCurveTo(51, 6, 56, 16);
        g.bezierCurveTo(58, 30, 50, 52, 32, 62);
      } else {
        // a rose petal: round and cupped
        g.bezierCurveTo(4, 56, 2, 14, 26, 6);
        g.quadraticCurveTo(32, 3, 38, 6);
        g.bezierCurveTo(62, 14, 60, 56, 32, 62);
      }
      const fill = kind.marigold ? g.createRadialGradient(32, 62, 2, 32, 40, 46) : g.createRadialGradient(32, 30, 2, 32, 36, 34);
      fill.addColorStop(0, kind.marigold ? kind.dark : kind.light);
      fill.addColorStop(0.5, kind.mid);
      fill.addColorStop(1, kind.marigold ? kind.light : kind.dark);
      g.fillStyle = fill;
      g.fill();
      if (kind.marigold) {
        // faint veins fanning out from the base
        g.strokeStyle = 'rgb(160 60 0 / 0.25)';
        g.lineWidth = 1;
        for (const x of [16, 24, 32, 40, 48]) {
          g.beginPath();
          g.moveTo(32, 58);
          g.quadraticCurveTo((32 + x) / 2, 36, x, 16);
          g.stroke();
        }
      }
      if (blur && !rswBlur.native) rswBlur.blur(c, blur);
      return { canvas: c, pad };
    }),
  );
  // A kind of petal, by its share of the mix
  const pickKind = () => {
    let r = Math.random();
    const i = PETALS.findIndex((kind) => (r -= kind.share) < 0);
    return i < 0 ? PETALS.length - 1 : i;
  };

  // Depth z: 0 far behind (soft), the middle in focus with the ink, 1 right at the lens (very soft):
  // which drawing to use, and how strongly
  const focus = (z) => (z < 0.22 ? [1, 0.45] : z < 0.72 ? [0, 0.92] : z < 0.9 ? [2, 0.72] : [3, 0.5]);

  const petals = [];
  function newPetal(anywhere) {
    const w = innerWidth;
    const h = innerHeight;
    const scale = Math.max(0.55, Math.min(w, h) / 900);
    const z = Math.random();
    const petal = {
      z,
      kind: pickKind(),
      size: (13 + 38 * z ** 1.5) * scale,
      vx: (12 + 46 * z) * scale + 8,
      vy: (8 + 30 * z) * scale + 4,
      sway: Math.random() * 6.3,
      swayRate: 0.5 + Math.random() * 0.9,
      swayAmp: (10 + 30 * z) * scale,
      rot: Math.random() * 6.3,
      spin: (Math.random() - 0.5) * 1.4,
      flip: Math.random() * 6.3,
      flipRate: 0.8 + Math.random() * 1.8,
      wx: 0,
      wy: 0,
    };
    // The breeze blows right and down, so new petals come in from the left or the top
    if (anywhere) {
      petal.x = Math.random() * w;
      petal.y = Math.random() * h;
    } else if (Math.random() < h / (w + h)) {
      petal.x = -petal.size * 2;
      petal.y = Math.random() * h * 0.9;
    } else {
      petal.x = Math.random() * w * 0.9;
      petal.y = -petal.size * 2;
    }
    return petal;
  }

  function seedPetals() {
    petals.length = 0;
    const count = still ? 14 : innerWidth < 700 ? 26 : 46;
    for (let i = 0; i < count; i++) petals.push(newPetal(true));
  }

  // On a beat the breeze surges the way it already blows (right and down), so the petals quicken
  // and keep flowing past the word instead of being pushed away from it
  function surge(strength) {
    const scale = Math.max(0.55, Math.min(innerWidth, innerHeight) / 900);
    for (const p of petals) {
      p.wx += (12 + 26 * p.z) * scale * strength;
      p.wy += (6 + 10 * p.z) * scale * strength;
    }
  }

  // The eye opening throws a burst of petals out of it, which slow and join the breeze
  function burst(cx, cy) {
    const scale = Math.max(0.55, Math.min(innerWidth, innerHeight) / 900);
    for (let k = 0; k < 30; k++) {
      const petal = newPetal(true);
      const a = Math.random() * Math.PI * 2;
      const speed = (240 + Math.random() * 560) * scale;
      Object.assign(petal, { x: cx, y: cy, wx: Math.cos(a) * speed, wy: Math.sin(a) * speed - 100 * scale, spin: (Math.random() - 0.5) * 6, once: true });
      petals.push(petal);
    }
  }

  // A gust as a shot lifts away
  function gust() {
    const scale = Math.max(0.55, Math.min(innerWidth, innerHeight) / 900);
    for (const p of petals) {
      p.wx += (160 + Math.random() * 260) * scale * (0.4 + p.z);
      p.wy += (Math.random() - 0.4) * 90 * scale;
      p.spin += (Math.random() - 0.5) * 3;
    }
  }

  // The pointer stirs the air: petals near it get pushed the way it moves
  const breeze = { x: 0, y: 0, vx: 0, vy: 0, at: 0, known: false };
  addEventListener('pointermove', (event) => {
    const now = performance.now();
    if (breeze.known) {
      const dt = Math.max(16, now - breeze.at) / 1000;
      const clamp = (v) => Math.max(-1500, Math.min(1500, v));
      breeze.vx = clamp((event.clientX - breeze.x) / dt);
      breeze.vy = clamp((event.clientY - breeze.y) / dt);
    }
    breeze.x = event.clientX;
    breeze.y = event.clientY;
    breeze.at = now;
    breeze.known = true;
  }, { passive: true });

  function drawPetals(dt) {
    const { w, h, dpr } = layout;
    for (const g of [backCtx, frontCtx]) {
      g.setTransform(dpr, 0, 0, dpr, 0, 0);
      g.clearRect(0, 0, w, h);
    }
    const stirring = Math.hypot(breeze.vx, breeze.vy) > 5;
    for (let i = 0; i < petals.length; i++) {
      let p = petals[i];
      if (dt) {
        p.sway += p.swayRate * dt;
        p.rot += p.spin * dt;
        p.flip += p.flipRate * dt;
        p.spin = lerp(p.spin, Math.sign(p.spin) * Math.min(Math.abs(p.spin), 0.7), 1 - Math.exp(-dt)); // a gust's spin settles
        if (stirring) {
          const reach = 160 + 200 * p.z;
          const d = Math.hypot(p.x - breeze.x, p.y - breeze.y);
          if (d < reach) {
            const shove = (1 - d / reach) * (0.4 + p.z) * dt * 3;
            p.wx += breeze.vx * shove;
            p.wy += breeze.vy * shove;
          }
        }
        p.wx *= Math.exp(-dt * 1.5);
        p.wy *= Math.exp(-dt * 1.5);
        p.x += (p.vx + p.wx) * dt + Math.cos(p.sway) * p.swayAmp * dt;
        p.y += (p.vy + p.wy) * dt;
        if (p.x > w + p.size * 2 || p.y > h + p.size * 2 || p.x < -w * 0.5 || p.y < -h * 0.5) {
          // A burst petal leaves for good; the breeze's own petals come round again
          if (p.once) {
            petals.splice(i--, 1);
            continue;
          }
          p = petals[i] = newPetal(false);
        }
      }
      const [depth, alpha] = focus(p.z);
      const sprite = sprites[p.kind][depth];
      const g = p.z >= 0.9 ? frontCtx : backCtx;
      const s = p.size / 64;
      g.setTransform(dpr, 0, 0, dpr, 0, 0);
      g.translate(p.x, p.y);
      g.rotate(p.rot);
      // Tumbling, but never fully edge-on, where a flat petal would blink out. The petal is the same
      // both ways round, so the turn can fold back on itself without a jump.
      const turn = Math.abs(Math.cos(p.flip));
      g.scale(Math.max(0.32, turn) * s, s);
      g.globalAlpha = alpha * (0.8 + 0.2 * turn); // a turned petal catches a little less light
      g.drawImage(sprite.canvas, -32 - sprite.pad, -32 - sprite.pad);
    }
    for (const g of [backCtx, frontCtx]) {
      g.globalAlpha = 1;
      g.setTransform(dpr, 0, 0, dpr, 0, 0);
    }
    breeze.vx *= Math.exp(-dt * 6);
    breeze.vy *= Math.exp(-dt * 6);
  }

  // ---------- Film grain ----------
  const tile = document.createElement('canvas');
  tile.width = tile.height = 180;
  const tileCtx = tile.getContext('2d');
  const noise = tileCtx.createImageData(180, 180);
  for (let i = 0; i < noise.data.length; i += 4) {
    noise.data[i] = noise.data[i + 1] = noise.data[i + 2] = Math.random() * 255;
    noise.data[i + 3] = 255;
  }
  tileCtx.putImageData(noise, 0, 0);
  set('--noise', `url(${tile.toDataURL()})`);

  // ---------- The teaser's clock ----------
  let clock = 0; // ms since the teaser began
  let last = 0;
  let opening = true; // the cold open, before the first shot
  let entered = false; // the teaser waits behind the gate until it starts
  let beat = 0; // the beat's pull on the light, fading slowly
  let breath = 0; // the light itself, easing after it

  function setup() {
    layout = measure(shot ? shot.def : SHOTS.rsw);
    viewCtx = fit(view);
    inkCtx = fit(ink);
    maskCtx = fit(mask);
    revealCtx = fit(reveal);
    backCtx = fit(backCanvas);
    frontCtx = fit(frontCanvas);
    fittedDpr = layout.dpr;
  }

  function begin() {
    root.classList.remove('is-open', 'is-painting', 'is-written', 'is-leaving', 'is-lit', 'is-finale');
    end.hidden = true;
    push.style.animation = 'none';
    void push.offsetWidth; // restart the camera push
    push.style.animation = '';
    clock = 0;
    queue = [];
    shot = null;
    opening = !still;
    rswSound.cue('open');
    inkCtx.clearRect(0, 0, layout.w, layout.h);
    glow = null;
    if (still) {
      root.classList.add('is-painting', 'is-done');
      finale();
      compose();
      drawPetals(0);
    }
  }

  function frame(now) {
    const dt = last ? Math.min((now - last) / 1000, 0.05) : 0.016;
    last = now;
    if (!entered) {
      drawPetals(dt); // blossoms drift behind the gate
      requestAnimationFrame(frame);
      return;
    }
    watch(now);
    clock += dt * 1000;
    const heard = rswSound.beats(); // the beats just heard, read once a frame
    const sound = $('.sound').getAttribute('aria-pressed') === 'true';

    if (opening) {
      if (clock >= OPEN) root.classList.add('is-open');
      if (clock >= PAINT - 300) root.classList.add('is-painting');
      if (clock >= PAINT) {
        opening = false;
        beginShot(nextKey());
      }
    } else if (shot?.phase === 'paint') {
      const moved = paintTo(clock - shot.startAt);
      rswSound.brush(moved / Math.max(dt, 0.008) / (layout.brush * 14));
      if (shot.strokes.every((stroke) => stroke.done)) {
        rswSound.brush(0);
        written();
      }
    } else if (shot?.phase === 'written' && clock - shot.writtenAt > shot.def.hold) {
      shot.leaveAt ||= clock + rswSound.untilBar();
      if (clock >= shot.leaveAt) {
        shot.phase = 'leaving';
        root.classList.add('is-leaving');
        rswSound.cue('leave', shot.key);
        gust();
      }
    } else if (shot?.phase === 'leaving' && clock - shot.leaveAt > LEAVE) {
      if (queue.length) beginShot(nextKey());
      else finale(); // the sun was the last shot
    } else if (!shot && clock - endAt > END && !end.querySelector('.waitlist:not([hidden]), .waitlist-done:not([hidden])')) {
      // Round again: on the next bar line the song drops to the koto and the end lifts away, then RSW is painted into
      // the next drop. Never while there's a form to fill in: then the end stays.
      if (!turnAt) {
        turnAt = clock + rswSound.untilBar();
        rswSound.cue('turn');
      }
      if (clock >= turnAt && !root.classList.contains('is-leaving')) {
        root.classList.add('is-leaving');
        gust();
      }
      if (clock >= turnAt + LEAVE) {
        end.hidden = true;
        beginShot(nextKey());
      }
    }
    // The small print arrives with the first shot's words and stays
    if (shot?.phase === 'written' && clock - shot.writtenAt > 1600) root.classList.add('is-done');
    if (glow) glowLevel = Math.min(GLOW, glowLevel + dt * 0.4);

    // The picture moves with the music, gently: the red light behind the ink breathes with the beat
    // (it rises over a moment and fades slowly, never flashing) and the breeze surges on each kick;
    // the drop and the taiko hits surge harder
    for (const kind of heard) {
      if (kind === 'drop') light(); // the drop: the logo's eye opens
      if (kind === 'clap') continue;
      beat = Math.max(beat, kind === 'kick' ? 1 : 1.3);
      surge(kind === 'kick' ? 1 : 2.5);
    }
    beat *= Math.exp(-dt * 2.2);
    breath += (beat - breath) * (1 - Math.exp(-dt * 9));
    glowOnBeat.style.opacity = Math.min(0.5, breath * 0.4).toFixed(3);
    eye?.style.setProperty('--b', Math.min(1.2, breath).toFixed(3)); // the eye burns brighter on the beat
    // The RSW logo breathes with the beat: it swells on each kick and eases back, with the red light behind it.
    // With no beat to follow (sound off) it breathes slowly, once every 4 s
    if (shot?.key === 'rsw' && shot.phase !== 'paint') {
      const swell = sound ? Math.min(1.2, breath) : (1 - Math.cos(((clock - shot.writtenAt) / 4000) * Math.PI * 2)) / 2;
      art.style.scale = (1 + swell * (sound ? 0.055 : 0.045)).toFixed(4); // a kick lifts it about as far as the slow breath
    } else if (art.style.scale) art.style.scale = '';
    // No drop heard (the sound is off, or it never came): the eye opens a moment after the paint anyway
    if (shot?.phase === 'written' && !shot.lit && clock - shot.writtenAt > (sound ? 2600 : 450)) light();

    compose();
    drawPetals(dt);
    requestAnimationFrame(frame);
  }

  // A resize repaints the shot at its new size; a half-painted shot starts its brush again
  let resizeTimer;
  addEventListener('resize', () => {
    clearTimeout(resizeTimer);
    resizeTimer = setTimeout(() => {
      setup();
      seedPetals();
      if (shot) {
        const { key, seed, phase } = shot;
        const keep = { writtenAt: shot.writtenAt, leaveAt: shot.leaveAt, sheenAt: shot.sheenAt, lit: shot.lit };
        const wasLeaving = phase === 'leaving';
        beginShot(key, seed, true);
        if (phase !== 'paint') {
          paintTo(Infinity);
          Object.assign(shot, keep, { phase });
          glow = makeGlow();
          glowLevel = GLOW;
          root.classList.add('is-written');
          if (shot.lit) root.classList.add('is-lit');
          if (wasLeaving) root.classList.add('is-leaving');
        }
      }
      if (still) {
        compose();
        drawPetals(0);
      }
    }, 150);
  });

  $('.replay').addEventListener('click', begin);

  // The gate: sound plays from the start, but most browsers keep a page silent until its first
  // tap. So unless this one lets it play straight away, "Tap to enter" comes first, and that tap
  // starts the teaser and the music together.
  const gate = $('.gate');
  function enter() {
    entered = true;
    root.classList.add('is-entered');
    begin();
  }
  gate.addEventListener('click', () => {
    rswSound.enable();
    enter();
  });

  // Fonts first, so the words don't swap typefaces mid-reveal
  (document.fonts?.ready ?? Promise.resolve()).then(() => {
    setup();
    seedPetals();
    if (still) drawPetals(0);
    else requestAnimationFrame(frame);
    rswSound.autoplay().then((allowed) => {
      if (allowed) {
        rswSound.enable();
        enter();
      } else {
        gate.hidden = false;
        gate.focus();
      }
    });
  });
})();
