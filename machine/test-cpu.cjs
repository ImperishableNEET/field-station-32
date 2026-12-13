'use strict';

const assert = require('node:assert/strict');
const { N32CPU } = require('./cpu.js');

const BOOT = 0xbfc00000;
const VECTOR = 0xbfc00180;
const r = (rs, rt, rd, fn, sa = 0) => (rs << 21) | (rt << 16) | (rd << 11) | (sa << 6) | fn;
const i = (op, rs, rt, imm) => (op << 26) | (rs << 21) | (rt << 16) | (imm & 0xffff);
const j = (op, address) => (op << 26) | ((address >>> 2) & 0x03ffffff);
const cop = (op, rs, rt, rd) => (op << 26) | r(rs, rt, rd, 0);
const nop = 0;

function machine(...words) {
  const bytes = new Map();
  const accesses = [];
  const bus = {
    read(address, width) {
      accesses.push(['read', address, width]);
      let value = 0;
      for (let index = 0; index < width; index++) value |= (bytes.get(address + index) ?? 0) << (index * 8);
      return value >>> 0;
    },
    write(address, width, value) {
      accesses.push(['write', address, width, value >>> 0]);
      for (let index = 0; index < width; index++) bytes.set(address + index, (value >>> (index * 8)) & 0xff);
    },
    writeMaskedWord(address, value, mask) {
      accesses.push(['masked', address, mask, value]);
      for (let index = 0; index < 4; index++) {
        if (mask & (1 << index)) bytes.set(address + index, (value >>> (8 * index)) & 255);
      }
    }
  };
  words.forEach((word, index) => bus.write(0x1fc00000 + index * 4, 4, word));
  accesses.length = 0;
  const cpu = new N32CPU(bus);
  return { cpu, bus, accesses };
}

function run(cpu, instructions) {
  for (let count = 0; count < instructions; count++) cpu.step();
}

for (const [name, fn, a, b, expected, shift] of [
  ['SLL', 0x00, 0, 0x80000001, 2, 1],
  ['SRL', 0x02, 0, 0x80000001, 0x40000000, 1],
  ['SRA', 0x03, 0, 0x80000001, 0xc0000000, 1],
  ['SLLV', 0x04, 33, 3, 6],
  ['SRLV', 0x06, 33, 0x80000001, 0x40000000],
  ['SRAV', 0x07, 33, 0x80000001, 0xc0000000],
  ['ADD', 0x20, -3, 1, 0xfffffffe],
  ['ADDU', 0x21, 0x7fffffff, 1, 0x80000000],
  ['SUB', 0x22, -3, 1, 0xfffffffc],
  ['SUBU', 0x23, 0x80000000, 1, 0x7fffffff],
  ['AND', 0x24, 0xa5, 0x96, 0x84],
  ['OR', 0x25, 0xa5, 0x96, 0xb7],
  ['XOR', 0x26, 0xa5, 0x96, 0x33],
  ['NOR', 0x27, 0xa5, 0x96, 0xffffff48],
  ['SLT', 0x2a, -1, 1, 1],
  ['SLTU', 0x2b, -1, 1, 0]
]) {
  const { cpu } = machine(r(fn <= 3 ? 0 : 1, 2, 3, fn, shift));
  cpu.regs[1] = a;
  cpu.regs[2] = b;
  cpu.step();
  assert.equal(cpu.regs[3] >>> 0, expected, name);
  assert.equal(cpu.pc >>> 0, BOOT + 4, name);
}

for (const [name, op, a, immediate, expected] of [
  ['ADDI', 0x08, 1, -2, 0xffffffff],
  ['ADDIU', 0x09, 0x7fffffff, 1, 0x80000000],
  ['SLTI', 0x0a, -2, -1, 1],
  ['SLTIU', 0x0b, 1, -1, 1],
  ['ANDI', 0x0c, -1, 0x8000, 0x8000],
  ['ORI', 0x0d, 0x10000, 0x8000, 0x18000],
  ['XORI', 0x0e, 0x18000, 0x8000, 0x10000],
  ['LUI', 0x0f, 0, 0x8000, 0x80000000]
]) {
  const { cpu } = machine(i(op, op === 0x0f ? 0 : 1, 2, immediate), i(0x09, 0, 0, 99));
  assert.equal(cpu.pc >>> 0, BOOT);
  cpu.regs[1] = a;
  run(cpu, 2);
  assert.equal(cpu.regs[2] >>> 0, expected, name);
  assert.equal(cpu.regs[0], 0);
}

