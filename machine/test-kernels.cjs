'use strict';

const assert = require('node:assert/strict');
const { N32CPU } = require('./cpu.js');

// Phase 2 CPU conformance fixtures. These exercise the original game vectors
// through MIPS arithmetic. The production cartridge kernels land in Phase 4.
const romBase = 0x1fc00000;
const resetPC = 0xbfc00000;
const fixtures = [
  // v0 = a0 * 1664525 + 1013904223, modulo 2^32
  0x3c080019, 0x3508660d, // lui/ori t0,1664525
  0x00880019, 0x00001012, // multu a0,t0; mflo v0
  0x3c093c6e, 0x3529f35f, // lui/ori t1,1013904223
  0x00491021,             // addu v0,v0,t1
];
const accelerateOffset = fixtures.length;
fixtures.push(
  // Signed Q8.24 speeds in a0/a1, prequantized dt in a2.
  0x0085402a,             // slt t0,a0,a1
  0x1100000d, 0,          // beq t0,zero,brake; nop
  0x3c090500,             // lui t1,0x0500 (5 in Q8.24)
  0x0089402a,             // slt t0,a0,t1
  0x11000002, 0x2409001b, // beq t0,zero,advance; addiu t1,zero,27
  0x24090028,             // addiu t1,zero,40
  0x00c90018, 0x00004012, // advance: mult a2,t1; mflo t0
  0x00881021,             // addu v0,a0,t0
  0x0045502a,             // slt t2,v0,a1
  0x1540000c, 0,          // bne t2,zero,done; nop
  0x10000009,             // b always,arrived
  0x24090050,             // brake/delay slot: addiu t1,zero,80
  0x00c90018, 0x00004012, // mult a2,t1; mflo t0
  0x00881023,             // subu v0,a0,t0
  0x00a2502a,             // slt t2,a1,v0
  0x15400004, 0,          // bne t2,zero,done; nop
  0, 0,
  0x00a01021              // arrived: addu v0,a1,zero
);
const cpu = new N32CPU({
  read(address, width) {
    assert.equal(width, 4);
    assert.ok(address >= romBase && address < romBase + fixtures.length * 4);
    return fixtures[(address - romBase) >>> 2];
  },
  write() { throw Error('Unexpected store in arithmetic fixture'); }
});

function call(start, end, ...args) {
  cpu.pc = resetPC + 4 * start;
  cpu.regs.set(args, 4);
  let count = 0;
  while (cpu.pc !== resetPC + 4 * end) {
    assert.ok(++count <= 32, 'Fixture failed to return');
    cpu.step();
  }
  return cpu.regs[2];
}

let seed = 0xfffffe11;
for (let i=0; i<8192; i++) {
  const next = (Math.imul(seed,1664525)+1013904223) >>> 0;
  assert.equal(call(0, accelerateOffset, seed), next);
  seed = next;
}
const unit = 1 << 24;
for (const old of [0,.03,2.2,2.8,4.999,5,5.001,7,10]) {
  for (const goal of [0,2.2,5,7,10]) {
    for (const dt of [0,.001,1/60,1/30,.05]) {
      const rate = goal > old ? (old < 5 ? 40 : 27) : 80;
      const expected = old + Math.sign(goal-old)*Math.min(Math.abs(goal-old),dt*rate);
      const target = Math.round(goal*unit);
      const result = call(accelerateOffset, fixtures.length, Math.round(old*unit),target,Math.round(dt*unit));
      if (expected === goal) assert.equal(result,target);
      assert.ok(Math.abs(result/unit-expected)<0.000003);
    }
  }
}
console.log('MIPS I arithmetic fixtures passed 8192 RNG steps and 225 movement cases');
