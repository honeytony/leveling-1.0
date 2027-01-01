let opening;
function database(){
  return opening ??= new Promise((resolve,reject)=>{
    const request=indexedDB.open('leveling-v1',1);
    request.onupgradeneeded=()=>{
      request.result.createObjectStore('pages');
      request.result.createObjectStore('sizes');
    };
    request.onsuccess=()=>resolve(request.result);
    request.onerror=()=>reject(request.error);
  });
}
async function transaction(stores,mode,action){
  const db=await database();
  return new Promise((resolve,reject)=>{
    const tx=db.transaction(stores,mode);
    tx.onabort=()=>reject(tx.error || Error('Запись прервана'));
    const results=action(...stores.map(name=>tx.objectStore(name)));
    tx.oncomplete=()=>resolve(results.map(r=>r.result));
  });
}
export async function inventory(){
  const [keys,sizes]=await transaction(['sizes'],'readonly',s=>[s.getAllKeys(),s.getAll()]);
  return Object.fromEntries(keys.map((key,i)=>[key,sizes[i]]));
}
export function writeBatch(batch){
  return transaction(['pages','sizes'],'readwrite',(pages,sizes)=>{
    for(const [page,bytes] of batch){
      pages.put(bytes,page.path);
      sizes.put(bytes.byteLength,page.path);
    }
    return [];
  });
}
export async function present(page){
  const [size]=await transaction(['sizes'],'readonly',s=>[s.get(page.path)]);
  return size===page.size;
}
export async function pageBytes(page){
  const [bytes]=await transaction(['pages'],'readonly',s=>[s.get(page.path)]);
  if(bytes?.byteLength!==page.size) throw Error('Копия удалена');
  return bytes;
}
export async function localPage(page){
  const bytes=await pageBytes(page);
  return URL.createObjectURL(new Blob([bytes],{type:page.path.endsWith('.gif')?'image/gif':page.path.endsWith('.jpg')?'image/jpeg':'image/webp'}));
}
export async function savePage(page,url){
  const res=await fetch(url);
  if(!res.ok) throw Error('Страница недоступна');
  const bytes=await res.arrayBuffer();
  if(bytes.byteLength!==page.size) throw Error('Проверьте версию библиотеки.');
  await writeBatch([[page,bytes]]);
}
export const removePage=page=>transaction(['pages','sizes'],'readwrite',(p,s)=>[p.delete(page.path),s.delete(page.path)]);
