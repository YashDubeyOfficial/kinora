import { useCallback, useEffect, useLayoutEffect, useRef, useState, type ReactNode } from 'react';
import { flushSync } from 'react-dom';
import { Text, useTheme, XStack } from '@kinora/ui/design';
import type { Demo } from '../catalog';
import { useSettings, type Settings } from '../lib/settings';
import { FoldButtons } from './fold-buttons';
import { mirror } from './mirror';
import { BEZEL, Device, HINGES, viewOf } from './phone';

const DEPTH = 2100;
const RAD = Math.PI / 180;
/** Space above and below for the corners that swing toward you. */
const ROOM = 48;
/** From here on the inner screen counts as flat. */
const FLAT = 170;

/** How far each half has turned, in degrees, for a hinge angle. */
function turns(angle: number) {
  const fold = 180 - angle;
  // Both halves share the bend at first. Near the end the second one lies back down, so the device closes facing you.
  const u = Math.max(0, Math.min(1, (fold - 76) / 104));
  const second = (Math.min(fold, 76 + (fold - 76) * 0.3) / 2) * (1 - u * u * (3 - 2 * u));
  return { first: fold - second, second };
}

const poseOf = (angle: number, outside: boolean): Settings['fold'] => (outside ? 'folded' : angle >= FLAT ? 'open' : 'half');

/**
 * A foldable that bends in the browser. The preview runs once. It shows on one
 * half and a synced copy on the other, and the live half is the one under the pointer.
 */
