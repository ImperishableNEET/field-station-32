'use strict';

const assert = require('node:assert/strict');
const crypto = require('node:crypto');
const fs = require('node:fs');
const path = require('node:path');
const { N32Machine, N32_FRAME_CYCLES } = require('../n32-machine.js');
const { N32Video } = require('../n32-video.js');

const monitor = fs.readFileSync(path.join(__dirname, '../monitor.rom'));
const image = fs.readFileSync(process.argv[2]);
const serviceCard = 'daa062a748cf1732169210ab1bb60e532cee53cffef82d682da7e50591c90cc7';
const serviceBlanks = 72;

function boot(cart) {
  let debug = '';
  const faults = [];
  const context = {
    createImageData: (width, height) => ({ data: new Uint8ClampedArray(width * height * 4) }),
    putImageData() {}
  };
  const canvas = {
    hidden: true,
    hasAttribute: () => false,
    getContext: () => context,
    ownerDocument: { createElement: () => ({ getContext: () => context }) }
  };
  const devices = new N32Video(canvas);
  const machine = new N32Machine({
    monitor, cart, devices,
    onFault: fault => faults.push(fault),
    onDebug: character => { debug += character; }
  });
  assert.equal(machine.cpu.pc, 0xbfc00000);
  machine.ram.fill(0xa5);
  machine.runFrame();
  assert.equal(crypto.createHash('sha256').update(machine.videoBanks[0]).digest('hex'), serviceCard);
  assert.deepEqual([...devices.image.data.slice(0, 4)], [16, 16, 24, 255]);
  for (let blank = 1; blank < serviceBlanks; blank++) machine.runFrame();
  assert.equal(machine.frame, serviceBlanks);
  assert.equal(machine.cpu.cycles, serviceBlanks * N32_FRAME_CYCLES);
  assert.equal(debug, '');
  assert.deepEqual(faults, []);
  assert.equal(crypto.createHash('sha256').update(machine.videoBanks[0]).digest('hex'), serviceCard);
  return { machine, devices, faults, debug: () => debug };
}

const empty = boot(null);
for (let i = 0; i < 3; i++) empty.machine.runFrame();
assert.equal(empty.debug(), '');
assert.deepEqual(empty.faults, []);
assert(empty.machine.lastFrame.idleCycles > 0);
empty.devices.dispose();

const installed = boot(image);
for (let i = 0; i < 3 && !installed.debug(); i++) installed.machine.runFrame();
assert.equal(installed.debug(), 'N32 C PASS\n');
assert.deepEqual(installed.faults, []);
assert.equal(installed.machine.overruns, 0);
assert.equal(installed.machine.cpu.cop0[12] & 0x401, 0x401);
installed.devices.dispose();

for (const [offset, invalid] of [
  [0, 0], [4, 2], [8, image.length - 4], [12, 31], [12, 33], [12, image.length],
  [16, 0x80001], [20, 2], [24, 1], [28, 1]
]) {
  const broken = boot(image);
  // Modify the mapped bytes after installation to exercise the ROM's own
  // validation independently of the loader's checks.
  new DataView(broken.machine.cart.buffer).setUint32(offset, invalid, true);
  broken.machine.runFrame();
  assert.equal(broken.debug(), '?', 'monitor accepted invalid cartridge header word ' + offset);
  assert.deepEqual(broken.faults, []);
  assert(broken.machine.lastFrame.idleCycles > 0);
  broken.devices.dispose();
}

console.log('N32 monitor, original service card, cartridge validation and C IRQ self-test passed');
