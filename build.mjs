// Собирает один самодостаточный файл: node build.mjs [куда]
import { readFileSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
const { build } = createRequire(import.meta.url)('esbuild');
const TYPES = { woff2: 'font/woff2', svg: 'image/svg+xml', webp: 'image/webp', jpg: 'image/jpeg', mp4: 'video/mp4' };
const VIDEOS = ['reel', 'city', 'radio', 'merc', 'trend', 'l9', 's_far', 's_site', 's_pr', 's_shoot'];
const POSTERS = ['reel', 'city', 'radio', 'merc', 'trend', 'l9'];
const here = (path) => new URL(path, import.meta.url);
const uri = (name) => `data:${TYPES[name.split('.').pop()]};base64,${readFileSync(here(`a/${name}`)).toString('base64')}`;
const fill = (text) => text.replace(/{{([\w.-]+\.(?:woff2|svg|webp|jpg|mp4))}}/g, (_, name) => uri(name));
const js = await build({ entryPoints: [fileURLToPath(here('src/app.js'))], bundle: true, minify: true, write: false, format: 'iife', target: 'es2020' });
const css = await build({ stdin: { contents: fill(readFileSync(here('src/style.css'), 'utf8')), loader: 'css' }, minify: true, write: false });
const media = `window.CLIPS=${JSON.stringify(Object.fromEntries(VIDEOS.map((n) => [n, uri(`${n}.mp4`)])))};window.POSTERS=${JSON.stringify(Object.fromEntries(POSTERS.map((n) => [n, uri(`${n}.jpg`)])))};window.STAR="${uri('star.webp')}";`;
const html = fill(readFileSync(here('src/index.html'), 'utf8'))
  .replace('{{css}}', () => css.outputFiles[0].text)
  .replace('{{js}}', () => (media + js.outputFiles[0].text).replaceAll('</script', '<\\/script'));
const out = process.argv[2] ?? fileURLToPath(here('dist.html'));
writeFileSync(out, html);
console.log(out, (html.length / 1e6).toFixed(1), 'МБ');
