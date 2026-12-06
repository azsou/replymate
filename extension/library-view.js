'use strict';
const rmLayoutKey = 'replymate.library.layout.v1';
function rmReadLayout(get) {
  try { return get(rmLayoutKey) === 'list' ? 'list' : 'cards'; }
  catch { return 'cards'; }
}
function rmSaveLayout(set, mode) {
  if (mode !== 'list' && mode !== 'cards') return false;
  try { set(rmLayoutKey, mode); return true; } catch { return false; }
}
function rmEmptyMessage(count, favorites, query) {
  if (count) return '';
  if (query.trim()) return '没有匹配的记录。清除筛选可查看当前列表。';
  return favorites ? '还没有收藏。你主动收藏的候选会出现在这里。' : '还没有历史记录。这里不记录浏览，只保留你主动收藏过的候选。';
}
function rmMountLayout() {
  const rows = document.getElementById('rows');
  const buttons = [...document.querySelectorAll('[data-rm-layout]')];
  function show(mode) {
    rows.dataset.layout = mode;
    for (const button of buttons) button.setAttribute('aria-pressed', String(button.dataset.rmLayout === mode));
  }
  show(rmReadLayout(key => localStorage.getItem(key)));
  for (const button of buttons) button.addEventListener('click', () => {
    const mode = button.dataset.rmLayout;
    show(mode);
    rmSaveLayout((key, value) => localStorage.setItem(key, value), mode);
  });
}
if (typeof document !== 'undefined') rmMountLayout();
