/**
 * The shape of a folding phone, in points. x runs across the hinge, y along it and
 * z toward the viewer, with the hinge at the origin. The base half reaches to +x
 * and stays put. The lid reaches to -x and swings over it, like the cover of a book.
 */
export const HALF = 495.5;
export const TALL = 709;
/** Thickness of one half. The halves turn about the surface of the inner screen, so it bends without a gap. */
export const THICK = 33;
/** Distance of the viewer. Far enough that the halves hardly flare. */
export const VIEW = 3400;
const CORNER = 75;
/** The metal edge you see around the glass. */
const RIM = 1.6;
const RAD = Math.PI / 180;

export type Point = [number, number];
const ease = (p: number) => {
  const t = Math.max(0, Math.min(1, p));
  return t * t * (3 - 2 * t);
};

export interface Pose {
  /** How far each half has turned toward the viewer, in radians. */
  base: number;
  lid: number;
  /** Keeps the phone in the middle while it gets narrower. */
  x: number;
  z: number;
}

/** Both halves lean in together until about halfway. Then the base lies back down and the lid closes over it. */
function lean(fold: number) {
  if (fold <= 52) return fold / 2;
  const t = Math.min(1, (fold - 52) / 92);
  return 26 * (2 * t ** 3 - 3 * t ** 2 + 1) + 92 * 0.35 * (t ** 3 - 2 * t ** 2 + t);
}

export function poseAt(angle: number): Pose {
  const fold = 180 - angle;
  const base = lean(fold) * RAD;
  const lid = fold * RAD - base;
  const pose: Pose = { base, lid, x: 0, z: -80 * ease(fold / 60) + 64 * ease((fold - 100) / 80) };
  for (let i = 0; i < 2; i++) {
    const xs = [0, -THICK].flatMap((z) => [place(pose, 'base', HALF, 0, z)[0], place(pose, 'lid', -HALF, 0, z)[0], place(pose, 'base', 0, 0, z)[0], place(pose, 'lid', 0, 0, z)[0]]);
    pose.x -= (Math.max(...xs) + Math.min(...xs)) / 2;
  }
  return pose;
}

/** Where a point of one half lands on the picture. */
export function place(pose: Pose, half: 'base' | 'lid', x: number, y: number, z: number): Point {
  const a = half === 'base' ? pose.base : pose.lid;
  const [c, s] = [Math.cos(a), Math.sin(a)];
  const [X, Z] = half === 'base' ? [x * c - z * s, x * s + z * c] : [x * c + z * s, -x * s + z * c];
  const scale = VIEW / (VIEW - Z - pose.z);
  return [(X + pose.x) * scale, y * scale];
}

/** True while the outer screen on the back of the lid faces the viewer. */
export const showsCover = (pose: Pose) => place(pose, 'lid', -HALF, 0, -THICK)[0] > place(pose, 'lid', 0, 0, -THICK)[0];
export const showsInside = (pose: Pose) => place(pose, 'lid', -HALF, 0, 0)[0] < place(pose, 'lid', 0, 0, 0)[0];

function outline(sign: 1 | -1): Point[] {
  const points: Point[] = [];
  const corner = (cx: number, cy: number, r: number, from: number, steps: number) => {
    for (let i = 0; i <= steps; i++) {
      const a = (from + (90 * i) / steps) * RAD;
      points.push([sign * (cx + r * Math.cos(a)), cy + r * Math.sin(a)]);
    }
  };
  const [w, h, r] = [HALF + RIM, TALL / 2 + RIM, CORNER + RIM];
  corner(w - r, h - r, r, 0, 12);
  corner(7, h - 7, 7, 90, 3);
  corner(7, -h + 7, 7, 180, 3);
  corner(w - r, -h + r, r, 270, 12);
  return points;
}
const OUTLINES = { base: outline(1), lid: outline(-1) };

/** The smallest shape around some points, which is the silhouette of anything without dents. */
function hull(points: Point[]): Point[] {
  const sorted = [...points].sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  const half = (list: Point[]) => {
    const out: Point[] = [];
    for (const p of list) {
      while (out.length > 1) {
        const [a, b] = [out[out.length - 2], out[out.length - 1]];
        if ((b[0] - a[0]) * (p[1] - a[1]) - (b[1] - a[1]) * (p[0] - a[0]) > 0) break;
        out.pop();
      }
      out.push(p);
    }
    return out.slice(0, -1);
  };
  return [...half(sorted), ...half(sorted.reverse())];
}

/** Buttons on the base half: two for volume along the top, one on the side. From, to, and where they sit. */
const BUTTONS = [
  { along: 'x', from: 222, to: 286 },
  { along: 'x', from: 305, to: 369 },
  { along: 'y', from: -152, to: -42 },
] as const;

type Ink = CanvasRenderingContext2D;

