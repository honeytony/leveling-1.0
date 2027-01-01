import React,{useCallback,useState} from 'react';
import {Platform,View,Text,TouchableOpacity as Button,Image,FlatList,StyleSheet,TextInput,
  useWindowDimensions,ActivityIndicator,ScrollView} from 'react-native';
import {Image as Cover} from 'expo-image';
import {LinearGradient} from 'expo-linear-gradient';
import {useFocusEffect} from '@react-navigation/native';
import {useSafeAreaInsets} from 'react-native-safe-area-context';
import {StatusBar} from 'expo-status-bar';
import {useDownloads} from './Downloads';
import {useReadingProgress} from '../hooks/useReadingProgress';
import {getAllChapters,chapterSize,megabytes,getChapterImages} from '../utils/assetsMap';

const chapters=getAllChapters();
const web=Platform.OS==='web';
const StartupSwitch=web?require('./StartupSwitch.web').default:null;
const ShareBook=web?require('./ShareBook.web').default:null;
const colors=web?{bg:'#000000',text:'#fafafa',gray:'#a4a4ab',accent:'#ff5948',line:'#292930'}:{bg:'#000000',text:'#f6f5ff',gray:'#abaaba',accent:'#baa3ff',line:'#292930'};
const icons={
  settings:require('../../assets/settings.png'),sort:require('../../assets/sort.png'),
  next:require('../../assets/next.png'),book:require('../../assets/book.png'),
  check:require('../../assets/check.png'),down:require('../../assets/down.png'),chev:require('../../assets/chev.png')
};
function Icon({name,size=19,color=colors.text}){
  return <Image source={icons[name]} style={{width:size,height:size,tintColor:color}}/>;
}
function Action({title,onPress,icon='next'}){
  return <Button accessibilityRole="button" onPress={onPress} style={s.action}>
    <Text style={s.actionTitle}>{title}</Text><Icon name={icon} size={21}/>
  </Button>;
}
function progressOf({chapter,imageIndex,fraction=0,mode}){
  if(mode==='rtl'||mode==='ltr'){
    const count=getChapterImages(chapter).length;
    return count?Math.min(100,Math.round(100*(imageIndex+1)/count)):0;
  }
  const heights=getChapterImages(chapter).map(p=>p.height/p.width);
  const total=heights.reduce((a,b)=>a+b,0);
  const offset=heights.slice(0,imageIndex).reduce((a,b)=>a+b,0)+(heights[imageIndex]||0)*fraction;
  return total?Math.min(100,Math.round(100*offset/total)):0;
}

