// Семь услуг: слово расступается, между половинами открывается окошко с роликом
import { $, PHONE, clip, el, run, tidy } from './kit.js';
import { CASES, SERVICES } from './content.js';

const picture = (name) => (name === 'star' ? el('img', { src: window.STAR, alt: '' }) : clip(name));

export function buildServices(open) {
  const rows = SERVICES.map(({ cut, clip: name, items, sample }, i) => {
    const found = CASES.find((item) => item.id === sample);
    const card = found && el('button', { class: 'sample', type: 'button', style: `--focus:${found.focus}`, onclick: () => open(found.id, card) },
      el('img', { src: window.POSTERS[found.video], alt: '' }), el('span', {}, `Пример: ${tidy(found.name)}`));
    const win = el('span', { class: `win ${name}` });
    const mini = el('div', { class: `mini ${name}`, 'aria-hidden': 'true' });
    const more = el('div', { class: 'more', id: `service-${i}` }, el('div', {}, el('div', { class: 'in' }, mini, el('ul', {}, ...items.map((item) => el('li', {}, tidy(item)))), card)));
    const button = el('button', { class: 'name', type: 'button', 'aria-expanded': 'false', 'aria-controls': `service-${i}`, 'aria-label': cut.join('') },
      el('span', {}, cut[0]), el('span', { class: 'gap', 'aria-hidden': 'true' }, win), el('span', { class: 'after' }, cut[1]), el('i', { 'aria-hidden': 'true' }));
    const row = el('li', {}, el('h3', {}, button), more);
    const show = (on) => {
      const place = PHONE.matches ? mini : win;
      if (on && !place.firstChild) place.append(picture(name));
      row.classList.toggle('open', on || row.classList.contains('full'));
      run($('video', place), row.classList.contains('open'));
    };
    button.addEventListener('pointerenter', (event) => event.pointerType === 'mouse' && show(true));
    button.addEventListener('pointerleave', () => show(false));
    button.addEventListener('focus', () => button.matches(':focus-visible') && show(true));
    button.addEventListener('blur', () => show(false));
    button.addEventListener('click', () => {
      const full = !row.classList.contains('full');
      row.classList.toggle('full', full);
      button.setAttribute('aria-expanded', String(full));
      show(full);
    });
    return row;
  });
  $('.list').append(...rows);
}
