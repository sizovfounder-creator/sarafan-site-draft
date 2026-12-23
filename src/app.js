import { $, $$, CALM, clamp } from './kit.js';
import { buildCases, drawCases, jumpToCase } from './cases.js';
import { openCase } from './case-page.js';
import { closeTop, openSheet, topLayer } from './layers.js';
import { buildServices } from './services.js';
import { buildTalk, resetTalk } from './talk.js';

document.documentElement.classList.add('js');
history.scrollRestoration = 'manual';

buildCases(openCase);
buildServices(openCase);
buildTalk();

const smooth = () => (CALM.matches ? 'instant' : 'smooth');
const go = (link) => {
  if (link.matches('[data-cases]')) return jumpToCase(0, true);
  if (link.matches('[data-top]')) return scrollTo({ top: 0, behavior: smooth() });
  $(link.getAttribute('href')).scrollIntoView({ behavior: smooth() });
};
$$('a[href^="#"]').forEach((link) => link.addEventListener('click', (event) => {
  event.preventDefault();
  if (topLayer()) closeTop(() => go(link));
  else go(link);
}));
$$('[data-form]').forEach((button) => button.addEventListener('click', () => { resetTalk(); openSheet($('.talk'), button); }));
$('[data-menu]').addEventListener('click', ({ currentTarget }) => openSheet($('.menu'), currentTarget));
$$('[data-close]').forEach((button) => button.addEventListener('click', () => closeTop()));

// Блоки появляются один раз, когда до них доскроллили
const seen = new IntersectionObserver((entries) => entries.forEach((entry) => {
  if (!entry.isIntersecting) return;
  entry.target.classList.add('seen');
  seen.unobserve(entry.target);
}), { rootMargin: '0px 0px -8% 0px' });
const groups = ['.clients h2, .logos li', '.services h2', '.list>li', '.process h2, .process li', '.team h2, .team li', '.end h2, .end>p, .end>.button'];
groups.forEach((group) => $$(group).forEach((node, i) => {
  node.classList.add('rise');
  node.style.setProperty('--late', `${Math.min(i, 5) * 0.06}s`);
  seen.observe(node);
}));

const track = $('.track');
const star = $('img', track);
function rollStar() {
  const bounds = track.getBoundingClientRect();
  if (bounds.bottom < 0 || bounds.top > innerHeight) return;
  const p = CALM.matches ? 1 : clamp((innerHeight * 0.92 - bounds.top) / (innerHeight * 0.62));
  const way = bounds.width - bounds.height;
  star.style.transform = `translateX(${way * p}px) rotate(${(way * p * 360) / (Math.PI * bounds.height)}deg)`;
}

function tick() {
  drawCases(Boolean(topLayer()));
  rollStar();
  requestAnimationFrame(tick);
}
const linked = location.hash.match(/^#case\/(.+)$/)?.[1];
document.fonts.ready.then(() => {
  dispatchEvent(new Event('resize'));
  tick();
  if (linked) { history.replaceState(null, '', location.pathname); openCase(linked); }
});