export default function ChapterListScreen({navigation}){
  const d=useDownloads();
  const {lastRead,readChapters,loadProgress,ready}=useReadingProgress();
  const [reverse,setReverse]=useState(false);
  const [manage,setManage]=useState(false);
  const {height}=useWindowDimensions();
  const insets=useSafeAreaInsets();
  useFocusEffect(useCallback(()=>{loadProgress()},[loadProgress]));
  const available=c=>!!d.base||d.saved.includes(c);
  const current=available(lastRead.chapter)?lastRead.chapter:chapters.find(available);
  const empty=current===undefined;
  const pct=current===lastRead.chapter?progressOf(lastRead):0;
  const ordered=reverse?[...chapters].reverse():chapters;
  const bytes=d.saved.reduce((sum,c)=>sum+chapterSize(c),0);
  const size=bytes>=1073741824?(bytes/1073741824).toFixed(2).replace('.',',')+' ГБ':megabytes(bytes);
  const open=c=>{
    if(!available(c)){d.setMessage('Глава '+c+' недоступна. Импортируйте библиотеку повторно.');return}
    navigation.navigate('ChapterReader',{chapter:c});
  };
  const settings=d.address!==null;
  const compact=height<660;
  const top=Math.max(12,insets.top);
  const toggle=()=>{d.setAddress(settings?null:d.base);d.setMessage('');setManage(false)};
  const actionImport=<Action icon="down" title="К импорту в библиотеке" onPress={()=>navigation.goBack()}/>;
  const feedback=<>
    {d.busy && <View style={s.notice}>
      <View style={s.line}>
        <Text style={s.text}>{typeof d.busy.c==='number'?'Глава '+d.busy.c:d.busy.c} · {d.busy.pct}%</Text>
        <Button onPress={d.cancel} hitSlop={10}><Text style={s.accent}>Стоп</Text></Button>
      </View>
      <View style={s.track}><View style={{backgroundColor:colors.accent,height:4,width:d.busy.pct+'%'}}/></View>
    </View>}
    {!!d.message && <Text style={s.error} onPress={()=>d.setMessage('')}>{d.message}</Text>}
  </>;
  return <View style={[s.screen,{height,maxHeight:height}]}>
    <StatusBar style="light"/>
    {!settings && <View pointerEvents="none" style={[s.art,{height:(compact?210:275)+top-12}]}>
      <Cover source={require('../../assets/night.webp')} style={StyleSheet.absoluteFill} contentFit="cover" contentPosition={{top:'47%',left:'50%'}}/>
      <LinearGradient colors={['#000000','#00000066','transparent']} start={{x:0,y:0}} end={{x:1,y:0}} style={StyleSheet.absoluteFill}/>
      <LinearGradient colors={['#000000aa','transparent','#000000']} locations={[0,.43,.93]} style={StyleSheet.absoluteFill}/>
    </View>}
    <View style={[s.line,{paddingHorizontal:20,paddingTop:top}]}>
      <Button onPress={()=>navigation.goBack()}><Text style={s.brand}>‹ Библиотека</Text></Button>
      <Button accessibilityLabel={settings?'Закрыть настройки':'Настройки'} disabled={!!d.busy} onPress={toggle} style={[s.control,!settings&&s.sliders]}>
        {settings?<Text style={s.text}>Закрыть</Text>:<Icon name="settings" size={22}/>}
      </Button>
    </View>
    {!ready||!d.ready?<ActivityIndicator style={{flex:1}} color={colors.accent}/>:
      settings?<ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{padding:20,paddingBottom:50}}>
        <Text style={s.title}>Настройки</Text>
        {actionImport}
        {web&&d.saved.length===chapters.length&&<div className="library" style={{height:'auto'}}><ShareBook/></div>}
        {d.saved.length>0 && <Button style={s.option} onPress={()=>{toggle();setManage(true)}}>
          <Text style={s.text}>Управлять загрузками</Text><Icon name="chev"/>
        </Button>}
        <Text style={[s.heading,{marginTop:32}]}>Сетевая библиотека</Text>
        <Text style={s.help}>Необязательно. Укажите HTTPS-адрес папки с главами для чтения онлайн.</Text>
        <TextInput accessibilityLabel="Адрес библиотеки" style={s.input} placeholder="https://site.ru/library" placeholderTextColor="#999" autoCapitalize="none" autoCorrect={false} value={d.address} onChangeText={d.setAddress}/>
        <Action title={d.address.trim()?'Подключить':'Отключить'} onPress={d.connect}/>
        {!!d.base && d.pending.length>0 && <Button style={s.option} onPress={()=>{toggle();d.run(d.pending)}}><Text style={s.accent}>Скачать оставшиеся главы</Text></Button>}
        {feedback}
      </ScrollView>:empty?<ScrollView contentContainerStyle={{paddingHorizontal:20,paddingTop:compact?60:132}}>
        <Text style={s.title}>Добавьте библиотеку</Text>
        <Text style={s.help}>Выберите файл Leveling.webtoon на устройстве. Для 200 глав потребуется около 1,3 ГБ свободного места.</Text>
        {!d.busy && actionImport}
        {feedback}
      </ScrollView>:<>
        <View style={{paddingHorizontal:20,paddingTop:compact?22:82}}>
          <Text style={s.kicker}>{pct?'Вы остановились на '+pct+'%':'Поднятие уровня в одиночку'}</Text>
          <Text style={s.title}>Глава {current}</Text>
          <Action title={pct||lastRead.imageIndex||lastRead.fraction||lastRead.chapter!==0||readChapters.length?'Продолжить чтение':'Начать чтение'} onPress={()=>open(current)}/>
          {web&&d.saved.length>0&&<div className="library" style={{height:"auto",background:"transparent"}}><StartupSwitch id="@legacy"/></div>}
        </View>
        {feedback}
        <View style={[s.line,{marginHorizontal:20,marginTop:12}]}>
          <Text style={s.heading}>Главы</Text>
          {manage?<Button style={s.control} onPress={()=>setManage(false)}><Text style={s.accent}>Готово</Text></Button>:
            <Button style={s.control} onPress={()=>setReverse(!reverse)}>
              <Text style={s.small}>{reverse?'С конца':'По порядку'}</Text><Icon name="sort" size={17} color={colors.gray}/>
            </Button>}
        </View>
        <FlatList key={String(reverse)+current} data={ordered} style={{flex:1}} contentContainerStyle={{paddingHorizontal:20}}
          keyExtractor={String} initialScrollIndex={Math.max(0,ordered.indexOf(current)-2)}
          getItemLayout={(_,i)=>({index:i,length:55,offset:i*55})}
          renderItem={({item:c})=>{
            const here=c===current,done=readChapters.includes(c),has=d.saved.includes(c);
            const color=here?colors.accent:done||!available(c)?colors.gray:colors.text;
            const transfer=manage||(!has&&!!d.base);
            return <View style={s.item}>
              <Button style={[s.line,{flex:1,height:54}]} onPress={()=>open(c)}>
                <Text style={[s.text,{color}]}>Глава {c}</Text>
                {!transfer && <View style={s.control}>
                  {here&&<Text style={s.accent}>{pct}%</Text>}
                  {!available(c)&&<Text style={s.small}>Нет файла</Text>}
                  <Icon name={here?'book':done?'check':'chev'} size={17} color={color}/>
                </View>}
              </Button>
              {transfer&&<Button disabled={!!d.busy} style={s.control} onPress={()=>has?d.remove(c):d.base?d.run([c]):navigation.goBack()}>
                <Text style={s.accent}>{has?'Удалить':d.base?'↓ '+megabytes(chapterSize(c)):'Импорт'}</Text>
              </Button>}
            </View>;
          }}/>
        <Button accessibilityLabel="Управление загрузками" style={[s.footer,{paddingBottom:Math.max(14,insets.bottom)}]} onPress={()=>setManage(!manage)}>
          <View style={s.line}><Icon name="down" color={colors.gray} size={17}/><Text style={s.small}>Доступно офлайн</Text></View>
          <Text style={s.small}>{d.saved.length}/{chapters.length} · {size}</Text>
        </Button>
      </>}
  </View>;
}
const s=StyleSheet.create({
  screen:{flex:1,width:'100%',maxWidth:620,alignSelf:'center',backgroundColor:colors.bg},
  art:{position:'absolute',top:0,left:0,right:0,overflow:'hidden'},
  line:{flexDirection:'row',alignItems:'center',justifyContent:'space-between',gap:8},
  control:{flexDirection:'row',minHeight:44,alignItems:'center',justifyContent:'flex-end',minWidth:44,gap:8},
  sliders:{justifyContent:'center',borderRadius:22,backgroundColor:'#00000066'},
  brand:{color:colors.text,fontWeight:'900',fontStyle:'italic',fontSize:20,letterSpacing:-.7},
  title:{color:colors.text,fontSize:32,fontWeight:'800',letterSpacing:-1,marginTop:6,marginBottom:16},
  heading:{fontSize:20,color:colors.text,fontWeight:'700'},
  kicker:{color:'#e5ddfa',fontSize:13},
  text:{fontSize:16,fontWeight:'600',color:colors.text},
  small:{fontSize:13,color:colors.gray},
  accent:{fontSize:14,color:colors.accent,fontWeight:'600'},
  action:{backgroundColor:web?'#bd3527':'#8451eb',borderRadius:11,paddingHorizontal:17,minHeight:48,flexDirection:'row',alignItems:'center',justifyContent:'space-between'},
  actionTitle:{fontSize:16,fontWeight:'700',color:'white'},
  item:{height:55,flexDirection:'row',borderTopWidth:1,borderColor:colors.line,alignItems:'center'},
  footer:{paddingTop:14,paddingHorizontal:20,borderTopWidth:1,borderColor:colors.line,flexDirection:'row',justifyContent:'space-between'},
  help:{fontSize:16,lineHeight:24,color:'#c4c2d3',marginBottom:24,marginTop:8},
  notice:{marginHorizontal:20,marginTop:18},
  track:{backgroundColor:colors.line,marginTop:12,height:4},
  error:{color:'#ffa9ad',margin:15},
  input:{backgroundColor:'#22222e',padding:14,color:'white',borderRadius:10,marginBottom:12},
  option:{flexDirection:'row',justifyContent:'space-between',paddingVertical:18,borderBottomWidth:1,borderColor:colors.line}
});