for (const [name, fn, a, b, high, low] of [
  ['MULT', 0x18, -3, 5, 0xffffffff, 0xfffffff1],
  ['MULTU', 0x19, 0xffffffff, 0xffffffff, 0xfffffffe, 1],
  ['DIV', 0x1a, -7, 3, 0xffffffff, 0xfffffffe],
  ['DIVU', 0x1b, 0xffffffff, 2, 1, 0x7fffffff],
  ['DIV signed overflow', 0x1a, 0x80000000, -1, 0, 0x80000000],
  ['DIV negative by zero', 0x1a, -7, 0, 0xfffffff9, 1],
  ['DIVU by zero', 0x1b, 7, 0, 7, 0xffffffff]
]) {
  const { cpu } = machine(r(1, 2, 0, fn), r(0, 0, 3, 0x10), r(0, 0, 4, 0x12));
  cpu.regs[1] = a;
  cpu.regs[2] = b;
  run(cpu, 3);
  assert.equal(cpu.regs[3] >>> 0, high, name + ' HI');
  assert.equal(cpu.regs[4] >>> 0, low, name + ' LO');
}

{
  const { cpu } = machine(r(1, 0, 0, 0x11), r(2, 0, 0, 0x13), r(0, 0, 3, 0x10), r(0, 0, 4, 0x12));
  cpu.regs[1] = 0x12345678;
  cpu.regs[2] = 0x9abcdef0;
  run(cpu, 4);
  assert.equal(cpu.regs[3] >>> 0, 0x12345678);
  assert.equal(cpu.regs[4] >>> 0, 0x9abcdef0);
}

for (const [name, op, rt, taken, untaken] of [
  ['BEQ', 0x04, 2, 0, 1],
  ['BNE', 0x05, 2, 1, 0],
  ['BLEZ', 0x06, 0, 0, 1],
  ['BGTZ', 0x07, 0, 1, 0],
  ['BLTZ', 0x01, 0, -1, 0],
  ['BGEZ', 0x01, 1, 0, -1],
  ['BLTZAL', 0x01, 16, -1, 0],
  ['BGEZAL', 0x01, 17, 0, -1]
]) {
  for (const shouldBranch of [true, false]) {
    const { cpu } = machine(i(op, 1, rt, 2), i(0x09, 0, 3, 7), nop, nop);
    cpu.regs[1] = shouldBranch ? taken : untaken;
    cpu.step();
    assert.equal(cpu.pc >>> 0, BOOT + 4, name);
    cpu.step();
    assert.equal(cpu.regs[3], 7, name + ' slot');
    assert.equal(cpu.pc >>> 0, BOOT + (shouldBranch ? 12 : 8), name);
    if (op === 1 && rt >= 16) assert.equal(cpu.regs[31] >>> 0, BOOT + 8, name + ' link');
  }
}

for (const [name, instruction, link] of [
  ['J', j(2, BOOT + 16)],
  ['JAL', j(3, BOOT + 16), 31],
  ['JR', r(1, 0, 0, 8)],
  ['JALR', r(1, 0, 5, 9), 5]
]) {
  const { cpu } = machine(instruction, i(0x09, 0, 3, 9));
  cpu.regs[1] = BOOT + 16;
  cpu.step();
  assert.equal(cpu.pc >>> 0, BOOT + 4, name);
  if (link) assert.equal(cpu.regs[link] >>> 0, BOOT + 8, name);
  cpu.step();
  assert.equal(cpu.regs[3], 9, name);
  assert.equal(cpu.pc >>> 0, BOOT + 16, name);
}

