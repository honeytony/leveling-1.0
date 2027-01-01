import {useSafeAreaInsets} from 'react-native-safe-area-context';
import React,{useState,useEffect,useRef,useMemo} from 'react';
import {Platform,View,Text,FlatList,TouchableOpacity,Pressable,ScrollView,StyleSheet,useWindowDimensions,BackHandler,ActivityIndicator} from 'react-native';
import {Image} from 'expo-image';
import {getChapterImages,getAllChapters} from '../utils/assetsMap';
import {localPage} from '../services/storage';
import {pageUri} from '../services/MangaService';
import {useReadingProgress} from '../hooks/useReadingProgress';

import {getPreference,savePreference} from './preferences';

const web=Platform.OS==='web';
function Page({page,height,fit="fill"}){
  const [uri,setUri]=useState(null);
  const [error,setError]=useState('');
  const [retry,setRetry]=useState(0);
  useEffect(()=>{
    let closed=false, url;
    const release=()=>{if(url?.startsWith('blob:')) URL.revokeObjectURL(url)};
    (page.path.endsWith(".jpg")?Promise.resolve(localPage(page)):pageUri(page)).then(value=>{
      url=value;
      if(closed) release();
      else setUri(url);
    }).catch(e=>{if(!closed)setError(e.message)});
    return ()=>{closed=true;release()};
  },[page,retry]);
  return <View style={{height,justifyContent:'center'}}>
    {error ? <Text onPress={()=>{setUri(null);setError('');setRetry(n=>n+1)}} style={{color:'#BF92FF',textAlign:'center',padding:20}}>{error} · Повторить</Text> :
      uri ? <View testID="reader-page" pointerEvents="none"><Image source={{uri}} style={{width:'100%',height}} contentFit={fit} cachePolicy="none"
        onError={()=>setError('Страница недоступна')}/></View> : <ActivityIndicator color="#BF92FF"/>}
  </View>;
}

const modes = [
  {id:'vertical', label:'Лента', detail:'Сверху вниз'},
  {id:'rtl', label:'Манга', detail:'Справа налево'},
  {id:'ltr', label:'Комикс', detail:'Слева направо'},
];

function ModePicker({mode,select,close,inset}){
  return <View style={StyleSheet.absoluteFill}>
    <Pressable style={[StyleSheet.absoluteFill,web&&{backgroundColor:'#0007'}]} onPress={close} accessibilityLabel="Закрыть выбор режима"/>
    <View style={web?[styles.sheet,{paddingBottom:inset+16}]:[styles.menu,{bottom:inset+48}]}>
      {web&&<>
        <View style={styles.handle}/>
        <View style={styles.sheetHeading}>
          <Text style={styles.label}>Режим чтения</Text>
          <Control label="Закрыть" onPress={close}>×</Control>
        </View>
      </>}
      {modes.map(item=><Pressable key={item.id} accessibilityRole="button"
        accessibilityState={{selected:mode===item.id}} onPress={()=>select(item.id)} style={[styles.option,web&&styles.sheetOption,web&&mode===item.id&&styles.selected]}>
        {web?<View style={{flex:1,gap:4}}>
          <Text style={[styles.label,mode===item.id&&styles.selectedMark]}>{item.label}</Text>
          <Text style={styles.subtitle}>{item.detail}</Text>
        </View>:<>
        <Text style={styles.label}>{item.label}</Text>
        <Text style={styles.detail}>{item.detail}</Text>
        </>}
        {web?<Text style={mode===item.id?styles.selectedMark:styles.subtitle}>{mode===item.id?'◉':'○'}</Text>:
          <Text style={styles.accent}>{mode===item.id?'✓':''}</Text>}
      </Pressable>)}
    </View>
  </View>;
}

