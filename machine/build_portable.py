"""Build a double-clickable N32 launcher with its monitor and optional cartridge."""

import argparse
import base64
from html import escape
from pathlib import Path
import re

from build_monitor import make_bios
from build_n32 import validate_cart_header


MACHINE = Path(__file__).resolve().parent
GAME = MACHINE.parent


def build(output, rom=None):
    if rom is not None:
        validate_cart_header(rom)
    html = (GAME / "emulator.html").read_text(encoding="utf-8-sig")

    def script(match):
        source = (GAME / match[1]).read_text(encoding="utf-8-sig")
        return "<script>" + re.sub(r"</script", r"<\\/script", source, flags=re.I) + "</script>"

    def block(name, content):
        data = base64.b64encode(content).decode("ascii")
        return f'<script type="application/octet-stream" id="{name}">{data}</script>'

    embedded = block("station-monitor", make_bios())
    if rom is not None:
        embedded += block("bundled-cartridge", rom)
    license_path = GAME / "LICENSE"
    text = license_path.read_text(encoding="utf-8")
    embedded += '<template id="portable-notices"><pre>' + escape(text) + '</pre></template>'
    html = html.replace("</main>", "</main>" + embedded, 1)
    output.write_text(re.sub(r'<script src="([^"]+)"></script>', script, html), encoding="utf-8")
    print(f"{output}: {output.stat().st_size:,} bytes")


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("output", type=Path)
    cartridge = parser.add_mutually_exclusive_group()
    cartridge.add_argument("--launcher", action="store_true", help="Build a player that mounts a local N32 cartridge (default)")
    cartridge.add_argument("--cartridge", type=Path, help="Bundle a native N32 cartridge (.n32)")
    args = parser.parse_args()
    try:
        build(args.output, args.cartridge.read_bytes() if args.cartridge else None)
    except (OSError, ValueError) as error:
        parser.exit(1, f"N32 portable build failed: {error}\n")


if __name__ == "__main__":
    main()
