const {chromium}=require('playwright-core');
const http=require('http'),fs=require('fs'),path=require('path');
const prefix=process.env.TEST_PREFIX || '/Leveling/';
const server=http.createServer((req,res)=>{
 const url=new URL(req.url,'http://localhost').pathname;
 if(!url.startsWith(prefix)){res.writeHead(404);res.end();return}
 const file=path.resolve('dist',decodeURI(url.slice(prefix.length))||'index.html');
 if(!file.startsWith(path.resolve('dist')+path.sep)||!fs.existsSync(file)){res.writeHead(404);res.end();return}
 res.setHeader('Content-Type',({'.js':'application/javascript','.html':'text/html','.webp':'image/webp','.png':'image/png','.webm':'video/webm','.webmanifest':'application/manifest+json'})[path.extname(file)]||'application/octet-stream');
 fs.createReadStream(file).pipe(res);
});
server.listen(0,'127.0.0.1',async()=>{
 const b=await chromium.launch({channel:'chrome',headless:true});
 try{
 const p=await b.newPage({viewport:{width:390,height:844}});
 p.setDefaultTimeout(10000);
 p.on('pageerror',e=>console.log(e.message));
 p.on('console',m=>{if(m.type()==='error')console.log(m.text().slice(0,200))});
 await p.goto('http://127.0.0.1:'+server.address().port+prefix);
 await p.getByText('Импортировать библиотеку').waitFor(); await p.screenshot({path:'.build/first.png'});
 await p.evaluate(async()=>{
   const registration=await navigator.serviceWorker.ready;
   if(registration.scope!==location.href)throw Error('Wrong scope');
   const manifest=await (await fetch('./manifest.webmanifest')).json();
   for(const field of ['scope','start_url'])if(new URL(manifest[field],location.href).href!==location.href)throw Error(field);
   for(const icon of manifest.icons)if(!(await fetch(icon.src)).ok)throw Error(icon.src);
 });
 console.log('Scope and manifest OK',prefix);
 await p.context().setOffline(true);
 await p.reload();
 async function pick(file){
   const choice=p.waitForEvent('filechooser');
   await p.getByText('Импортировать библиотеку').click();
   await (await choice).setFiles(file);
 }
 await pick('package.json');
 await p.getByText(/Архив повреждён/).waitFor();
 console.log('Invalid rejected');
 await pick('Leveling.webtoon');
 const timer=setInterval(async()=>console.log((await p.locator('body').innerText()).slice(0,90)),10000);
 try{await p.getByText(/200\/200/).waitFor({timeout:300000})}
 finally {clearInterval(timer)}
 console.log('Imported');
 await p.reload();
 await p.getByText(/200\/200/).waitFor();
 await p.getByText('Начать чтение').click();
 await p.waitForFunction(()=>[...document.images].some(i=>i.src.startsWith('blob:')&&i.naturalWidth>0));
 await p.waitForTimeout(500);
 const target=await p.evaluate(()=>{
   const page=document.querySelector('[data-testid="reader-page"]');
   const hit=document.elementFromPoint(170,400);
   return [getComputedStyle(page).pointerEvents,hit.tagName,!!hit.closest('[data-testid="reader-page"]')];
 });
 console.log('Long press target',target);
 if(target[0]!=='none'||target[1]==='IMG'||target[2])throw Error('Image receives touches');
 await p.mouse.move(170,400);await p.mouse.wheel(0,4200);
 await p.waitForFunction(()=>JSON.parse(localStorage.getItem('@reading_progress')||'{}').imageIndex>0);
 console.log('Offline and progress OK');
 await p.reload();
 await p.getByText(/200\/200/).waitFor(); await p.getByText('Продолжить').click();
 await p.waitForFunction(()=>[...document.querySelectorAll('div')].some(e=>e.scrollTop>4100));
 console.log('Resume position OK');
 await p.screenshot({path:'.build/reader-new.png'}); await p.getByRole('button',{name:'Список глав'}).click();
 p.on('dialog',d=>d.accept());
 await p.getByText('Доступно офлайн').click();
 await p.getByText('Удалить',{exact:true}).first().click();
 await p.getByText(/199\//).waitFor();
 console.log('Delete OK');
 await p.evaluate(()=>{localStorage.setItem('@reading_progress',JSON.stringify({chapter:42,imageIndex:22,fraction:.5}));localStorage.setItem('@read_chapters',JSON.stringify([40,41]))});
 await p.reload();
 await p.getByText('Продолжить чтение').waitFor();
 await p.waitForTimeout(700);
 await p.screenshot({path:'.build/night.png'});
 await p.getByText('По порядку').click();
 await p.getByText('С конца').waitFor();
 await p.getByLabel('Настройки').click();
 await p.getByText('Сетевая библиотека').waitFor();
 await p.screenshot({path:'.build/settings.png'});
 }catch(e){console.error(e);process.exitCode=1}finally{await b.close();server.close()}
});




