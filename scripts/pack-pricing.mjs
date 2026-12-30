// Run after Blender. Retain the linear core, penumbra and spill channels
// losslessly. Their colours are data, not a display image.
import sharp from 'sharp';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const source = join(tmpdir(),'studio-transmission0.png');
await sharp(source).blur(1.8).webp({lossless:true,effort:5}).toFile('public/art/quote-caustic.webp');
const cut = await sharp(source).extract({left:705,top:849,width:414,height:396})
  .removeAlpha().raw().toBuffer();
const rgba = Buffer.alloc(414*396*4);
for (let i=0;i<414*396;i++) {
  const [core,soft,halo]=cut.subarray(i*3,i*3+3);
  const v=Math.min(1,core/124);
  rgba.set([255,244+10*v,178+68*v,Math.min(240,(core*.8+soft+halo)*1.45)],i*4);
}
await sharp(rgba,{raw:{width:414,height:396,channels:4}}).blur(3).webp({quality:90})
  .toFile('public/art/quote-spill.webp');
