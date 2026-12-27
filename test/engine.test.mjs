import test from 'node:test';
import assert from 'node:assert/strict';
import { parseTable, rankRows, score, directionFor, formatTable } from '../src/engine.mjs';

test('quotes, embedded CRLF, BOM and final empty cell',() => {
  assert.deepEqual(parseTable('\uFEFFx,y,z\r\n"a,""b""\r\nc",12,\r\n'),[['x','y','z'],['a,"b"\nc','12','']]);
});
test('detects tab or semicolon and ignores commas in quotes',() => {
  assert.equal(parseTable('a,b\tc\nX\t9')[0][0], 'a,b');
  assert.equal(parseTable('"a,b";c\nX;9')[1][1], '9');
});
test('incomplete input cannot silently export',() => {
  assert.throws(()=>parseTable('x,y\n"oops'),/quote/);
  assert.throws(()=>parseTable('x,y\na,3,4'),/width:2:3:2/);
  assert.throws(()=>parseTable('x\ny'),/delimiter/);
});
test('numeric forms and uncertainty',() => {
  assert.equal(score('−3.5e-1 ± .04').value, -.35);
  assert.deepEqual(score('8.1 +/- .2%'),{value:8.1,unit:'%'});
  assert.equal(score('18 ms'),null);
  assert.equal(score('n/a'),null);
  assert.equal(directionFor('Error ↑',1),'max');
  assert.equal(directionFor('Latency',1),'min');
});
test('distinct ranks preserve all ties and skip missing cells',() => {
  const rows = parseTable('n,x,y\na,1,2\nb,3,0\nc,3,-\nd,2,0');
  assert.deepEqual(rankRows(rows,['off','max','min']).ranks,
    [[0,0,0],[0,0,2],[0,1,1],[0,1,0],[0,2,1]]);
});
test('mixed percentages are never ranked as decimals',() => {
  assert.deepEqual(rankRows(parseTable('m,x\nA,90%\nB,0.95'), ['off','max']).mixed,[1]);
});
test('escape markup and preserve data in all output formats',() => {
  const rows = [['Model','F1 ↑'],['A&B_2','98%'],['C|D','95%']];
  const {ranks} = rankRows(rows,['off','max']);
  const tex = formatTable(rows, ranks);
  assert.ok(tex.includes('A\\&B\\_2 & \\textbf{98\\%} \\\\'));
  assert.ok(tex.includes('\\underline{95\\%}'));
  assert.ok(formatTable(rows,ranks,'markdown').includes('C\\|D | <ins>95%</ins>'));
  assert.ok(formatTable(rows,ranks,'typst',false).includes('strong(text("98%"))'));
  assert.ok(!formatTable(rows,ranks,'latex',false).includes('underline'));
});
