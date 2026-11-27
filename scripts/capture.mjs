import { mkdir, writeFile, readFile } from 'node:fs/promises';
import { dirname } from 'node:path';
const origin = 'https://texel.run';
const routes = ['', 'catalog', 'playground', '3d', 'outputs', 'marketplace', 'instances', 'serverless', 'ssh-keys', 'overview', 'billing', 'api', 'settings', 'blog', 'docs', 'roadmap', 'changelog', 'analytics', 'receipts'];
async function download(path, target) {
  const response = await fetch(new URL(path, origin));
  if (!response.ok) throw new Error(`${path}: ${response.status}`);
  const data = Buffer.from(await response.arrayBuffer());
  await mkdir(dirname(target), { recursive: true });
  await writeFile(target, data);
  return data.toString();
}
const assets = new Set();
for (let offset=0; offset<routes.length; offset+=4) {
  await Promise.all(routes.slice(offset,offset+4).map(async route => {
    const html = route ? await download('/'+route, `reference/${route}.html`) : await readFile('reference/index.html','utf8');
    for (const match of html.matchAll(/(?:src|href)="([^"<>]+)"/g)) {
      if (/^\/(?:_next\/static\/.*\.css|.*\.(?:svg|png|jpg|jpeg|webp|ico)(?:\?.*)?)$/.test(match[1])) assets.add(match[1].replaceAll('&amp;','&'));
    }
    console.log('Captured /'+route);
  }));
}
for (const path of assets) {
  const target = 'public'+new URL(path,origin).pathname;
  const body = await download(path,target);
  if (path.endsWith('.css')) for (const m of body.matchAll(/url\(["']?([^\)"']+)["']?\)/g)) {
    const url = new URL(m[1], origin+path);
    if (url.origin===origin) await download(url.pathname,'public'+url.pathname);
  }
}
console.log(`Captured ${routes.length} routes and ${assets.size} asset references.`);
