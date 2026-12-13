'use strict';
const assert=require('node:assert/strict');
const {N32Video}=require('./n32-video.js');
const context={createImageData:(w,h)=>({data:new Uint8ClampedArray(w*h*4)}),putImageData(){}};
const canvas={hidden:true,hasAttribute:()=>false,getContext:()=>context,
 ownerDocument:{createElement:()=>({getContext:()=>context})}};
const video=new N32Video(canvas);
assert.deepEqual(video.videoBanks.map(b=>b.length),[153600,153600,76800,76800,76800,76800]);
video.write(0x100,1);
video.write(0x200,0x001f);
video.write(0x104,0);
assert.equal(video.read(0x104),0);
video.write(0x100,0);
video.vblank();
assert.equal(video.read(0x104),1);
assert.equal(video.read(0x100),0);
assert.deepEqual([...video.image.data.slice(0,4)],[0,0,255,255]);
assert.equal(video.videoBanks[0][0],0);
assert.equal(video.videoBanks[2][0],0);
video.write(0x120,3);
video.write(0x124,64);
video.write(0x128,0x336699);
video.write(0x174,3<<24|239<<16);
video.write(0x178,64);
video.write(0x17c,320);
assert.equal(video.read(0x17c),320);
video.write(0x180,3);
video.vblank();
assert.deepEqual([...video.image.data.slice(-4)],[51,102,153,255]);
assert.deepEqual([...video.image.data.slice(0,4)],[0,0,0,255]);
for(const p of [0x102,0x168,0x250,0x2d0]){
 assert.throws(()=>video.write(p,0),RangeError);
 assert.throws(()=>video.read(p),RangeError);
}

video.write(0x184,2|2<<12);
assert.equal(video.read(0x17c),2);
assert.throws(()=>video.read(0x184),RangeError);
video.write(0x114,0x80000042);
assert.equal(video.read(0x114),0x80000042);
for(const p of [0x10c,0x180,0x188,0x18c,0x190,0x2cc])assert.throws(()=>video.read(p),RangeError);
for(const p of [0x108,0x160,0x164,0x208,0x278,0x27c,0x28c])assert.throws(()=>video.write(p,0),RangeError);
const raster=video.raster;
const coords=[[0,0],[4,0],[0,4]];
function submit(z,color){
 for(let i=0;i<3;i++){
  const base=0x220+i*16,[x,y]=coords[i];
  video.write(base,y*16<<16|x*16);
  video.write(base+4,z);
  video.write(base+8,color);
  video.write(base+12,256);
 }
 video.write(0x204,511);
}
submit(2<<16,31);
assert.equal(raster.depth[0],32768);
submit((2<<16)+1,31<<10);
assert.equal(raster.pixels[0],31);
submit((2<<16)-1,31<<10);
submit(2<<16,31<<5);
assert.equal(raster.pixels[0],31<<5);
const ram=new Uint8Array(131072);
const cart=Uint8Array.of(0x71,1,7);
video.attach({ram,cart});
for (const bits of [4,8]){
 const palette=new Uint8Array(2*(1<<bits));
 palette[7*2+1]=124;
 ram.set(palette,1024);
 video.write(0x210,bits===4?0x08000000:0x08000001);
 video.write(0x214,1<<16|2);
 video.write(0x218,1024);
 video.write(0x21c,bits===4?1:3);
 submit(1<<16,32767);
 assert.equal(raster.pixels[0],0x7c00);
}
video.write(0x218,ram.length-2);
assert.throws(()=>submit(1<<16,32767),RangeError);
ram.set([31,0,0xe0,3],2048);
video.write(0x210,2048);
video.write(0x218,1);
video.write(0x21c,9);
for (const perspective of [0,1]){
 video.write(0x20c,perspective);
 raster.clear(0);
 submit(2<<16,32767);
 raster.clear(0);
 video.write(0x234,4<<16);
 video.write(0x204,511);
 assert.equal(raster.pixels[0],0x03e0);
}
video.write(0x210,2049);
assert.throws(()=>submit(1<<16,32767),RangeError);
video.write(0x21c,0);
for(let i=0;i<65536;i++){ram[i*2]=32;ram[i*2+1]=0xa0;}
video.write(0x264,1);
video.write(0x270,1);
video.write(0x274,4);
video.write(0x2b0,128<<16);
video.write(0x2b4,5<<16);
video.write(0x2b8,240<<16);
raster.depth.fill(65535);
raster.pixels.fill(7);
video.write(0x2cc,1);
assert.ok(video.read(0x27c)>0);
assert.ok(raster.pixels.every(p=>p===7));
raster.clear(0);
video.write(0x2cc,1);
assert.ok(raster.depth.some(q=>q>0&&q<65535));
video.dispose();
console.log('N32 video aperture, blank latch, full-height sheet, reserved ports, depth ties, 4/8-bit CLUT and direct RGB555 textures, and Relief passed');

