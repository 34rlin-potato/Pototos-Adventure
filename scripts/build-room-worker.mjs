import {mkdir, readFile, writeFile} from 'node:fs/promises';
import {execFileSync} from 'node:child_process';
execFileSync(process.execPath, [new URL('build-arena-navigation.cjs', import.meta.url).pathname], {stdio:'inherit'});

const root = new URL('../', import.meta.url);
const [page, worker] = await Promise.all([
  readFile(new URL('dist/index.html', root), 'utf8'),
  readFile(new URL('server/rooms.mjs', root), 'utf8')
]);
await mkdir(new URL('dist/server/', root), {recursive: true});
await writeFile(new URL('dist/server/index.js', root), 'const gamePage = '+JSON.stringify(page)+';\n'+worker);
