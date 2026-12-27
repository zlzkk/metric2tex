import { readFile, writeFile } from 'node:fs/promises';

// Inline local sources so the downloaded page works even over file://.
const read = name => readFile(new URL('./src/' + name, import.meta.url), 'utf8');
const [template, css, ...scripts] = await Promise.all(
  ['page.html', 'style.css', 'engine.mjs', 'browser.js', 'app.js'].map(read)
);
const js = scripts.join('\n');
if (/<\/script/i.test(js)) throw new Error('Escape the closing script tag inside JS strings.');
const html = template.replace('/* CSS */', () => css).replace('/* JS */', () => js);
await writeFile(new URL('./index.html', import.meta.url), html);
