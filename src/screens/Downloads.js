import React, {useEffect, useRef, useState} from 'react';
import {Platform, Alert} from 'react-native';
import {importFile,cancelImport} from '../services/importer';
import * as library from '../services/MangaService';
import {getAllChapters} from '../utils/assetsMap';

const chapters = getAllChapters();




export function useDownloads(){
  const [saved,setSaved] = useState([]);
  const [busy,setBusy] = useState(null);
  const [message,setMessage] = useState('');
  const [address,setAddress] = useState(null);
  const [ready,setReady] = useState(false);
  const stop = useRef(false);
  useEffect(()=>{
    (async()=>{
      try {
        await library.loadBase();
        
        setSaved(await library.savedChapters());
      } catch {setMessage('Не удалось проверить хранилище.');}
      finally {setReady(true);}
    })();
    return ()=>{stop.current=true};
  },[]);

  async function startImport(){
    setMessage('');
    setAddress(null);
    const progress=pct=>setBusy({c:'Импорт',pct});
    progress(0);
    try {
      await importFile(progress);
    } catch(e){
      setMessage(e.name==='QuotaExceededError'?'Недостаточно места для импорта':e.message);
    } finally {
      try {setSaved(await library.savedChapters())}
      catch {setMessage('Не удалось проверить хранилище.')}
      setBusy(null);
    }
  }
  async function run(list,erase=false){
    if (!erase && !library.base) return setAddress('');
    if (!erase && list.length>1 && Platform.OS==='web' && !window.confirm('Скачать все оставшиеся главы? Оставьте приложение открытым.')) return;
    stop.current=false;
    setMessage('');
    try {
      for(const c of list){
        if(stop.current) break;
        const update = pct=>setBusy({c,pct});
        update(0);
        if(erase){
          await library.remove(c);
          setSaved(prev=>prev.filter(n=>n!==c));
        } else if(await library.download(c,update,()=>stop.current)){
          setSaved(prev=>[...prev,c]);
        }
      }
    } catch(e){
      setMessage('Проверьте подключение и свободное место. Повторите загрузку. '+e.message);
    } finally {setBusy(null);}
  }
  function remove(c){
    const title='Удалить скачанную главу '+c+'?';
    if(Platform.OS==='web'){
      if(window.confirm(title)) run([c],true);
    } else Alert.alert(title,'Прогресс сохранится.',[
      {text:'Отмена',style:'cancel'},{text:'Удалить',style:'destructive',onPress:()=>run([c],true)}
    ]);
  }
  const pending = chapters.filter(c=>!saved.includes(c));
  async function connect(){
    try {
      await library.setBase(address);
      setMessage('');
      setAddress(null);
    } catch(e){setMessage(e.message)}
  }
  function cancel(){
    stop.current=true;
    if(busy?.c==='Импорт') cancelImport();
  }
  return {saved,busy,message,setMessage,address,setAddress,connect,ready,pending,
    base:library.base,startImport,run,remove,cancel};
}