for (const [name, op, offset, width, expected] of [
  ['LB', 0x20, -1, 1, 0xffffff89],
  ['LH', 0x21, -2, 2, 0xffff89ab],
  ['LW', 0x23, -4, 4, 0x89abcdef],
  ['LBU', 0x24, -1, 1, 0x89],
  ['LHU', 0x25, -2, 2, 0x89ab]
]) {
  const { cpu, bus, accesses } = machine(i(op, 1, 2, offset), r(2, 0, 3, 0x21), r(2, 0, 4, 0x21));
  cpu.regs[1] = 0x80000104;
  cpu.regs[2] = 7;
  bus.write(0x100, 4, 0x89abcdef);
  accesses.length = 0;
  cpu.step();
  assert.equal(cpu.regs[2], 7, name + ' delayed write');
  run(cpu, 2);
  assert.ok(accesses.some(access => access[0] === 'read' && access[1] === 0x104 + offset && access[2] === width), name);
  assert.equal(cpu.regs[3], 7, name + ' slot sees old value');
  assert.equal(cpu.regs[4] >>> 0, expected, name);
}

for (const [name, op, offset, expected] of [
  ['SB', 0x28, 1, 0x1122ef44],
  ['SH', 0x29, 2, 0xcdef3344],
  ['SW', 0x2b, 0, 0x89abcdef]
]) {
  const { cpu, bus } = machine(i(op, 1, 2, offset));
  cpu.regs[1] = 0xa0000100;
  cpu.regs[2] = 0x89abcdef;
  bus.write(0x100, 4, 0x11223344);
  cpu.step();
  assert.equal(bus.read(0x100, 4), expected, name);
}

for (const [name, op, expectedByOffset] of [
  ['LWL', 0x22, [0xef223344, 0xcdef3344, 0xabcdef44, 0x89abcdef]],
  ['LWR', 0x26, [0x89abcdef, 0x1189abcd, 0x112289ab, 0x11223389]],
  ['SWL', 0x2a, [0x89abcd11, 0x89ab1122, 0x89112233, 0x11223344]],
  ['SWR', 0x2e, [0x11223344, 0x223344ef, 0x3344cdef, 0x44abcdef]]
]) {
  expectedByOffset.forEach((expected, offset) => {
    const { cpu, bus, accesses } = machine(i(op, 1, 2, offset), nop);
    cpu.regs[1] = 0x100;
    cpu.regs[2] = 0x11223344;
    bus.write(0x100, 4, 0x89abcdef);
    accesses.length = 0;
    run(cpu, 2);
    if (op === 0x2a || op === 0x2e) {
      const transactions = accesses.filter(([, address]) => address === 0x100);
      const fullWord = op === 0x2a ? offset === 3 : offset === 0;
      assert.deepEqual(transactions.map(([kind]) => kind), [fullWord ? 'write' : 'masked']);
    }
    assert.equal(op < 0x28 ? cpu.regs[2] >>> 0 : bus.read(0x100, 4), expected, name + ' offset ' + offset);
  });
}

{
  const { cpu, bus } = machine(i(0x22, 1, 2, 3), i(0x26, 1, 2, 0), nop);
  cpu.regs[1] = 0x101;
  bus.write(0x100, 4, 0x44332211);
  bus.write(0x104, 4, 0x88776655);
  run(cpu, 3);
  assert.equal(cpu.regs[2] >>> 0, 0x55443322, 'consecutive unaligned loads forward their merge value');
}

{
  const { cpu, bus } = machine(i(0x23, 1, 2, 0), i(0x09, 0, 2, 9), nop);
  cpu.regs[1] = 0x100;
  bus.write(0x100, 4, 5);
  run(cpu, 3);
  assert.equal(cpu.regs[2], 9, 'a slot write wins over the pending load');
}
for (const [name, word, code, a, b] of [
  ['Syscall', r(0, 0, 0, 0x0c), 8],
  ['Break', r(0, 0, 0, 0x0d), 9],
  ['Reserved', 0xffffffff, 10],
  ['Unsupported COP1', cop(0x11, 0, 2, 0), 11],
  ['ADD overflow', r(1, 2, 3, 0x20), 12, 0x7fffffff, 1],
  ['SUB overflow', r(1, 2, 3, 0x22), 12, 0x80000000, 1],
  ['ADDI overflow', i(0x08, 1, 3, -1), 12, 0x80000000],
  ['Misaligned load', i(0x23, 1, 2, 1), 4, 0x100],
  ['Misaligned store', i(0x29, 1, 2, 1), 5, 0x100],
  ['Unmapped segment', i(0x23, 1, 2, 0), 4, 0xc0000000]
]) {
  const { cpu } = machine(word);
  cpu.regs[1] = a ?? 0;
  cpu.regs[2] = b ?? 0;
  cpu.regs[3] = 0xdeadbeef;
  cpu.step();
  assert.equal(cpu.pc >>> 0, VECTOR, name);
  assert.equal((cpu.cop0[13] >>> 2) & 31, code, name);
  assert.equal(cpu.cop0[14] >>> 0, BOOT, name);
  assert.equal(cpu.regs[3] >>> 0, 0xdeadbeef, name);
  if (code === 4 || code === 5) assert.equal(cpu.cop0[8] >>> 0, a === 0x100 ? 0x101 : a, name);
  if (code === 11) assert.equal((cpu.cop0[13] >>> 28) & 3, 1, name);
}