function Strip({pages,width,position,update,advance,next}){
  const list=useRef(null);
  const restored=useRef(false);
  const start=useRef(position.current);
  const layouts=useMemo(()=>{
    let offset=0;
    return pages.map((p,index)=>{
      const length=Math.max(1,Math.round(width*p.height/p.width));
      const layout={length,offset,index};
      offset+=length;
      return layout;
    });
  },[width,pages]);

  return <FlatList ref={list} style={{flex:1}} data={pages} keyExtractor={p=>p.path}
    getItemLayout={(_,i)=>layouts[i]}
    onContentSizeChange={(_,height)=>{
      if(restored.current || !height)return;
      const {index,fraction}=start.current;
      const item=layouts[index];
      const offset=item.offset+fraction*item.length;
      if(height<offset)return;
      restored.current=true;
      if(offset>0)list.current?.scrollToOffset({offset,animated:false});
    }}
    initialNumToRender={3} windowSize={5} maxToRenderPerBatch={3}
    renderItem={({item,index})=><Page page={item} height={layouts[index].length}/>}
    scrollEventThrottle={120}
    onScroll={({nativeEvent:e})=>{
      if(!restored.current)return;
      const y=Math.max(0,e.contentOffset.y);
      const distance=Math.max(1,e.contentSize.height-e.layoutMeasurement.height);
      const percent=Math.min(100,Math.round(100*y/distance));
      // A short final page can fit below the top of the viewport at the end of the strip.
      let index=y>=distance-1?pages.length-1:0;
      while(index+1<layouts.length && layouts[index+1].offset<=y+2)index++;
      const fraction=Math.min(1,Math.max(0,(y-layouts[index].offset)/layouts[index].length));
      update(index,fraction,percent,y>=distance-100);
    }}
    ListFooterComponent={<TouchableOpacity style={styles.next} onPress={advance}>
      <Text style={styles.label}>{next===undefined?'К списку глав':'Следующая глава →'}</Text>
    </TouchableOpacity>}/>
}

function PagedView({page,zoomed,toggleZoom,turn,rtl}){
  const [size,setSize]=useState(null);
  const start=useRef(null);
  const horizontal=useRef(null);
  const viewport=useRef(null);
  const vertical=useRef(null);
  const {width,height}=size||{width:0,height:0};
  const scale=2.5*Math.min(width/page.width,height/page.height);
  const imageWidth=Math.max(width,Math.round(page.width*scale));
  const imageHeight=Math.max(height,Math.round(page.height*scale));
  const x=(imageWidth-width)/2;
  const y=(imageHeight-height)/2;

  useEffect(()=>{
    if(web&&zoomed)viewport.current?.scrollTo(x,y);
  },[zoomed,x,y]);

  function release({nativeEvent:e}){
    const first=start.current;
    if(!first)return;
    const dx=e.pageX-first.pageX;
    const dy=e.pageY-first.pageY;
    if(Math.abs(dx)>40 && Math.abs(dx)>Math.abs(dy)){
      turn((dx<0)!==rtl?1:-1);
    }else if(Math.abs(dx)<12 && Math.abs(dy)<12){
      const x=first.locationX/size.width;
      if(x>0.35 && x<0.65)toggleZoom();
      else turn((x>0.5)!==rtl?1:-1);
    }
  }

  function renderPage(){
    if(!size)return null;
    const content=<View style={{width:zoomed?imageWidth:width}}>
      <Page page={page} height={zoomed?imageHeight:height} fit="contain"/>
    </View>;
    if(web)return <div style={{width,height,overflow:zoomed?'auto':'hidden'}} ref={viewport}>{content}</div>;
    if(!zoomed)return content;
    return <ScrollView ref={vertical} nestedScrollEnabled
      onContentSizeChange={()=>vertical.current?.scrollTo({y,animated:false})}>
      <ScrollView ref={horizontal} horizontal nestedScrollEnabled style={{height:imageHeight}}
        onContentSizeChange={()=>horizontal.current?.scrollTo({x,animated:false})}>
        {content}
      </ScrollView>
    </ScrollView>;
  }

  return <View style={[styles.page,web&&!zoomed&&{touchAction:'none'}]}
    onLayout={({nativeEvent:{layout}})=>setSize({width:layout.width,height:layout.height})}
    onStartShouldSetResponder={()=>!zoomed}
    onResponderGrant={({nativeEvent:e})=>{start.current={pageX:e.pageX,pageY:e.pageY,locationX:e.locationX}}}
    onResponderRelease={release}>
    {renderPage()}
  </View>;
}

function Control({label,children,onPress,disabled}){
  return <Pressable accessibilityRole="button" accessibilityLabel={label} onPress={onPress}
    disabled={disabled} style={[styles.control,disabled&&{opacity:0.35}]}>
    <Text style={styles.accent}>{children}</Text>
  </Pressable>;
}

