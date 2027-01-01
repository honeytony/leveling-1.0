const table=Uint32Array.from({length:256},(_,v)=>{
  for(let i=0;i<8;i++) v=(v>>>1)^((v&1)?0xedb88320:0);
  return v;
});

export function crc32(buffer){
  let crc=-1;
  for(let i=0;i<buffer.length;i++) crc=(crc>>>8)^table[(crc^buffer[i])&255];
  return (~crc)>>>0;
}
