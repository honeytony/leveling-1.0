import React,{useEffect,useState,useCallback} from 'react';
import {View,Text,Pressable,FlatList,StyleSheet,ActivityIndicator} from 'react-native';
import {Image} from 'expo-image';
import {StatusBar} from 'expo-status-bar';
import {useSafeAreaInsets} from 'react-native-safe-area-context';
import {useFocusEffect} from '@react-navigation/native';
import {coverUri} from '../services/shelf';
import {useReadingProgress} from '../hooks/useReadingProgress';
import {useShelf} from '../hooks/useShelf';
function Cover({item}){
  const [uri,set]=useState(null);
  useEffect(()=>{if(item.id)coverUri(item).then(set).catch(()=>{});},[item.key]);
  return <Image style={s.cover} contentFit="cover" source={item.id?(uri?{uri}:null):require('../../assets/night.webp')}/>;
}
function Frame({children}){
  const inset=useSafeAreaInsets();
  return <View style={{flex:1,backgroundColor:'#000000',paddingTop:inset.top,paddingBottom:inset.bottom}}>
    <StatusBar style="light"/><View style={s.frame}>{children}</View>
  </View>;
}
function Action({children,onPress,disabled}){
  return <Pressable accessibilityRole="button" disabled={disabled} onPress={onPress} style={({pressed})=>[s.action,{opacity:(pressed||disabled) ? 0.6 : 1}]}>
    <Text style={s.actionText}>{children}</Text></Pressable>;
}
export function Shelf({navigation}){
  const {items,pct,error,ready,add,open,cancelImport}=useShelf(navigation);
  return <Frame>
    <View style={s.header}><Text style={s.heading}>Библиотека</Text>
      {pct===null?<Action onPress={add}>＋ Импорт</Action>:<Action onPress={cancelImport}>Стоп</Action>}</View>
    {pct!==null&&<View style={{paddingBottom:18}}><Text style={s.meta}>Импорт · {pct}%</Text>
      <View style={{height:4,backgroundColor:'#34413c'}}><View style={{height:4,width:pct+'%',backgroundColor:'#a7ccb9'}}/></View></View>}
    {!!error&&<Text style={{color:'#ffaba9',paddingVertical:12}}>{error}</Text>}
    <FlatList data={items} keyExtractor={b=>b.key||'legacy'} contentContainerStyle={{paddingBottom:32}}
      ListEmptyComponent={ready?<View style={{paddingTop:44}}>
        <Image source={require('../../assets/quiet-spread.webp')} style={{width:'100%',aspectRatio:1.62,borderRadius:12,marginBottom:24}} contentFit="contain"/>
        <Text style={s.title}>Начните с первой манхвы</Text>
        <Text style={s.copy}>Нажмите «Импорт» и выберите файл .webtoon. Обложка и главы сохранятся на устройстве для чтения без интернета.</Text>
      </View>:<ActivityIndicator color="#b7d4c5"/>}
      renderItem={({item})=><Pressable accessibilityRole="button" onPress={()=>open(item)} style={s.row}>
        <Cover item={item}/><View style={{flex:1}}>
          <Text style={s.meta}>Глав на устройстве · {item.count}</Text>
          <Text numberOfLines={3} style={s.title}>{item.title}</Text>
          <Text numberOfLines={4} style={s.copy}>{item.description}</Text>
        </View></Pressable>}
      ListFooterComponent={!items.some(i=>!i.id)?<Pressable disabled={pct!==null} onPress={()=>navigation.navigate('ChapterList')} style={{paddingVertical:26}}>
        <Text style={s.meta}>Настроить сетевую библиотеку Leveling ›</Text></Pressable>:null}/>
  </Frame>;
}
export function Book({navigation,route}){
  const {item,catalog}=route.params;
  const {ready,lastRead,readChapters,loadProgress}=useReadingProgress(item.id);
  useFocusEffect(useCallback(()=>{loadProgress()},[loadProgress]));
  const chapters=Object.keys(catalog).map(Number);
  const start=catalog[lastRead.chapter]?lastRead.chapter:chapters[0];
  const read=chapter=>navigation.navigate('ChapterReader',{chapter,bookId:item.id,catalog});
  return <Frame>
    <Pressable onPress={()=>navigation.goBack()} style={{paddingVertical:18}}><Text style={s.meta}>‹  Библиотека</Text></Pressable>
    <FlatList data={chapters} keyExtractor={String} ListHeaderComponent={<View style={{paddingBottom:22}}>
      <View style={s.row}><Cover item={item}/><View style={{flex:1}}><Text style={s.title}>{item.title}</Text>
      <Text style={s.copy}>{item.description}</Text></View></View>
      <Action disabled={!ready} onPress={()=>read(start)}>{catalog[lastRead.chapter]?'Продолжить':'Читать'} · Глава {start}</Action>
    </View>} renderItem={({item:c})=><Pressable onPress={()=>read(c)} style={s.chapter}>
      <Text style={{color:'#f9f6ff',fontSize:17}}>Глава {c}</Text><Text style={s.meta}>{readChapters.includes(c)?'Прочитано':c===lastRead.chapter?'Вы здесь':'›'}</Text>
    </Pressable>}/>
  </Frame>;
}
const s=StyleSheet.create({
  frame:{flex:1,width:'100%',maxWidth:820,alignSelf:'center',paddingHorizontal:20},
  header:{flexDirection:'row',alignItems:'center',justifyContent:'space-between',paddingVertical:22,flexWrap:'wrap',gap:10},
  heading:{fontSize:29,fontWeight:'600',letterSpacing:-1,color:'#faf8ff'},
  action:{paddingHorizontal:16,paddingVertical:14,backgroundColor:'#b7d4c5',borderRadius:13,alignItems:'center'},
  actionText:{fontWeight:'700',fontSize:15,color:'#1b3028'},
  row:{flexDirection:'row',gap:16,paddingVertical:22,borderTopWidth:1,borderColor:'#34413c'},
  cover:{width:'31%',maxWidth:150,aspectRatio:320/456,borderRadius:10,backgroundColor:'#222a2b'},
  title:{fontSize:20,fontWeight:'700',lineHeight:25,color:'#faf8ff',letterSpacing:-.35},
  copy:{color:'#b1bdbc',fontSize:14,lineHeight:21,marginTop:8},
  meta:{color:'#a7ccb9',fontSize:14,fontWeight:'600',lineHeight:23,marginBottom:4},
  chapter:{paddingVertical:16,flexDirection:'row',justifyContent:'space-between',borderTopWidth:1,borderColor:'#34413c'}
});

