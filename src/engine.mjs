// Quoted CSV/TSV including escaped quotes, CRLF and multiline cells.
export function delimiterFor(input) {
  const counts = new Map([['\t',0], [',',0], [';',0]]);
  const text = input.trimStart();
  let quoted = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (c === '"') {
      if (quoted && text[i+1] === '"') i++;
      else quoted = !quoted;
    } else if (!quoted) {
      if (c === '\n' || c === '\r') break;
      if (counts.has(c)) counts.set(c, counts.get(c) + 1);
    }
  }
  return counts.get('\t') ? '\t' : counts.get(';') > counts.get(',') ? ';' : ',';
}

export function parseTable(input, delimiter = 'auto') {
  if (input.length > 5 * 1024 * 1024) throw new Error('large');
  if (!input.trim()) return [];
  const sep = delimiter === 'auto' ? delimiterFor(input) : delimiter;
  const text = input.replace(/^\uFEFF/, '').replace(/\r\n?/g, '\n');
  const rows = [];
  let field = '', row = [], quoted = false, ended = false;
  function finishCell() {
    row.push(field.trim());
    field = '';
    ended = false;
    if (row.length > 100) throw new Error('large');
  }
  function finishRow() {
    finishCell();
    if (row.some(Boolean)) {
      if (rows.length && row.length !== rows[0].length) {
        throw new Error(`width:${rows.length + 1}:${row.length}:${rows[0].length}`);
      }
      rows.push(row);
      if (rows.length > 5001 || rows.length * row.length > 100000) throw new Error('large');
    }
    row = [];
  }
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (quoted) {
      if (c !== '"') field += c;
      else if (text[i+1] === '"') { field += '"'; i++; }
      else { quoted = false; ended = true; }
    } else if (c === sep) finishCell();
    else if (c === '\n') finishRow();
    else if (ended) {
      if (!/\s/.test(c)) throw new Error('quote');
    } else if (c === '"' && !field.trim()) { field = ''; quoted = true; }
    else field += c;
  }
  if (quoted) throw new Error('quote');
  if (field.length || row.length || ended) finishRow();
  if (rows.length && rows[0].length < 2) throw new Error('delimiter');
  return rows;
}

const decimal = '[+-]?(?:\\d+(?:\\.\\d*)?|\\.\\d+)(?:[eE][+-]?\\d+)?';
const metric = new RegExp('^(' + decimal + ')\\s*(%?)\\s*(?:(?:±|\\+/-)\\s*' + decimal + '\\s*(%?))?$');
export function score(value) {
  const match = metric.exec(String(value).trim().replaceAll('−','-'));
  if (!match || !Number.isFinite(+match[1])) return null;
  // Preserve displayed numbers. Do not silently mix percentage points and raw ratios.
  return {value:+match[1], unit:match[2] || match[3] || ''};
}

export function directionFor(header, index) {
  if (index === 0) return 'off';
  if (header.includes('↑')) return 'max';
  if (header.includes('↓') || /\b(loss|error|mse|rmse|mae|wer|cer|perplexity|ppl|latency|time|size|params|flops|memory|cost|fid|ms)\b/i.test(header.replaceAll('_',' '))) return 'min';
  return 'max';
}

export function rankRows(rows, directions) {
  if (!rows.length) return {ranks:[],mixed:[]};
  const ranks = rows.map(row => row.map(() => 0));
  const mixed = [];
  for (let col = 0; col < rows[0].length; col++) {
    const dir = directions[col];
    if (dir !== 'max' && dir !== 'min') continue;
    const values = rows.map((row, i) => i ? score(row[col]) : null);
    const valid = values.filter(Boolean);
    if (new Set(valid.map(n => n.unit)).size > 1) { mixed.push(col); continue; }
    const distinct = [...new Set(valid.map(n => n.value))].sort((a,b) => dir === 'max' ? b-a : a-b);
    values.forEach((v, i) => {
      if (v) ranks[i][col] = v.value === distinct[0] ? 1 : v.value === distinct[1] ? 2 : 0;
    });
  }
  return {ranks, mixed};
}

function latex(text) {
  const escaped = {'\\':'\\textbackslash{}','^':'\\textasciicircum{}','~':'\\textasciitilde{}',
    '±':'$\\pm$','↑':'$\\uparrow$','↓':'$\\downarrow$','−':'$-$','≤':'$\\leq$','≥':'$\\geq$'};
  return text.replace(/\n/g, ' ').replace(/[\\^~±↑↓−≤≥&%$#_{}]/g, ch => escaped[ch] || '\\'+ch);
}
function markdown(text) {
  return text.replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;')
    .replace(/[\\|*_\x60[\]~]/g, ch => '\\' + ch).replace(/\n/g,'<br>');
}

export function formatTable(rows, ranks, format = 'latex', runnerUp = true) {
  if (!rows.length) return '';
  const n = rows[0].length;
  function renderRow(row,i) {
    return row.map((cell,j) => {
      const rank = ranks[i][j];
      if (format === 'typst') {
        const literal = 'text(' + JSON.stringify(cell) + ')';
        return i === 0 || rank === 1 ? 'strong(' + literal + ')' :
          rank === 2 && runnerUp ? 'underline(' + literal + ')' : literal;
      }
      if (format === 'markdown') {
        const value = markdown(cell);
        return rank === 1 ? '**'+value+'**' : rank === 2 && runnerUp ? '<ins>'+value+'</ins>' : value;
      }
      const value = latex(cell);
      return rank === 1 ? '\\textbf{'+value+'}' : rank === 2 && runnerUp ? '\\underline{'+value+'}' : value;
    });
  }
  const cells = rows.map(renderRow);
  if (format === 'markdown') {
    cells.splice(1, 0, [':---', ...Array(n-1).fill('---:')]);
    return cells.map(row => '| ' + row.join(' | ') + ' |').join('\n');
  }
  if (format === 'typst') {
    return ['#table(', '  columns: '+n+',','  align: (left, '+Array(n-1).fill('right').join(', ')+'),',
      '  table.header('+cells[0].join(', ')+'),',
      ...cells.slice(1).map(row => '  '+row.join(', ')+','), ')'].join('\n');
  }
  const line = row => '  ' + row.join(' & ') + ' \\\\';
  return ['% Requires \\usepackage{booktabs}', '\\begin{tabular}{l'+'r'.repeat(n-1)+'}', '  \\toprule',
    line(cells[0]), '  \\midrule', ...cells.slice(1).map(line), '  \\bottomrule', '\\end{tabular}'].join('\n');
}
