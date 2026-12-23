// Всё, что открывается поверх страницы: кейсы, форма, меню. «Назад» в браузере закрывает верхнее окно
import { $, $$, CALM } from './kit.js';

const stack = [];
let afterClose = null;
export const topLayer = () => stack.at(-1);

const under = () => [...$$('header.bar, main, footer'), ...stack.map((layer) => layer.node)];
function refresh() {
  const top = topLayer();
  under().forEach((node) => { node.inert = Boolean(top) && node !== top.node; });
  document.documentElement.classList.toggle('locked', Boolean(top));
}

export function insetFrom(rect, round = '0px') {
  return `inset(${rect.top}px ${innerWidth - rect.right}px ${innerHeight - rect.bottom}px ${rect.left}px round ${round})`;
}
export const play = (node, frames, options) => node.animate(frames, { fill: 'both', easing: 'cubic-bezier(.7,0,.2,1)', ...options, duration: CALM.matches ? 1 : options.duration, delay: CALM.matches ? 0 : options.delay ?? 0 });

export function pushLayer(layer, { swap = false, silent = false } = {}) {
  const state = { layer: layer.key };
  if (swap) history.replaceState(state, '', layer.hash);
  else if (!silent) history.pushState(state, '', layer.hash ?? location.hash);
  stack.push({ ...layer, back: document.activeElement });
  refresh();
}
export function dropUnderTop() {
  const [old] = stack.splice(-2, 1);
  topLayer().back = old.back;
  topLayer().origin = old.origin;
  old.node.remove();
}
export function closeTop(then = null) {
  if (!topLayer() || topLayer().closing) return;
  topLayer().closing = true;
  afterClose = then;
  history.back();
}
addEventListener('popstate', async () => {
  const layer = stack.pop();
  if (!layer) return;
  refresh();
  const then = afterClose;
  afterClose = null;
  await layer.leave(layer);
  if (layer.back?.isConnected && !then) layer.back.focus({ preventScroll: true });
  then?.();
});
addEventListener('keydown', (event) => { if (event.key === 'Escape') closeTop(); });

// Кнопка вырастает в окно, при закрытии окно возвращается в кнопку
export function openSheet(node, button) {
  if (topLayer()?.node === node) return;
  const from = () => {
    const rect = button.getBoundingClientRect();
    return rect.width ? insetFrom(rect, '99px') : 'inset(50% round 99px)';
  };
  node.hidden = false;
  node.scrollTop = 0;
  play(node, [{ clipPath: from() }, { clipPath: 'inset(0px round 0px)' }], { duration: 700 });
  const inner = [...node.children].filter((child) => !child.hidden);
  inner.forEach((child, i) => play(child, [{ opacity: 0, transform: 'translateY(40px)' }, { opacity: 1, transform: 'none' }], { duration: 700, delay: 300 + i * 70, easing: 'cubic-bezier(.16,1,.3,1)' }));
  pushLayer({
    key: node.classList[1], node,
    leave: async () => {
      await play(node, [{ clipPath: 'inset(0px round 0px)' }, { clipPath: from() }], { duration: 520 }).finished;
      node.hidden = true;
    },
  });
  $('[data-close]', node).focus({ preventScroll: true });
}
