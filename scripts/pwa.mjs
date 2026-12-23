import {readdir,readFile,writeFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {join} from 'node:path';
const root='dist';
async function walk(dir){const entries=await readdir(join(root,dir),{withFileTypes:true});return (await Promise.all(entries.map(e=>e.isDirectory()?walk(join(dir,e.name)):join(dir,e.name)))).flat()}
const files=(await walk('')).filter(f=>/\.(html|tsv|traineddata|ttf|json|txt|mjs|js|css|png|svg|webmanifest|woff2?)$/.test(f)&&f!=='sw.js').sort();
const hash=createHash('sha256');for(const f of files)hash.update(f).update(await readFile(join(root,f)));
const version=hash.digest('hex').slice(0,16);
await writeFile(join(root,'sw.js'),`const PREFIX='hinditype:'+self.registration.scope+':';\nconst CACHE=PREFIX+${JSON.stringify(version)};\nconst ASSETS=${JSON.stringify(files.map(f=>'./'+f))};\nconst urls=new Set(ASSETS.map(p=>new URL(p,self.registration.scope).href));\nself.addEventListener('install',e=>e.waitUntil(caches.open(CACHE).then(c=>c.addAll([...urls]))));\nself.addEventListener('activate',e=>e.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(k=>k.startsWith(PREFIX)&&k!==CACHE).map(k=>caches.delete(k)))).then(()=>self.clients.claim())));\nself.addEventListener('message',e=>{if(e.data==='ACTIVATE_UPDATE')self.skipWaiting()});\nself.addEventListener('fetch',e=>{if(e.request.method!=='GET')return;const url=new URL(e.request.url);if(url.origin!==self.location.origin)return;if(e.request.mode==='navigate'&&url.href.startsWith(self.registration.scope)){e.respondWith(caches.open(CACHE).then(c=>c.match(new URL('index.html',self.registration.scope).href)).then(r=>r||fetch(e.request)));return;}if(urls.has(url.href))e.respondWith(caches.open(CACHE).then(c=>c.match(e.request)).then(r=>r||fetch(e.request)));});\n`);
console.log('PWA precache:',files.length,'assets',version);
