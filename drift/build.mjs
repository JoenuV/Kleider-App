// Baut alles in EINE HTML-Datei: drift/nightpass.html (zum Weitergeben) und public/drift/ (installierbar, offline).
import { build } from 'esbuild';
import { createHash } from 'node:crypto';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
const root = new URL('.', import.meta.url), at = (p) => new URL(p, root);
const r = await build({ entryPoints: [at('src/main.js').pathname], bundle: true, minify: true, format: 'iife', target: 'es2020', write: false, legalComments: 'inline', loader: { '.webp': 'dataurl' }, charset: 'utf8' });
const js = r.outputFiles[0].text.replace(/<\/script/gi, '<\\/script'), tpl = readFileSync(at('src/index.html'), 'utf8').replace('FONTDATA', readFileSync(at('src/font/nightpass.woff2')).toString('base64'));
const page = (head) => tpl.replace('<!--PWA-->', () => head).replace('/*GAME*/', () => js);
writeFileSync(at('nightpass.html'), page(''));
const out = '../public/drift/'; mkdirSync(at(out), { recursive: true });
const html = page('<link rel="manifest" href="manifest.webmanifest"><link rel="apple-touch-icon" href="icon-180.png"><link rel="icon" href="icon-180.png">');
writeFileSync(at(out + 'index.html'), html);
writeFileSync(at(out + 'manifest.webmanifest'), JSON.stringify({ id: './', name: 'Nightpass Drift', short_name: 'Nightpass', lang: 'en', start_url: './', scope: './', display: 'fullscreen', background_color: '#07090f', theme_color: '#07090f', categories: ['games'], icons: [{ src: 'icon-180.png', sizes: '180x180', type: 'image/png' }, { src: 'icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'any' }, { src: 'icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' }] }, null, 2));
const v = createHash('sha256').update(html).digest('hex').slice(0, 10);
writeFileSync(at(out + 'sw.js'), `const C='npd-${v}',F=['./','manifest.webmanifest','icon-180.png','icon-512.png'];
// cache:'reload' umgeht den Browser-Zwischenspeicher, sonst landet die alte Seite im neuen Paket
self.addEventListener('install',e=>e.waitUntil(caches.open(C).then(c=>c.addAll(F.map(u=>new Request(u,{cache:'reload'})))).then(()=>self.skipWaiting())));
// 'nightpass-' sind Pakete von früher, deren Seite veraltet sein kann: einmal neu laden
self.addEventListener('activate',e=>e.waitUntil((async()=>{const k=await caches.keys(),old=k.filter(n=>n.startsWith('nightpass-'));await Promise.all([...old,...k.filter(n=>n.startsWith('npd-')&&n!==C)].map(n=>caches.delete(n)));await self.clients.claim();if(old.length)for(const w of await self.clients.matchAll({type:'window'}))w.navigate(w.url).catch(()=>{})})()));
// Seite: zuerst das Netz (höchstens 3 s), sonst die gespeicherte. Alles andere direkt aus dem Speicher.
const page=async()=>{const c=await caches.open(C),old=await c.match('./');const net=fetch('./',{cache:'no-cache'}).then(async r=>{if(!r.ok||r.redirected)throw 0;await c.put('./',r.clone());return r});if(!old)return net;return Promise.race([net.catch(()=>old),new Promise(f=>setTimeout(f,3000,old))]).then(r=>r.clone())};
self.addEventListener('fetch',e=>{if(e.request.method!=='GET')return;if(e.request.mode==='navigate')e.respondWith(page());else e.respondWith(caches.open(C).then(c=>c.match(e.request)).then(r=>r||fetch(e.request)))});
`);
console.log('Fertig:', Math.round(html.length / 1024), 'KB, Version', v);
