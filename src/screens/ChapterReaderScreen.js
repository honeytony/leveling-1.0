import {useSafeAreaInsets} from 'react-native-safe-area-context';
import React,{useState,useEffect,useRef,useMemo} from 'react';
import {Platform,View,Text,FlatList,TouchableOpacity,useWindowDimensions,ActivityIndicator} from 'react-native';
import {Image} from 'expo-image';
import {getChapterImages,getAllChapters} from '../utils/assetsMap';
import {localPage} from '../services/storage';
import {pageUri} from '../services/MangaService';
import {useReadingProgress} from '../hooks/useReadingProgress';

import {getPreference,savePreference} from './preferences';

const web=Platform.OS==='web';
function Page({page,height}){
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
      uri ? <View testID="reader-page" pointerEvents="none"><Image source={{uri}} style={{width:'100%',height}} contentFit="fill" cachePolicy="none"
        onError={()=>setError('Страница недоступна')}/></View> : <ActivityIndicator color="#BF92FF"/>}
  </View>;
}

export default function ChapterReaderScreen({route,navigation}){
  const insets=useSafeAreaInsets();
  const [chapter,setChapter]=useState(route.params.chapter);
  const {lastRead,ready,saveProgress,markChapterAsRead}=useReadingProgress(route.params.bookId);
  const {width,height}=useWindowDimensions();
  const catalog=route.params.catalog;
  const pages=catalog?catalog[chapter]:getChapterImages(chapter);
  const layouts=useMemo(()=>{
    let offset=0;
    return pages.map((p,index)=>{
      const length=Math.round(width*p.height/p.width);
      const layout={length,offset,index};
      offset+=length;
      return layout;
    });
  },[width,pages]);
  const [percent,setPercent]=useState(0);
  const list=useRef(null);
  const restored=useRef(false);
  const chapters=catalog?Object.keys(catalog).map(Number):getAllChapters();
  const next=chapters[chapters.indexOf(chapter)+1];
  const initial=useRef(null);
  useEffect(()=>{
    if(!web||!ready)return;
    const id=route.params.bookId||null;
    const previous=getPreference('recent');
    const value=previous?.id===id&&previous.chapter===chapter?previous.percent:0;
    setPercent(value);
    savePreference('recent',{id,chapter,percent:value});
  },[ready,chapter,route.params.bookId]);
  if(!ready) return <View style={{flex:1,backgroundColor:'black'}}/>;
  if(initial.current===null) initial.current=lastRead.chapter===chapter?Math.min(lastRead.imageIndex,pages.length-1):0;
  return <View style={{flex:1,backgroundColor:web?'#0d0d10':'black',maxHeight:height,paddingTop:web?insets.top:0}}>
    <FlatList ref={list} style={{flex:1}} key={chapter} data={pages} keyExtractor={p=>p.path}
      getItemLayout={(_,i)=>layouts[i]}       onContentSizeChange={(_,h)=>{
        if(restored.current || !h) return;
        const pos=layouts[initial.current];
        const y=pos.offset+(lastRead.chapter===chapter?(lastRead.fraction||0):0)*pos.length;
        if(h<y) return;
        restored.current=true;
        if(lastRead.chapter!==chapter) saveProgress(chapter,0);
        if(y>0) requestAnimationFrame(()=>list.current?.scrollToOffset({offset:y,animated:false}));
      }}
      initialNumToRender={3} windowSize={5} maxToRenderPerBatch={3}
      renderItem={({item,index})=><Page page={item} height={layouts[index].length}/>}
      scrollEventThrottle={120}
      onScroll={({nativeEvent:e})=>{
        const y=e.contentOffset.y;
        const value=Math.min(100,Math.max(0,Math.round(100*y/Math.max(1,e.contentSize.height-e.layoutMeasurement.height))));
        setPercent(value);
        if(web&&restored.current)savePreference('recent',{id:route.params.bookId||null,chapter,percent:value});
        let index=0;
        while(index+1<layouts.length && layouts[index+1].offset<=y+2) index++;
        if(restored.current) saveProgress(chapter,index,Math.max(0,(y-layouts[index].offset)/layouts[index].length));
        if(y+e.layoutMeasurement.height>=e.contentSize.height-100) markChapterAsRead(chapter);
      }}
      ListFooterComponent={<TouchableOpacity style={{backgroundColor:web?'#1c1c21':'#8451eb',padding:15,margin:20,borderRadius:10,alignItems:'center'}}
        onPress={()=>{
          markChapterAsRead(chapter);
          if(next===undefined) return navigation.goBack();
          setPercent(0);initial.current=0;restored.current=false;saveProgress(next,0);setChapter(next);
        }}>
        <Text style={{color:'white',fontSize:16,fontWeight:'bold'}}>{next===undefined?'К списку глав':'Следующая глава →'}</Text>
      </TouchableOpacity>
}/>
    <View style={{backgroundColor:web?'#0d0d10':'#101016',paddingBottom:insets.bottom}}>
      <View style={{height:2,backgroundColor:'#34343b'}}>
        <View style={{width:percent+'%',height:2,backgroundColor:web?'#ff533f':'#b7a0ff'}}/>
      </View>
      <View style={{flexDirection:'row',alignItems:'center',paddingHorizontal:14,gap:12}}>
        <TouchableOpacity accessibilityRole="button" accessibilityLabel="Список глав"
          onPress={()=>navigation.goBack()} activeOpacity={0.65}
          style={{flex:1,flexDirection:'row',alignItems:'center',gap:10,minHeight:44}}>
          <View style={{gap:4}}>
            {[0,1,2].map(i=><View key={i} style={{flexDirection:'row',alignItems:'center',gap:3}}>
              <View style={{width:3,height:3,borderRadius:2,backgroundColor:'#baa3ff'}}/>
              <View style={{width:13,height:2,borderRadius:1,backgroundColor:'#baa3ff'}}/>
            </View>)}
          </View>
          <Text style={{color:'#f6f5ff',fontSize:14,fontWeight:'600'}}>Глава {chapter}</Text>
          {web&&<Text numberOfLines={1} style={{flex:1,color:'#aaaab1',fontSize:13}}>
            {route.params.title||'Поднятие уровня в одиночку'}
          </Text>}
        </TouchableOpacity>
        <Text style={{color:'#baa3ff',fontSize:14,fontVariant:['tabular-nums']}}>{percent}%</Text>
      </View>
    </View>
  </View>;
}