/** Draws one half's metal and black glass. The screens are laid over it as live elements. */
export function drawHalf(ink: Ink, pose: Pose, half: 'base' | 'lid', turn: (p: Point) => Point) {
  const at = (x: number, y: number, z: number) => turn(place(pose, half, x, y, z));
  const trace = (points: Point[]) => {
    ink.beginPath();
    points.forEach(([x, y], i) => (i ? ink.lineTo(x, y) : ink.moveTo(x, y)));
    ink.closePath();
  };
  const [front, back] = [0, -THICK];

  if (half === 'base') {
    for (const b of BUTTONS) {
      const box = [b.from, b.to].flatMap((t) => [0, 4.5].flatMap((out) => [front - 8, back + 8].map((z) => (b.along === 'x' ? at(t, -TALL / 2 - out, z) : at(HALF + out, t, z)))));
      trace(hull(box));
      ink.fillStyle = '#3d3e42';
      ink.fill();
      ink.strokeStyle = '#1c1d1f';
      ink.lineWidth = 1;
      ink.stroke();
    }
  }

  const sides = [front, back].map((z) => OUTLINES[half].map(([x, y]) => at(x, y, z)));
  trace(hull(sides.flat()));
  // Light runs across the edge that faces you, between the front of the wall and its back.
  const tip = half === 'base' ? HALF : -HALF;
  const [a, b] = [at(tip, 0, front), at(tip, 0, back)];
  if (Math.hypot(b[0] - a[0], b[1] - a[1]) > 1) {
    const metal = ink.createLinearGradient(a[0], a[1], b[0], b[1]);
    [[0, '#4c4e52'], [0.14, '#6a6c71'], [0.3, '#4e5054'], [0.8, '#3c3e42'], [0.93, '#66686d'], [1, '#2e2f33']].forEach(([stop, color]) => metal.addColorStop(stop as number, color as string));
    ink.fillStyle = metal;
  } else ink.fillStyle = '#4c4e52';
  ink.fill();

  const face = half === 'lid' && showsCover(pose) ? 1 : half === 'lid' && !showsInside(pose) ? -1 : 0;
  if (face < 0) return;
  trace(sides[face]);
  ink.fillStyle = '#050506';
  ink.fill();
  // A bright line where the metal meets the glass, on every side but the hinge.
  const rim = sides[face];
  ink.beginPath();
  [...rim.slice(19), ...rim.slice(0, 15)].forEach(([x, y], i) => (i ? ink.lineTo(x, y) : ink.moveTo(x, y)));
  ink.strokeStyle = 'rgba(190, 193, 200, 0.55)';
  ink.lineWidth = 1.1;
  ink.stroke();
}

/** The rounded back of the hinge, which shows as a strip beside the outer screen when the phone is closed. */
export function drawSpine(ink: Ink, pose: Pose, angle: number, turn: (p: Point) => Point) {
  const shut = 1 - angle / 180;
  const h = (pose.lid - pose.base) / 2;
  const bend = ((180 - angle) / 2) * RAD;
  // It always points away from the opening, and fills the wedge between the two halves.
  const [bx, bz] = [-Math.sin(h), -Math.cos(h)];
  const [tx, tz] = [-bz, bx];
  const out = 32 * Math.cos(bend) + 11 * shut;
  const wide = 31 * Math.sin(bend) + 1;
  const tall = TALL / 2 - 5;
  const section: Point[] = [[0, 0], [out * 0.45, -wide], [out, -wide * 0.7], [out, wide * 0.7], [out * 0.45, wide]];
  const solid = section.flatMap(([d, w]) => [-tall, tall].map((y) => {
    const scale = VIEW / (VIEW - (d * bz + w * tz) - pose.z);
    return turn([(d * bx + w * tx + pose.x) * scale, y * scale]);
  }));
  const shape = hull(solid);
  ink.beginPath();
  shape.forEach(([x, y], i) => (i ? ink.lineTo(x, y) : ink.moveTo(x, y)));
  ink.closePath();
  const [a, b] = [turn([pose.x - out, 0]), turn([pose.x + 14, 0])];
  const metal = ink.createLinearGradient(a[0], a[1], b[0], b[1]);
  [[0, '#2f3033'], [0.16, '#6d6f74'], [0.4, '#4b4d51'], [1, '#1d1e20']].forEach(([stop, color]) => metal.addColorStop(stop as number, color as string));
  ink.fillStyle = metal;
  ink.fill();
}

/** Undoes the bend for one flat face, so a pointer on the picture finds its place on the screen. */
export function flatten(pose: Pose, face: 'base' | 'lid' | 'cover') {
  const a = face === 'base' ? -pose.base : face === 'lid' ? pose.lid : pose.lid - Math.PI;
  const depth = face === 'cover' ? THICK : 0;
  const [c, s] = [Math.cos(a), Math.sin(a)];
  const [x0, z0] = [depth * s + pose.x, depth * c + pose.z];
  const u = (x: number) => (x * (VIEW - z0) - VIEW * x0) / (VIEW * c - x * s);
  const scale = (across: number) => VIEW / (VIEW - z0 + across * s);
  return {
    point: (x: number, y: number): Point => [u(x), y / scale(u(x))],
    box: (x0: number, y0: number, x1: number, y1: number): [number, number, number, number] => {
      const [u0, u1] = [u(x0), u(x1)];
      const [low, high] = [Math.min(scale(u0), scale(u1)), Math.max(scale(u0), scale(u1))];
      return [u0, y0 / (y0 < 0 ? high : low), u1, y1 / (y1 > 0 ? high : low)];
    },
  };
}
