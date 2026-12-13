'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs');
const { N32CPU } = require('../cpu.js');

const image = fs.readFileSync(process.argv[2]);
const ram = Buffer.alloc(2 * 1024 * 1024, 0xa5);
const romAddress = 0x08000000;
const mmioAddress = 0x1f800000;
const blankCycles = 564480;
let output = '';
let frame = 0;
let halts = 0;
let acks = 0;
const bus = {
  read(address, width) {
    if (address + width <= ram.length) return ram.readUIntLE(address, width);
    if (address >= romAddress && address + width <= romAddress + image.length) {
      return image.readUIntLE(address - romAddress, width);
    }
    if (width === 4 && address === mmioAddress) return Number(cpu.getIRQ(2));
    if (width === 4 && address === mmioAddress + 0x0c) return frame;
  },
  writeMaskedWord(address, value, mask) {
    if (address + 4 > ram.length) return false;
    for (let byte = 0; byte < 4; byte++) {
      if (mask & (1 << byte)) ram[address + byte] = value >>> (8 * byte);
    }
    return true;
  },
  write(address, width, value) {
    if (address + width <= ram.length) {
      ram.writeUIntLE(value, address, width);
      return true;
    }
    if (width !== 4) return false;
    switch (address - mmioAddress) {
      case 0x04:
        if ((value & 1) === 0) return false;
        acks++;
        cpu.setIRQ(2, false);
        return true;
      case 0x08:
        halts++;
        cpu.halt();
        return true;
      case 0x1c:
        output += String.fromCharCode(value & 0xff);
        return true;
      default:
        return false;
    }
  }
};

const cpu = new N32CPU(bus);
cpu.pc = romAddress + image.readUInt32LE(12);
for (let i = 0; i < 10000 && !cpu.sleeping && !output; i++) cpu.step();
assert(cpu.sleeping, `startup did not reach HALT_IRQ (${JSON.stringify({ output, pc: cpu.pc, diagnostic: cpu.lastDiagnostic })})`);
assert.equal(halts, 1);
cpu.runCycles(blankCycles - cpu.cycles);
assert.equal(cpu.cycles, blankCycles);
assert(cpu.idleCycles > 0);
frame++;
cpu.setIRQ(2, true);
for (let i = 0; i < 10000 && !output.endsWith('\n') && output !== '!'; i++) cpu.step();
assert.equal(output, 'N32 C PASS\n');
assert.equal(acks, 1);
assert.equal(cpu.cop0[12] & 0x401, 0x401);
assert.equal(cpu.lastDiagnostic, null);
console.log(`${output.trim()} (${cpu.activeCycles} active, ${cpu.idleCycles} idle cycles, ${acks} IRQ acknowledged)`);
