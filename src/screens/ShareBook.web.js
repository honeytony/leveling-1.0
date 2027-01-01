import React,{useEffect,useRef,useState} from 'react';
import {exportBook} from '../services/exporter.web';
import {megabytes} from '../utils/assetsMap';

function canShare(file){
  try{
    return !!navigator.share && navigator.canShare?.({files:[file]});
  }catch{
    return false;
  }
}

export default function ShareBook({item}){
  const dialog=useRef(null);
  const task=useRef(null);
  const [pct,progress]=useState(0);
  const [file,setFile]=useState(null);
  const [error,setError]=useState('');
  const [sharing,setSharing]=useState(false);

  useEffect(()=>()=>task.current?.abort(),[]);

  async function prepare(){
    const controller=new AbortController();
    task.current=controller;
    setError('');
    progress(0);
    dialog.current.showModal();
    try{
      const result=await exportBook(item,progress,controller.signal);
      if(!controller.signal.aborted)setFile(result);
    }catch(e){
      if(!controller.signal.aborted)setError(e.message||'Не удалось подготовить файл.');
    }
  }

  function reset(){
    task.current?.abort();
    setFile(null);
    setSharing(false);
    setError('');
  }

  async function share(){
    const {signal}=task.current;
    setSharing(true);
    setError('');
    try{
      await navigator.share({files:[file]});
      if(!signal.aborted)dialog.current.close();
    }catch(e){
      if(!signal.aborted&&e.name!=='AbortError')setError('Не удалось открыть меню. Сохрани файл и отправь его через файловый менеджер.');
    }finally{
      if(!signal.aborted)setSharing(false);
    }
  }

  function download(){
    const link=document.createElement('a');
    link.href=URL.createObjectURL(file);
    link.download=file.name;
    link.click();
    setTimeout(()=>URL.revokeObjectURL(link.href),60000);
  }

  const supported=file&&canShare(file);
  return <>
    <button className="share-book" onClick={prepare}>Поделиться</button>
    <dialog ref={dialog} className="share-dialog" aria-labelledby="share-title" onClose={reset}>
      <h2 id="share-title">Передать мангу</h2>
      {file?<>
        <p>{file.name} · {file.size<1048576?Math.ceil(file.size/1024)+' КБ':megabytes(file.size)}</p>
        <p>{supported?'Выбери Bluetooth в системном меню, если он доступен.':'Сохрани файл и выбери Bluetooth в меню отправки файлового менеджера.'}</p>
        {supported&&<button className="pill" disabled={sharing} onClick={share}>Открыть меню отправки</button>}
        <button className={supported?'stop':'pill'} disabled={sharing} onClick={download}>Сохранить файл</button>
        <p>На другом устройстве выбери «Импорт» в MangaBox и открой полученный файл.</p>
      </>:!error&&<>
        <p role="status">Подготовка файла · {pct}%</p>
        <progress aria-label="Подготовка файла" value={pct} max="100"/>
      </>}
      {error&&<p role="alert">{error}</p>}
      <button className="stop" onClick={()=>dialog.current.close()}>{file||error?'Закрыть':'Отменить'}</button>
    </dialog>
  </>;
}
