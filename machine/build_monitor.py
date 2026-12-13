"""Assemble the N32 boot monitor and its original RGB555 service card."""

import itertools
from pathlib import Path
import struct


BOOT_WIDTH, BOOT_HEIGHT = 320, 240
ROM_SIZE = 64 * 1024

# Five-bit scanlines for the few ROM characters on the evaluation strip.
GLYPHS = {
    "A": (14,17,17,31,17,17,17), "B": (30,17,17,30,17,17,30),
    "C": (15,16,16,16,16,16,15), "D": (28,18,17,17,17,18,28),
    "E": (31,16,16,30,16,16,31), "F": (31,16,16,30,16,16,16),
    "I": (7,2,2,2,2,2,7), "L": (16,16,16,16,16,16,31),
    "T": (31,4,4,4,4,4,4), "N": (17,25,25,21,19,19,17),
    "V": (17,17,17,17,17,10,4), "K": (17,18,20,24,20,18,17),
    "O": (14,17,17,17,17,17,14), "P": (30,17,17,30,16,16,16),
    "S": (15,16,16,14,1,1,30), "Y": (17,17,10,4,4,4,4),
    "M": (17,27,21,21,17,17,17), "U": (17,17,17,17,17,17,14),
    "R": (30,17,17,30,20,18,17), "H": (17,17,17,31,17,17,17),
    "X": (17,17,10,4,10,17,17),
    "1": (4,12,4,4,4,4,14), "8": (14,17,17,14,17,17,14),
    ".": (0,0,0,0,0,6,6), ">": (16,8,4,2,4,8,16),
    "0": (14,17,19,21,25,17,14), "2": (14,17,1,2,4,8,31),
    "3": (30,1,1,14,1,1,30), "4": (2,6,10,18,31,2,2),
    "-": (0,0,0,14,0,0,0), " ": (0,)*7
}


def boot_image():
    pixels = bytearray(BOOT_WIDTH * BOOT_HEIGHT * 2)

    def draw_text(x, y, text, scale, color):
        dot = struct.pack("<H", color) * scale
        for char in text:
            for row, bits in enumerate(GLYPHS[char]):
                for col in range(5):
                    if bits & (16 >> col):
                        for line in range(scale):
                            dest = 2 * ((y + row * scale + line) * BOOT_WIDTH + x + col * scale)
                            pixels[dest:dest + 2 * scale] = dot
            x += 6 * scale

    def bar(x, y, w, h, color):
        line = struct.pack("<H", color) * w
        for row in range(y, y+h):
            start = 2 * (row * BOOT_WIDTH + x)
            pixels[start:start+len(line)] = line

    # Single-plane service card: alignment ticks, five luma steps and a ROM prompt.
    paper, dim, amber = 0x7398, 0x4690, 0x768c
    bar(0, 0, 320, 240, 0x0843)
    for x in (16, 299):
        for y in (16, 219):
            bar(x-3, y, 7, 1, dim)
            bar(x, y-3, 1, 7, dim)
    draw_text(28, 40, "FIELD STATION 32", 2, paper)
    draw_text(28, 62, "DEV KIT   -   IPL MONITOR  1.04", 1, amber)
    bar(28, 77, 264, 1, dim)
    draw_text(28, 98, "MAIN RAM     2048 K", 1, paper)
    draw_text(28, 113, "VIDEO        320 X 240", 1, paper)
    draw_text(28, 128, "BOOT UNIT    0", 1, paper)
    draw_text(28, 160, "IPL> BOOT 0", 1, amber)
    for n, tone in enumerate((4, 9, 15, 22, 29)):
        bar(232+12*n, 188, 12, 5, tone * 0x421)
    return bytes(pixels)



