const fs = require('node:fs');
const sharp = require('sharp');
const root = 'library';
const input = 'assets/manga';
const chapters = fs.readdirSync(input).filter(c => /^\d+$/.test(c)).sort((a,b)=>a-b);
const catalog = {};
const queue = [];
for (const c of chapters) {
  fs.mkdirSync(root+'/'+c,{recursive:true});
  const files = fs.readdirSync(input+'/'+c).filter(f=>/\.(png|jpe?g|gif)$/i.test(f))
    .sort((a,b)=>a.localeCompare(b,'en',{numeric:true}));
  if (!files.length) continue;
  catalog[c] = files.map((file,i)=>{
    const pieces = [];
    queue.push(async()=>{
      const src = input+'/'+c+'/'+file;
      const gif = /\.gif$/i.test(file);
      const {width,height} = await sharp(src).metadata();
      let raw;
      for(let top=0;top<height;top+=gif?height:3000){
        const h = gif?height:Math.min(3000,height-top);
        const path = c+'/'+i+'-'+top+(gif?'.gif':'.webp');
        const dest = root+'/'+path;
        if(!fs.existsSync(dest)||fs.statSync(dest).mtimeMs<fs.statSync(src).mtimeMs){
          if(gif) fs.copyFileSync(src,dest+'.tmp');
          else {
            raw ??= await sharp(src).flatten({background:'white'}).toColourspace('srgb').raw().toBuffer();
            await sharp(raw.subarray(top*width*3,(top+h)*width*3),{raw:{width,height:h,channels:3}})
              .webp({quality:82,effort:2}).toFile(dest+'.tmp');
          }
          fs.renameSync(dest+'.tmp',dest);
        }
        pieces.push({path,width,height:h,size:fs.statSync(dest).size});
      }
    });
    return pieces;
  });
}
let done=0;
async function work(){
  while(queue.length){
    await queue.shift()();
    if(++done%100===0) console.log(done);
  }
}
Promise.all(Array.from({length:6},work)).then(()=>{
  for(const c of Object.keys(catalog)) catalog[c]=catalog[c].flat();
  const json=JSON.stringify(catalog);
  fs.writeFileSync(root+'/chapters.json',json);
  fs.writeFileSync('src/utils/chapters.json',json);
  console.log('Done', done);
}).catch(e=>{console.error(e);process.exit(1)});

