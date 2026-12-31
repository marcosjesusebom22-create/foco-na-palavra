/* Foco na Palavra - funcionamento sem internet */
const V='fnp-app-v105',DADOS='fnp-dados',MAPA='fnp-mapa',FOTOS='fnp-fotos';
const SHELL=['./','index.html','manifest.webmanifest','icon-192.png','icon-512.png','apple-touch-icon.png','vendor/leaflet.js','vendor/jspdf.umd.min.js','d/vd.json','d/devo.json','d/ens.json','d/datas.json','d/ep.json'];
self.addEventListener('install',e=>{e.waitUntil(caches.open(V).then(c=>c.addAll(SHELL)).then(()=>self.skipWaiting()))});
// dados que mudam com frequência: busca a versão nova quando há internet, e usa a cópia guardada quando não há
const NOVOS=/\/d\/(ebd|gen|extra|arquivos|lexpt|guias|esbocos|aprof|es\/ui|es\/ep)\.json$/;
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k.startsWith('fnp-app-')&&k!==V).map(k=>caches.delete(k))))
  .then(()=>caches.open(DADOS)).then(c=>c.keys().then(ks=>Promise.all(ks.filter(r=>NOVOS.test(new URL(r.url).pathname)).map(r=>c.delete(r))))).then(()=>self.clients.claim()))});
async function dadoNovo(req){const c=await caches.open(DADOS);try{const r=await Promise.race([fetch(req,{cache:'no-cache'}),new Promise((_,j)=>setTimeout(()=>j(new Error('lento')),6000))]);if(r&&r.ok){c.put(req,r.clone());return r}throw new Error('falhou')}catch(e){const h=await c.match(req);if(h)return h;return fetch(req)}}
async function primeiroCache(req,nome){const c=await caches.open(nome);const h=await caches.match(req);if(h)return h;const r=await fetch(req);if(r&&(r.ok||r.type==='opaque'))c.put(req,r.clone());return r}
async function primeiroRede(req){try{const r=await fetch(req);if(r.ok){const c=await caches.open(V);c.put(req,r.clone())}return r}catch(e){return (await caches.match(req))||(await caches.match('index.html'))}}
async function mapa(req){const c=await caches.open(MAPA);const h=await c.match(req);if(h)return h;try{const r=await fetch(req);if(r&&(r.ok||r.type==='opaque')){c.put(req,r.clone());c.keys().then(ks=>{if(ks.length>1500)ks.slice(0,300).forEach(k=>c.delete(k))})}return r}catch(e){return new Response('',{status:504})}}
self.addEventListener('fetch',e=>{
  const req=e.request;if(req.method!=='GET')return;const u=new URL(req.url);
  if(u.origin===location.origin){
    if(req.mode==='navigate'||u.pathname.endsWith('/index.html')||u.pathname.endsWith('/'))return e.respondWith(primeiroRede(req));
    if(u.pathname.includes('/au/')){if(u.pathname.endsWith('.json'))return e.respondWith(dadoNovo(req));return}
    if(NOVOS.test(u.pathname))return e.respondWith(dadoNovo(req));
    if(u.pathname.includes('/d/'))return e.respondWith(primeiroCache(req,DADOS));
    return e.respondWith(primeiroCache(req,V));
  }
  if(u.host==='upload.wikimedia.org')return e.respondWith(primeiroCache(req,FOTOS));
  if(u.host==='tiles.maps.eox.at')return e.respondWith(primeiroCache(req,FOTOS));
  if(/\/terrarium\/9\/30[4-8]\//.test(u.pathname))return e.respondWith(primeiroCache(req,FOTOS));
  if(/arcgisonline\.com|gibs\.earthdata\.nasa\.gov|elevation-tiles-prod/.test(u.host+u.pathname))return e.respondWith(mapa(req));
  if(/fonts\.(googleapis|gstatic)\.com|cdnjs\.cloudflare\.com/.test(u.host))return e.respondWith(primeiroCache(req,V));
});
