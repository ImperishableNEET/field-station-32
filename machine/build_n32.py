"""Build, check and run the freestanding N32 C cartridge with Zig 0.13.0."""

import argparse
import os
from pathlib import Path
import struct
import subprocess
from tempfile import TemporaryDirectory


ROM = 0x08000000
ROM_SIZE = 0x10000000
MACHINE = Path(__file__).resolve().parent
SOURCE = MACHINE / "n32"


def require(condition, message):
    if not condition:
        raise ValueError(message)


def is_mips_i(word):
    opcode = word >> 26
    rs = (word >> 21) & 31
    rt = (word >> 16) & 31
    rd = (word >> 11) & 31
    shift = (word >> 6) & 31
    function = word & 63
    if opcode == 0:
        if function in (0, 2, 3):
            return rs == 0
        if function in (4, 6, 7):
            return shift == 0
        if function in (8, 9):
            return rt == shift == 0 and (function == 9 or rd == 0)
        if function in (12, 13):
            return True
        if function in (16, 18):
            return rs == rt == shift == 0
        if function in (17, 19):
            return rt == rd == shift == 0
        if function in (24, 25, 26, 27):
            return rd == shift == 0
        return function in (32, 33, 34, 35, 36, 37, 38, 39, 42, 43) and shift == 0
    if opcode == 1:
        return rt in (0, 1, 16, 17)
    if opcode in (6, 7):
        return rt == 0
    if opcode == 15:
        return rs == 0
    if opcode == 16:
        return word == 0x42000010 or (rs in (0, 4) and (word & 0x7FF) == 0)
    # N32 integer cartridge ABI, excluding unavailable floating-point operations.
    return opcode in (2, 3, 4, 5, *range(8, 15), *range(32, 39), 40, 41, 42, 43, 46)


def pack_cartridge(elf):
    require(elf[:7] == b"\x7fELF\x01\x01\x01", "expected ELF32 little-endian input")
    _, kind, machine, version, entry, ph_off, sh_off, flags, _, ph_size, ph_count, sh_size, sh_count, _ = (
        struct.unpack_from("<16sHHIIIIIHHHHHH", elf)
    )
    require((kind, machine, version) == (2, 8, 1), "expected a linked MIPS executable")
    require((ph_size, sh_size) == (32, 40), "unexpected ELF header table format")
    require(flags & ~0x1001 == 0 and flags & 0x1000, "expected non-PIC MIPS I o32 flags")
    abi_flags = None
    code_words = 0
    for index in range(sh_count):
        _, kind, flags, address, offset, size, *_ = struct.unpack_from(
            "<10I", elf, sh_off + index * sh_size
        )
        if kind == 0x7000002A:
            require(size == 24, "unexpected MIPS ABI flag record")
            abi_flags = struct.unpack_from("<H6B4I", elf, offset)
        if flags & 4 and size:
            require(kind == 1 and size % 4 == 0 and address % 4 == 0, "invalid code section")
            require(offset + size <= len(elf), "truncated code section")
            for position, (word,) in enumerate(struct.iter_unpack("<I", elf[offset:offset + size])):
                require(is_mips_i(word), f"unsupported instruction {word:08x} at {address + position * 4:08x}")
                code_words += 1
    require(abi_flags is not None and abi_flags[:7] == (0, 1, 0, 1, 0, 0, 3),
            "expected MIPS I, 32-bit GPRs and soft float")
    require(code_words > 0, "no executable instructions found")

    segments = []
    image_size = 0
    for index in range(ph_count):
        kind, offset, _, physical, size, *_ = struct.unpack_from("<8I", elf, ph_off + index * ph_size)
        if kind != 1 or size == 0:
            continue
        start = physical - ROM
        require(0 <= start <= ROM_SIZE - size and offset + size <= len(elf), "invalid cartridge load segment")
        segments.append((start, elf[offset:offset + size]))
        image_size = max(image_size, start + size)
    image = bytearray(image_size)
    for start, contents in segments:
        image[start:start + len(contents)] = contents
    require(len(image) >= 32, "missing cartridge header")
    magic, version, length, start, battery, flags, reserved_0, reserved_1 = struct.unpack_from("<8I", image)
    require(magic == 0x4332334E and version == 1 and length == len(image), "invalid cartridge header")
    require(32 <= start <= length - 4 and start % 4 == 0 and entry == ROM + start, "invalid cartridge entry")
    require((battery, flags, reserved_0, reserved_1) == (0, 0, 0, 0), "unexpected self-test cartridge features")
    return image, code_words


def build(zig, directory):
    if subprocess.check_output([zig, "version"], text=True).strip() != "0.13.0":
        raise ValueError("N32 requires Zig 0.13.0")
    flags = [
        "-target", "mipsel-freestanding-none", "-mcpu=mips1+soft_float+noabicalls",
        "-mabi=32", "-msoft-float", "-mno-abicalls", "-G0", "-fno-pic", "-fno-pie",
        "-ffreestanding", "-fno-stack-protector", "-mno-check-zero-division", "-Os", "-Wall", "-Wextra",
    ]
    objects = []
    for filename in ("crt0.S", "selftest.c"):
        obj = directory / Path(filename).with_suffix(".o")
        subprocess.run([zig, "cc", *flags, "-c", filename, "-o", obj], cwd=SOURCE, check=True)
        objects.append(obj)
    elf = directory / "selftest.elf"
    # Direct LLD avoids Zig adding compiler-rt, whose MIPS atomics need a later ISA.
    subprocess.run([zig, "ld.lld", "-m", "elf32ltsmip", "-T", "cartridge.ld",
                    *objects, "-o", elf], cwd=SOURCE, check=True)
    image, code_words = pack_cartridge(elf.read_bytes())
    cartridge = directory / "selftest.n32"
    cartridge.write_bytes(image)
    print(f"Verified {code_words} linked MIPS I instruction words in a {len(image)}-byte cartridge", flush=True)
    subprocess.run(["node", SOURCE / "run-selftest.cjs", cartridge], check=True)


def main():
    options = argparse.ArgumentParser(description=__doc__)
    options.add_argument("--zig", default=os.environ.get("ZIG", "zig"),
                         help="Zig 0.13.0 executable (defaults to ZIG or zig on PATH)")
    options.add_argument("--out", type=Path, help="keep the ELF and N32 cartridge in this directory")
    args = options.parse_args()
    zig = Path(args.zig).resolve() if Path(args.zig).is_file() else args.zig
    try:
        if args.out:
            output = args.out.resolve()
            output.mkdir(parents=True, exist_ok=True)
            build(zig, output)
        else:
            with TemporaryDirectory(prefix="n32-c-") as directory:
                build(zig, Path(directory))
    except (OSError, ValueError, subprocess.CalledProcessError) as error:
        options.exit(1, f"N32 build failed: {error}\n")


if __name__ == "__main__":
    main()
