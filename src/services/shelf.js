import {writeMeta,readMeta,removeMeta} from './bookMeta';
import AsyncStorage from '@react-native-async-storage/async-storage';

const indexKey='@shelf/v2';
export async function books(){
  return JSON.parse(await AsyncStorage.getItem(indexKey) || '[]');
}
export function validate(book){
  const bad=()=>{throw Error('Некорректный каталог .webtoon')};
  if(book.format!=='webtoon'||book.version!==2||typeof book.id!=='string'||
    !/^[a-z0-9_-]{1,120}$/.test(book.id)||typeof book.title!=='string'||!book.title.trim()||
    book.title.length>512||typeof book.description!=='string'||book.description.length>1000||
    typeof book.cover!=='string'||!/^\/9j\/[a-zA-Z0-9+/=]+$/.test(book.cover)||book.cover.length>500000||
    !Array.isArray(book.pages)||!book.pages.length||book.pages.length>60000) bad();
  let last=-1, n=0;
  for(const p of book.pages){
    if(!Number.isInteger(p.chapter)||p.chapter<0||p.chapter>99999999||p.chapter<last)bad();
    if(last!==p.chapter){last=p.chapter;n=0}
    const prefix=book.id+'/'+last+'-'+(++n)+'-';
    if(typeof p.path!=='string'||!p.path.startsWith(prefix)||!/^[0-9a-f]{8}\.jpg$/.test(p.path.slice(prefix.length))||
       ![p.width,p.height,p.size].every(x=>Number.isInteger(x)&&x>0)||
       p.width>8192||p.height>3000||p.size>16777216)bad();
  }
  return book;
}
export async function register(result){
  if(!result||result===true)return result;
  const book=validate(typeof result==='string'?JSON.parse(result):result);
  const old=await books();
  const previous=old.find(b=>b.id===book.id);
  const key='book-'+book.id+'-'+Date.now();
  const {id,title,description,pages,cover}=book;
  const entry={id,title,description,key,count:new Set(pages.map(p=>p.chapter)).size};
  try{
    await writeMeta(key+'-cover',cover);
    await writeMeta(key,JSON.stringify(pages));
    await AsyncStorage.setItem(indexKey,JSON.stringify([entry,...old.filter(b=>b.id!==id)]));
  }catch(e){
    await cleanup(key);
    throw e;
  }
  if(previous)await cleanup(previous.key);
  return entry;
}
async function cleanup(key){
  await Promise.allSettled([removeMeta(key),removeMeta(key+'-cover')]);
}
export async function openBook(book){
  const text=await readMeta(book.key);
  if(!text)throw Error('Повторите импорт этой манхвы');
  const catalog={};
  for(const page of JSON.parse(text))(catalog[page.chapter]??=[]).push(page);
  return catalog;
}
export async function coverUri(book){
  return 'data:image/jpeg;base64,'+await readMeta(book.key+'-cover');
}
