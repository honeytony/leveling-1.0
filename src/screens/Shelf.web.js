import React,{useRef,useCallback,useEffect,useState} from 'react';
import {Asset} from 'expo-asset';
import {FlatList} from 'react-native';
import {useFocusEffect} from '@react-navigation/native';
import {useShelf,original} from '../hooks/useShelf';
import {useReadingProgress} from '../hooks/useReadingProgress';
import {coverUri} from '../services/shelf';
import {Wordmark} from './SplashScreen.web';
import {getPreference} from './preferences';
import StartupSwitch from './StartupSwitch.web';
import './shelf.css';
import './firstBook.css';

const night=Asset.fromModule(require('../../assets/night.webp')).uri;

const firstSpread=new URL(Asset.fromModule(require('../../assets/quiet-spread.webp')).uri,document.baseURI).href;

function CoverLogo(){
  return <svg viewBox="0 0 440 100" fill="none" strokeWidth="11" strokeLinecap="round" strokeLinejoin="round">
    <g transform="translate(16 17) skewX(-7)" stroke="#fffaf3">
      <path d="M0 56V5L23 42 46 5V56"/>
      <path d="M96 19V56M96 37a17 19 0 1 0-34 0 17 19 0 1 0 34 0"/>
      <path d="M113 56V19M113 36C113 13 146 11 146 36V56"/>
      <path d="M196 19V51Q196 78 166 69M196 36a17 18 0 1 0-34 0 17 18 0 1 0 34 0"/>
      <path d="M246 19V56M246 37a17 19 0 1 0-34 0 17 19 0 1 0 34 0"/>
      <g stroke="#b7d4c5">
        <path d="M269 5V56H291C314 56 314 30 291 30H269M269 5H288C310 5 310 30 288 30"/>
        <ellipse cx="339" cy="37" rx="18" ry="19"/>
        <path d="M372 19L404 56M404 19L372 56"/>
      </g>
    </g>
  </svg>;
}

function FirstBook(){
  return <div className="first-art" aria-hidden="true">
    <div className="first-book" style={{'--art':'url('+firstSpread+')'}}>
      <div className="leaf right-page"/>
      <div className="leaf front-cover"><div><CoverLogo/></div><span/></div>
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
  const first=ready&&!busy&&!items.length;
  return <main className="library"><div className={first?"wrap first-use":"wrap"}>
    <header><Wordmark/>
      {!busy&&ready&&!first&&<button className="add" onClick={add}><span>+</span> Импорт</button>}
    </header>
    {(busy||!!items.length)&&<h1>Библиотека</h1>}
    {error&&<p role="alert">{error}</p>}
    {!ready&&!error&&<p>Загрузка…</p>}
    {busy?<section className="intro importing">
      {preview&&<Volume item={preview}/>}
      <h2>{preview?.title||'Добавление серии'}</h2>
      <p role="status">Импорт файла · {pct}%</p>
      <progress aria-label="Импорт" value={pct} max="100"/>
      <p>Оставь приложение открытым</p>
      <button className="stop" onClick={cancelImport}>Остановить импорт</button>
    </section>:ready&&!items.length?<section className="empty">
      <h1>Первая манхва</h1>
      <FirstBook/>
      <button className="first-import" onClick={add}>Импорт</button>
      <p>Выбери файл .webtoon на устройстве.<br/>После импорта можно читать без сети.</p>
    </section>:!!items.length&&<>
      <input type="search" aria-label="Поиск по названию" placeholder="Поиск по названию" value={query} onChange={e=>search(e.target.value)}/>
      {last&&!term&&<>
        <h2>Продолжить</h2>
        <button className="recent" onClick={()=>open(last,recent.chapter)}>
          <Volume item={last}/><span><b>{last.title}</b>
          <small>Глава {recent.chapter}<span>{recent.percent}%</span></small>
          <progress aria-label="Прогресс главы" value={recent.percent} max="100"/></span>
        </button>
      </>}
      <h2>На устройстве <span>{count(filtered.length,['серия','серии','серий'])}</span></h2>
      <div className="shelves">{filtered.map(item=>
        <button key={item.key||'legacy'} onClick={()=>open(item)}>
          <Volume item={item}/><b>{item.title}</b><small>{chaptersLabel(item.count)}</small>
        </button>)}</div>
      {!filtered.length&&<p>Ничего не найдено</p>}
    </>}
    {!busy&&!items.some(i=>!i.id)&&ready&&<button className="network" onClick={()=>open(original)}>Сетевая библиотека Leveling <span>›</span></button>}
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
      <Volume item={item}/><h1>{item.title}</h1>
      <small>{chaptersLabel(chapters.length)} · На устройстве</small>
      <button className="pill" disabled={!ready} onClick={()=>read(start)}>{resume?'Продолжить':'Читать'} · Глава {start}</button>
      <p>{item.description}</p>
      <StartupSwitch id={item.id}/>
      <h2>Главы</h2>
    </section>} renderItem={({item:c})=><button className="chapter" onClick={()=>read(c)}>
      Глава {c}<small className={c===lastRead.chapter?'active':''}>{c===lastRead.chapter?'Вы здесь':readChapters.includes(c)?'Прочитано':'›'}</small>
    </button>}/>
  </div></main>;
}