for (const branch of [i(0x04, 0, 0, 3), i(0x05, 0, 0, 3)]) {
  const { cpu } = machine(branch, r(0, 0, 0, 0x0c));
  run(cpu, 2);
  assert.equal(cpu.pc >>> 0, VECTOR);
  assert.equal(cpu.cop0[13] >>> 31, 1, 'fault in even an untaken branch slot sets BD');
  assert.equal(cpu.cop0[14] >>> 0, BOOT, 'slot fault EPC identifies its branch');
}

for (const [name, word, direction, code, fetch] of [
  ['Instruction bus fault', nop, 'read', 6, true],
  ['Load bus fault', i(0x23, 1, 2, 0), 'read', 7, false],
  ['Store bus fault', i(0x2b, 1, 2, 0), 'write', 7, false]
]) {
  const { cpu, bus } = machine(word);
  const address = fetch ? 0x1fc00000 : 0x100;
  const perform = bus[direction];
  bus[direction] = (target, ...args) => {
    if (target === address) throw new Error('unmapped test address');
    return perform(target, ...args);
  };
  const diagnostics = [];
  bus.diagnostic = detail => diagnostics.push(detail);
  cpu.regs[1] = 0xa0000100;
  cpu.step();
  assert.equal((cpu.cop0[13] >>> 2) & 31, code, name);
  assert.equal(cpu.pc >>> 0, VECTOR, name);
  assert.equal(diagnostics.length, 1, name);
  const [detail] = diagnostics;
  assert.equal(detail.pc, BOOT, name);
  assert.equal(detail.address, address, name);
  assert.equal(detail.virtualAddress, fetch ? BOOT : 0xa0000100, name);
  assert.equal(detail.width, 4, name);
  assert.equal(detail.direction, direction, name);
  assert.equal(detail.fetch, fetch, name);
}

{
  const { cpu, bus } = machine();
  cpu.pc = 0x100;
  cpu.cop0[12] = 3;
  cpu.regs[1] = 0xa0000100;
  bus.write(0x100, 4, i(0x23, 1, 2, 0));
  cpu.step();
  assert.equal(cpu.pc >>> 0, 0x80000080, 'BEV clear selects the RAM exception vector');
  assert.equal(cpu.cop0[8] >>> 0, 0xa0000100);
  assert.equal(cpu.cop0[12] & 0x3f, 12, 'exception pushes the user and IE bits');
  bus.write(0x80, 4, 0x42000010);
  cpu.step();
  assert.equal(cpu.cop0[12] & 0x0f, 3, 'RFE restores the saved user and IE bits');
}

{
  const { cpu } = machine(cop(0x10, 4, 1, 14), cop(0x10, 0, 2, 14), r(2, 0, 3, 0x21), nop);
  cpu.regs[1] = 0x81234560;
  cpu.regs[2] = 5;
  run(cpu, 4);
  assert.equal(cpu.regs[3], 5, 'MFC0 has a load delay');
  assert.equal(cpu.regs[2] >>> 0, 0x81234560);
}

