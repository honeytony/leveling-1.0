
const root=new URL(self.registration.scope);
const prefix='leveling-shell:'+root.pathname+':';
const name=prefix+'ecdd8f68902aa57a';
const files=["/favicon.ico","/icon-180.png","/icon-192.png","/icon-512.png","/index.html","/manifest.webmanifest","/metadata.json","/assets/assets/eye.3de560b9c1542fbb60063a1da63344fe.png","/assets/assets/logo.3e8c4a49bc94725439da92d937bb9f60.png","/assets/assets/splash.091da9721dd5ead90b0ce7a646ed944c.webm","/assets/assets/success.464763ac9842c32a906432f0cf0befaf.png","/bundle/static/js/web/index-54614f72c5ecf0926c1132f0865515a4.js","/assets/node_modules/@react-navigation/elements/lib/module/assets/back-icon-mask.0a328cd9c1afd0afe8e3b1ec5165b1b4.png","/assets/node_modules/@react-navigation/elements/lib/module/assets/back-icon.35ba0eaec5a4f5ed12ca16fabeae451d.png","/assets/node_modules/@react-navigation/elements/lib/module/assets/clear-icon.c94f6478e7ae0cdd9f15de1fcb9e5e55.png","/assets/node_modules/@react-navigation/elements/lib/module/assets/clear-icon.c94f6478e7ae0cdd9f15de1fcb9e5e55@2x.png","/assets/node_modules/@react-navigation/elements/lib/module/assets/clear-icon.c94f6478e7ae0cdd9f15de1fcb9e5e55@3x.png","/assets/node_modules/@react-navigation/elements/lib/module/assets/clear-icon.c94f6478e7ae0cdd9f15de1fcb9e5e55@4x.png","/assets/node_modules/@react-navigation/elements/lib/module/assets/close-icon.808e1b1b9b53114ec2838071a7e6daa7.png","/assets/node_modules/@react-navigation/elements/lib/module/assets/close-icon.808e1b1b9b53114ec2838071a7e6daa7@2x.png","/assets/node_modules/@react-navigation/elements/lib/module/assets/close-icon.808e1b1b9b53114ec2838071a7e6daa7@3x.png","/assets/node_modules/@react-navigation/elements/lib/module/assets/close-icon.808e1b1b9b53114ec2838071a7e6daa7@4x.png","/assets/node_modules/@react-navigation/elements/lib/module/assets/search-icon.286d67d3f74808a60a78d3ebf1a5fb57.png"].map(f=>new URL(f.slice(1),root).href);
self.addEventListener('install',e=>e.waitUntil(caches.open(name).then(c=>c.addAll(files))));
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