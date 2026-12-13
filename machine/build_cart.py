"""Convert a linked N32 MIPS I ELF executable into a validated cartridge image."""

import argparse
from pathlib import Path

from build_n32 import pack_cartridge


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("elf", type=Path, help="Linked freestanding N32 executable")
    parser.add_argument("--output", type=Path, help="Output path (default: ELF name with .n32 extension)")
    args = parser.parse_args()
    output = args.output or args.elf.with_suffix(".n32")
    if output.resolve() == args.elf.resolve():
        parser.error("The cartridge output must differ from the ELF input.")
    try:
        image, instructions = pack_cartridge(args.elf.read_bytes())
        output.write_bytes(image)
    except (OSError, ValueError) as error:
        parser.exit(1, f"N32 cartridge build failed: {error}\n")
    print(f"{output}: {len(image):,} bytes, {instructions:,} MIPS I instruction words")


if __name__ == "__main__":
    main()
