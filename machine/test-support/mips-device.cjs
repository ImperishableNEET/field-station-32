'use strict';

const assert = require('node:assert/strict');
const { N32CPU } = require('../cpu.js');

// A test ROM at the reset vector drives the existing device through its bus.
// t0 = MMIO base, t1 = data. The trailing NOP retires the last pending load.
function exerciseDevice(device, emitTransactions) {
  const romBase = 0x1fc00000;
  const mmioBase = 0x1f800000;
  const words = [0x3c081f80]; // lui t0,0x1f80
  const reads = [];
  const emit = {
    write(offset, value) {
      words.push(0x3c090000 | (value >>> 16), 0x35290000 | (value & 0xffff),
        0xad090000 | offset); // lui, ori, sw t1,offset(t0)
    },
    read(offset) { words.push(0x8d090000 | offset); } // lw t1,offset(t0)
  };
  emitTransactions(emit);
  words.push(0);
  const cpu = new N32CPU({
    read(address, width) {
      assert.equal(width, 4);
      if (address >= romBase && address < romBase + 4 * words.length) {
        return words[(address - romBase) >>> 2] >>> 0;
      }
      assert.ok(address >= mmioBase && address < mmioBase + 0x10000);
      const value = device.read(address - mmioBase);
      reads.push(value);
      return value;
    },
    write(address, width, value) {
      assert.equal(width, 4);
      assert.ok(address >= mmioBase && address < mmioBase + 0x10000);
      device.write(address - mmioBase, value);
    }
  });
  for (let i = 0; i < words.length; i++) cpu.step();
  assert.equal(cpu.pc, 0xbfc00000 + 4 * words.length);
  return reads;
}

module.exports = { exerciseDevice };
