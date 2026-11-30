// Shared paper-atlas controls. Text is always inserted as text, including source titles.
export const byId = (id) => document.getElementById(id);
export const tr = (atlas, zh, en) => (atlas.locale === 'zh' ? zh : en);
export function element(tag, text = '', className = '') {
  const item = document.createElement(tag);
  if (text) item.textContent = text;
  if (className) item.className = className;
  return item;
}
export function action(text, run, className = 'research-button') {
  const item = element('button', text, className);
  item.type = 'button';
  item.addEventListener('click', run);
  return item;
}
export function svg(tag, attrs, parent) {
  const item = document.createElementNS('http://www.w3.org/2000/svg', tag);
  for (const [key, value] of Object.entries(attrs)) item.setAttribute(key, value);
  if (parent) parent.append(item);
  return item;
}
export function activateSvg(item, label, run) {
  item.setAttribute('role', 'button');
  item.setAttribute('aria-label', label);
  item.setAttribute('tabindex', '0');
  svg('title', {}, item).textContent = label;
  item.addEventListener('click', run);
  item.addEventListener('keydown', (event) => {
    if (event.key !== 'Enter' && event.key !== ' ') return;
    event.preventDefault();
    event.stopPropagation();
    run();
  });
}
export function reveal(elementToShow) {
  const pane = byId('chronicle-pane');
  const header = pane.querySelector('.dynasty-banner');
  const top = pane.getBoundingClientRect().top;
  const inset = getComputedStyle(header).position === 'sticky' ? header.offsetHeight : 0;
  pane.scrollTop += elementToShow.getBoundingClientRect().top - top - inset - 12;
}
export const kindNames = {
  transmission: ['历史传承', 'Transmission'],
  development: ['历史演变', 'Development'],
  fusion: ['艺术融合', 'Fusion'],
  influence: ['音乐影响', 'Influence'],
  shared_melody: ['曲调同源', 'Shared melody'],
  variation: ['加花变奏', 'Variation'],
  adaptation: ['音乐改编', 'Adaptation'],
  version: ['谱本与版本', 'Version'],
  instrument_relation: ['乐器关联', 'Instrument use'],
  documentation: ['文献与物证', 'Documentation'],
  recording: ['录音', 'Recording'],
  circulation: ['文化传播', 'Circulation'],
  comparison: ['风格比较', 'Comparison'],
  repertoire: ['代表曲目', 'Repertory'],
  safeguarding: ['保护列录', 'Heritage listing'],
  score: ['刊谱或成书', 'Print or text'],
  practice: ['演奏与教学', 'Practice'],
  tune: ['曲调', 'Tune'],
  event: ['历史事件', 'Event'],
  vocal: ['声腔与传统', 'Vocal tradition']
};
export const kindLabel = (atlas, key) => tr(atlas, ...kindNames[key]);
export function clock(seconds) {
  return Math.floor(seconds / 60) + ':' + String(Math.floor(seconds % 60)).padStart(2, '0');
}