{
  const { cpu, bus } = machine(i(0x04, 0, 0, 2), i(0x09, 0, 3, 9));
  bus.write(0x1fc00180, 4, i(0x09, 0, 4, 7));
  cpu.cop0[12] |= 0x401;
  cpu.step();
  cpu.setIRQ(2, true);
  cpu.step();
  assert.equal(cpu.regs[3], 9, 'pending IRQ allows branch slot to retire');
  assert.equal(cpu.pc >>> 0, BOOT + 12);
  assert.equal(cpu.step(), 1, 'exception entry adds no cycles');
  assert.equal(cpu.regs[4], 7);
  assert.equal(cpu.cop0[14] >>> 0, BOOT + 12);
  assert.equal(cpu.cop0[13] >>> 31, 0);
  assert.equal(cpu.cop0[13] & 0x47c, 0x400);
  cpu.setIRQ(2, false);
  assert.equal(cpu.getIRQ(2), false);
}

{
  const { cpu } = machine(i(0x09, 0, 1, 9));
  cpu.setIRQ(2, true);
  cpu.step();
  assert.equal(cpu.regs[1], 9, 'masked IRQ remains pending without interrupting');
  assert.equal(cpu.getIRQ(2), true);
  cpu.halt();
  assert.equal(cpu.runCycles(7), 7);
  assert.equal(cpu.pc >>> 0, BOOT + 4, 'sleep advances time without fetching');
  cpu.cop0[12] |= 0x401;
  cpu.runCycles(1);
  assert.equal(cpu.sleeping, false);
  assert.equal(cpu.cop0[14] >>> 0, BOOT + 4);
}

{
  const { cpu } = machine();
  cpu.cop0[12] |= 0x401;
  cpu.setIRQ(2, true);
  cpu.halt();
  assert.equal(cpu.sleeping, false, 'an enabled pending IRQ prevents sleep on entry');
}

for (const [name, word, cost, enableCop2] of [
  ['ordinary', i(0x09, 0, 2, 9), 1],
  ['load', i(0x23, 0, 2, 0), 2],
  ['MFC0', cop(0x10, 0, 2, 12), 2],
  ['MTC0', cop(0x10, 4, 2, 14), 1],
  ['multiply', r(0, 0, 0, 0x18), 8],
  ['divide', r(0, 0, 0, 0x1a), 36],
  ['PROJECT1', 0x4a000001, 12, true],
  ['PROJECT3', 0x4a000003, 32, true]
]) {
  const { cpu, bus, accesses } = machine(word);
  const projections = [];
  if (enableCop2) {
    cpu.cop0[12] |= 0x40000000;
    bus.projectCop2 = count => projections.push(count);
  }
  assert.equal(cpu.runCycles(0), 0, name);
  assert.equal(accesses.length, 0, name);
  assert.equal(cpu.runCycles(cost - 1), cost - 1, name);
  assert.equal(cpu.pc >>> 0, BOOT, name + ' retires only on the final cycle');
  assert.deepEqual(projections, [], name);
  assert.equal(cpu.runCycles(1), 1, name);
  assert.equal(cpu.pc >>> 0, BOOT + 4, name);
  assert.deepEqual(projections, enableCop2 ? [word & 63] : [], name);
  assert.equal(accesses.filter(access => access[1] === 0x1fc00000).length, 1, name + ' fetches once');
}

{
  const { cpu, bus } = machine(
    cop(0x12, 4, 1, 0), cop(0x12, 6, 2, 14),
    cop(0x12, 0, 3, 0), cop(0x12, 2, 4, 14), nop,
    i(0x32, 5, 1, 0), i(0x3a, 5, 1, 4)
  );
  cpu.cop0[12] |= 0x40000000;
  cpu.regs[1] = 0xffff8123;
  cpu.regs[2] = 128;
  cpu.regs[5] = 0x100;
  bus.write(0x100, 4, 0x00007fff);
  run(cpu, 6);
  cpu.step();
  assert.equal(cpu.regs[3] & 0xffff, 0x8123, 'MTC2 and MFC2');
  assert.equal(cpu.regs[4], 128, 'CTC2 and CFC2');
  assert.equal(bus.read(0x104, 4), 0x00007fff, 'LWC2 and SWC2');
}

{
  const { cpu, bus } = machine(0x4a000001, 0x4a000003);
  cpu.cop0[12] |= 0x40000000;
  cpu.cop2Control[14] = 128;
  cpu.cop2Data[9] = 99;
  bus.projectCop2 = (count, data, control) => {
    assert.equal(data, cpu.cop2Data);
    assert.equal(control, cpu.cop2Control);
    data[9] = control[14] + count;
  };
  assert.equal(cpu.step(), 12);
  assert.equal(cpu.cop2Data[9], 129);
  assert.equal(cpu.step(), 32);
  assert.equal(cpu.cop2Data[9], 131);
}

