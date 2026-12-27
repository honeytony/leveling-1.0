
const root=new URL(self.registration.scope);
const prefix='leveling-shell:'+root.pathname+':';
const name=prefix+'1a6a22ec4dcae096';
const files=["/favicon.ico","/favicon.svg","/icon-180.png","/icon-192.png","/icon-512.png","/index.html","/manifest.webmanifest","/metadata.json","/assets/assets/book.7b69152fda3711fb889ddf400f92b56b.png","/assets/assets/check.75bd5450dbf746d9dbc83e2be8a7c20d.png","/assets/assets/chev.567256a0cbd705a9f384d56487b9abb3.png","/assets/assets/down.bc3fbcc910b6ee59eca604e98725bb61.png","/assets/assets/logo.3e8c4a49bc94725439da92d937bb9f60.png","/assets/assets/next.c1028b9f660a0e9cce02c95d52a0ea66.png","/assets/assets/night.7033a6524dcba8982ec764a8ca98a8b3.webp","/assets/assets/settings.c948f6a370f20532942b017ecabb3d4c.png","/assets/assets/sort.e49a4a2b02578ea8a35180e5056cd02b.png","/assets/assets/splash.091da9721dd5ead90b0ce7a646ed944c.webm","/bundle/static/js/web/index-af66b4d840d3e7a90e80f737ed8888d5.js","/assets/node_modules/@react-navigation/elements/lib/module/assets/back-icon-mask.0a328cd9c1afd0afe8e3b1ec5165b1b4.png","/assets/node_modules/@react-navigation/elements/lib/module/assets/back-icon.35ba0eaec5a4f5ed12ca16fabeae451d.png","/assets/node_modules/@react-navigation/elements/lib/module/assets/clear-icon.c94f6478e7ae0cdd9f15de1fcb9e5e55.png","/assets/node_modules/@react-navigation/elements/lib/module/assets/clear-icon.c94f6478e7ae0cdd9f15de1fcb9e5e55@2x.png","/assets/node_modules/@react-navigation/elements/lib/module/assets/clear-icon.c94f6478e7ae0cdd9f15de1fcb9e5e55@3x.png","/assets/node_modules/@react-navigation/elements/lib/module/assets/clear-icon.c94f6478e7ae0cdd9f15de1fcb9e5e55@4x.png","/assets/node_modules/@react-navigation/elements/lib/module/assets/close-icon.808e1b1b9b53114ec2838071a7e6daa7.png","/assets/node_modules/@react-navigation/elements/lib/module/assets/close-icon.808e1b1b9b53114ec2838071a7e6daa7@2x.png","/assets/node_modules/@react-navigation/elements/lib/module/assets/close-icon.808e1b1b9b53114ec2838071a7e6daa7@3x.png","/assets/node_modules/@react-navigation/elements/lib/module/assets/close-icon.808e1b1b9b53114ec2838071a7e6daa7@4x.png","/assets/node_modules/@react-navigation/elements/lib/module/assets/search-icon.286d67d3f74808a60a78d3ebf1a5fb57.png"].map(f=>new URL(f.slice(1),root).href);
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
});