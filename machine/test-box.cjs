'use strict';

const assert=require('node:assert/strict');
const {exerciseDevice}=require('./test-support/mips-device.cjs');
const {FieldRaster}=require('./raster.js');

const device=new FieldRaster(8,8);
const one=65536;
const samples=[
 [[-one,one,-one,one,-one,one,one],1],
 [[one,one+1,0,0,0,0,one],1],
 [[one+1,2*one,0,0,0,0,one],0],
 [[0,0,-2*one,-one-1,0,0,one],0],
 [[0,0,0,0,one+1,2*one,one],0],
 [[-one,one,-one,one,-one,one,-1],0]
];
const results=exerciseDevice(device, bus => {
 for (const [bounds] of samples) {
  bounds.forEach((value, i) => bus.write(0x290 + 4 * i, value));
  bus.write(0x2ac, 1);
  bus.read(0x2ac);
 }
});
assert.deepEqual(results,samples.map(s=>s[1]));
assert.equal(device.read(0x2a8),0xffffffff);
assert.ok(device.boxVisible(samples[0][0]));
assert.equal(device.read(0x2ac),0);
console.log('Guest box-test commands, signed operands, tangent planes and result latch passed');