export function FoldStage({ ink, children }: { ink?: Demo['ink']; children: ReactNode }) {
  const { turned, fold, set } = useSettings();
  const theme = useTheme();
  const [start] = useState(() => HINGES[fold].angle);
  const [outside, setOutside] = useState(fold === 'folded');
  const [hinge, setHinge] = useState(HINGES[fold]);
  const nodes = useRef<Record<string, HTMLElement | null>>({});
  const hold = (name: string) => (node: HTMLElement | null) => {
    nodes.current[name] = node;
  };
  const state = useRef({ angle: start, outside: fold === 'folded', live: 'second' as 'first' | 'second', stop: null as (() => void) | null, frame: 0, told: HINGES[fold].angle });

  const open = viewOf({ device: 'fold', turned, fold: 'open' });
  const width = open.width + BEZEL * 2;
  const height = open.height + BEZEL * 2;
  const upright = open.crease === 'vertical';

  const paint = useCallback(() => {
    const s = state.current;
    const { stage, live, copy, back, spine, shadeA, shadeB, cover, slider } = nodes.current;
    if (!stage || !live || !copy || !back || !spine || !shadeA || !shadeB || !cover) return;
    const { first, second } = turns(s.angle);

    // The outer screen takes over at the moment the first half is edge-on.
    const out = first > 90;
    if (out !== s.outside) {
      s.outside = out;
      s.stop?.();
      s.stop = null;
      flushSync(() => setOutside(out));
    }
    const bent = s.angle < 179.6;
    if (bent && !out && !s.stop && live.firstElementChild) s.stop = mirror(live.firstElementChild as HTMLElement, copy);
    if (!bent && s.stop) {
      s.stop();
      s.stop = null;
    }

    const rotate = (deg: number) => `perspective(${DEPTH}px) ${upright ? `rotateY(${deg}deg)` : `rotateX(${-deg}deg)`}`;
    const half = (which: 'first' | 'second') => (upright ? (which === 'first' ? 'inset(-90px 50% -90px -90px)' : 'inset(-90px -90px -90px 50%)') : which === 'first' ? 'inset(-90px -90px 50% -90px)' : 'inset(50% -90px -90px -90px)');
    const deg = { first, second: -second };
    const other = s.live === 'first' ? 'second' : 'first';

    live.style.transform = out ? rotate(first - 180) : bent ? rotate(deg[s.live]) : 'none';
    live.style.clipPath = !out && bent ? half(s.live) : 'none';
    copy.style.display = !out && bent ? 'block' : 'none';
    copy.style.transform = rotate(deg[other]);
    copy.style.clipPath = half(other);

    // Light falls from the front, so a half gets darker the more it turns away.
    shadeA.style.transform = rotate(first);
    shadeB.style.transform = rotate(-second);
    shadeA.style.opacity = out ? '0' : String(Math.min(1, first / 62));
    shadeB.style.opacity = out ? '0' : String(Math.min(1, second / 50));
    back.style.display = spine.style.display = out ? 'block' : 'none';
    back.style.transform = `${rotate(-second)} translate(${upright ? '3px, 2px' : '2px, 3px'})`;
    cover.style.transform = rotate(first - 180);
    cover.style.opacity = out ? String(((180 - first) / 90) * 0.5) : '0';

    // Keeps the device in the middle while it gets narrower.
    const side = (upright ? width : height) / 2;
    const middle = (side * (Math.cos(second * RAD) - Math.max(0, Math.cos(first * RAD)))) / 2;
    stage.style.transform = Math.abs(middle) < 0.01 ? 'none' : upright ? `translateX(${-middle}px)` : `translateY(${-middle}px)`;
    if (slider && document.activeElement !== slider) (slider as HTMLInputElement).value = String(s.angle);
    slider?.setAttribute('aria-valuetext', `${Math.round(s.angle)} degrees`);

    // The preview hears about the angle in small steps, which is plenty for effects.
    const told = s.angle <= 0.5 || s.angle >= 179.5 ? Math.round(s.angle) : Math.round(s.angle / 3) * 3;
    if (told !== s.told) {
      s.told = told;
      setHinge({ angle: told, status: out ? 'closed' : told >= FLAT ? 'fullyOpen' : 'partiallyOpen' });
    }
  }, [height, upright, width]);

  useLayoutEffect(() => {
    paint();
  }, [paint, outside]);
  useEffect(() => {
    const s = state.current;
    return () => {
      cancelAnimationFrame(s.frame);
      s.stop?.();
      s.stop = null;
    };
  }, []);

  /** Swings to an angle over `ms`, or trails the finger closely when `ms` is 0. */
  const move = useCallback((to: number, ms: number) => {
    const s = state.current;
    cancelAnimationFrame(s.frame);
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) {
      s.angle = to;
      return paint();
    }
    const from = s.angle;
    let spent = 0;
    let last = performance.now();
    const step = (now: number) => {
      // A slow frame pauses the swing and never makes it skip.
      const dt = Math.min(34, now - last);
      last = now;
      spent += dt;
      const p = ms ? Math.min(1, spent / ms) : 0;
      s.angle = ms ? from + (to - from) * (p < 0.5 ? 4 * p ** 3 : 1 - (2 - 2 * p) ** 3 / 2) : s.angle + (to - s.angle) * (1 - Math.exp(-dt / 38));
      const done = ms ? p === 1 : Math.abs(to - s.angle) < 0.1;
      if (done) s.angle = to;
      paint();
      if (!done) s.frame = requestAnimationFrame(step);
    };
    s.frame = requestAnimationFrame(step);
  }, [paint]);

  const settle = (to: number) => {
    const end = to < 34 ? 0 : to > 168 ? 180 : to;
    if (end !== to) move(end, 260);
    set({ fold: poseOf(end, turns(end).first > 90) });
  };
  const take = () => {
    const s = state.current;
    s.live = s.live === 'first' ? 'second' : 'first';
    paint();
  };

  const pose = poseOf(hinge.angle, outside);
  const view = outside ? viewOf({ device: 'fold', turned, fold: 'folded' }) : open;
  const w = width / 2;
  const h = height / 2;
  const plane = { position: 'absolute', willChange: 'transform' } as const;
  // Each of these covers one half and turns round the hinge.
  const firstHalf = upright ? { left: 0, top: 0, width: w, height, transformOrigin: '100% 50%' } : { left: 0, top: 0, width, height: h, transformOrigin: '50% 100%' };
  const secondHalf = upright ? { left: w, top: 0, width: w, height, transformOrigin: '0% 50%' } : { left: 0, top: h, width, height: h, transformOrigin: '50% 0%' };
  const r = open.radius + BEZEL;
  const [roundA, roundB] = upright ? [`${r}px 0 0 ${r}px`, `0 ${r}px ${r}px 0`] : [`${r}px ${r}px 0 0`, `0 0 ${r}px ${r}px`];
  const toward = upright ? ['to left', 'to right'] : ['to top', 'to bottom'];
  const shade = (way: string) => `linear-gradient(${way}, rgba(0,0,0,0.34), rgba(0,0,0,0.11) 30%, rgba(0,0,0,0.03))`;

  return (
    <div style={{ width, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 22 }}>
      <style>{'[data-twin] *{animation:none!important;transition:none!important}'}</style>
      <div style={{ position: 'relative', width, height, marginTop: ROOM, marginBottom: ROOM - 12 }}>
        <div ref={hold('stage')} style={{ position: 'absolute', inset: 0 }}>
          <div ref={hold('back')} style={{ ...plane, ...secondHalf, display: 'none', background: '#0b0b0b', border: '1px solid #3a3a38', borderRadius: r }} />
          <div ref={hold('spine')} style={{ ...plane, display: 'none', background: `linear-gradient(${upright ? 90 : 180}deg, #55554f, #1b1b1a 70%)`, borderRadius: 8, ...(upright ? { left: w - 6, top: 34, width: 14, height: height - 68 } : { top: h - 6, left: 34, height: 14, width: width - 68 }) }} />
          <div ref={hold('live')} style={{ ...plane, ...(outside ? secondHalf : { left: 0, top: 0, width, height, transformOrigin: '50% 50%' }) }}>
            <div style={{ width: '100%', height: '100%' }}>
              <Device view={{ ...view, hinge }} ink={ink}>{children}</Device>
            </div>
          </div>
          <div ref={hold('copy')} data-twin aria-hidden onPointerEnter={take} style={{ ...plane, left: 0, top: 0, width, height, transformOrigin: '50% 50%', display: 'none' }} />
          <div ref={hold('shadeA')} style={{ ...plane, ...firstHalf, pointerEvents: 'none', opacity: 0, borderRadius: roundA, background: shade(toward[0]) }} />
          <div ref={hold('shadeB')} style={{ ...plane, ...secondHalf, pointerEvents: 'none', opacity: 0, borderRadius: roundB, background: shade(toward[1]) }} />
          <div ref={hold('cover')} style={{ ...plane, ...secondHalf, pointerEvents: 'none', opacity: 0, borderRadius: r, background: '#000000' }} />
        </div>
      </div>
      <XStack items="center" gap="4" flexWrap="wrap" justify="center">
        <FoldButtons value={pose} onChange={(next) => { move(HINGES[next].angle, 950); set({ fold: next }); }} />
        <input
          ref={hold('slider')}
          type="range"
          min={0}
          max={180}
          step={1}
          defaultValue={start}
          aria-label="Drag to fold"
          onChange={(e) => move(Number(e.target.value), 0)}
          onPointerUp={(e) => { settle(Number(e.currentTarget.value)); e.currentTarget.blur(); }}
          onKeyUp={(e) => set({ fold: poseOf(Number(e.currentTarget.value), turns(Number(e.currentTarget.value)).first > 90) })}
          style={{ width: 260, height: 28, accentColor: theme['accent-9'], cursor: 'grab', touchAction: 'none' }}
        />
        <Text w={44} fontSize="3" color="muted" fontVariant={['tabular-nums']}>{`${hinge.angle}°`}</Text>
      </XStack>
    </div>
  );
}
