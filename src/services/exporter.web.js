import {readMeta} from './bookMeta';
import {pageBytes} from './storage';
import {crc32} from './crc32';
import catalog from '../utils/chapters.json';
import checks from '../utils/checks.json';

const encoder=new TextEncoder();
const maxSize=0xffffffff;

// The importer expects ZIP STORE entries with sizes and CRCs in the local headers.
function archive(){
  const parts=[],directory=[];
  let offset=0, directorySize=0;

  function add(name,bytes,expected){
    const path=encoder.encode(name);
    const crc=crc32(bytes);
    if(expected!==undefined && crc!==expected) throw Error('Данные повреждены. Импортируй серию заново.');
    const header=new DataView(new ArrayBuffer(30+path.length));
    header.setUint32(0,0x04034b50,true);
    header.setUint16(4,20,true);
    header.setUint16(12,33,true); // 1980-01-01 in DOS date format
    header.setUint32(14,crc,true);
    header.setUint32(18,bytes.length,true);
    header.setUint32(22,bytes.length,true);
    header.setUint16(26,path.length,true);
    new Uint8Array(header.buffer,30).set(path);

    const entry=new DataView(new ArrayBuffer(46+path.length));
    entry.setUint32(0,0x02014b50,true);
    entry.setUint16(4,20,true);
    const data=new Uint8Array(entry.buffer);
    data.set(new Uint8Array(header.buffer,4,26),6);
    entry.setUint32(42,offset,true);
    data.set(path,46);
    directory.push(entry.buffer);
    directorySize+=entry.byteLength;
    offset+=header.byteLength+bytes.length;
    if(offset+directorySize+22>=maxSize) throw Error('Размер архива превышает лимит 4 ГБ.');
    parts.push(new Blob([header.buffer,bytes]));
  }

  function finish(name){
    const end=new DataView(new ArrayBuffer(22));
    end.setUint32(0,0x06054b50,true);
    end.setUint16(8,directory.length,true);
    end.setUint16(10,directory.length,true);
    end.setUint32(12,directorySize,true);
    end.setUint32(16,offset,true);
    return new File([...parts,...directory,end.buffer],name,{type:'application/octet-stream'});
  }
  return {add,finish};
}

export async function exportBook(item,progress,signal){
  const zip=archive();
  const legacy=!item;
  const pages=legacy?Object.values(catalog).flat():JSON.parse(await readMeta(item.key)||'null');
  if(!pages?.length) throw Error('Импортируй серию заново.');
  const size=pages.reduce((sum,page)=>sum+page.size,0);
  if(size>=maxSize) throw Error('Размер архива превышает лимит 4 ГБ.');
  const manifest=legacy
    ?{format:'webtoon',version:1,title:'LevelingOffline',chapters:Object.keys(catalog).length,pages:pages.length,size}
    :{format:'webtoon',version:2,id:item.id,title:item.title,description:item.description,
      cover:await readMeta(item.key+'-cover'),pages};
  const metadata=encoder.encode(JSON.stringify(manifest));
  if(!legacy&&(!manifest.cover||metadata.length>8000000)) throw Error('Невозможно сохранить каталог серии.');
  zip.add('manifest.json',metadata,legacy?checks['manifest.json']:undefined);
  if(legacy) zip.add('chapters.json',encoder.encode(JSON.stringify(catalog)),checks['chapters.json']);

  let written=0;
  for(const page of pages){
    signal.throwIfAborted();
    const name='chapters/'+page.path;
    const expected=legacy?checks[name]:parseInt(name.slice(-12,-4),16);
    if(!Number.isInteger(expected)) throw Error('Импортируй серию заново.');
    const bytes=await pageBytes(page);
    signal.throwIfAborted();
    zip.add(name,new Uint8Array(bytes),expected);
    written+=page.size;
    progress(Math.floor(100*written/size));
  }
  return zip.finish((legacy?'Leveling':item.id)+'.webtoon');
}
