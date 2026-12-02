'use strict';
const sections = {all:'All materials',q:'Questions & answers',w:'Glossary',c:'Case studies'};
const labels = {q:'Question',w:'Term',c:'Case'};
const answerLabels = {q:'Sample answer',w:'Uzbek translation',c:'Sample analysis'};
const normalize = value => value.toLowerCase().normalize('NFKD').replace(/['’‘ʻʼ`´]/g,'').replace(/[^\p{L}\p{N}]+/gu,' ').trim();
const records = window.studyData.map(item => ({
  ...item, key: normalize(item.title),
  searchable: normalize(item.title + ' ' + (item.definition ?? '') + ' ' + item.answer + ' ' + labels[item.type] + ' ' + item.number)
}));
const search = document.querySelector('#search');
const filters = document.querySelector('#filters');
const results = document.querySelector('#results');
const more = document.querySelector('#more');
const heading = document.querySelector('#heading');
const count = document.querySelector('#count');
let section = 'q';
let limit = 16;
const buttons = new Map();
function element(tag, content, className) {
  const node = document.createElement(tag);
  if (content !== undefined) node.textContent = content;
  if (className) node.className = className;
  return node;
}
for (const [key, label] of Object.entries(sections)) {
  const button = element('button', label);
  button.type = 'button';
  button.append(element('small', records.filter(item => key === 'all' || key === item.type).length));
  button.addEventListener('click', () => { section = key; limit = 16; render(); });
  filters.append(button);
  buttons.set(key, button);
}
function render() {
  const query = normalize(search.value);
  const terms = query ? query.split(' ') : [];
  const filtered = records.filter(item => (section === 'all' || section === item.type) &&
    terms.every(term => item.searchable.includes(term)));
  if (query) {
    const rank = item => item.key === query ? 0 : item.key.startsWith(query) ? 1 : item.key.includes(query) ? 2 : 3;
    filtered.sort((a,b) => rank(a) - rank(b));
  }
  for (const [key, button] of buttons) button.setAttribute('aria-pressed', String(key === section));
  heading.textContent = sections[section];
  count.textContent = filtered.length + (query ? (filtered.length === 1 ? ' result' : ' results') : (filtered.length === 1 ? ' item' : ' items'));
  results.replaceChildren();
  more.hidden = filtered.length <= limit;
  if (!filtered.length) {
    results.append(element('p', 'No matches found. Try a different search term.', 'empty'));
    return;
  }
  const fragment = document.createDocumentFragment();
  for (const item of filtered.slice(0,limit)) {
    const card = element('details');
    const summary = element('summary');
    const caption = element('span');
    caption.append(element('span', item.type === 'w' ? labels.w : labels[item.type] + ' ' + item.number, 'meta'),
      element('span', item.title, 'title'));
    const toggle = element('span', undefined, 'toggle');
    toggle.setAttribute('aria-hidden','true');
    summary.append(caption,toggle);
    const answer = element('div', undefined, 'answer');
    const body = element('p', item.answer);
    body.lang = item.type === 'w' ? 'uz' : 'en';
    caption.lastElementChild.lang = 'en';
    if (item.type === 'w') {
      const definition = element('p', item.definition);
      definition.className = 'definition';
      answer.append(element('strong', 'English definition'), definition);
    }
    answer.append(element('strong', answerLabels[item.type]), body);
    card.append(summary,answer);
    fragment.append(card);
  }
  results.append(fragment);
}
search.form.addEventListener('submit', event => event.preventDefault());
search.addEventListener('input', () => { section = search.value.trim() ? 'all' : 'q'; limit = 16; render(); });
more.addEventListener('click', () => {
  const firstNew = limit;
  limit += 16;
  render();
  results.children[firstNew]?.querySelector('summary').focus();
});
document.addEventListener('keydown', event => {
  if (event.key === '/' && !event.ctrlKey && !event.metaKey && !event.altKey && !event.target.closest('input, textarea, [contenteditable]')) {
    event.preventDefault();
    search.focus();
  }
});
render();