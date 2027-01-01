import React,{useEffect,useState,useCallback} from 'react';
import {PanResponder,Animated,View,Text,Pressable,FlatList,StyleSheet,ActivityIndicator} from 'react-native';
import {LinearGradient} from 'expo-linear-gradient';
import {Image} from 'expo-image';
import {StatusBar} from 'expo-status-bar';
import {useSafeAreaInsets} from 'react-native-safe-area-context';
import {useFocusEffect} from '@react-navigation/native';
import {coverUri} from '../services/shelf';
import {useReadingProgress} from '../hooks/useReadingProgress';
import {useBookRotation} from '../hooks/useBookRotation';
import {useShelf} from '../hooks/useShelf';
function ImportBook({pct,preview}){
  const [fill]=useState(()=>new Animated.Value(0));
  const rotation=useBookRotation();
  const [scale]=useState(()=>new Animated.Value(.94));
  useEffect(()=>{
    const entrance=Animated.spring(scale,{toValue:1,friction:7,useNativeDriver:true});
    entrance.start();
    return ()=>entrance.stop();
  },[scale]);
  const [pan]=useState(()=>PanResponder.create({
    onStartShouldSetPanResponder:()=>true,
    onPanResponderGrant:(_,g)=>rotation.begin(g.x0,g.y0),
    onPanResponderMove:(_,g)=>rotation.move(g.moveX,g.moveY),
    onPanResponderRelease:rotation.release,
    onPanResponderTerminate:rotation.release,
    onPanResponderTerminationRequest:()=>false,
  }));
  const yaw=26+rotation.yaw,pitch=16+rotation.pitch;
  const y=yaw*Math.PI/180,x=pitch*Math.PI/180;
  const front=Math.cos(y)>=0;
  // Project the depth of each leaf onto the screen before rotating its plane.
  function layer(depth){
    return {position:'absolute',width:160,height:240,borderRadius:5,
      left:depth*Math.sin(y),top:-depth*Math.cos(y)*Math.sin(x),
      zIndex:front?depth+14:14-depth,
      transform:[{rotateX:pitch+'deg'},{rotateY:yaw+'deg'}]};
  }
  useEffect(()=>{
    const animation=Animated.timing(fill,{toValue:(pct??0)*2.4,duration:300,useNativeDriver:false});
    animation.start();
    return ()=>animation.stop();
  },[pct,fill]);
  return <Animated.View {...pan.panHandlers} style={{alignSelf:'center',width:160,height:240,
    marginBottom:36,transform:[{rotateZ:'-6deg'},{scale}]}}>
    {Array.from({length:26},(_,i)=>(
      <View key={i} pointerEvents="none" style={{...layer(i-13),borderLeftWidth:12,
        borderLeftColor:'#646464',backgroundColor:i===0?'#868686':i%3?'#dedbd5':'#aba9a5'}}/>
    ))}
    <LinearGradient pointerEvents="none" colors={['#bcbcbc','#929292','#787878']} start={{x:0,y:0}} end={{x:1,y:1}}
      style={{...layer(13),overflow:'hidden'}}>
      <Animated.View style={{position:'absolute',bottom:0,width:160,height:fill,overflow:'hidden'}}>
        {pct!==null&&<Image source={preview?.cover?{uri:'data:image/jpeg;base64,'+preview.cover}:require('../../assets/night.webp')}
          style={{position:'absolute',bottom:0,width:160,height:240}} contentFit="cover"/>}
        {pct>0&&pct<100&&<View style={{height:3,backgroundColor:'#fff2b5',borderBottomWidth:1,borderColor:'#ff9557'}}/>}
      </Animated.View>
      <View style={{position:'absolute',height:240,width:13,backgroundColor:'#0003',borderRightWidth:1,borderColor:'#fff3'}}/>
    </LinearGradient>
  </Animated.View>;
}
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
  const [preview,setPreview]=useState(null);
  const {items,pct,error,ready,add,open,cancelImport}=useShelf(navigation,setPreview);
  return <Frame>
    <View style={s.header}><Text style={s.heading}>Библиотека</Text>
      {pct===null?<Action onPress={add}>＋ Импорт</Action>:<Action onPress={cancelImport}>Стоп</Action>}</View>
    {pct!==null&&<View style={{paddingBottom:18}}><Text style={s.meta}>Импорт · {pct}%</Text>
      <View style={{height:4,backgroundColor:'#34413c'}}><View style={{height:4,width:pct+'%',backgroundColor:'#a7ccb9'}}/></View></View>}
    {!!error&&<Text style={{color:'#ffaba9',paddingVertical:12}}>{error}</Text>}
    <FlatList data={pct===null?items:[]} keyExtractor={b=>b.key||'legacy'} contentContainerStyle={{paddingBottom:32}}
      ListEmptyComponent={ready?<View style={{paddingTop:44}}>
        <ImportBook pct={pct} preview={preview}/>
        {pct===null&&<>
        <Text style={s.title}>Добавьте первую книгу</Text>
        <Text style={s.copy}>Нажмите «Импорт» и выберите файл .webtoon. Обложка и главы сохранятся на устройстве для чтения без интернета.</Text>
        </>}
      </View>:<ActivityIndicator color="#b7d4c5"/>}
      renderItem={({item})=><Pressable accessibilityRole="button" onPress={()=>open(item)} style={s.row}>
        <Cover item={item}/><View style={{flex:1}}>
          <Text style={s.meta}>Глав на устройстве · {item.count}</Text>
          <Text numberOfLines={3} style={s.title}>{item.title}</Text>
          <Text numberOfLines={4} style={s.copy}>{item.description}</Text>
        </View></Pressable>}
      ListFooterComponent={pct===null&&!items.some(i=>!i.id)?<Pressable disabled={pct!==null} onPress={()=>navigation.navigate('ChapterList')} style={{paddingVertical:26}}>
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