export default function ChapterReaderScreen({route,navigation}){
  const [chapter,setChapter]=useState(route.params.chapter);
  const progress=useReadingProgress(route.params.bookId);
  const [fromEnd,setFromEnd]=useState(false);
  if(!progress.ready)return <View style={styles.screen}/>;
  return <Reader key={chapter} chapter={chapter} params={route.params} progress={progress}
    navigation={navigation} fromEnd={fromEnd} changeChapter={(target,back)=>{
      setFromEnd(back);
      setChapter(target);
    }}/>;
}

function Reader({chapter,params,progress,navigation,fromEnd,changeChapter}){
  const {lastRead,saveProgress,markChapterAsRead}=progress;
  const insets=useSafeAreaInsets();
  const {width,height}=useWindowDimensions();
  const {catalog,bookId,title}=params;
  const pages=catalog?catalog[chapter]:getChapterImages(chapter);
  const chapters=catalog?Object.keys(catalog).map(Number):getAllChapters();
  const current=chapters.indexOf(chapter);
  const next=chapters[current+1];
  const previous=chapters[current-1];
  const resume=lastRead.chapter===chapter;
  const initial=fromEnd?pages.length-1:resume?Math.min(lastRead.imageIndex,pages.length-1):0;
  const position=useRef({index:initial,fraction:resume?lastRead.fraction||0:0});
  const [index,setIndex]=useState(initial);
  const [mode,setMode]=useState(modes.find(m=>m.id===lastRead.mode)?.id||'vertical');
  const [menu,setMenu]=useState(false);
  const [zoomed,setZoomed]=useState(false);
  const [percent,setPercent]=useState(()=>{
    const recent=web&&getPreference('recent');
    return recent?.id===(bookId||null)&&recent.chapter===chapter?recent.percent:0;
  });
  const rtl=mode==='rtl';
  const paged=mode!=='vertical';
  const last=index===pages.length-1;
  const toggleZoom=()=>setZoomed(value=>!value);

  useEffect(()=>{
    if(Platform.OS==='ios')navigation.setOptions({gestureEnabled:!paged});
  },[paged,navigation]);

  function update(imageIndex,fraction,value,finished){
    position.current={index:imageIndex,fraction};
    setPercent(value);
    saveProgress(chapter,imageIndex,fraction,mode);
    if(web)savePreference('recent',{id:bookId||null,chapter,percent:value});
    if(finished)markChapterAsRead(chapter);
  }

  useEffect(()=>{
    if(paged){
      update(index,0,Math.round(100*(index+1)/pages.length),last);
    }else{
      const {index,fraction}=position.current;
      update(index,fraction,percent,false);
    }
  },[mode,index]);

  function advance(){
    markChapterAsRead(chapter);
    if(next===undefined)navigation.goBack();
    else changeChapter(next,false);
  }

  function turn(direction){
    if(direction===1 && last)return advance();
    if(direction===-1 && index===0){
      if(previous!==undefined)changeChapter(previous,true);
      return;
    }
    setZoomed(false);
    setIndex(index+direction);
  }

  function select(id){
    setMenu(false);
    if(id===mode)return;
    setZoomed(false);
    setIndex(position.current.index);
    setMode(id);
  }

  useEffect(()=>{
    if(web){
      function keydown(e){
        if(e.ctrlKey||e.altKey||e.metaKey||!navigation.isFocused())return;
        if(e.key==='Escape' && (menu||zoomed)){
          if(menu)setMenu(false);
          else setZoomed(false);
        }else if(paged&&!menu && (e.key==='ArrowLeft'||e.key==='ArrowRight')){
          e.preventDefault();
          turn((e.key==='ArrowRight')!==rtl?1:-1);
        }
      }
      window.addEventListener('keydown',keydown);
      return ()=>window.removeEventListener('keydown',keydown);
    }
    if(menu||zoomed){
      const sub=BackHandler.addEventListener('hardwareBackPress',()=>{
        if(menu)setMenu(false);
        else setZoomed(false);
        return true;
      });
      return ()=>sub.remove();
    }
  },[menu,zoomed,mode,index]);

  const back=<Control label="Предыдущая страница" onPress={()=>turn(-1)}
    disabled={index===0&&previous===undefined}>{rtl?'→':'←'}</Control>;
  const forward=<Control label={last?(next===undefined?'К списку глав':'Следующая глава'):'Следующая страница'}
    onPress={()=>turn(1)}>{rtl?'←':'→'}</Control>;
  return <View style={[styles.screen,{maxHeight:height,paddingTop:insets.top,paddingBottom:insets.bottom}]}>
    {paged?<PagedView key={pages[index].path} page={pages[index]} zoomed={zoomed}
      toggleZoom={toggleZoom} turn={turn} rtl={rtl}/>:
      <Strip key={width} pages={pages} width={width} position={position} update={update} advance={advance} next={next}/>}
    <View style={styles.track}>
      <View style={{width:percent+'%',height:2,backgroundColor:web?'#ff594d':'#b7a0ff'}}/>
    </View>
    <View style={styles.toolbar}>
      <TouchableOpacity accessibilityRole="button" accessibilityLabel="Список глав"
        onPress={()=>navigation.goBack()} style={styles.chapter}>
        <View style={{gap:4}}>
          {[0,1,2].map(i=><View key={i} style={{flexDirection:'row',alignItems:'center',gap:3}}>
            <View style={{width:3,height:3,borderRadius:2,backgroundColor:web?'#fafafa':'#baa3ff'}}/>
            <View style={{width:13,height:2,borderRadius:1,backgroundColor:web?'#fafafa':'#baa3ff'}}/>
          </View>)}
        </View>
        <Text numberOfLines={1} style={styles.chapterText}>Глава {chapter}</Text>
        {web&&(!paged||width>620)&&<Text numberOfLines={1} style={styles.title}>
          {title||'Поднятие уровня в одиночку'}
        </Text>}
      </TouchableOpacity>
      {paged&&<>
        {rtl?forward:back}
        <Text style={styles.counter}>{index+1} / {pages.length}</Text>
        {rtl?back:forward}
        <Control label={zoomed?'Показать целиком':'Увеличить'} onPress={toggleZoom}>{zoomed?'−':'＋'}</Control>
      </>}
      <Control label="Режим чтения" onPress={()=>setMenu(!menu)}>{modes.find(m=>m.id===mode).label} ▴</Control>
      {!paged&&<Text style={styles.counter}>{percent}%</Text>}
    </View>
    {menu&&<ModePicker mode={mode} select={select} close={()=>setMenu(false)} inset={insets.bottom}/>}
  </View>;
}

