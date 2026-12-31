/**
 * Keeps touch exact on a preview that is drawn smaller, or bent. Gestures compare
 * where the pointer is with where an element is, both in window pixels. A lens
 * tells them where the two would be if the preview were flat and full size.
 */
export interface Lens {
  point: (x: number, y: number) => [number, number];
  /** Left, top, right and bottom of an element, from the box the browser reports. */
  box: (left: number, top: number, right: number, bottom: number) => [number, number, number, number];
}

const lenses = new Map<HTMLElement, () => Lens | null>();
const EVENTS = ['pointerdown', 'pointermove', 'pointerup', 'pointercancel', 'pointerover', 'pointerout', 'mousedown', 'mousemove', 'mouseup', 'click'] as const;
let unpatched: typeof Element.prototype.getBoundingClientRect | null = null;

function lensFor(node: Node): Lens | null {
  for (const [root, lens] of lenses) if (root !== node && root.contains(node)) return lens();
  return null;
}

function onEvent(e: MouseEvent) {
  const lens = e.target instanceof Node ? lensFor(e.target) : null;
  if (!lens) return;
  const [x, y] = lens.point(e.clientX, e.clientY);
  const put = (key: string, value: number) => Object.defineProperty(e, key, { value, configurable: true });
  put('pageX', x + e.pageX - e.clientX);
  put('pageY', y + e.pageY - e.clientY);
  put('clientX', x);
  put('clientY', y);
}

/** Where an element really is on the window, lens or not. */
export const realBox = (node: Element): DOMRect => (unpatched ?? node.getBoundingClientRect).call(node);

export function addLens(root: HTMLElement, lens: () => Lens | null): () => void {
  if (lenses.size === 0) {
    const real = (unpatched = Element.prototype.getBoundingClientRect);
    Element.prototype.getBoundingClientRect = function () {
      const r = real.call(this);
      const flat = lensFor(this)?.box(r.left, r.top, r.right, r.bottom);
      return flat ? new DOMRect(flat[0], flat[1], flat[2] - flat[0], flat[3] - flat[1]) : r;
    };
    EVENTS.forEach((name) => window.addEventListener(name, onEvent, true));
  }
  lenses.set(root, lens);
  return () => {
    lenses.delete(root);
    if (lenses.size || !unpatched) return;
    Element.prototype.getBoundingClientRect = unpatched;
    unpatched = null;
    EVENTS.forEach((name) => window.removeEventListener(name, onEvent, true));
  };
}

/** The lens of something that is only drawn smaller, from its top left corner. */
export function shrunk(root: Element, scale: number): Lens {
  const { left, top } = realBox(root);
  const point = (x: number, y: number): [number, number] => [left + (x - left) / scale, top + (y - top) / scale];
  return { point, box: (l, t, r, b) => [...point(l, t), ...point(r, b)] };
}
