'use strict';

const assert = require('node:assert/strict');
const { N32Machine, N32_FRAME_CYCLES, validateN32Cartridge } = require('./n32-machine.js');

const MMIO = 0x1f800000;
const ROM = 0x08000000;
const MONITOR = 0x1fc00000;
const BATTERY = 0x1e000000;
const VIDEO = 0x1f000000;
const BLANK = N32_FRAME_CYCLES;

function monitor(...instructions) {
  const bytes = Buffer.alloc(0x200);
  instructions.forEach((instruction, index) => bytes.writeUInt32LE(instruction >>> 0, index * 4));
  return bytes;
}

function cartridge({ length = 39, flags = 0, battery = 3, entry = 32 } = {}) {
  const bytes = Buffer.alloc(length);
  [0x4332334e, 1, length, entry, battery, flags, 0, 0].forEach((word, index) => {
    bytes.writeUInt32LE(word, index * 4);
  });
  return bytes;
}

{
  const cart = cartridge();
  const header = validateN32Cartridge(cart);
  assert.deepEqual(header, { imageBytes: 39, entryOffset: 32, batteryBytes: 3, flags: 0 });
  for (const [offset, value] of [[0, 0], [4, 2], [8, 38], [12, 28], [12, 34], [12, 36],
                               [16, 0x80001], [20, 2], [24, 1], [28, 1]]) {
    const bad = Buffer.from(cart);
    bad.writeUInt32LE(value, offset);
    assert.throws(() => validateN32Cartridge(bad));
  }
  assert.throws(() => validateN32Cartridge(Buffer.alloc(31)));

  const devices = {
    attach(machine) { assert.equal(machine.ram.length, 0x200000); },
    read(offset) { return offset === 0x100 ? 9 : undefined; },
    write(offset, value) {
      if (offset !== 0x100) return false;
      assert.equal(value, 27);
      return true;
    }
  };
  const machine = new N32Machine({ monitor: monitor(0x01020304), cart, devices,
    battery: Uint8Array.of(1, 2, 3) });
  assert.equal(machine.cpu.pc, 0xbfc00000);
  assert.equal(machine.read(MMIO + 0x40, 4), 39);
  assert.equal(machine.write(MMIO + 0x40, 4, 8), false);
  assert.equal(machine.read(MONITOR, 4), 0x01020304);
  assert.equal(machine.read(MONITOR + 0xffff, 1), 0);
  assert.equal(machine.read(MONITOR + 0x10000, 1), undefined);
  assert.equal(machine.write(MONITOR, 4, 1), false);
  assert.equal(machine.read(ROM, 4), 0x4332334e);
  assert.equal(machine.read(ROM + 38, 1), 0);
  assert.equal(machine.read(ROM + 36, 4), undefined);
  assert.equal(machine.write(ROM, 4, 1), false);

  assert.equal(machine.write(0x1ffffc, 4, 0xdeadbeef), true);
  assert.equal(machine.read(0x1ffffe, 2), 0xdead);
  assert.equal(machine.read(0x1ffffd, 2), undefined);
  assert.equal(machine.read(0x200000, 1), undefined);
  assert.equal(machine.read(BATTERY, 2), 0x0201);
  assert.equal(machine.writeMaskedWord(BATTERY, 0xdeadbeef, 12), false);
  assert.deepEqual([...machine.battery], [1, 2, 3]);
  assert.equal(machine.batteryDirty, false);
  assert.equal(machine.writeMaskedWord(BATTERY, 0xdeadbeef, 5), true);
  assert.deepEqual([...machine.battery], [0xef, 2, 0xad]);
  assert.equal(machine.batteryDirty, true);
  machine.batteryDirty = false;
  assert.equal(machine.write(BATTERY, 1, 0x21), true);
  assert.equal(machine.batteryDirty, true);
  machine.batteryDirty = false;

  for (const [index, offset] of [0, 0x28000, 0x50000, 0x63000, 0x76000, 0x89000].entries()) {
    const size = index < 2 ? 153600 : 76800;
    const last = VIDEO + offset + size - 4;
    assert.equal(machine.write(last, 4, 0x87654321), true);
    assert.equal(machine.read(last, 4), 0x87654321);
    assert.equal(machine.videoBanks[index][size - 1], 0x87);
    assert.equal(machine.read(last + 4, 1), undefined);
  }
  assert.equal(machine.read(MMIO + 0x100, 4), 9);
  assert.equal(machine.read(MMIO + 0x100, 2), undefined);
  assert.equal(machine.read(MMIO + 0x100, 4, { fetch: true }), undefined);
  assert.equal(machine.write(MMIO + 0x100, 4, 27), true);
  assert.equal(machine.writeMaskedWord(MMIO + 0x100, 27, 3), false);
  assert.equal(machine.write(MMIO + 0x198, 4, 27), false);
  assert.equal(machine.read(MMIO + 0x20, 4), undefined);
  assert.equal(machine.read(MMIO + 0x24, 4), undefined);
  assert.equal(machine.write(MMIO + 0x24, 4, 27), false);
  assert.equal(machine.read(MMIO + 0x40fc, 4), 0);
  assert.equal(machine.write(MMIO + 0x4000, 4, 27), true);
  assert.equal(machine.read(MMIO + 0x4100, 4), undefined);
  assert.equal(machine.batteryDirty, false);
}

