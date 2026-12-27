const example = [
  'Method,Accuracy ↑,F1 ↑,Latency ↓',
  'Baseline,86.4 ± 0.3,81.1,22.8',
  'Compact,88.2 ± 0.4,83.9,9.4',
  'Large,91.0 ± 0.2,85.3,31.6',
  'Hybrid,91.0 ± 0.3,86.7,12.1'
].map(row => row.replaceAll(',', '\t')).join('\n');
let format = 'latex', directions = [], previous = [];
const formats = {
  latex:['LaTeX','tex','booktabs'],
  markdown:['Markdown','md','GitHub Flavored Markdown'],
  typst:['Typst','typ','Typst']
};
function options(headers) {
  const nodes = headers.map((name,i) => {
    const label = make('label');
    const select = make('select');
    select.setAttribute('aria-label', name + ' ' + t('ranking','排名'));
    for (const [value,text] of [['max',t('↑ Higher','↑ 越大越好')], ['min',t('↓ Lower','↓ 越小越好')], ['off',t('Skip','忽略')]]) {
      select.add(new Option(text, value));
    }
    select.value = directions[i];
    select.onchange = () => { directions[i] = select.value; render(false); };
    label.append(make('span',name || '#'+(i+1)),select);
    return label;
  });
  $('directions').replaceChildren(...nodes);
}
function explain(error) {
  const [key,row,got,expected] = error.message.split(':');
  if (key === 'width') return t(`Row ${row} has ${got} cells, expected ${expected}.`,`第 ${row} 行有 ${got} 列，应为 ${expected} 列。`);
  if (key === 'quote') return t('Check quotation marks in the source.', '请检查原文的引号是否配对。');
  if (key === 'delimiter') return t('Need two or more columns. Check the delimiter.', '至少需要两列，请检查分隔符。');
  return t('Table is too large. See the limits below.', '表格过大，请查看下方限制。');
}
function render(resetControls = true) {
  const separator = $('delimiter').value;
  let rows;
  const [name,ext,dependency] = formats[format];
  $('kind').textContent = name;
  $('saveLabel').textContent = t('Download .','下载 .')+ext;
  $('require').textContent = dependency;
  try { rows = parseTable($('input').value, separator === 'tab' ? '\t' : separator); }
  catch (error) { showEmpty(explain(error), true); return; }
  if (rows.length < 2) {
    showEmpty(t('Add a header and at least one row.', '请添加表头和至少一行数据。'));
    return;
  }
  const headers = rows[0];
  directions = headers.map((h,i) => previous[i] === h ? directions[i] : directionFor(h,i));
  previous = headers;
  if (resetControls) options(headers);
  const {ranks, mixed} = rankRows(rows, directions);
  const second = $('runner').checked;
  const table = make('table');
  const head = table.createTHead();
  const body = table.createTBody();
  rows.slice(0,51).forEach((row,i) => {
    const tr = (i ? body : head).insertRow();
    row.forEach((cell,j) => {
      const el = make(i ? 'td' : 'th');
      const rank = ranks[i][j];
      if (rank === 1 || (second && rank === 2)) el.append(make(rank === 1 ? 'strong' : 'ins', cell));
      else el.textContent = cell;
      tr.append(el);
    });
  });
  $('preview').replaceChildren(table);
  $('output').value = formatTable(rows, ranks, format, second);
  status(mixed.length ? t('Mixed units, skipped ', '混用百分数，已跳过 ') + mixed.map(i=>headers[i]).join(', ') :
    t('Bold marks the best value. Ties share a rank.', '加粗标记最优值，并列值共享名次。'), !!mixed.length, 'note');
  const rowCount = (rows.length-1) + (rows.length === 2 ? ' row' : ' rows');
  status(t(`${rowCount} · ${headers.length} columns`,`${rows.length-1} 行 · ${headers.length} 列`) +
    (rows.length > 51 ? t(' · First 50 shown',' · 仅预览前 50 行') : ''));
  setActions(true);
}
function showEmpty(reason, error = false) {
  $('output').value = '';
  $('preview').replaceChildren(make('p', reason, 'empty'));
  $('directions').replaceChildren();
  status('', false, 'note');
  status(error ? t('Check input','请检查输入') : '', error);
  setActions(false);
}
function load(text) {
  $('input').value = text;
  $('delimiter').value = 'auto';
  previous = [];
  render();
}
const cancelRead = filesFor('pick','.tsv,.csv,.txt', ([file]) => load(file.text));
$('input').oninput = () => { cancelRead(); render(); };
$('delimiter').onchange = () => render();
$('runner').onchange = () => render(false);
tabGroup('formats', value => { format = value; render(false); });
outputActions(()=>$('output').value, ()=>'results.'+formats[format][1]);
setup({
  sample() { cancelRead(); $('runner').checked = true; load(example); },
  clear() { cancelRead(); load(''); $('input').focus(); },
  render
});
