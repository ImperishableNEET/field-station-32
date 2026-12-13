# N32 C cartridge self-test

Run from the Field Station 32 directory with Python 3, Node.js and Zig 0.13.0.

```sh
python machine/build_n32.py
```

Set `ZIG` or pass `--zig /path/to/zig` to select the compiler. Use
`--out <directory>` to keep the linked ELF and raw N32C cartridge.

The build checks the linked executable sections for N32 integer encodings,
along with the ELF’s endianness, o32 ABI, MIPS I level and soft-float flags.
Zig’s bundled LLVM warns that MIPS I support is experimental. The compiler’s
generated division checks are disabled because they use a later ISA’s trap
instructions. C division still requires a nonzero divisor.

The test starts at the monitor's reset vector with work RAM filled with
nonzero bytes. It verifies the original service card, empty-slot behavior and
guest cartridge header validation, then boots the linked C cartridge on the
same machine and video device used by the launcher. The cartridge checks its
.data copy and .bss clear, C integer arithmetic, vblank sleep and wake, IRQ
acknowledgement and exception return. Guest success is printed through the
debug-character register.

Use `python machine/build_monitor.py` to regenerate `machine/monitor.rom`.
Use `python machine/build_cart.py program.elf` to validate and pack a linked
N32 ELF as `program.n32`. Use
`python machine/build_portable.py Field-Station-32.html --cartridge program.n32`
to bundle that image in an offline launcher.

`cartridge.ld` reserves the first 256 bytes of RAM for vectors and places
code and constants in cartridge ROM. `crt0.S` enters `n32_main(void)`
with an o32 stack and supplies a default assembly exception handler for
vblank. This handler acknowledges IP2, increments `n32_vblanks` and
returns with RFE. A cartridge can supply its own assembly `n32_exception`
symbol. `libn32.h` provides word MMIO and COP0 status helpers.
