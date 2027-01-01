import React,{useRef,useCallback,useEffect,useState} from 'react';
import {Asset} from 'expo-asset';
import {FlatList} from 'react-native';
import {useFocusEffect} from '@react-navigation/native';
import {useBookRotation} from '../hooks/useBookRotation';
import {useShelf,original} from '../hooks/useShelf';
import {useReadingProgress} from '../hooks/useReadingProgress';
import {coverUri} from '../services/shelf';

import {getPreference} from './preferences';
import StartupSwitch from './StartupSwitch.web';
import ShareBook from './ShareBook.web';
import './shelf.css';
import './firstBook.css';

const night=Asset.fromModule(require('../../assets/night.webp')).uri;

function FirstBook({pct,preview}){
  const src=preview?.cover?'data:image/jpeg;base64,'+preview.cover:night;
  const rotation=useBookRotation();
  return <div className="first-art" aria-hidden="true">
    <div className="book-handle"
      onPointerDown={e=>{
        if(!e.isPrimary||e.button!==0)return;
        e.currentTarget.setPointerCapture(e.pointerId);
        rotation.begin(e.clientX,e.clientY);
      }}
      onPointerMove={e=>{
        if(e.isPrimary&&e.currentTarget.hasPointerCapture(e.pointerId))rotation.move(e.clientX,e.clientY);
      }}
      onLostPointerCapture={e=>{if(e.isPrimary)rotation.release()}}>
    <div className="book-turn" style={{'--pitch':rotation.pitch+'deg','--yaw':rotation.yaw+'deg'}}>
    <div className="first-book" style={{'--remaining':(100-(pct??0))+'%'}}>
      <div className="book-back"/>
      <div className="book-spine"/>
      <div className="book-pages"/>
      <div className="book-pages book-top"/>
      <div className="book-edge"/>
      <div className="book-face">
        {pct!==null&&<img src={src} alt=""/>}
        {pct>0&&pct<100&&<div className="ink-edge"/>}
      </div>
    </div>
    </div>
    </div>
  </div>;
}

function Volume({item}){
  const [src,set]=useState();
  useEffect(()=>{
    let active=true;
    if(item.cover)set("data:image/jpeg;base64,"+item.cover);
    else if(item.id) coverUri(item).then(url=>{if(active)set(url)}).catch(()=>{});
    return ()=>{active=false};
  },[item.key,item.cover]);
  return <span className="volume" aria-hidden="true">
    {item.id || item.cover ? src && <img src={src} alt=""/> : <>
      <span className="panel" style={{backgroundImage:'url('+night+')'}}/>
      <strong>Поднятие<br/>уровня<br/><small>в одиночку</small></strong>
    </>}
  </span>;
}

const plural=new Intl.PluralRules('ru');
function count(n,forms){
  return n+' '+forms[{one:0,few:1,many:2}[plural.select(n)]??2];
}
const chaptersLabel=n=>count(n,['глава','главы','глав']);

export function Shelf({navigation}){
  const [preview,setPreview]=useState(null);
  const {items,pct,error,ready,add,open,cancelImport}=useShelf(navigation,setPreview);
  const [query,search]=useState('');
  const [recent,setRecent]=useState(null);
  useFocusEffect(useCallback(()=>{setRecent(getPreference('recent'))},[]));
  const started=useRef(false);
  useEffect(()=>{
    if(!ready||started.current)return;
    started.current=true;
    const id=getPreference('start');
    const selected=id&&items.find(item=>(item.id||'@legacy')===id);
    if(selected)open(selected);
  },[items,ready,open]);

  const term=query.trim().toLowerCase();
  const filtered=items.filter(i=>i.title.toLowerCase().includes(term));
  const last=recent&&items.find(i=>(i.id||null)===recent.id);
  const busy=pct!==null;
  const first=ready&&!items.length;
  return <main className="library"><div className={first?"wrap first-use":"wrap"}>
    {!first&&<header><h1>{busy?'Импорт':'Библиотека'}</h1>
      {!busy&&ready&&<button className="add" onClick={add}><span>+</span> Импорт</button>}
    </header>}
    {error&&<p role="alert">{error}</p>}
    {!ready&&!error&&<p>Загрузка…</p>}
    {busy||first?<section className={busy?"intro importing":"empty"}>
      <FirstBook pct={pct} preview={preview}/>
      {busy?<>
      <h2>{preview?.title||'Добавление серии'}</h2>
      <p role="status">Добавляем в библиотеку <span>{pct}%</span></p>
      <progress aria-label="Импорт" value={pct} max="100"/>
      <p>Оставьте приложение открытым</p>
      <button className="stop" onClick={cancelImport}>Остановить импорт</button>
    </>:<>
      <h1>Первая манхва</h1>
      <p>Выбери файл .webtoon на устройстве.<br/>После импорта можно читать без сети.</p>
      <button className="first-import" onClick={add}>Выбрать файл</button>
    </>}
    </section>:!!items.length&&<>
      <input type="search" aria-label="Поиск по названию" placeholder="Поиск по названию" value={query} onChange={e=>search(e.target.value)}/>
      {last&&!term&&<>
        <button className="recent" onClick={()=>open(last,recent.chapter)}>
          <Volume item={last}/><span><b>{last.title}</b>
          <small>Глава {recent.chapter}<span>{recent.percent}%</span></small>
          <progress aria-label="Прогресс главы" value={recent.percent} max="100"/>
          <span className="pill">Продолжить</span></span>
        </button>
      </>}
      <h2>На устройстве</h2>
      <div className="shelves">{filtered.map(item=>
        <button key={item.key||'legacy'} onClick={()=>open(item)}>
          <Volume item={item}/><b>{item.title}</b><small>{chaptersLabel(item.count)}</small>
        </button>)}</div>
      {!filtered.length&&<p>Ничего не найдено</p>}
    </>}
    {!busy&&!items.some(i=>!i.id)&&ready&&<button className="network" onClick={()=>open(original)}>Сетевая библиотека Leveling <span>↗</span></button>}
  </div></main>;
}

export function Book({navigation,route}){
  const {item,catalog}=route.params;
  const {ready,lastRead,readChapters,loadProgress}=useReadingProgress(item.id);
  useFocusEffect(useCallback(()=>{loadProgress()},[loadProgress]));
  const chapters=Object.keys(catalog).map(Number);
  const resume=!!catalog[lastRead.chapter];
  const start=resume?lastRead.chapter:chapters[0];
  const read=chapter=>navigation.navigate('ChapterReader',{chapter,bookId:item.id,title:item.title,catalog});
  return <main className="library details"><div className="wrap">
    <button className="back" onClick={()=>navigation.goBack()}>‹　Библиотека</button>
    <FlatList data={chapters} keyExtractor={String} ListHeaderComponent={<section className="intro">
      <div className="book-heading"><Volume item={item}/><div><h1>{item.title}</h1>
      <small>{chaptersLabel(chapters.length)} · На устройстве</small></div></div>
      <button className="pill" disabled={!ready} onClick={()=>read(start)}>{resume?'Продолжить':'Читать'} · Глава {start}</button>
      <ShareBook item={item}/>
      <p>{item.description}</p>
      <StartupSwitch id={item.id}/>
      <h2>Главы</h2>
    </section>} renderItem={({item:c})=><button className="chapter" onClick={()=>read(c)}>
      Глава {c}<small className={c===lastRead.chapter?'active':''}>{c===lastRead.chapter?'Вы здесь':readChapters.includes(c)?'Прочитано':'›'}</small>
    </button>}/>
  </div></main>;
}
