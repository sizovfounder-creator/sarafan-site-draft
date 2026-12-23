// Мелкие помощники, общие для всех частей страницы
export const $ = (selector, root = document) => root.querySelector(selector);
export const $$ = (selector, root = document) => [...root.querySelectorAll(selector)];
export const CALM = matchMedia('(prefers-reduced-motion: reduce)');
export const PHONE = matchMedia('(max-width: 767px)');
export const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
export const lerp = (a, b, t) => a + (b - a) * t;
export const ease = (x) => (x < 0.5 ? 4 * x ** 3 : 1 - (-2 * x + 2) ** 3 / 2);
export const span = (p, from, to) => ease(clamp((p - from) / (to - from)));

// Короткие слова держим вместе со следующим, числа вместе с единицами
export const tidy = (text) => text
  .replace(/(^|[\s(«])([а-яёa-z]{1,2}|для|или|как|под|при|про|без|где|кто|тех|что) /gi, '$1$2\u00a0')
  .replace(/(^|\s)([а-яё]{1,2}) /gi, '$1$2\u00a0')
  .replace(/(\d) (?=[а-яё\d])/gi, '$1\u00a0')
  .replace(/ (ли|же|бы)(?=[\s,.?])/g, '\u00a0$1')
  .replaceAll('Li Auto', 'Li\u00a0Auto').replaceAll('L9 Livis', 'L9\u00a0Livis');

export const el = (tag, props = {}, ...children) => {
  const node = document.createElement(tag);
  Object.entries(props).forEach(([key, value]) => {
    if (key === 'class') node.className = value;
    else if (key === 'style') node.style.cssText = value;
    else if (key.startsWith('on')) node.addEventListener(key.slice(2), value);
    else node.setAttribute(key, value);
  });
  node.append(...children.filter((child) => child != null));
  return node;
};

// Ролики лежат внутри страницы текстом. Файл из текста делаем один раз, когда он нужен
const urls = new Map();
export function clipUrl(name) {
  if (!urls.has(name)) {
    const bytes = Uint8Array.from(atob(window.CLIPS[name].split(',')[1]), (c) => c.charCodeAt(0));
    urls.set(name, URL.createObjectURL(new Blob([bytes], { type: 'video/mp4' })));
  }
  return urls.get(name);
}
export function clip(name, { loop = true } = {}) {
  const video = el('video', { playsinline: '', preload: 'auto', 'aria-hidden': 'true', tabindex: '-1' });
  video.muted = true;
  video.loop = loop;
  if (window.POSTERS[name]) video.poster = window.POSTERS[name];
  video.src = clipUrl(name);
  return video;
}
export function run(video, on) {
  if (!video || CALM.matches) return;
  if (on && video.paused && !video.ended) video.play().catch(() => {}); // браузер может запретить автозапуск, тогда остаётся кадр
  if (!on && !video.paused) video.pause();
}
