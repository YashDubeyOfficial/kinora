import { useCallback, useEffect, useLayoutEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react';
import { flushSync } from 'react-dom';
import type { Demo } from '../catalog';
import { useSettings, type Settings } from '../lib/settings';
import { FoldBar } from './fold-bar';
import { drawHalf, drawSpine, flatten, HALF, poseAt, showsCover, showsInside, TALL, THICK, VIEW, type Point } from './fold-pose';
import { addLens, realBox, type Lens } from './lens';
import { mirror } from './mirror';
import { Device, HINGES, useFit, viewOf } from './phone';

/** Space around the phone for the metal, the buttons and the corners that swing toward you. */
const ROOM = 100;
const SIDE = 24;
/** From here on the inner screen counts as flat. */
const FLAT = 170;
/** The angles the slider holds on to. */
const STOPS = [0, HINGES.half.angle, 180];
/** Springs that never overshoot: a quick one for the buttons, and a tight one that trails the slider. */
const SWING = 12.5;
const TRAIL = 32;

type Pose = Settings['fold'];

interface FoldStageProps {
  ink?: Demo['ink'];
  /** Starts here and keeps its own state, apart from what the visitor chose for the previews. */
  begin?: Pose;
  /** The most room it may take from top to bottom. The window decides when it is left out. */
  tall?: number;
  children: ReactNode;
}

const poseOf = (angle: number, outside: boolean): Pose => (outside ? 'folded' : angle >= FLAT ? 'open' : 'half');

/**
 * A folding phone in the browser. Its metal is drawn on two canvases, one for each
 * half, and the screens are live elements bent to match. The preview runs once: it
 * shows on one half and a synced copy on the other, and the live half is the one
 * under the pointer.
 */
export function FoldStage({ ink, begin, tall, children }: FoldStageProps) {
  const settings = useSettings();
  const [own, setOwn] = useState({ turned: false, fold: begin ?? 'open' });
  const { turned, fold } = begin ? own : settings;
  const set = begin ? (patch: Partial<typeof own>) => setOwn((o) => ({ ...o, ...patch })) : settings.set;
  const [room, setRoom] = useState(0);
  const [outside, setOutside] = useState(fold === 'folded');
  const [hinge, setHinge] = useState(HINGES[fold]);
  const [pose, setPose] = useState<Pose>(fold);
  const nodes = useRef<Record<string, HTMLElement | null>>({});
  const hold = (name: string) => (node: HTMLElement | null) => {
    nodes.current[name] = node;
  };
  const start = HINGES[fold].angle;
  const state = useRef({ angle: start, to: start, speed: 0, pull: SWING, frame: 0, outside: fold === 'folded', live: 'base' as 'base' | 'lid', stop: null as ((keep?: boolean) => void) | null, told: start, lit: 1, haze: 0 });

  const upright = !turned;
  const [width, height] = upright ? [HALF * 2, TALL] : [TALL, HALF * 2];
  const [across, along] = upright ? [width + SIDE, height + ROOM] : [width + ROOM, height + SIDE];
  const scale = useFit(across, along, room, tall);

  const paint = useCallback(() => {
    const s = state.current;
    const { live, copy, haze, under, over, shadow } = nodes.current as Record<string, HTMLElement>;
    if (!live || !copy) return;
    const pose = poseAt(s.angle);
    const turn = (p: Point): Point => (upright ? p : [p[1], -p[0]]);
    const flat = s.angle > 179.7;
    const cover = showsCover(pose);

    // The screens change over once the lid shows its other side. During a swing the new one stays dark
    // until the phone has almost landed, so laying it out never interrupts the motion.
    if (cover !== s.outside && (s.pull === TRAIL || Math.abs(s.to - s.angle) < 9)) {
      s.outside = cover;
      s.lit = 0;
      s.stop?.(cover);
      s.stop = null;
      flushSync(() => setOutside(cover));
    }
    if (!s.outside && !flat && !s.stop && live.firstElementChild) s.stop = mirror(live.firstElementChild as HTMLElement, copy);
    if (flat && s.stop) {
      s.stop();
      s.stop = null;
    }

    const bend = (radians: number, depth: number) => `perspective(${VIEW}px) translate3d(${upright ? `${pose.x}px, 0` : `0, ${-pose.x}px`}, ${pose.z}px) rotate${upright ? 'Y' : 'X'}(${radians}rad) translateZ(${depth}px)`;
    const inner = { base: bend(-pose.base, 0), lid: bend(pose.lid, 0) };
    const half = { base: upright ? 'inset(0 0 0 50%)' : 'inset(0 0 50% 0)', lid: upright ? 'inset(0 50% 0 0)' : 'inset(50% 0 0 0)' };
    const layer = { base: '1', lid: '3' };
    const other = s.live === 'base' ? 'lid' : 'base';
    const inside = showsInside(pose);

    if (s.outside) {
      live.style.transform = bend(pose.lid - Math.PI, THICK);
      live.style.clipPath = 'none';
      live.style.zIndex = '3';
      // What was on the inner screen stays on the lower half until the lid covers it.
      copy.style.display = s.angle > 1 && copy.firstChild ? 'block' : 'none';
      copy.style.transform = inner.base;
      copy.style.clipPath = half.base;
      copy.style.zIndex = '1';
      copy.style.opacity = String(Math.max(0, Math.min(1, s.angle / 70)));
    } else {
      live.style.transform = flat ? 'none' : inner[s.live];
      live.style.clipPath = flat ? 'none' : half[s.live];
      live.style.zIndex = flat ? '3' : layer[s.live];
      copy.style.display = flat ? 'none' : 'block';
      copy.style.transform = inner[other];
      copy.style.clipPath = half[other];
      copy.style.zIndex = layer[other];
      copy.style.opacity = String(s.lit);
    }
    live.style.opacity = String(cover === s.outside ? s.lit : s.outside ? 0 : 1);
    live.style.visibility = cover !== s.outside && s.outside ? 'hidden' : 'visible';

    // While the lid moves, its screen goes out of focus and dims from the outer edge, as iOS does it.
    const dim = inside && !s.outside ? s.haze : 0;
    haze.style.display = dim > 0.01 ? 'block' : 'none';
    haze.style.opacity = String(Math.min(1, dim * 4));
    haze.style.backdropFilter = `blur(${(26 * dim).toFixed(1)}px)`;
    (haze.firstChild as HTMLElement).style.opacity = String(dim);
    haze.style.transform = inner.lid;

    const pens = [under, over].map((node) => {
      const pen = (node as HTMLCanvasElement).getContext('2d')!;
      const { width: w, height: h } = node as HTMLCanvasElement;
      pen.setTransform(1, 0, 0, 1, 0, 0);
      pen.clearRect(0, 0, w, h);
      const k = w / (width + ROOM * 2);
      pen.setTransform(k, 0, 0, k, w / 2, h / 2);
      pen.lineJoin = 'round';
      return pen;
    });
    drawSpine(pens[0], pose, s.angle, turn);
    drawHalf(pens[0], pose, 'base', turn);
    drawHalf(pens[1], pose, 'lid', turn);
    const reach = (Math.cos(pose.base) + Math.max(0, Math.cos(pose.lid))) / 2;
    shadow.style.transform = upright ? `scaleX(${Math.max(0.5, reach)})` : `translateY(${(Math.max(0.5, reach) - 1) * HALF}px)`;

    if (nodes.current.readout) nodes.current.readout.textContent = `${Math.round(s.angle)}°`;
    const slider = nodes.current.slider as HTMLInputElement | null;
    if (slider) {
      if (document.activeElement !== slider) slider.value = String(s.angle);
      slider.style.setProperty('--at', String(Number(slider.value) / 180));
      slider.setAttribute('aria-valuetext', `${Math.round(s.angle)} degrees`);
    }

    // The preview hears about the angle in small steps, which is plenty for effects. Its layout only
    // changes when the phone lands, or right away while the slider is dragged.
    const told = s.angle <= 0.5 || s.angle >= 179.5 ? Math.round(s.angle) : Math.round(s.angle / 3) * 3;
    if (told !== s.told) {
      s.told = told;
      if (s.pull === TRAIL) setPose(poseOf(told, s.outside));
      const settled = s.pull === TRAIL || Math.abs(s.to - s.angle) < 9;
      setHinge((h) => ({ angle: told, status: !settled ? h.status : s.outside ? 'closed' : told >= FLAT ? 'fullyOpen' : 'partiallyOpen' }));
    }
  }, [upright, width]);

  useLayoutEffect(() => {
    paint();
  }, [paint, outside, scale]);

  const run = useCallback(() => {
    const s = state.current;
    cancelAnimationFrame(s.frame);
    let last = performance.now();
    const step = (now: number) => {
      // A slow frame slows the swing down and never makes it skip.
      const dt = Math.min(0.032, Math.max(0.001, (now - last) / 1000));
      last = now;
      const away = s.angle - s.to;
      const k = (s.speed + s.pull * away) * dt;
      const e = Math.exp(-s.pull * dt);
      s.angle = s.to + (away + k) * e;
      s.speed = (s.speed - s.pull * k) * e;
      const landed = Math.abs(s.angle - s.to) < 0.08 && Math.abs(s.speed) < 2;
      if (landed) {
        s.angle = s.to;
        s.speed = 0;
      }
      const want = Math.min(1, Math.abs(s.speed) / 70);
      s.haze += (want - s.haze) * (1 - Math.exp(-dt / (want > s.haze ? 0.05 : 0.2)));
      s.lit = Math.min(1, s.lit + dt / 0.24);
      paint();
      if (!landed || s.haze > 0.01 || s.lit < 1) s.frame = requestAnimationFrame(step);
      else s.haze = 0;
    };
    s.frame = requestAnimationFrame(step);
  }, [paint]);

  /** Swings to an angle, or trails the slider closely. */
  const go = useCallback((to: number, pull: number) => {
    const s = state.current;
    s.to = to;
    s.pull = pull;
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) {
      Object.assign(s, { angle: to, speed: 0, haze: 0 });
      paint();
      s.lit = 1;
      return paint();
    }
    run();
  }, [paint, run]);

  // The step above closes over `paint`, so a swing in progress carries on when the phone is turned.
  useEffect(() => {
    if (Math.abs(state.current.angle - state.current.to) > 0.1) run();
  }, [run]);
  useEffect(() => {
    const s = state.current;
    const stage = nodes.current.stage!;
    const lens = (): Lens | null => {
      if (!nodes.current.live) return null;
      const r = realBox(stage);
      const [cx, cy] = [r.left + r.width / 2, r.top + r.height / 2];
      const k = r.width / stage.offsetWidth;
      const tall = stage.offsetHeight > stage.offsetWidth;
      const bent = s.outside || s.angle <= 179.7;
      const plane = bent ? flatten(poseAt(s.angle), s.outside ? 'cover' : s.live) : null;
      return {
        point: (x, y) => {
          const [a, b] = [(x - cx) / k, (y - cy) / k];
          if (!plane) return [cx + a, cy + b];
          const [u, v] = tall ? plane.point(-b, a) : plane.point(a, b);
          return tall ? [cx + v, cy - u] : [cx + u, cy + v];
        },
        box: (x0, y0, x1, y1) => {
          const [l, t, r2, b] = [(x0 - cx) / k, (y0 - cy) / k, (x1 - cx) / k, (y1 - cy) / k];
          if (!plane) return [cx + l, cy + t, cx + r2, cy + b];
          if (!tall) {
            const [u0, v0, u1, v1] = plane.box(l, t, r2, b);
            return [cx + u0, cy + v0, cx + u1, cy + v1];
          }
          const [u0, v0, u1, v1] = plane.box(-b, l, -t, r2);
          return [cx + v0, cy - u1, cx + v1, cy - u0];
        },
      };
    };
    const drop = addLens(nodes.current.live!, lens);
    return () => {
      drop();
      cancelAnimationFrame(s.frame);
      s.stop?.();
      s.stop = null;
    };
  }, []);

  const drag = (value: number) => go(STOPS.find((stop) => Math.abs(stop - value) < 4) ?? value, TRAIL);
  const release = (value: number) => {
    const end = value < 28 ? 0 : value > 166 ? 180 : (STOPS.find((stop) => Math.abs(stop - value) < 4) ?? value);
    go(end, TRAIL);
    set({ fold: poseOf(end, showsCover(poseAt(end))) });
  };
  const take = () => {
    const s = state.current;
    if (s.outside) return;
    s.live = s.live === 'base' ? 'lid' : 'base';
    paint();
  };

  const view = viewOf({ device: 'fold', turned, fold: outside ? 'folded' : 'open' });
  const face: CSSProperties = { position: 'absolute', backfaceVisibility: 'hidden', willChange: 'transform', borderRadius: 75 };
  const whole: CSSProperties = { left: 0, top: 0, width, height, transformOrigin: '50% 50%' };
  // Closed, the outer screen lies where the base half is and turns round the hinge.
  const front: CSSProperties = upright ? { left: HALF, top: 0, width: HALF, height, transformOrigin: '0 50%' } : { left: 0, top: 0, width, height: HALF, transformOrigin: '50% 100%' };
  const lidScreen: CSSProperties = upright ? { left: 20, top: 20, width: HALF - 20, height: height - 40, transformOrigin: `${HALF - 20}px 50%`, borderRadius: '55px 0 0 55px' } : { left: 20, top: HALF, width: width - 40, height: HALF - 20, transformOrigin: '50% 0', borderRadius: '0 0 55px 55px' };
  const inward = upright ? 'to right' : 'to top';
  const [cw, ch] = [width + ROOM * 2, height + ROOM * 2];
  const sheet: CSSProperties = { position: 'absolute', left: -ROOM, top: -ROOM, width: cw, height: ch, pointerEvents: 'none' };
  const dots = Math.min(2, (typeof devicePixelRatio === 'number' ? devicePixelRatio : 1) * Math.max(0.5, scale));

  return (
    <div ref={(node) => { if (node && !room) setRoom(node.clientWidth); }} style={{ width: '100%', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 14 }}>
      <Watch onWidth={setRoom} />
      <style>{'[data-twin] *{animation:none!important;transition:none!important}'}</style>
      <div style={{ position: 'relative', width: across * scale, height: along * scale }}>
        <div ref={hold('stage')} style={{ position: 'absolute', left: '50%', top: '50%', width, height, marginLeft: -width / 2, marginTop: -height / 2, transform: scale === 1 ? undefined : `scale(${scale})` }}>
          <div ref={hold('shadow')} style={{ position: 'absolute', left: '8%', right: '8%', bottom: -18, height: 60, borderRadius: '50%', background: '#000', opacity: 0.2, filter: 'blur(26px)' }} />
          <canvas ref={hold('under')} width={Math.round(cw * dots)} height={Math.round(ch * dots)} style={{ ...sheet, zIndex: 0 }} />
          <div ref={hold('live')} style={{ ...face, ...(outside ? front : whole) }}>
            <div style={{ width: '100%', height: '100%' }}>
              <Device view={{ ...view, hinge }} ink={ink}>{children}</Device>
            </div>
          </div>
          <div ref={hold('copy')} data-twin aria-hidden onPointerEnter={take} style={{ ...face, ...whole, display: 'none' }} />
          <canvas ref={hold('over')} width={Math.round(cw * dots)} height={Math.round(ch * dots)} style={{ ...sheet, zIndex: 2 }} />
          <div
            ref={hold('haze')}
            style={{
              ...face, ...lidScreen, zIndex: 4, display: 'none', pointerEvents: 'none',
              maskImage: `linear-gradient(${inward}, #000 62%, transparent)`, WebkitMaskImage: `linear-gradient(${inward}, #000 62%, transparent)`,
            }}
          >
            <div style={{ width: '100%', height: '100%', borderRadius: 'inherit', background: `linear-gradient(${inward}, rgba(24,24,26,0.94), rgba(44,44,47,0.66) 45%, rgba(90,90,94,0.12))` }} />
          </div>
        </div>
      </div>
      <FoldBar
        turned={turned}
        onTurn={() => set({ turned: !turned })}
        slider={hold('slider')}
        start={start}
        value={pose}
        readout={hold('readout')}
        onChoose={(next) => { go(HINGES[next].angle, SWING); setPose(next); set({ fold: next }); }}
        onDrag={drag}
        onRelease={release}
      />
    </div>
  );
}

/** Reports the width there is, as the window changes. */
function Watch({ onWidth }: { onWidth: (width: number) => void }) {
  const line = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    const watch = new ResizeObserver(([entry]) => onWidth(entry.contentRect.width));
    watch.observe(line.current!);
    return () => watch.disconnect();
  }, [onWidth]);
  return <div ref={line} style={{ width: '100%', height: 0, marginBottom: -14 }} />;
}
