let db;
async function run(mode,action){
  const database=await (db??=new Promise((resolve,reject)=>{
    const req=indexedDB.open('leveling-books-v2',1);
    req.onupgradeneeded=()=>req.result.createObjectStore('metadata');
    req.onerror=()=>reject(req.error);
    req.onsuccess=()=>resolve(req.result);
  }));
  return new Promise((resolve,reject)=>{
    const tx=database.transaction('metadata',mode);
    const request=action(tx.objectStore('metadata'));
    tx.oncomplete=()=>resolve(request.result);
    tx.onabort=()=>reject(tx.error||Error('Не удалось сохранить каталог'));
  });
}
export const writeMeta=(key,text)=>run('readwrite',s=>s.put(text,key));
export const readMeta=key=>run('readonly',s=>s.get(key));
export const removeMeta=key=>run('readwrite',s=>s.delete(key));
