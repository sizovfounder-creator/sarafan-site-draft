// Страница кейса: картинка остаётся на месте, лист с рассказом наезжает снизу
import { $, clip, el, run, tidy, CALM } from './kit.js';
import { CASES } from './content.js';
import { closeTop, dropUnderTop, insetFrom, play, pushLayer, topLayer } from './layers.js';
import { caseTop, caseVideo } from './cases.js';

const seen = new IntersectionObserver((entries) => entries.forEach((entry) => {
  entry.target.classList.toggle('seen', entry.isIntersecting || entry.target.classList.contains('seen'));
  const video = $('video', entry.target);
  if (video) run(video, entry.isIntersecting);
}), { threshold: 0.15 });

function dots({ total, asked, note }) {
  const grid = el('div', { 'aria-hidden': 'true' }, ...Array.from({ length: total }, (_, i) => el('i', { style: `--i:${i}`, class: i < asked ? 'asked' : '' })));
  return el('div', { class: 'dots' }, el('p', {}, tidy(note)), grid);
}

function build(item) {
  const next = CASES[(CASES.indexOf(item) + 1) % CASES.length];
  const video = clip(item.video, { loop: !item.once });
  const figure = el('div', { class: 'cut', style: `--focus:${item.focus};--n:${item.figure.length}` }, clip(item.video), el('strong', {}, item.figure.replaceAll(' ', '\u00a0')));
  const nextButton = el('button', { class: 'next', type: 'button', style: `--focus:${next.focus}`, onclick: () => openCase(next.id, nextButton) },
    el('img', { src: window.POSTERS[next.video], alt: '' }), el('span', {}, 'Следующий кейс', el('b', {}, tidy(next.name))));
  const node = el('div', { class: 'case', role: 'dialog', 'aria-modal': 'true', 'aria-label': `Кейс ${item.name}`, tabindex: '-1' },
    el('button', { class: 'button close', type: 'button', onclick: () => closeTop() }, 'Закрыть'),
    el('div', { class: 'cover', style: `--focus:${item.focus};--lift:${item.lift}` }, video),
    el('div', { class: 'page' },
      el('h2', { class: 'title' }, tidy(item.name)),
      el('div', { class: 'body' },
        el('h2', {}, tidy(item.ask)),
        el('div', { class: 'two' }, el('p', {}, tidy(item.task)), el('ul', {}, ...item.done.map((line) => el('li', {}, tidy(line))))),
        figure, el('p', { class: 'unit' }, tidy(item.unit)),
        el('div', { class: 'rest' }, ...item.rest.map(([value, label]) => el('p', {}, el('strong', {}, value.replaceAll(' ', '\u00a0')), el('span', {}, tidy(label))))),
        item.dots ? dots(item.dots) : null),
      nextButton));
  node.addEventListener('scroll', () => node.classList.toggle('past', node.scrollTop > innerHeight * 0.6), { passive: true });
  seen.observe(figure);
  if (item.dots) seen.observe($('.dots', node));
  return { node, video };
}

const ready = (video) => new Promise((done) => {
  if (video.readyState >= 2 && !video.seeking) return done();
  const finish = () => done();
  video.addEventListener('seeked', finish, { once: true });
  video.addEventListener('loadeddata', () => { if (!video.seeking) finish(); }, { once: true });
  setTimeout(finish, 350);
});

let opening = false;
export async function openCase(id, origin = null, { silent = false } = {}) {
  const item = CASES.find((entry) => entry.id === id);
  if (!item || opening) return;
  opening = true;
  const { node, video } = build(item);
  const page = $('.page', node);
  const fromCase = topLayer()?.key === 'case';
  const twin = caseVideo(id);
  const start = !origin && twin ? twin.currentTime : 0;
  node.classList.add('busy');
  node.style.visibility = 'hidden';
  document.body.append(node);
  if (start) video.currentTime = start;
  await ready(video);
  if (!item.once || start < video.duration - 0.05) run(video, true);
  node.style.visibility = '';
  if (origin) play(node, [{ clipPath: insetFrom(origin.getBoundingClientRect(), '18px') }, { clipPath: 'inset(0px round 0px)' }], { duration: 720 });
  pushLayer({
    key: 'case', node, origin, hash: `#case/${id}`,
    leave: async (layer) => {
      node.classList.add('busy');
      const fresh = layer.origin?.isConnected && layer.origin.getBoundingClientRect();
      if (!layer.origin && topLayer() == null) scrollTo({ top: caseTop(CASES.indexOf(item)), behavior: 'instant' });
      if (node.scrollTop < innerHeight * 0.5) {
        run(video, false);
        play(video, [{ transform: getComputedStyle(video).transform }, { transform: 'none' }], { duration: 420 });
        await play(page, [{ transform: 'none' }, { transform: `translateY(${page.getBoundingClientRect().height ? innerHeight * 0.5 : 0}px)` }], { duration: 420, easing: 'cubic-bezier(.5,0,.75,0)' }).finished;
      }
      await (fresh && fresh.width
        ? play(node, [{ clipPath: 'inset(0px round 0px)' }, { clipPath: insetFrom(fresh, '18px') }], { duration: 560 })
        : play(node, [{ opacity: 1 }, { opacity: 0 }], { duration: 320, easing: 'ease' })).finished;
      node.remove();
      if (layer.origin || topLayer()) return;
      await new Promise((done) => { requestAnimationFrame(() => requestAnimationFrame(done)); });
      layer.back = $(`[data-case="${id}"] .button`);
    },
  }, { swap: fromCase, silent });
  node.focus({ preventScroll: true });
  const rise = play(page, [{ transform: 'translateY(50vh)' }, { transform: 'none' }], { duration: 900, delay: origin ? 420 : 40, easing: 'cubic-bezier(.16,1,.3,1)' });
  const lift = play(video, [{ transform: 'none' }, { transform: getComputedStyle(video).transform }], { duration: 900, delay: origin ? 420 : 40, easing: 'cubic-bezier(.16,1,.3,1)' });
  await rise.finished;
  rise.cancel();
  lift.cancel();
  node.getAnimations().forEach((animation) => animation.cancel());
  if (fromCase) dropUnderTop();
  node.classList.remove('busy');
  opening = false;
  if (CALM.matches) run(video, false);
}
