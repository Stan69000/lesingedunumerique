import { readdir, readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { test } from 'node:test';
import assert from 'node:assert/strict';
async function walk(dir) {
  const files = [];
  for (const item of await readdir(dir, { withFileTypes:true })) {
    const path = join(dir,item.name);
    if (item.isDirectory()) files.push(...await walk(path));
    else if (path.endsWith('.html')) files.push(path);
  }
  return files;
}
test('navigation et footer communs sur toutes les pages publiques', async () => {
  const exceptions = new Set(['dist/maintenance.html','dist/maintenance/index.html','dist/lexique-seo/index.html','dist/projets/index.html']);
  for (const path of await walk('dist')) {
    if (exceptions.has(path)) continue;
    const html = await readFile(path,'utf8');
    assert.match(html, /data-site-header/, path);
    assert.match(html, /<footer[^>]*site-footer/, path);
  }
});
