// Первый экран и пять кейсов: окошко из заголовка раскрывается, дальше каждый следующий кейс вырастает из окошка в углу
import { $, $$, CALM, PHONE, clamp, clip, el, lerp, run, span, tidy } from './kit.js';
import { CASES } from './content.js';

const GROW = 0.95; // за сколько экранов прокрутки раскрывается первое окошко
const STEP = 1.2;  // шаг между кейсами
const HOLD = 0.4;  // сколько кейс стоит на месте
const TOTAL = GROW + STEP * (CASES.length - 1) + HOLD;

const journey = $('.journey');
const bar = $('.bar');
const words = $$('.word');
const index = $('.index');
const box = { w: 0, h: 0, slot: null, thumb: null };
let screens = [];
let reel;
let current = -1;

const growth = (p, i) => (i === 0 ? { small: 1, k: span(p, 0.02, GROW) } : {
  small: span(p, GROW + STEP * (i - 1) + 0.02, GROW + STEP * (i - 1) + 0.2),
  k: span(p, GROW + STEP * (i - 1) + HOLD, GROW + STEP * i),
});
const settle = (state) => (CALM.matches ? { small: state.k > 0.5 ? 1 : 0, k: state.k > 0.5 ? 1 : 0 } : state);

export const caseTop = (i) => journey.offsetTop + (GROW + STEP * i + 0.1) * box.h;
export const jumpToCase = (i, smooth = false) => scrollTo({ top: caseTop(i), behavior: smooth && !CALM.matches ? 'smooth' : 'instant' });
export const caseVideo = (id) => screens.find((screen) => screen.item.id === id)?.video;

export function buildCases(open) {
  screens = CASES.map((item, i) => {
    const video = clip(item.video, { loop: !item.once });
    const pic = el('div', { class: 'pic', style: `--focus:${item.focus}`, onclick: () => (screens[i].k > 0.98 ? open(item.id) : jumpToCase(i, true)) }, video);
    const button = el('button', { class: 'button', type: 'button', 'aria-label': `Смотреть кейс ${item.name}`, onclick: () => open(item.id) }, 'Смотреть кейс');
    const node = el('article', { class: 'screen', 'data-case': item.id }, pic,
      el('div', { class: 'caption' },
        el('div', { class: 'who' }, el('h2', {}, tidy(item.name)), el('p', {}, tidy(item.short)), button),
        el('div', { class: 'sum' }, el('strong', {}, item.figure), el('span', {}, tidy(item.unit)))));
    button.addEventListener('focus', () => { if (button.matches(':focus-visible') && current !== i) jumpToCase(i); });
    index.append(el('button', { type: 'button', onclick: () => jumpToCase(i, true) }, tidy(item.name)));
    return { item, node, pic, video, k: 0 };
  });
  reel = clip('reel');
  screens[0].pic.append(reel);
  $('.screens').append(...screens.map((screen) => screen.node));
  journey.style.height = `${(TOTAL + 1) * 100}vh`;
  measure();
  addEventListener('resize', measure);
}

function measure() {
  words.forEach((word) => { word.style.transform = 'none'; });
  const stage = $('.stage').getBoundingClientRect();
  box.w = stage.width;
  box.h = stage.height;
  const slot = $('.slot').getBoundingClientRect();
  box.slot = { x: slot.left, y: slot.top - stage.top, w: slot.width, h: slot.height };
  const edge = parseFloat(getComputedStyle($('.caption')).left);
  const w = PHONE.matches ? 82 : Math.min(box.w * 0.17, 260);
  const h = w * 0.5625;
  box.thumb = { x: box.w - edge - w, y: box.h - edge - h, w, h };
  journey.style.height = `${(TOTAL + 1) * box.h}px`;
  box.film = { w: Math.max(box.w, (box.h * 16) / 9), h: Math.max(box.h, (box.w * 9) / 16) };
  [...screens.map((screen) => screen.video), reel].forEach((video) => {
    video.style.width = `${box.film.w}px`;
    video.style.height = `${box.film.h}px`;
  });
}

function place(screen, rect, small, k) {
  const cx = rect.x + rect.w / 2;
  const cy = rect.y + rect.h / 2;
  const w = rect.w * small;
  const h = rect.h * small;
  const out = 1 - k;
  const round = Math.min(h * 0.16, 22) * out;
  screen.pic.style.clipPath = `inset(${(cy - h / 2) * out}px ${(box.w - cx - w / 2) * out}px ${(box.h - cy - h / 2) * out}px ${(cx - w / 2) * out}px round ${round}px)`;
  // в маленьком окошке виден весь кадр, на весь экран кадр держится за главное в нём
  const { w: fw, h: fh } = box.film;
  const focus = parseFloat(screen.item.focus) / 100;
  const scale = lerp(Math.max(rect.w / fw, rect.h / fh) * lerp(1.25, 1, small), 1, k) * 1.006;
  const x = lerp(cx, (box.w - fw) * focus + fw / 2, k) - fw / 2;
  const y = lerp(cy, box.h / 2, k) - fh / 2;
  const shift = `translate(${x}px, ${y}px) scale(${scale})`;
  screen.video.style.transform = shift;
  if (screen === screens[0]) reel.style.transform = shift;
}

export function drawCases(paused) {
  const bounds = journey.getBoundingClientRect();
  const p = -bounds.top / box.h;
  const visible = bounds.bottom > 0;
  const states = screens.map((_, i) => settle(growth(p, i)));
  const away = CALM.matches ? 0 : span(p, 0, 0.75);
  words.forEach((word) => {
    const [x, y] = word.dataset.fly.split(',').map(Number);
    word.style.transform = `translate(${x * away * box.w * 0.62}px, ${y * away * box.h * 0.75}px)`;
  });
  let active = -1;
  screens.forEach((screen, i) => {
    const { small, k } = states[i];
    const covered = (states[i + 1]?.k ?? 0) >= 1;
    const shown = visible && !covered && (i === 0 && !CALM.matches ? true : small > 0);
    screen.node.style.visibility = shown ? 'visible' : 'hidden';
    const open = shown && k > 0.86 && (states[i + 1]?.k ?? 0) < 0.6;
    screen.node.classList.toggle('on', open);
    if (open) active = i;
    if (shown) place(screen, i === 0 ? box.slot : box.thumb, small, k);
    if (screen.item.once && k === 0 && screen.video.currentTime > 0) screen.video.currentTime = 0;
    run(screen.video, shown && !paused && k > (screen.item.once ? 0.45 : 0));
    screen.k = k;
  });
  const fade = clamp((states[0].k - 0.4) / 0.4);
  reel.style.opacity = 1 - fade;
  run(reel, visible && !paused && fade < 1);
  if (active !== current) {
    current = active;
    [...index.children].forEach((button, i) => button.setAttribute('aria-current', String(i === active)));
  }
  index.classList.toggle('on', states[0].k > 0.95 && visible);
  const filmUnderBar = states[0].k > 0.9 && bounds.bottom > 60;
  const footerUnderBar = $('.end').getBoundingClientRect().top < 50;
  bar.classList.toggle('away', !paused && ((p > 0.1 && states[0].k < 0.97 && !CALM.matches) || (bounds.bottom > 60 && bounds.bottom < box.h * 0.55)));
  bar.classList.toggle('over', filmUnderBar || footerUnderBar);
  bar.classList.toggle('solid', !filmUnderBar && !footerUnderBar && bounds.bottom <= 60);
}