{
  const cart = cartridge({ flags: 1 });
  const calls = [];
  const devLink = {
    read(offset) { return offset + 5; },
    write(offset, value) { calls.push([offset, value]); }
  };
  for (const options of [{ devKit: true }, { approvedDevCart: () => true },
                         { devKit: true, approvedDevCart: () => false }]) {
    const machine = new N32Machine({ monitor: monitor(), cart, devLink, ...options });
    assert.equal(machine.read(MMIO + 0x2000, 4), undefined);
    assert.equal(machine.write(MMIO + 0x200c, 4, 3), false);
  }
  const machine = new N32Machine({
    monitor: monitor(), cart, devLink, devKit: true,
    approvedDevCart: image => Buffer.from(image).equals(cart)
  });
  assert.equal(machine.read(MMIO + 0x2000, 4), 5);
  assert.equal(machine.write(MMIO + 0x200c, 4, 3), true);
  assert.deepEqual(calls, [[12, 3]]);
}

{
  const events = [];
  const machine = new N32Machine({
    monitor: monitor(0x3c081f80, 0xad000008),
    devices: { vblank() { events.push(machine.cpu.cycles); } },
    onFault: event => events.push(event)
  });
  assert.equal(machine.read(MMIO + 0x40, 4), 0);
  assert.equal(machine.write(MMIO + 0x14, 4, 3), true);
  assert.deepEqual(machine.runFrame(),
    { frame: 1, elapsedCycles: BLANK, activeCycles: 2, idleCycles: BLANK - 2, overruns: 0 });
  assert.equal(machine.read(MMIO, 4), 1);
  assert.equal(machine.read(MMIO + 0xc, 4), 1);
  assert.equal(machine.read(MMIO + 0x10, 4), 0);
  assert.equal(machine.cpu.sleeping, true); // Masking preserves the pending IRQ.
  assert.equal(machine.write(MMIO + 4, 4, 0), true);
  assert.equal(machine.read(MMIO, 4), 1);
  machine.runCycles(2 * BLANK);
  assert.equal(machine.overruns, 0);
  assert.deepEqual(events, [BLANK, 2 * BLANK, 3 * BLANK]);
  assert.equal(machine.write(MMIO + 0x18, 4, 1), true); // The exact edge meets the deadline.
  machine.runCycles(1);
  assert.equal(machine.overruns, 0);
  assert.equal(machine.write(MMIO + 0x14, 4, 1), true);
  machine.runCycles(2 * BLANK);
  assert.equal(machine.overruns, 1);
  assert.deepEqual(events[4], { type: 'overrun', pc: 0xbfc00008, deadline: 4, cyclesLate: 1 });

  machine.cpu.cop0[12] |= 0x401;
  machine.cpu.halt();
  assert.equal(machine.cpu.sleeping, false);
  machine.runCycles(1);
  assert.equal(machine.cpu.cop0[14], 0xbfc00008);
  assert.equal(machine.cpu.pc, 0xbfc00184);
  assert.equal(machine.write(MMIO + 4, 4, 1), true);
  assert.equal(machine.read(MMIO, 4), 0);
}

{
  const monitorImage = monitor(0x4a000003); // COP2 PROJECT3
  const scanout = [];
  const machine = new N32Machine({
    monitor: monitorImage,
    devices: { vblank() { scanout.push(machine.cpu.cop2Data[9]); } }
  });
  const cpu = machine.cpu;
  cpu.cop0[12] |= 0x40000000;
  cpu.cop2Control.set([4096, 0, 0, 0, 4096, 0, 0, 0, 4096, 0, 0, 0, 160, 120, 20]);
  cpu.cop2Data.set([-1, 2, 3, 1, 1, 0, 32767, -32768, 1]);
  cpu.halt();
  machine.runCycles(BLANK - 2);
  cpu.sleeping = false;
  assert.equal(machine.runFrame().activeCycles, 2);
  assert.equal(cpu.inFlight.remaining, 30);
  assert.equal(cpu.cop2Data[9], 0);
  assert.deepEqual(scanout, [0]);
  machine.runCycles(30);
  assert.equal(cpu.cop2Data[9], (133 << 16) | 154);
  assert.equal(cpu.cop2Data[10], 0);
  assert.equal(cpu.cop2Data[11], 0x80007fff);
  assert.deepEqual([...cpu.cop2Data.subarray(12, 16)], [21845, 0, 65535, 2]);
  assert.equal(cpu.activeCycles, 32);
  assert.equal(cpu.idleCycles, BLANK - 2);

  cpu.cop2Control[0] = -1;
  cpu.cop2Control[12] = 0;
  cpu.cop2Control[14] = 0xffffffff;
  cpu.cop2Data.set([1, 1, 1]);
  machine.projectCop2(1, cpu.cop2Data, cpu.cop2Control);
  assert.equal(cpu.cop2Data[9], 0x7fff8000);
  assert.equal(cpu.cop2Data[15], 0);
}

{
  const faults = [];
  const debug = [];
  const machine = new N32Machine({
    monitor: monitor(0x3c08bf80, 0x2409005a, 0xad09001c, 0xad090020),
    onFault: detail => faults.push(detail),
    onDebug: char => debug.push(char)
  });
  machine.runCycles(4);
  assert.deepEqual(debug, ['Z']);
  assert.deepEqual(faults, [{
    pc: 0xbfc0000c, address: 0x1f800020, virtualAddress: 0xbf800020,
    width: 4, direction: 'write', fetch: false
  }]);
  assert.equal(machine.cpu.pc, 0xbfc00180);
}

{
  const machine = new N32Machine({
    monitor: monitor(0x3c081f80, 0xad000198),
    devices: { write() { throw new Error('Unassigned video register'); } }
  });
  machine.runCycles(2);
  assert.equal(machine.cpu.cop0[13] >>> 2 & 31, 7);
  assert.equal(machine.lastDiagnostic.message, 'Unassigned video register');
}

console.log('N32 machine bus, cartridge headers, vblank budgets, IRQ, and COP2 passed');