{
  const { cpu } = machine(0x4a000001);
  cpu.cop0[12] |= 0x40000000;
  cpu.step();
  assert.equal(cpu.pc, VECTOR);
  assert.equal(cpu.cop0[13], 0x2000002c, 'PROJECT on a missing device raises Coprocessor Unusable with CE=2');
  assert.equal(cpu.cop0[14], BOOT);
}

{
  const { cpu, bus } = machine(i(0x23, 1, 2, 0), r(0, 0, 0, 0x0c));
  cpu.regs[1] = 0x100;
  bus.write(0x100, 4, 0x12345678);
  run(cpu, 2);
  assert.equal(cpu.regs[2], 0x12345678, 'an older load commits when its slot raises an exception');
}

for (const [name, first, second, expected] of [
  ['LW/LW', i(0x23, 1, 2, 0), i(0x23, 1, 2, 4), 0x88776655],
  ['LWL/LWR', i(0x22, 1, 2, 4), i(0x26, 1, 2, 1), 0x55443322],
  ['LWR/LWL', i(0x26, 1, 2, 1), i(0x22, 1, 2, 4), 0x55443322]
]) {
  const { cpu, bus } = machine(first, second, r(2, 0, 3, 0x21));
  cpu.regs[1] = 0x100;
  cpu.regs[2] = 0xdeadbeef;
  bus.write(0x100, 4, 0x44332211);
  bus.write(0x104, 4, 0x88776655);
  cpu.runCycles(5);
  assert.equal(cpu.regs[3], 0xdeadbeef, name + ' leaves the original value visible in the second delay slot');
  assert.equal(cpu.regs[2], expected, name);
}

{
  const { cpu, bus } = machine(i(0x23, 0, 2, 0x100), i(0x23, 0, 2, 1));
  bus.write(0x100, 4, 0x76543210);
  cpu.runCycles(4);
  assert.equal(cpu.cop0[13] >>> 2, 4);
  assert.equal(cpu.regs[2], 0x76543210, 'a faulting replacement load leaves the older write intact');
}

for (const taken of [false, true]) {
  const { cpu } = machine(i(taken ? 4 : 5, 0, 0, 2), i(0x23, 0, 2, 3));
  cpu.cop0[12] |= 0x401;
  cpu.runCycles(2);
  cpu.setIRQ(2, true);
  cpu.runCycles(1);
  assert.equal(cpu.pc, VECTOR);
  assert.equal(cpu.cop0[13], 0x80000410, 'faulting slot takes priority and keeps the IRQ pending');
  assert.equal(cpu.cop0[14], BOOT);
  assert.equal(cpu.cop0[8], 3);
  assert.equal(cpu.activeCycles, 3);
}

for (const [op, mask] of [[0x2a, 3], [0x2e, 14]]) {
  for (const supported of [true, false]) {
    const { cpu, bus, accesses } = machine(i(op, 1, 2, 1));
    cpu.regs[1] = 0xbf800000;
    cpu.regs[2] = 0x76543210;
    const physical = 0x1f800000;
    bus.write(physical, 4, 0x12345678);
    accesses.length = 0;
    if (supported) {
      bus.writeMaskedWord = (address, value, byteMask) => {
        accesses.push(['reject', address, byteMask]);
        return false;
      };
    } else {
      delete bus.writeMaskedWord;
    }
    cpu.step();
    const expected = [['read', 0x1fc00000, 4]];
    if (supported) expected.push(['reject', physical, mask]);
    assert.deepEqual(accesses, expected, 'rejection performs no data read or individual byte writes');
    assert.equal(bus.read(physical, 4), 0x12345678);
    assert.equal(cpu.cop0[13] >>> 2, 7);
    assert.equal(cpu.lastDiagnostic.virtualAddress, 0xbf800001);
    assert.equal(cpu.lastDiagnostic.byteMask, mask);
    assert.equal(cpu.lastDiagnostic.direction, 'write');
  }
}

console.log('N32CPU instruction, delay slot, exception, IRQ and cycle tests passed');
