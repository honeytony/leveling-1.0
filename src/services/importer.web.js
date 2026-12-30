import {validate} from './shelf';
import {inventory,writeBatch} from './storage';
import catalog from '../utils/chapters.json';
import checks from '../utils/checks.json';

const table=Uint32Array.from({length:256},(_,v)=>{
  for(let i=0;i<8;i++) v=(v>>>1)^((v&1)?0xedb88320:0);
  return v;
});
function crc32(buffer){
  let crc=-1;
  for(let i=0;i<buffer.length;i++) crc=(crc>>>8)^table[(crc^buffer[i])&255];
  return (~crc)>>>0;
}
function pick(){
  return new Promise(resolve=>{
    const input=document.createElement('input');
    input.type='file';
    input.onchange=()=>resolve(input.files[0]);
    input.oncancel=()=>resolve(null);
    input.click();
  });
}
let cancelled=false;
export function cancelImport(){cancelled=true}

export async function importFile(progress,preview){
  cancelled=false;
  const file=await pick();
  if(!file) return false;
  const bad=()=>{throw Error('Архив повреждён или не совпадает с версией Leveling.webtoon')};
  const decoder=new TextDecoder();
  let offset=0, legacy=false, manifestCRC;
  // Amortize file-provider round trips without loading the full archive.
  let block, start=0;
  async function ensure(length){
    const end=offset+length;
    if(end>file.size) bad();
    if(!block || end>start+block.byteLength){
      start=offset;
      block=await file.slice(start,Math.max(end,start+8*1024*1024)).arrayBuffer();
      if(block.byteLength<length) bad();
    }
  }
  // The packer emits STORE entries with known sizes, no extra fields or data descriptors.
  async function read(name,size){
    const prefix=30+name.length;
    await ensure(prefix+(size??0));
    const h=new DataView(block,offset-start,prefix);
    if(h.getUint32(0,true)!==0x04034b50 || h.getUint32(6,true)!==0 ||
      h.getUint16(26,true)!==name.length || h.getUint16(28,true)!==0 ||
      decoder.decode(new Uint8Array(block,offset-start+30,name.length))!==name) bad();
    const length=h.getUint32(18,true);
    if(length!==h.getUint32(22,true) || (size===undefined?length>8000000:length!==size)) bad();
    offset+=prefix;
    if(size===undefined) await ensure(length);
    const bytes=block.slice(offset-start,offset-start+length);
    offset+=length;
    const crc=h.getUint32(14,true);
    if(name==='manifest.json')manifestCRC=crc;
    if(bytes.byteLength!==length || (legacy && checks[name]!==crc) || crc32(new Uint8Array(bytes))!==crc)bad();
    if(!legacy && name.startsWith('chapters/') && parseInt(name.slice(-12,-4),16)!==crc)bad();
    return bytes;
  }
  const manifest=JSON.parse(decoder.decode(await read('manifest.json')));
  legacy=manifest.version===1;
  if(legacy){
    if(manifest.format!=='webtoon'||manifestCRC!==checks['manifest.json'])bad();
    await read('chapters.json');
  }else validate(manifest);
  preview?.(legacy?null:{title:manifest.title,cover:manifest.cover});
  const known=await inventory();
  const pages=legacy?Object.values(catalog).flat():manifest.pages;
  const need=pages.reduce((s,p)=>s+(known[p.path]===p.size?0:p.size),0);
  const quota=await navigator.storage?.estimate?.().catch(()=>null);
  if(quota && quota.quota-quota.usage<need+67108864)
    throw Error('Недостаточно места. Нужно '+Math.ceil(need/1048576+64)+' МБ свободного пространства.');
  let batch=[],total=0;
  for(const [i,page] of pages.entries()){
    if(cancelled) return false;
    const bytes=await read('chapters/'+page.path,page.size);
    if(known[page.path]!==page.size){
      batch.push([page,bytes]);
      total+=page.size;
    }
    if(total>=4194304 || i===pages.length-1){
      if(batch.length) await writeBatch(batch);
      batch=[];total=0;
    }
    if(i%32===0) progress(Math.floor(100*i/pages.length));
  }
  progress(100);
  return legacy?true:manifest;
}
