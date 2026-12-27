// Browser-only helpers. All user text is rendered through textContent or .value.
const $ = id => document.getElementById(id);
const queryLanguage = new URLSearchParams(location.search).get('lang');
let zh = queryLanguage ? queryLanguage.startsWith('zh') : navigator.language.startsWith('zh');
const t = (en, cn) => zh ? cn : en;
const make = (name, text = '', className = '') => {
  const item = document.createElement(name);
  item.textContent = text;
  item.className = className;
  return item;
};
function translate() {
  document.documentElement.lang = zh ? 'zh-CN' : 'en';
  for (const item of document.querySelectorAll('[data-en]')) {
    const text = t(item.dataset.en, item.dataset.zh);
    if (item.tagName === 'TEXTAREA') item.placeholder = text;
    else item.textContent = text;
  }
  $('language').textContent = t('中文', 'English');
  $('language').setAttribute('aria-label', t('切换到中文', 'Switch to English'));
}
let timer;
function notify(text) {
  clearTimeout(timer);
  $('message').textContent = text;
  $('message').hidden = false;
  timer = setTimeout(() => { $('message').hidden = true; }, 3400);
}
function download(text, name, type = 'text/plain;charset=utf-8') {
  const url = URL.createObjectURL(new Blob([text], {type}));
  const link = make('a');
  link.href = url;
  link.download = name;
  document.body.append(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 15000);
}
async function copyText(text) {
  try {
    await navigator.clipboard.writeText(text);
  } catch {
    const area = make('textarea');
    area.value = text;
    area.className = 'clipboard';
    document.body.append(area);
    area.select();
    let ok = false;
    try { ok = document.execCommand('copy'); } catch {}
    area.remove();
    if (!ok) {
      notify(t('Copy blocked. Select the result and copy manually.', '浏览器限制了复制，请选中结果后手动复制。'));
      return;
    }
  }
  notify(t('Copied to clipboard', '已复制到剪贴板'));
}
function outputActions(getText, getName, enabled = () => true) {
  $('copy').onclick = () => { if (enabled()) copyText(getText()); };
  $('download').onclick = () => { if (enabled()) download(getText(), getName()); };
}
function setActions(ready) {
  $('copy').disabled = $('download').disabled = !ready;
}
function status(text, warning = false, id = 'status') {
  const node = $(id);
  node.textContent = text;
  node.classList.toggle('warning', warning);
}
function tabGroup(id, onChange) {
  const buttons = [...$(id).querySelectorAll('button')];
  const select = value => {
    for (const button of buttons) button.setAttribute('aria-pressed', button.value === value);
    onChange(value);
  };
  for (const button of buttons) button.onclick = () => select(button.value);
  return select;
}
function setup({sample, clear, render}) {
  $('language').onclick = () => { zh = !zh; translate(); render(); };
  $('sample').onclick = sample;
  $('clear').onclick = clear;
  translate();
  sample();
}
async function readTextFiles(files, accepts, limit) {
  const chosen = [...files];
  if (chosen.length > limit || chosen.reduce((n, f) => n + f.size, 0) > 5 * 1024 * 1024) {
    throw new Error(t('Limit of ' + limit + ' file(s), 5 MiB in total.', '最多 ' + limit + ' 个文件，共计不超过 5 MiB。'));
  }
  const result = [];
  const decoder = new TextDecoder('utf-8', {fatal:true});
  for (const file of chosen) {
    if (!accepts.some(ext => file.name.toLowerCase().endsWith(ext))) {
      throw new Error(t('Expected ', '请选择 ') + accepts.join(' / '));
    }
    try {
      const text = decoder.decode(await file.arrayBuffer());
      if (text.includes('\0')) throw new Error();
      result.push({name:file.name, text});
    } catch {
      throw new Error(t('Expected UTF-8 text in ', '请使用 UTF-8 文本文件 ') + file.name);
    }
  }
  return result;
}
// Wire up both the keyboard-accessible file picker and drag & drop.
function filesFor(id, accepted, onRead, limit = 1) {
  const picker = $(id);
  const panel = picker.closest('[data-drop]');
  const ext = accepted.split(',');
  picker.accept = accepted;
  picker.multiple = limit > 1;
  let revision = 0;
  async function handle(files) {
    if (!files.length) return;
    const current = ++revision;
    try {
      const results = await readTextFiles(files, ext, limit);
      if (current === revision) onRead(results);
    } catch (error) { notify(error.message); }
  }
  picker.onchange = () => { handle(picker.files); picker.value = ''; };
  panel.ondragover = event => { event.preventDefault(); panel.classList.add('over'); };
  panel.ondragleave = () => panel.classList.remove('over');
  panel.ondrop = event => {
    event.preventDefault();
    panel.classList.remove('over');
    handle(event.dataTransfer.files);
  };
  return () => { revision++; };
}
document.addEventListener('dragover', e => e.preventDefault());
document.addEventListener('drop', e => e.preventDefault());
