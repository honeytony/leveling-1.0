const fs = require('node:fs');
const sharp = require('sharp');
const crypto = require('node:crypto');

async function build(){
  fs.renameSync('dist/_expo','dist/bundle');
  const artwork = fs.readFileSync('assets/favicon.svg');
  const version = crypto.createHash('sha256').update(artwork).digest('hex').slice(0,10);
  const base = '/mb-' + version;
  fs.writeFileSync('dist'+base+'.svg',artwork);
  const icons = [];
  for(const n of [180,192,512]){
    const src=base+'-'+n+'.png';
    await sharp(artwork).resize(n,n).removeAlpha().png().toFile('dist'+src);
    icons.push({src:'.'+src,sizes:n+'x'+n,type:'image/png',purpose:'any'});
  }
  // Keep the letters inside the Android mask safe area.
  const mask=base+'-maskable.png';
  await sharp(artwork).resize(460,460).extend({
    top:26,bottom:26,left:26,right:26,background:'#000000'
  }).removeAlpha().png().toFile('dist'+mask);
  icons.push({src:'.'+mask,sizes:'512x512',type:'image/png',purpose:'maskable'});
  fs.writeFileSync('dist/manifest.webmanifest',JSON.stringify({
    name:'MangaBox',short_name:'MangaBox',lang:'ru',display:'standalone',
    start_url:'./',scope:'./',background_color:'#000000',theme_color:'#000000',icons
  }));
  const html=fs.readFileSync('dist/index.html','utf8').replace('<html lang="en">','<html lang="ru">')
    .replace('</head>',`<link rel="icon" type="image/svg+xml" sizes="any" href="${base}.svg">
    <link rel="manifest" href="/manifest.webmanifest">
    <link rel="apple-touch-icon" href="${base}-180.png">
    <meta name="theme-color" content="#000000">
    <meta name="apple-mobile-web-app-capable" content="yes">
    <style>
      body { background-color: #000000; }
      [data-testid="reader-page"], [data-testid="reader-page"] * {
        -webkit-touch-callout: none;
        -webkit-user-select: none;
        user-select: none;
        -webkit-user-drag: none;
      }
    </style>
    <script>
    if ('serviceWorker' in navigator) {
      const workers = navigator.serviceWorker;
      let controlled = !!workers.controller;
      workers.addEventListener('controllerchange', () => {
        if (!controlled) { controlled = true; return; }
        if (document.getElementById('update-shell')) return;
        // Let readers finish a local import before reloading.
        const update = document.createElement('button');
        update.id = 'update-shell';
        update.textContent = 'Обновление готово · Перезапустить';
        update.style.cssText = 'position:fixed;z-index:9999;bottom:calc(64px + env(safe-area-inset-bottom));left:50%;transform:translateX(-50%);width:max-content;max-width:95vw;padding:14px 18px;color:white;background:#6736c9;border:none;border-radius:12px;font:600 14px system-ui';
        update.onclick = () => location.reload();
        document.body.appendChild(update);
      });
      workers.register('./sw.js', {updateViaCache:'none'}).then(reg => {
        const check = () => { if (navigator.onLine) reg.update().catch(()=>{}); };
        window.addEventListener('online',check);
        document.addEventListener('visibilitychange',()=>{ if (!document.hidden) check(); });
      }).catch(e => console.warn('Service worker',e));
    }
    </script></head>`);
  fs.writeFileSync('dist/index.html',html.replaceAll('/_expo/', '/bundle/').replace(/(href|src)="\/(?!\/)/g,'$1="./'));
  fs.writeFileSync('dist/.nojekyll','');
  // Expo emits root-relative URLs for assets inside the Metro bundle too.
  const dir='dist/bundle/static/js/web/';
  for(const file of fs.readdirSync(dir).filter(f=>f.endsWith('.js'))){
    const js=fs.readFileSync(dir+file,'utf8');
    fs.writeFileSync(dir+file,js.replaceAll('"/assets/', '"./assets/'));
  }
  const files=fs.readdirSync('dist',{recursive:true,withFileTypes:true})
    .filter(f=>f.isFile()).map(f=>'/'+require('node:path').relative('dist',require('node:path').join(f.parentPath,f.name)).replaceAll('\\','/'))
    .filter(p=>!p.startsWith('/library/') && p!='/sw.js' && p!=='/.nojekyll');
  const hash=crypto.createHash('sha256');
  for(const f of files) hash.update(f).update(fs.readFileSync('dist'+f));
  fs.writeFileSync('dist/sw.js',`
const root=new URL(self.registration.scope);
const prefix='leveling-shell:'+root.pathname+':';
const name=prefix+'${hash.digest('hex').slice(0,16)}';
const files=${JSON.stringify(files)}.map(f=>new URL(f.slice(1),root).href);
self.addEventListener('install',e=>e.waitUntil((async()=>{
  const cache=await caches.open(name);
  await cache.addAll(files.map(url=>new Request(url,{cache:'reload'})));
  await self.skipWaiting();
})()));
self.addEventListener('activate',e=>e.waitUntil((async()=>{
  for(const key of await caches.keys()) if(key.startsWith(prefix) && key!==name) await caches.delete(key);
  await self.clients.claim();
})()));
self.addEventListener('fetch',e=>{
  const u=new URL(e.request.url);
  if(u.origin!==location.origin || e.request.method!=='GET') return;
  const path=new URL(u.pathname===root.pathname?'index.html':u.pathname,root).href;
  if(files.includes(path)) e.respondWith(caches.open(name).then(c=>c.match(path)).then(r=>r||fetch(e.request)));
});`);

}
build().catch(e=>{console.error(e);process.exitCode=1});





