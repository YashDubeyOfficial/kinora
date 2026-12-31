/**
 * Keeps a second picture of a live element. A page cannot bend one element, so a
 * folding screen shows the element on one half and this copy on the other. Stopping
 * clears the copy, unless it is asked to keep the last picture.
 */
export function mirror(source: HTMLElement, into: HTMLElement): (keep?: boolean) => void {
  const twins = new WeakMap<Node, Node>();
  const pairs = new Map<HTMLCanvasElement, HTMLCanvasElement>();
  const scrolled = new Set<HTMLElement>();
  const pair = (a: Node, b: Node) => {
    twins.set(a, b);
    if (a instanceof HTMLCanvasElement) pairs.set(a, b as HTMLCanvasElement);
    if (a instanceof HTMLInputElement || a instanceof HTMLTextAreaElement) (b as HTMLInputElement).value = a.value;
    if (a instanceof HTMLElement && (a.scrollTop || a.scrollLeft)) scrolled.add(a);
    a.childNodes.forEach((child, i) => pair(child, b.childNodes[i]));
  };
  const copy = (node: Node) => {
    const twin = node.cloneNode(true);
    pair(node, twin);
    return twin;
  };
  const follow = (el: HTMLElement) => {
    const twin = twins.get(el) as HTMLElement | undefined;
    if (twin) twin.scrollTo({ left: el.scrollLeft, top: el.scrollTop, behavior: 'instant' });
  };
  const settle = () => {
    scrolled.forEach(follow);
    scrolled.clear();
  };

  into.replaceChildren(copy(source));
  settle();

  const watch = new MutationObserver((records) => {
    const rebuilt = new Set<Node>();
    for (const { type, target, attributeName } of records) {
      const twin = twins.get(target);
      if (!twin) continue;
      if (type === 'attributes') {
        const value = (target as Element).getAttribute(attributeName!);
        if (value === null) (twin as Element).removeAttribute(attributeName!);
        else (twin as Element).setAttribute(attributeName!, value);
      } else if (type === 'characterData') twin.nodeValue = target.nodeValue;
      else if (!rebuilt.has(target)) {
        rebuilt.add(target);
        // Keep the twins of children that stayed, so their pictures and scroll survive.
        (twin as Element).replaceChildren(...[...target.childNodes].map((c) => twins.get(c) ?? copy(c)));
      }
    }
    settle();
  });
  watch.observe(source, { subtree: true, childList: true, attributes: true, characterData: true });
  const onScroll = (e: Event) => follow(e.target as HTMLElement);
  const onInput = (e: Event) => {
    const twin = twins.get(e.target as Node) as HTMLInputElement | undefined;
    if (twin) twin.value = (e.target as HTMLInputElement).value;
  };
  source.addEventListener('scroll', onScroll, true);
  source.addEventListener('input', onInput, true);

  let frame = 0;
  const draw = () => {
    pairs.forEach((to, from) => {
      if (!from.isConnected) return void pairs.delete(from);
      if (!from.width || !from.height) return;
      const ink = to.getContext('2d');
      ink?.clearRect(0, 0, to.width, to.height);
      ink?.drawImage(from, 0, 0);
    });
    frame = requestAnimationFrame(draw);
  };
  draw();

  return (keep) => {
    cancelAnimationFrame(frame);
    watch.disconnect();
    source.removeEventListener('scroll', onScroll, true);
    source.removeEventListener('input', onInput, true);
    if (!keep) into.replaceChildren();
  };
}
