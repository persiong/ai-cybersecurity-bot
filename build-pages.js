import { createHash } from 'node:crypto';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const output = 'dist/pages';
const routes = ['/', '/learn', '/chat', '/protect', '/practice', '/quiz', '/stats', '/about'];
const files = ['style.css', 'app.js', 'content.js', 'logo.svg'];
const templateSource = readFileSync('public/index.html', 'utf8');
const assets = new Map(files.map(file => [file, readFileSync(join('public', file), 'utf8')]));
const version = createHash('sha256').update(JSON.stringify([templateSource, ...assets])).digest('hex').slice(0, 12);

// All generated documents resolve links and assets against the project root.
function relativeLinks(source) {
 return source.replace(/\b(href|src)="\/([^"]*)"/g, (_, attribute, target) => {
  const [path, fragment] = target.split('#');
  const destination = path && routes.includes('/' + path) ? path + '/' : path;
  const revision = assets.has(path) ? `?v=${version}` : '';
  return `${attribute}="./${destination}${revision}${fragment ? '#' + fragment : ''}"`;
 });
}

const template = relativeLinks(templateSource);
for (const route of routes) {
 const directory = join(output, route.slice(1));
 const html = template
  .replace('<html lang="ru">', `<html lang="ru" data-static-page="${route}">`)
  .replace('<head>', `<head><base href="${route === '/' ? './' : '../'}">`)
  .replace('href="#app"', `href="${route === '/' ? './' : './' + route.slice(1) + '/'}#app"`);
 mkdirSync(directory, { recursive: true });
 writeFileSync(join(directory, 'index.html'), html);
}
for (const [file, source] of assets) {
 const contents = file === 'app.js'
  ? relativeLinks(source).replace("from './content.js'", `from './content.js?v=${version}'`)
  : source;
 writeFileSync(join(output, file), contents);
}
writeFileSync(join(output, '.nojekyll'), '');
