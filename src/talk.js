// Форма из одной фразы. Сервера у черновика нет, поэтому она готовит письмо
import { $, $$, el } from './kit.js';

const MAIL = 'hello@sarafanproject.ru';
const TASKS = ['Стратегия', 'Брендинг', 'Сайт', 'Реклама в интернете', 'ТВ, радио, наружка', 'PR и блогеры', 'Видео и контент', 'Весь маркетинг'];
const sheet = $('.talk');
const form = $('form', sheet);

export function resetTalk() {
  form.hidden = false;
  $('.thanks', sheet).hidden = true;
}

function send(event) {
  event.preventDefault();
  const fields = $$('input', form);
  fields.forEach((field) => field.setAttribute('aria-invalid', String(!field.value.trim())));
  const empty = fields.find((field) => !field.value.trim());
  $('.error', form).textContent = empty ? 'Заполните, пожалуйста, выделенные поля.' : '';
  if (empty) return empty.focus();
  const { name, firm, reach } = Object.fromEntries(new FormData(form));
  const tasks = $$('[aria-pressed=true]', form).map((chip) => chip.textContent).join(', ');
  const body = `Меня зовут ${name.trim()}.\nМы занимаемся: ${firm.trim()}.\n${tasks ? `Что нужно сделать: ${tasks}.\n` : ''}Ответить можно: ${reach.trim()}.`;
  const link = el('a', { href: `mailto:${MAIL}?subject=${encodeURIComponent('Обсудить проект')}&body=${encodeURIComponent(body)}` });
  document.body.append(link);
  link.click();
  link.remove();
  form.hidden = true;
  $('.thanks', sheet).hidden = false;
  $('.thanks', sheet).focus();
}

export function buildTalk() {
  $('.chips', form).append(...TASKS.map((task) => el('button', {
    type: 'button', 'aria-pressed': 'false',
    onclick: ({ currentTarget: chip }) => chip.setAttribute('aria-pressed', String(chip.getAttribute('aria-pressed') !== 'true')),
  }, task)));
  form.addEventListener('submit', send);
  form.addEventListener('input', ({ target }) => {
    target.removeAttribute('aria-invalid');
    $('.error', form).textContent = '';
  });
}