def make_bios():
    """Return a raw 64 KiB MIPS I ROM mapped at the N32 reset vector."""
    # Only the instruction forms used by this ROM are needed.
    rom = bytearray()
    labels = {}
    branches = []
    zero = 0
    t0, t1, t2, t3, t6, t7 = 8, 9, 10, 11, 14, 15
    cart_size = 13  # t5
    k0, k1 = 26, 27

    def emit(word):
        rom.extend(struct.pack("<I", word))

    def immediate(opcode, rt, rs, value):
        emit(opcode << 26 | rs << 21 | rt << 16 | (value & 0xffff))

    def register(function, rd, rs, rt=0, shift=0):
        emit(rs << 21 | rt << 16 | rd << 11 | shift << 6 | function)

    def label(name):
        labels[name] = len(rom)

    def branch(opcode, rs, rt, target):
        branches.append((len(rom), target))
        immediate(opcode, rt, rs, 0)

    def lui(rt, value):
        immediate(15, rt, zero, value)

    def ori(rt, rs, value):
        immediate(13, rt, rs, value)

    def addiu(rt, rs, value):
        immediate(9, rt, rs, value)

    def lw(rt, rs, offset):
        immediate(35, rt, rs, offset)

    def sw(rt, rs, offset):
        immediate(43, rt, rs, offset)

    def beq(rs, rt, target):
        branch(4, rs, rt, target)

    def bne(rs, rt, target):
        branch(5, rs, rt, target)

    # Draw RGB555 pixels two at a time to bank 0. Each ROM record holds an
    # unsigned halfword repeat count and the two-pixel word to repeat.
    lui(t0, 0xbfc0)
    ori(t0, t0, 0x200)
    lui(t1, 0x1f00)
    label("run")
    immediate(37, t2, t0, 0)  # lhu
    lw(t3, t0, 4)
    beq(t2, zero, "select")
    addiu(t0, t0, 8)
    label("pixels")
    sw(t3, t1, 0)
    addiu(t2, t2, -1)
    bne(t2, zero, "pixels")
    addiu(t1, t1, 4)
    beq(zero, zero, "run")
    emit(0)

    label("select")
    lui(t7, 0x1f80)
    sw(zero, t7, 0x100)
    sw(zero, t7, 0x104)
    lui(t0, 0x0040)
    ori(t0, t0, 0x0401)
    emit(0x40886000)  # mtc0 t0, Status: BEV, IP2 mask, IE

    # Hold the card for 72 blanks, sleeping with the monitor vector installed.
    lw(t0, t7, 0x0c)
    addiu(t1, zero, 72)
    register(33, t1, t1, t0)  # addu
    label("wait")
    sw(zero, t7, 0x08)
    lw(t0, t7, 0x0c)
    emit(0)
    register(43, t0, t0, t1)  # sltu
    bne(t0, zero, "wait")
    emit(0)

    # CART_BYTES is zero without a cartridge. For inserted cartridges,
    # independently check the complete header against the physical image length.
    lw(cart_size, t7, 0x40)
    emit(0)
    beq(cart_size, zero, "park")
    immediate(11, t0, cart_size, 36)  # sltiu
    bne(t0, zero, "invalid")
    lui(t1, 0x1000)
    register(43, t0, t1, cart_size)  # sltu t0, t1, a0
    bne(t0, zero, "invalid")
    lui(t6, 0x0800)
    lw(t0, t6, 0x00)
    lui(t1, 0x4332)
    ori(t1, t1, 0x334e)
    bne(t0, t1, "invalid")
    lw(t0, t6, 0x04)
    addiu(t1, zero, 1)
    bne(t0, t1, "invalid")
    lw(t0, t6, 0x08)
    lw(t2, t6, 0x0c)
    bne(t0, cart_size, "invalid")
    immediate(11, t0, t2, 32)
    bne(t0, zero, "invalid")
    immediate(12, t0, t2, 3)  # andi
    bne(t0, zero, "invalid")
    addiu(t1, cart_size, -4)
    register(43, t0, t1, t2)
    bne(t0, zero, "invalid")
    lw(t0, t6, 0x10)
    lui(t1, 8)
    register(43, t0, t1, t0)
    bne(t0, zero, "invalid")
    lw(t0, t6, 0x14)
    lw(t3, t6, 0x18)
    immediate(11, t0, t0, 2)
    beq(t0, zero, "invalid")
    lw(t0, t6, 0x1c)
    bne(t3, zero, "invalid")
    lui(t1, 0x0040)
    bne(t0, zero, "invalid")
    register(33, t2, t6, t2)
    emit(0x40896000)  # mtc0 t1, Status: keep BEV, disable IRQs for crt0
    register(8, zero, t2)  # jr
    emit(0)

    label("invalid")
    addiu(t0, zero, ord("?"))
    sw(t0, t7, 0x1c)
    label("park")
    sw(zero, t7, 0x08)
    beq(zero, zero, "park")
    emit(0)

    if len(rom) > 0x180:
        raise ValueError("Boot code overlaps its exception vector")
    rom.extend(bytes(0x180 - len(rom)))
    emit(0x401a6800)  # mfc0 k0, Cause
    lui(k1, 0x1f80)
    immediate(12, k0, k0, 0x7c)
    bne(k0, zero, "fault")
    addiu(k0, zero, 1)
    sw(k0, k1, 4)
    emit(0x401a7000)  # mfc0 k0, EPC
    emit(0)
    register(8, zero, k0)
    emit(0x42000010)  # rfe in return delay slot
    label("fault")
    addiu(k0, zero, ord("!"))
    sw(k0, k1, 0x1c)
    label("stop")
    beq(zero, zero, "stop")
    emit(0)

    for position, target in branches:
        offset = (labels[target] - (position + 4)) // 4
        instruction, = struct.unpack_from("<I", rom, position)
        struct.pack_into("<I", rom, position, instruction | (offset & 0xffff))
    rom.extend(bytes(0x200 - len(rom)))
    for (pair,), run in itertools.groupby(struct.iter_unpack("<I", boot_image())):
        rom.extend(struct.pack("<H2xI", sum(1 for _ in run), pair))
    rom.extend(bytes(8))  # End of card.
    if len(rom) > ROM_SIZE:
        raise ValueError("Service card exceeds monitor ROM capacity")
    return bytes(rom).ljust(ROM_SIZE, b"\0")


if __name__ == "__main__":
    output = Path(__file__).with_name("monitor.rom")
    output.write_bytes(make_bios())
    print(f"{output.name}: {ROM_SIZE:,} bytes")
