import {useState,useCallback} from 'react';
import {useFocusEffect} from '@react-navigation/native';
import {books,register,openBook} from '../services/shelf';
import {importFile,cancelImport} from '../services/importer';
import {savedChapters} from '../services/MangaService';

export const original={title:'Поднятие уровня в одиночку',description:'Слабейший охотник Сон Джину выживает в двойном подземелье и получает способность повышать свой уровень.'};
export function useShelf(navigation,preview){
  const [items,setItems]=useState([]),[pct,progress]=useState(null),[error,message]=useState('');
  const [ready,setReady]=useState(false);
  async function refresh(){
    const library=await books();
    const saved=await savedChapters();
    setItems(saved.length?[...library,{...original,count:saved.length}]:library);
    setReady(true);
  }
  useFocusEffect(useCallback(()=>{refresh().catch(e=>message(e.message))},[]));
  async function add(){
    message('');progress(0);
    try{
      const result=await importFile(progress,preview);
      if(result){await register(result);await refresh()}
    }catch(e){message(e.name==='QuotaExceededError'?'Недостаточно места для импорта':e.message)}
    finally{progress(null);preview?.(null)}
  }
  async function open(item,chapter){
    if(pct!==null)return;
    try{
      const catalog=item.id?await openBook(item):undefined;
      const series=item.id?{name:'Book',params:{item,catalog}}:{name:'ChapterList'};
      if(chapter!==undefined && (catalog?catalog[chapter]:(await savedChapters()).includes(chapter))){
        const params={chapter,bookId:item.id,title:item.title,catalog};
        navigation.reset({index:2,routes:[{name:'Shelf',key:navigation.getState().routes[0].key},series,{name:'ChapterReader',params}]});
      }else navigation.navigate(series.name,series.params);
    }
    catch(e){message(e.message)}
  }
  return {items,pct,error,ready,add,open,cancelImport};
}
