import React,{useState} from 'react';
import {getPreference,savePreference} from './preferences';

export default function StartupSwitch({id}){
  const [pinned,setPinned]=useState(()=>getPreference('start')===id);
  const [failed,setFailed]=useState(false);
  function toggle(){
    const saved=savePreference('start',pinned?null:id);
    setFailed(!saved);
    if(saved)setPinned(!pinned);
  }
  return <>
      <button className="startup" role="switch" aria-checked={pinned} onClick={toggle}>Открывать эту мангу при запуске<span/></button>
      {failed&&<p role="alert">Не удалось сохранить настройку</p>}
  </>;
}