const styles=StyleSheet.create({
  screen:{flex:1,backgroundColor:'black'},
  page:{flex:1,justifyContent:'center'},
  track:{height:2,backgroundColor:'#34343b'},
  toolbar:{backgroundColor:web?'#101010':'black',flexDirection:'row',alignItems:'center',paddingHorizontal:10},
  chapter:{flex:1,flexDirection:'row',alignItems:'center',gap:8,minHeight:44},
  chapterText:{color:'#f6f5ff',fontSize:14,fontWeight:'600'},
  title:{flex:1,color:'#aaaab1',fontSize:13},
  control:{minWidth:40,minHeight:44,alignItems:'center',justifyContent:'center',paddingHorizontal:4},
  accent:{color:web?'#fafafa':'#baa3ff',fontSize:15,fontWeight:'600'},
  sheet:{position:'absolute',bottom:0,alignSelf:'center',width:'100%',maxWidth:560,
    backgroundColor:'#101010',paddingHorizontal:16,borderTopLeftRadius:24,borderTopRightRadius:24},
  handle:{alignSelf:'center',width:44,height:4,borderRadius:2,backgroundColor:'#555',marginTop:10},
  sheetHeading:{flexDirection:'row',alignItems:'center',justifyContent:'space-between',minHeight:60},
  sheetOption:{padding:14,borderRadius:14,minHeight:72},
  selected:{backgroundColor:'#222'},
  subtitle:{color:'#aaa',fontSize:14},
  selectedMark:{color:"#ff594d",fontSize:16},
  counter:{color:'#f6f5ff',fontSize:14,fontVariant:['tabular-nums']},
  menu:{position:'absolute',right:10,width:280,maxWidth:'94%',paddingHorizontal:16,borderRadius:14,
    backgroundColor:'#1c1c21',borderColor:'#34343b',borderWidth:1},
  option:{flexDirection:'row',alignItems:'center',gap:12,minHeight:52},
  label:{color:'white',fontSize:16,fontWeight:'600'},
  detail:{color:'#b9b9c2',fontSize:14,flex:1},
  next:{backgroundColor:web?'#1c1c21':'#8451eb',padding:15,margin:20,borderRadius:10,alignItems:'center'},
});
